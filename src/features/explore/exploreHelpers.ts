import type { CompositeCursor, PublicCreator } from '@/types/database';

export const EXPLORE_PAGE_SIZE = 15;
export const MAX_EXPLORE_RPC_LIMIT = 30;
export const MAX_SEARCH_QUERY_LENGTH = 50;
export const SEARCH_DEBOUNCE_MS = 350;

export const PUBLIC_CREATOR_FIELDS = [
  'id',
  'username',
  'display_name',
  'avatar_url',
  'bio',
  'posts_count',
  'created_at',
] as const;

export const FORBIDDEN_PRIVATE_FIELDS = [
  'email',
  'preferred_locale',
  'updated_at',
  'last_post_at',
  'last_comment_at',
  'user_rate_limits',
] as const;

export interface NormalizedSearchQuery {
  value: string | null;
  errorCode: 'query_too_long' | null;
}

export interface ExploreCursorRow {
  id: string;
  created_at: string;
}

export interface ExplorePaginationLimits {
  pageSize: number;
  requestLimit: number;
}

export interface SlicedExplorePage<T extends ExploreCursorRow> {
  items: T[];
  hasMore: boolean;
  nextCursor: CompositeCursor | null;
}

export interface RequestSequenceGuard {
  /** Advances the sequence and returns the newly active request token. */
  next: () => number;
  /** Invalidates all currently in-flight requests without returning a token. */
  invalidate: () => void;
  /** Returns the currently active sequence number. */
  current: () => number;
  /** Returns true only if the given token matches the latest active sequence. */
  isCurrent: (token: number) => boolean;
}

/**
 * Monotonic request sequence guard used to discard stale async responses
 * across concurrent searches, Load More pagination, and route transitions.
 */
export function createRequestSequenceGuard(): RequestSequenceGuard {
  let seq = 0;
  return {
    next: () => {
      seq += 1;
      return seq;
    },
    invalidate: () => {
      seq += 1;
    },
    current: () => seq,
    isCurrent: (token: number) => token === seq,
  };
}

const USERNAME_PATTERN = /^[a-z0-9_]{3,24}$/;

/**
 * Normalizes a creator search input: trims whitespace, strips leading '@',
 * and enforces the 50-character maximum matching public.search_creators.
 */
export function normalizeSearchQuery(raw: string | null | undefined): NormalizedSearchQuery {
  const trimmed = (raw ?? '').trim().replace(/^@+/, '');
  if (trimmed.length === 0) {
    return { value: null, errorCode: null };
  }
  if (trimmed.length > MAX_SEARCH_QUERY_LENGTH) {
    return { value: null, errorCode: 'query_too_long' };
  }
  return { value: trimmed, errorCode: null };
}

/**
 * Escapes PostgreSQL LIKE wildcards ('\', '%', '_') in exact order so user
 * input is matched strictly as literal text.
 */
export function escapeLikeWildcards(input: string): string {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
}

/**
 * Validates and normalizes a public profile username route parameter.
 */
export function normalizePublicUsername(raw: string | null | undefined): string | null {
  const cleaned = (raw ?? '').trim().replace(/^@+/, '').toLowerCase();
  if (!USERNAME_PATTERN.test(cleaned)) {
    return null;
  }
  return cleaned;
}

/**
 * Computes safe pageSize and limit + 1 lookahead requestLimit strictly inside
 * the server RPC upper clamp (maxRpcLimit = 30).
 */
export function computeExplorePaginationLimits(
  requestedLimit: number,
  maxRpcLimit: number = MAX_EXPLORE_RPC_LIMIT
): ExplorePaginationLimits {
  const maxPageSize = Math.max(1, maxRpcLimit - 1);
  const normalized = Number.isFinite(requestedLimit)
    ? Math.floor(requestedLimit)
    : 1;
  const pageSize = Math.min(Math.max(normalized, 1), maxPageSize);
  return {
    pageSize,
    requestLimit: pageSize + 1,
  };
}

/**
 * Slices limit + 1 rows down to pageSize, sets exact hasMore, and anchors
 * nextCursor strictly on the last returned item (never the lookahead row).
 */
export function sliceExploreRows<T extends ExploreCursorRow>(
  rows: T[],
  pageSize: number
): SlicedExplorePage<T> {
  const hasMore = rows.length > pageSize;
  const items = hasMore ? rows.slice(0, pageSize) : rows;
  const last = items.length > 0 ? items[items.length - 1] : null;

  return {
    items,
    hasMore,
    nextCursor: last ? { createdAt: last.created_at, id: last.id } : null,
  };
}

/**
 * Appends incoming creator pages while guaranteeing zero duplicate IDs.
 */
export function mergeUniqueCreators<T extends { id: string }>(
  existing: readonly T[],
  incoming: readonly T[]
): T[] {
  const seen = new Set(existing.map((item) => item.id));
  const merged = [...existing];
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}

/**
 * Strict allowlist projection returning ONLY the 7 public creator fields.
 * Actively drops any unexpected or private attributes.
 */
export function toPublicCreator(row: Record<string, unknown>): PublicCreator {
  const rawAvatar = typeof row.avatar_url === 'string' && row.avatar_url.startsWith('https://')
    ? row.avatar_url
    : null;
  const rawPostsCount = Number(row.posts_count ?? 0);

  return {
    id: String(row.id ?? ''),
    username: String(row.username ?? ''),
    display_name: String(row.display_name ?? ''),
    avatar_url: rawAvatar,
    bio: typeof row.bio === 'string' ? row.bio : '',
    posts_count: Number.isFinite(rawPostsCount) && rawPostsCount >= 0
      ? Math.floor(rawPostsCount)
      : 0,
    created_at: String(row.created_at ?? ''),
  };
}
