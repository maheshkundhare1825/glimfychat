import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Info, Send, Trash2 } from 'lucide-react';
import { Button, getButtonClasses } from '@/components/ui/Button';
import { LoadingState } from '@/components/ui/LoadingState';
import { useAuth } from '@/features/auth/AuthContext';
import { useI18n } from '@/i18n/I18nContext';
import type { CompositeCursor, PostCommentItem } from '@/types/database';
import {
  COMMENTS_PAGE_SIZE,
  MAX_COMMENT_LENGTH,
  addComment,
  deleteOwnComment,
  fetchPostComments,
  type FeedErrorCode,
} from './postService';

interface CommentsSectionProps {
  postId: string;
  onCommentCountDelta: (delta: number) => void;
  onSelectAuthor?: (authorId: string, authorLabel: string) => void;
}

function mergeCommentsAscending(
  existing: PostCommentItem[],
  incoming: PostCommentItem[]
): PostCommentItem[] {
  const byId = new Map<string, PostCommentItem>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  for (const item of incoming) {
    byId.set(item.id, item);
  }
  return Array.from(byId.values()).sort((a, b) => {
    const timeDiff = Date.parse(a.created_at) - Date.parse(b.created_at);
    if (!Number.isNaN(timeDiff) && timeDiff !== 0) return timeDiff;
    const rawDiff = a.created_at.localeCompare(b.created_at);
    if (rawDiff !== 0) return rawDiff;
    return a.id.localeCompare(b.id);
  });
}

export function CommentsSection({
  postId,
  onCommentCountDelta,
  onSelectAuthor,
}: CommentsSectionProps) {
  const { t } = useI18n();
  const { user, profile } = useAuth();

  const [comments, setComments] = useState<PostCommentItem[]>([]);
  const [cursor, setCursor] = useState<CompositeCursor | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');

  const [draft, setDraft] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const requestSeqRef = useRef(0);

  const mapErrorText = useCallback(
    (code: FeedErrorCode | null): string => {
      switch (code) {
        case 'rate_limited_comment':
          return t.feed.rateLimitedComment;
        case 'invalid_author':
          return t.feed.invalidAuthorError;
        case 'invalid_cursor':
          return t.feed.invalidCursorError;
        case 'validation_error':
          return t.feed.commentValidationError;
        case 'not_configured':
          return t.feed.supabaseMissingFeed;
        default:
          return t.feed.commentError;
      }
    },
    [t]
  );

  const loadInitial = useCallback(async () => {
    const requestId = ++requestSeqRef.current;
    setIsLoading(true);
    setIsLoadingMore(false);
    setLoadError('');
    setLoadMoreError('');

    const result = await fetchPostComments({ postId, limit: COMMENTS_PAGE_SIZE });
    if (requestId !== requestSeqRef.current) return;

    if (result.errorCode) {
      setLoadError(mapErrorText(result.errorCode));
    } else {
      setComments(mergeCommentsAscending([], result.comments));
      setCursor(result.nextCursor);
      setHasMore(result.hasMore);
    }
    setIsLoading(false);
  }, [postId, mapErrorText]);

  useEffect(() => {
    void loadInitial();
    return () => {
      requestSeqRef.current += 1;
    };
  }, [loadInitial]);

  const handleLoadMore = async () => {
    if (!hasMore || !cursor || isLoadingMore) return;
    const requestId = requestSeqRef.current;
    setIsLoadingMore(true);
    setLoadMoreError('');

    const result = await fetchPostComments({
      postId,
      cursor,
      limit: COMMENTS_PAGE_SIZE,
    });
    if (requestId !== requestSeqRef.current) return;

    if (result.errorCode) {
      setLoadMoreError(mapErrorText(result.errorCode));
    } else {
      setComments((prev) => mergeCommentsAscending(prev, result.comments));
      setCursor(result.nextCursor);
      setHasMore(result.hasMore);
    }
    setIsLoadingMore(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || isSubmitting) return;

    const clean = draft.trim();
    if (clean.length < 1 || clean.length > MAX_COMMENT_LENGTH) {
      setSubmitError(t.feed.commentValidationError);
      return;
    }

    setSubmitError('');
    setIsSubmitting(true);
    try {
      const result = await addComment({
        postId,
        authorId: user.id,
        content: clean,
      });

      if (result.errorCode || !result.commentId) {
        setSubmitError(mapErrorText(result.errorCode));
        return;
      }

      const fallbackHandle = user.email?.split('@')[0] ?? 'member';
      const createdComment: PostCommentItem = {
        id: result.commentId,
        post_id: postId,
        author_id: user.id,
        author_username: profile?.username ?? fallbackHandle,
        author_display_name: profile?.display_name ?? fallbackHandle,
        author_avatar_url: profile?.avatar_url ?? null,
        content: clean,
        created_at: result.createdAt ?? new Date().toISOString(),
      };

      setDraft('');
      setLoadError('');
      setComments((prev) => mergeCommentsAscending(prev, [createdComment]));
      // Keep pagination cursor anchored to the last server-fetched page when more pages exist
      // so "Load more comments" does not skip intermediate comments; server rows deduplicate on load.
      if (!hasMore) {
        setCursor({ createdAt: createdComment.created_at, id: createdComment.id });
      }
      onCommentCountDelta(1);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!user || deletingId) return;
    setDeletingId(commentId);
    setSubmitError('');
    try {
      const result = await deleteOwnComment(commentId, user.id);
      if (result.errorCode) {
        setSubmitError(t.feed.deleteError);
        return;
      }
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      onCommentCountDelta(-1);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mt-3 space-y-3 border-t border-white/10 pt-3">
      {isLoading ? (
        <div className="py-3">
          <LoadingState label={t.feed.loadingComments} />
        </div>
      ) : loadError && comments.length === 0 ? (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-100">
          <span>{loadError}</span>
          <Button type="button" variant="secondary" onClick={() => void loadInitial()}>
            {t.common.retry}
          </Button>
        </div>
      ) : comments.length === 0 ? (
        <p className="py-1 text-center text-xs text-slate-400">{t.feed.noCommentsYet}</p>
      ) : (
        <div className="space-y-2.5">
          {comments.map((comment) => {
            const isOwn = user?.id === comment.author_id;
            return (
              <div
                key={comment.id}
                className="rounded-2xl border border-white/10 bg-navy-950/75 px-3 py-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSelectAuthor?.(
                          comment.author_id,
                          `@${comment.author_username}`
                        )
                      }
                      className="text-left text-xs font-bold text-white hover:text-brand-400"
                    >
                      {comment.author_display_name}{' '}
                      <span className="font-normal text-brand-400">
                        @{comment.author_username}
                      </span>
                    </button>
                  </div>

                  {isOwn && (
                    <button
                      type="button"
                      disabled={deletingId === comment.id}
                      onClick={() => void handleDelete(comment.id)}
                      aria-label={t.feed.deleteComment}
                      className="inline-flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-200">
                  {comment.content}
                </p>
              </div>
            );
          })}

          {loadMoreError && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-100">
              <span>{loadMoreError}</span>
              <Button
                type="button"
                variant="secondary"
                disabled={isLoadingMore}
                onClick={() => void handleLoadMore()}
              >
                {t.common.retry}
              </Button>
            </div>
          )}

          {hasMore && (
            <Button
              type="button"
              variant="secondary"
              fullWidth
              disabled={isLoadingMore}
              onClick={() => void handleLoadMore()}
            >
              {isLoadingMore ? t.feed.loadingMore : t.feed.loadMoreComments}
            </Button>
          )}
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 p-2.5 text-xs text-rose-100"
        >
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      {user ? (
        <form onSubmit={handleSubmit} noValidate className="space-y-2">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <textarea
                rows={2}
                maxLength={MAX_COMMENT_LENGTH}
                placeholder={t.feed.commentPlaceholder}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (submitError) setSubmitError('');
                }}
                className="w-full rounded-2xl border border-white/15 bg-navy-950/90 px-3 py-2 text-xs text-white placeholder-slate-400 transition focus:border-brand-400 focus:outline-none"
              />
              <div className="mt-0.5 text-right text-[10px] text-slate-400">
                {draft.length}/{MAX_COMMENT_LENGTH}
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting || draft.trim().length === 0}
              className="mb-4 shrink-0 px-3.5"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isSubmitting ? t.feed.postingComment : t.feed.postComment}</span>
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-navy-950/70 px-3 py-2.5 text-xs text-slate-300">
          <span>{t.feed.guestActionPrompt}</span>
          <Link
            to="/login"
            className={getButtonClasses({ variant: 'secondary' }) + ' shrink-0 px-3 py-1.5 text-xs'}
          >
            {t.common.signIn}
          </Link>
        </div>
      )}
    </div>
  );
}
