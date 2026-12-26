import { supabase } from '@/lib/supabase';
import type { Locale } from '@/i18n/translations';
import {
  POST_CATEGORIES,
  type CompositeCursor,
  type FeedPost,
  type PostCategory,
  type PostCommentItem,
} from '@/types/database';
import {
  computePaginationLimits,
  hasDeletedRow,
  slicePaginatedRows,
} from './feedSecurityHelpers';

export const FEED_PAGE_SIZE = 15;
export const COMMENTS_PAGE_SIZE = 20;
export const MAX_FEED_RPC_LIMIT = 30;
export const MAX_COMMENTS_RPC_LIMIT = 50;
export const MAX_POST_LENGTH = 1000;
export const MAX_COMMENT_LENGTH = 500;

export type FeedErrorCode =
  | 'not_configured'
  | 'invalid_cursor'
  | 'invalid_author'
  | 'rate_limited_post'
  | 'rate_limited_comment'
  | 'validation_error'
  | 'not_found'
  | 'unknown_error';

function toLocale(value: string): Locale {
  if (value === 'hi' || value === 'mr') return value;
  return 'en';
}

function toCategory(value: string): PostCategory {
  if ((POST_CATEGORIES as readonly string[]).includes(value)) {
    return value as PostCategory;
  }
  return 'general';
}

function mapSupabaseError(error: { code?: string; message?: string } | null): FeedErrorCode {
  if (!error) return 'unknown_error';
  const msg = (error.message ?? '').toUpperCase();
  if (msg.includes('INVALID_CURSOR') || error.code === '22023') {
    return 'invalid_cursor';
  }
  if (msg.includes('INVALID_AUTHOR') || error.code === '42501') {
    return 'invalid_author';
  }
  if (msg.includes('RATE_LIMITED_POST')) {
    return 'rate_limited_post';
  }
  if (msg.includes('RATE_LIMITED_COMMENT')) {
    return 'rate_limited_comment';
  }
  if (error.code === '23514') {
    return 'validation_error';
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

export interface FetchFeedParams {
  locale?: Locale | null;
  category?: PostCategory | null;
  authorId?: string | null;
  cursor?: CompositeCursor | null;
  limit?: number;
}

export interface FetchFeedResult {
  posts: FeedPost[];
  nextCursor: CompositeCursor | null;
  hasMore: boolean;
  errorCode: FeedErrorCode | null;
}

export async function fetchCommunityFeed({
  locale = null,
  category = null,
  authorId = null,
  cursor = null,
  limit = FEED_PAGE_SIZE,
}: FetchFeedParams = {}): Promise<FetchFeedResult> {
  if (!supabase) {
    return { posts: [], nextCursor: null, hasMore: false, errorCode: 'not_configured' };
  }

  const parsedCursor = normalizeCursor(cursor);
  if (!parsedCursor.valid) {
    return { posts: [], nextCursor: null, hasMore: false, errorCode: 'invalid_cursor' };
  }

  const { pageSize, requestLimit } = computePaginationLimits(limit, MAX_FEED_RPC_LIMIT);

  const { data, error } = await supabase.rpc('get_community_feed', {
    p_locale: locale,
    p_category: category,
    p_author_id: authorId,
    p_cursor_created_at: parsedCursor.createdAt,
    p_cursor_id: parsedCursor.id,
    p_limit: requestLimit,
  });

  if (error) {
    return {
      posts: [],
      nextCursor: null,
      hasMore: false,
      errorCode: mapSupabaseError(error),
    };
  }

  const rows = (data ?? []).map((row): FeedPost => ({
    id: row.id,
    author_id: row.author_id,
    author_username: row.author_username,
    author_display_name: row.author_display_name,
    author_avatar_url: row.author_avatar_url,
    content: row.content,
    locale: toLocale(row.locale),
    category: toCategory(row.category),
    likes_count: Number(row.likes_count ?? 0),
    comments_count: Number(row.comments_count ?? 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
    liked_by_me: Boolean(row.liked_by_me),
  }));

  const page = slicePaginatedRows(rows, pageSize);

  return {
    posts: page.items,
    nextCursor: page.nextCursor,
    hasMore: page.hasMore,
    errorCode: null,
  };
}

export interface CreatePostParams {
  authorId: string;
  content: string;
  locale: Locale;
  category: PostCategory;
}

export interface CreatePostResult {
  postId: string | null;
  errorCode: FeedErrorCode | null;
}

export async function createPost({
  authorId,
  content,
  locale,
  category,
}: CreatePostParams): Promise<CreatePostResult> {
  if (!supabase) {
    return { postId: null, errorCode: 'not_configured' };
  }

  const trimmed = content.trim();
  if (trimmed.length < 1 || trimmed.length > MAX_POST_LENGTH) {
    return { postId: null, errorCode: 'validation_error' };
  }

  const { data, error } = await supabase
    .from('posts')
    .insert({
      author_id: authorId,
      content: trimmed,
      locale,
      category,
    })
    .select('id')
    .single();

  if (error || !data) {
    return { postId: null, errorCode: mapSupabaseError(error) };
  }

  return { postId: data.id, errorCode: null };
}

export async function deleteOwnPost(
  postId: string,
  authorId: string
): Promise<{ errorCode: FeedErrorCode | null }> {
  if (!supabase) {
    return { errorCode: 'not_configured' };
  }

  const { data, error } = await supabase
    .from('posts')
    .delete()
    .eq('id', postId)
    .eq('author_id', authorId)
    .select('id');

  if (error) {
    return { errorCode: mapSupabaseError(error) };
  }

  if (!hasDeletedRow(data)) {
    return { errorCode: 'not_found' };
  }

  return { errorCode: null };
}

export async function likePost(
  postId: string,
  userId: string
): Promise<{ errorCode: FeedErrorCode | null; alreadyLiked?: boolean }> {
  if (!supabase) {
    return { errorCode: 'not_configured' };
  }

  const { error } = await supabase.from('post_likes').insert({
    post_id: postId,
    user_id: userId,
  });

  if (error) {
    if (error.code === '23505') {
      return { errorCode: null, alreadyLiked: true };
    }
    return { errorCode: mapSupabaseError(error) };
  }

  return { errorCode: null };
}

export async function unlikePost(
  postId: string,
  userId: string
): Promise<{ errorCode: FeedErrorCode | null }> {
  if (!supabase) {
    return { errorCode: 'not_configured' };
  }

  const { error } = await supabase
    .from('post_likes')
    .delete()
    .eq('post_id', postId)
    .eq('user_id', userId);

  if (error) {
    return { errorCode: mapSupabaseError(error) };
  }

  return { errorCode: null };
}

export interface FetchCommentsParams {
  postId: string;
  cursor?: CompositeCursor | null;
  limit?: number;
}

export interface FetchCommentsResult {
  comments: PostCommentItem[];
  nextCursor: CompositeCursor | null;
  hasMore: boolean;
  errorCode: FeedErrorCode | null;
}

export async function fetchPostComments({
  postId,
  cursor = null,
  limit = COMMENTS_PAGE_SIZE,
}: FetchCommentsParams): Promise<FetchCommentsResult> {
  if (!supabase) {
    return { comments: [], nextCursor: null, hasMore: false, errorCode: 'not_configured' };
  }

  const parsedCursor = normalizeCursor(cursor);
  if (!parsedCursor.valid) {
    return { comments: [], nextCursor: null, hasMore: false, errorCode: 'invalid_cursor' };
  }

  const { pageSize, requestLimit } = computePaginationLimits(
    limit,
    MAX_COMMENTS_RPC_LIMIT
  );

  const { data, error } = await supabase.rpc('get_post_comments', {
    p_post_id: postId,
    p_cursor_created_at: parsedCursor.createdAt,
    p_cursor_id: parsedCursor.id,
    p_limit: requestLimit,
  });

  if (error) {
    return {
      comments: [],
      nextCursor: null,
      hasMore: false,
      errorCode: mapSupabaseError(error),
    };
  }

  const rows: PostCommentItem[] = (data ?? []).map((row) => ({
    id: row.id,
    post_id: row.post_id,
    author_id: row.author_id,
    author_username: row.author_username,
    author_display_name: row.author_display_name,
    author_avatar_url: row.author_avatar_url,
    content: row.content,
    created_at: row.created_at,
  }));

  const page = slicePaginatedRows(rows, pageSize);

  return {
    comments: page.items,
    nextCursor: page.nextCursor,
    hasMore: page.hasMore,
    errorCode: null,
  };
}

export interface AddCommentParams {
  postId: string;
  authorId: string;
  content: string;
}

export interface AddCommentResult {
  commentId: string | null;
  createdAt: string | null;
  errorCode: FeedErrorCode | null;
}

export async function addComment({
  postId,
  authorId,
  content,
}: AddCommentParams): Promise<AddCommentResult> {
  if (!supabase) {
    return { commentId: null, createdAt: null, errorCode: 'not_configured' };
  }

  const trimmed = content.trim();
  if (trimmed.length < 1 || trimmed.length > MAX_COMMENT_LENGTH) {
    return { commentId: null, createdAt: null, errorCode: 'validation_error' };
  }

  const { data, error } = await supabase
    .from('post_comments')
    .insert({
      post_id: postId,
      author_id: authorId,
      content: trimmed,
    })
    .select('id, created_at')
    .single();

  if (error || !data) {
    return { commentId: null, createdAt: null, errorCode: mapSupabaseError(error) };
  }

  return {
    commentId: data.id,
    createdAt: data.created_at,
    errorCode: null,
  };
}

export async function deleteOwnComment(
  commentId: string,
  authorId: string
): Promise<{ errorCode: FeedErrorCode | null }> {
  if (!supabase) {
    return { errorCode: 'not_configured' };
  }

  const { data, error } = await supabase
    .from('post_comments')
    .delete()
    .eq('id', commentId)
    .eq('author_id', authorId)
    .select('id');

  if (error) {
    return { errorCode: mapSupabaseError(error) };
  }

  if (!hasDeletedRow(data)) {
    return { errorCode: 'not_found' };
  }

  return { errorCode: null };
}
