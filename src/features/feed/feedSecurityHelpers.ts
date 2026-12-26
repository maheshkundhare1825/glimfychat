import type { CompositeCursor } from '@/types/database';

export interface CursorRow {
  id: string;
  created_at: string;
}

export interface PaginationLimits {
  pageSize: number;
  requestLimit: number;
}

export interface SlicedPage<T extends CursorRow> {
  items: T[];
  hasMore: boolean;
  nextCursor: CompositeCursor | null;
}

/**
 * Computes safe page size and limit + 1 lookahead request size while staying
 * strictly inside the server RPC's upper clamp (maxRpcLimit).
 */
export function computePaginationLimits(
  requestedLimit: number,
  maxRpcLimit: number
): PaginationLimits {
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
 * Slices limit + 1 RPC rows down to pageSize, sets exact hasMore, and anchors
 * nextCursor strictly on the last returned page item (never the lookahead row)
 * so subsequent pages neither skip nor duplicate records.
 */
export function slicePaginatedRows<T extends CursorRow>(
  rows: T[],
  pageSize: number
): SlicedPage<T> {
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
 * Verifies that a PostgREST `.delete().select('id')` affected at least one row.
 */
export function hasDeletedRow(
  deletedRows: ReadonlyArray<{ id: string }> | null | undefined
): boolean {
  return Array.isArray(deletedRows) && deletedRows.length > 0;
}
