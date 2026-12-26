import type { FollowSummary } from '@/types/database';

export const MAX_FOLLOW_SUMMARY_IDS = 30;

export const FOLLOW_SUMMARY_FIELDS = [
  'profile_id',
  'followers_count',
  'following_count',
  'is_following',
] as const;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value.trim());
}

/**
 * Normalizes, validates, deduplicates, and caps profile IDs to at most
 * MAX_FOLLOW_SUMMARY_IDS (30) matching public.get_follow_summaries.
 */
export function normalizeFollowSummaryIds(
  rawIds: readonly (string | null | undefined)[]
): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const raw of rawIds) {
    if (typeof raw !== 'string') continue;
    const cleaned = raw.trim().toLowerCase();
    if (!UUID_PATTERN.test(cleaned)) continue;
    if (seen.has(cleaned)) continue;
    seen.add(cleaned);
    normalized.push(cleaned);
    if (normalized.length >= MAX_FOLLOW_SUMMARY_IDS) {
      break;
    }
  }

  return normalized;
}

/**
 * Safely maps PostgreSQL BIGINT counts (serialized as number, string, or bigint)
 * to a finite non-negative JS safe integer.
 */
export function toSafeNonNegativeInt(value: unknown): number {
  if (typeof value === 'bigint') {
    if (value <= 0n) return 0;
    const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
    return Number(value > maxSafe ? maxSafe : value);
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value <= 0) return 0;
    return Math.min(Math.floor(value), Number.MAX_SAFE_INTEGER);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) return 0;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed <= 0) return 0;
    return Math.min(Math.floor(parsed), Number.MAX_SAFE_INTEGER);
  }
  return 0;
}

/**
 * Strict 4-field allowlist projection for get_follow_summaries rows.
 * Actively drops any unexpected or private attributes.
 */
export function toFollowSummary(row: Record<string, unknown>): FollowSummary {
  return {
    profile_id: String(row.profile_id ?? ''),
    followers_count: toSafeNonNegativeInt(row.followers_count),
    following_count: toSafeNonNegativeInt(row.following_count),
    is_following: Boolean(row.is_following),
  };
}

export function createEmptyFollowSummary(profileId: string): FollowSummary {
  return {
    profile_id: profileId,
    followers_count: 0,
    following_count: 0,
    is_following: false,
  };
}

/**
 * Applies an optimistic follow/unfollow transition idempotently.
 * If already in the requested state, returns the current summary unchanged
 * to prevent double-increment or double-decrement.
 */
export function applyOptimisticFollowToggle(
  current: FollowSummary,
  nextFollowing: boolean
): FollowSummary {
  if (current.is_following === nextFollowing) {
    return current;
  }
  return {
    ...current,
    is_following: nextFollowing,
    followers_count: Math.max(
      0,
      current.followers_count + (nextFollowing ? 1 : -1)
    ),
  };
}

export interface FollowPermissionCheck {
  allowed: boolean;
  reason: 'guest' | 'self' | 'invalid' | null;
}

/**
 * Client-side preflight guard before calling follow/unfollow mutations.
 * Final enforcement always lives in PostgreSQL PK, CHECK, and RLS.
 */
export function canToggleFollow(
  viewerId: string | null | undefined,
  targetId: string | null | undefined
): FollowPermissionCheck {
  if (!viewerId || !viewerId.trim()) {
    return { allowed: false, reason: 'guest' };
  }
  if (!isValidUuid(viewerId) || !isValidUuid(targetId)) {
    return { allowed: false, reason: 'invalid' };
  }
  if (viewerId.trim().toLowerCase() === targetId.trim().toLowerCase()) {
    return { allowed: false, reason: 'self' };
  }
  return { allowed: true, reason: null };
}

export interface PerTargetLock {
  acquire: (targetId: string) => boolean;
  release: (targetId: string) => void;
  isLocked: (targetId: string) => boolean;
  clear: () => void;
}

/**
 * Per-target in-flight lock preventing rapid double-clicks and overlapping
 * follow/unfollow requests on the same creator while allowing independent
 * creators to be toggled concurrently.
 */
export function createPerTargetLock(): PerTargetLock {
  const active = new Set<string>();
  return {
    acquire: (targetId: string) => {
      if (active.has(targetId)) {
        return false;
      }
      active.add(targetId);
      return true;
    },
    release: (targetId: string) => {
      active.delete(targetId);
    },
    isLocked: (targetId: string) => active.has(targetId),
    clear: () => {
      active.clear();
    },
  };
}
