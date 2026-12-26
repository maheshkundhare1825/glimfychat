import { supabase } from '@/lib/supabase';
import type { CompositeCursor, PublicCreator } from '@/types/database';
import {
  EXPLORE_PAGE_SIZE,
  MAX_EXPLORE_RPC_LIMIT,
  computeExplorePaginationLimits,
  normalizePublicUsername,
  normalizeSearchQuery,
  sliceExploreRows,
  toPublicCreator,
} from './exploreHelpers';

export type ExploreErrorCode =
  | 'not_configured'
  | 'invalid_query'
  | 'invalid_cursor'
  | 'not_found'
  | 'unknown_error';

function mapExploreError(error: { code?: string; message?: string } | null): ExploreErrorCode {
  if (!error) return 'unknown_error';
  const msg = (error.message ?? '').toUpperCase();
  if (msg.includes('INVALID_QUERY')) {
    return 'invalid_query';
  }
  if (msg.includes('INVALID_CURSOR') || error.code === '22023') {
    return 'invalid_cursor';
  }
  return 'unknown_error';
}

function normalizeCursor(cursor?: CompositeCursor | null): {
  createdAt: string | null;
  id: string | null;
  valid: boolean;
} {
  if (!cursor) {
    return { createdAt: null, id: null, valid: true };
  }
  const hasCreatedAt = Boolean(cursor.createdAt && cursor.createdAt.trim());
  const hasId = Boolean(cursor.id && cursor.id.trim());
  if (hasCreatedAt !== hasId) {
    return { createdAt: null, id: null, valid: false };
  }
  return {
    createdAt: hasCreatedAt ? cursor.createdAt : null,
    id: hasId ? cursor.id : null,
    valid: true,
  };
}

export interface SearchCreatorsParams {
  query?: string | null;
  cursor?: CompositeCursor | null;
  limit?: number;
}

export interface SearchCreatorsResult {
  creators: PublicCreator[];
  nextCursor: CompositeCursor | null;
  hasMore: boolean;
  errorCode: ExploreErrorCode | null;
}

export async function searchCreators({
  query = null,
  cursor = null,
  limit = EXPLORE_PAGE_SIZE,
}: SearchCreatorsParams = {}): Promise<SearchCreatorsResult> {
  if (!supabase) {
    return {
      creators: [],
      nextCursor: null,
      hasMore: false,
      errorCode: 'not_configured',
    };
  }

  const normalizedQuery = normalizeSearchQuery(query);
  if (normalizedQuery.errorCode === 'query_too_long') {
    return {
      creators: [],
      nextCursor: null,
      hasMore: false,
      errorCode: 'invalid_query',
    };
  }

  const parsedCursor = normalizeCursor(cursor);
  if (!parsedCursor.valid) {
    return {
      creators: [],
      nextCursor: null,
      hasMore: false,
      errorCode: 'invalid_cursor',
    };
  }

  const { pageSize, requestLimit } = computeExplorePaginationLimits(
    limit,
    MAX_EXPLORE_RPC_LIMIT
  );

  const { data, error } = await supabase.rpc('search_creators', {
    p_query: normalizedQuery.value,
    p_cursor_created_at: parsedCursor.createdAt,
    p_cursor_id: parsedCursor.id,
    p_limit: requestLimit,
  });

  if (error) {
    return {
      creators: [],
      nextCursor: null,
      hasMore: false,
      errorCode: mapExploreError(error),
    };
  }

  const rows = (data ?? []).map((row) =>
    toPublicCreator(row as unknown as Record<string, unknown>)
  );

  const page = sliceExploreRows(rows, pageSize);

  return {
    creators: page.items,
    nextCursor: page.nextCursor,
    hasMore: page.hasMore,
    errorCode: null,
  };
}

export interface FetchPublicProfileResult {
  creator: PublicCreator | null;
  errorCode: ExploreErrorCode | null;
}

export async function fetchPublicProfile(
  rawUsername: string
): Promise<FetchPublicProfileResult> {
  if (!supabase) {
    return { creator: null, errorCode: 'not_configured' };
  }

  const normalized = normalizePublicUsername(rawUsername);
  if (!normalized) {
    return { creator: null, errorCode: 'not_found' };
  }

  const { data, error } = await supabase.rpc('get_public_profile', {
    p_username: normalized,
  });

  if (error) {
    return { creator: null, errorCode: mapExploreError(error) };
  }

  const first = Array.isArray(data) && data.length > 0 ? data[0] : null;
  if (!first) {
    return { creator: null, errorCode: 'not_found' };
  }

  return {
    creator: toPublicCreator(first as unknown as Record<string, unknown>),
    errorCode: null,
  };
}
