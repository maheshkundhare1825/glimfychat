import { supabase } from '@/lib/supabase';
import type { FollowSummary } from '@/types/database';
import {
  canToggleFollow,
  normalizeFollowSummaryIds,
  toFollowSummary,
} from './followHelpers';

export type FollowErrorCode =
  | 'not_configured'
  | 'unauthenticated'
  | 'self_follow'
  | 'invalid_target'
  | 'invalid_ids'
  | 'unknown_error';

function mapFollowError(
  error: { code?: string; message?: string } | null
): FollowErrorCode {
  if (!error) return 'unknown_error';
  const msg = (error.message ?? '').toUpperCase();
  if (msg.includes('INVALID_PROFILE_IDS') || error.code === '22023') {
    return 'invalid_ids';
  }
  if (error.code === '23514' || msg.includes('USER_FOLLOWS_NO_SELF_FOLLOW')) {
    return 'self_follow';
  }
  if (error.code === '42501') {
    return 'unauthenticated';
  }
  return 'unknown_error';
}

export interface FetchFollowSummariesResult {
  summaries: Record<string, FollowSummary>;
  errorCode: FollowErrorCode | null;
}

/**
 * Fetches follow summaries (followers_count, following_count, is_following)
 * for up to 30 deduplicated profile IDs via public.get_follow_summaries.
 */
export async function fetchFollowSummaries(
  profileIds: readonly string[]
): Promise<FetchFollowSummariesResult> {
  if (!supabase) {
    return { summaries: {}, errorCode: 'not_configured' };
  }

  const normalizedIds = normalizeFollowSummaryIds(profileIds);
  if (normalizedIds.length === 0) {
    return { summaries: {}, errorCode: null };
  }

  const { data, error } = await supabase.rpc('get_follow_summaries', {
    p_profile_ids: normalizedIds,
  });

  if (error) {
    return { summaries: {}, errorCode: mapFollowError(error) };
  }

  const summaries: Record<string, FollowSummary> = {};
  for (const row of data ?? []) {
    const mapped = toFollowSummary(row as unknown as Record<string, unknown>);
    if (mapped.profile_id) {
      summaries[mapped.profile_id] = mapped;
    }
  }

  return { summaries, errorCode: null };
}

export interface FollowMutationParams {
  followerId: string | null | undefined;
  targetId: string | null | undefined;
}

export interface FollowCreatorResult {
  ok: boolean;
  isFollowing: boolean;
  alreadyExisted: boolean;
  errorCode: FollowErrorCode | null;
}

/**
 * Inserts a follow edge into public.user_follows.
 * Safely handles PostgreSQL 23505 (duplicate PK) as an idempotent success.
 */
export async function followCreator({
  followerId,
  targetId,
}: FollowMutationParams): Promise<FollowCreatorResult> {
  if (!supabase) {
    return {
      ok: false,
      isFollowing: false,
      alreadyExisted: false,
      errorCode: 'not_configured',
    };
  }

  const check = canToggleFollow(followerId, targetId);
  if (!check.allowed) {
    return {
      ok: false,
      isFollowing: false,
      alreadyExisted: false,
      errorCode:
        check.reason === 'guest'
          ? 'unauthenticated'
          : check.reason === 'self'
            ? 'self_follow'
            : 'invalid_target',
    };
  }

  const normalizedFollowerId = followerId!.trim().toLowerCase();
  const normalizedTargetId = targetId!.trim().toLowerCase();

  const { error } = await supabase.from('user_follows').insert({
    follower_id: normalizedFollowerId,
    following_id: normalizedTargetId,
  });

  if (error) {
    // 23505 = unique_violation on user_follows_pkey (already following)
    if (error.code === '23505') {
      return {
        ok: true,
        isFollowing: true,
        alreadyExisted: true,
        errorCode: null,
      };
    }

    return {
      ok: false,
      isFollowing: false,
      alreadyExisted: false,
      errorCode: mapFollowError(error),
    };
  }

  return {
    ok: true,
    isFollowing: true,
    alreadyExisted: false,
    errorCode: null,
  };
}

export interface UnfollowCreatorResult {
  ok: boolean;
  isFollowing: boolean;
  affectedRows: number;
  errorCode: FollowErrorCode | null;
}

/**
 * Deletes the caller's follow edge from public.user_follows and inspects
 * the affected row count returned by PostgREST (.select('following_id')).
 */
export async function unfollowCreator({
  followerId,
  targetId,
}: FollowMutationParams): Promise<UnfollowCreatorResult> {
  if (!supabase) {
    return {
      ok: false,
      isFollowing: true,
      affectedRows: 0,
      errorCode: 'not_configured',
    };
  }

  const check = canToggleFollow(followerId, targetId);
  if (!check.allowed) {
    return {
      ok: false,
      isFollowing: true,
      affectedRows: 0,
      errorCode:
        check.reason === 'guest'
          ? 'unauthenticated'
          : check.reason === 'self'
            ? 'self_follow'
            : 'invalid_target',
    };
  }

  const normalizedFollowerId = followerId!.trim().toLowerCase();
  const normalizedTargetId = targetId!.trim().toLowerCase();

  const { data, error } = await supabase
    .from('user_follows')
    .delete()
    .eq('follower_id', normalizedFollowerId)
    .eq('following_id', normalizedTargetId)
    .select('following_id');

  if (error) {
    return {
      ok: false,
      isFollowing: true,
      affectedRows: 0,
      errorCode: mapFollowError(error),
    };
  }

  const affectedRows = Array.isArray(data) ? data.length : 0;

  return {
    ok: true,
    isFollowing: false,
    affectedRows,
    errorCode: null,
  };
}
