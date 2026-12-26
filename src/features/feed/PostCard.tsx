import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Info, MessageCircle, Trash2 } from 'lucide-react';
import { Button, getButtonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/features/auth/AuthContext';
import { useI18n } from '@/i18n/I18nContext';
import { LOCALE_LABELS } from '@/i18n/translations';
import type { FeedPost } from '@/types/database';
import { CommentsSection } from './CommentsSection';
import { deleteOwnPost, likePost, unlikePost } from './postService';

interface PostCardProps {
  post: FeedPost;
  onPostUpdated: (updated: FeedPost) => void;
  onPostDeleted: (postId: string) => void;
  onSelectAuthor?: (authorId: string, authorLabel: string) => void;
}

function formatRelativeTime(isoDate: string, justNowLabel: string): string {
  const createdMs = Date.parse(isoDate);
  if (Number.isNaN(createdMs)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - createdMs) / 1000));
  if (diffSec < 45) return justNowLabel;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  return new Date(createdMs).toLocaleDateString();
}

export function PostCard({
  post,
  onPostUpdated,
  onPostDeleted,
  onSelectAuthor,
}: PostCardProps) {
  const { t } = useI18n();
  const { user } = useAuth();

  const [isTogglingLike, setIsTogglingLike] = useState(false);
  const [showGuestPrompt, setShowGuestPrompt] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState('');

  const isOwnPost = user?.id === post.author_id;
  const avatarInitial = (post.author_display_name || post.author_username || 'G')
    .slice(0, 1)
    .toUpperCase();

  const handleToggleLike = async () => {
    if (!user) {
      setShowGuestPrompt(true);
      return;
    }
    if (isTogglingLike) return;

    setActionError('');
    setIsTogglingLike(true);

    const prevLiked = post.liked_by_me;
    const prevCount = post.likes_count;
    const nextLiked = !prevLiked;
    const optimisticCount = Math.max(0, prevCount + (nextLiked ? 1 : -1));

    onPostUpdated({
      ...post,
      liked_by_me: nextLiked,
      likes_count: optimisticCount,
    });

    try {
      const result = nextLiked
        ? await likePost(post.id, user.id)
        : await unlikePost(post.id, user.id);

      if (result.errorCode) {
        onPostUpdated({
          ...post,
          liked_by_me: prevLiked,
          likes_count: prevCount,
        });
        setActionError(
          result.errorCode === 'invalid_author'
            ? t.feed.invalidAuthorError
            : t.feed.loadError
        );
      } else if (nextLiked && 'alreadyLiked' in result && result.alreadyLiked) {
        onPostUpdated({
          ...post,
          liked_by_me: true,
          likes_count: prevCount,
        });
      }
    } finally {
      setIsTogglingLike(false);
    }
  };

  const handleDeletePost = async () => {
    if (!user || !isOwnPost || isDeleting) return;
    setIsDeleting(true);
    setActionError('');
    try {
      const result = await deleteOwnPost(post.id, user.id);
      if (result.errorCode) {
        setActionError(t.feed.deleteError);
        setConfirmingDelete(false);
        return;
      }
      onPostDeleted(post.id);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCommentCountDelta = (delta: number) => {
    onPostUpdated({
      ...post,
      comments_count: Math.max(0, post.comments_count + delta),
    });
  };

  return (
    <Card className="space-y-3">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {post.author_avatar_url ? (
            <img
              src={post.author_avatar_url}
              alt={post.author_display_name}
              className="h-10 w-10 shrink-0 rounded-2xl object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-400 text-sm font-extrabold text-white">
              {avatarInitial}
            </div>
          )}

          <div className="min-w-0">
            <button
              type="button"
              onClick={() =>
                onSelectAuthor?.(post.author_id, `@${post.author_username}`)
              }
              className="block max-w-full truncate text-left text-sm font-bold text-white hover:text-brand-400"
            >
              {post.author_display_name}
            </button>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
              <button
                type="button"
                onClick={() =>
                  onSelectAuthor?.(post.author_id, `@${post.author_username}`)
                }
                className="truncate font-medium text-brand-400 hover:underline"
              >
                @{post.author_username}
              </button>
              <span aria-hidden="true">·</span>
              <span>{formatRelativeTime(post.created_at, t.feed.justNow)}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-full border border-white/10 bg-navy-950/70 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
            {t.feed.categories[post.category]}
          </span>
          <span className="rounded-full border border-brand-500/30 bg-brand-600/15 px-2 py-0.5 text-[10px] font-semibold text-brand-300">
            {LOCALE_LABELS[post.locale]}
          </span>
        </div>
      </div>

      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-100">
        {post.content}
      </p>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 p-2.5 text-xs text-rose-100"
        >
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {showGuestPrompt && !user && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-brand-500/30 bg-brand-600/10 px-3 py-2.5 text-xs text-slate-200">
          <span>{t.feed.guestActionPrompt}</span>
          <Link
            to="/login"
            className={getButtonClasses({ variant: 'primary' }) + ' shrink-0 px-3 py-1.5 text-xs'}
          >
            {t.common.signIn}
          </Link>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isTogglingLike}
            onClick={() => void handleToggleLike()}
            aria-pressed={post.liked_by_me}
            aria-label={post.liked_by_me ? t.feed.liked : t.feed.like}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold transition disabled:opacity-60 ${
              post.liked_by_me
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                : 'border-white/10 bg-navy-950/60 text-slate-300 hover:border-white/25 hover:text-white'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${post.liked_by_me ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>{post.likes_count}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((prev) => !prev)}
            aria-expanded={showComments}
            aria-label={t.feed.comments}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold transition ${
              showComments
                ? 'border-brand-400/50 bg-brand-600/20 text-white'
                : 'border-white/10 bg-navy-950/60 text-slate-300 hover:border-white/25 hover:text-white'
            }`}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>{post.comments_count}</span>
          </button>
        </div>

        {isOwnPost &&
          (confirmingDelete ? (
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="secondary"
                disabled={isDeleting}
                onClick={() => setConfirmingDelete(false)}
                className="min-h-[36px] px-2.5 py-1 text-xs"
              >
                {t.common.cancel}
              </Button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void handleDeletePost()}
                className="inline-flex min-h-[36px] items-center rounded-2xl border border-rose-500/40 bg-rose-600/80 px-3 text-xs font-semibold text-white transition hover:bg-rose-600 disabled:opacity-50"
              >
                {isDeleting ? t.feed.deleting : t.feed.confirmDelete}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              aria-label={t.feed.deletePost}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-2xl border border-white/10 bg-navy-950/60 text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          ))}
      </div>

      {showComments && (
        <CommentsSection
          postId={post.id}
          onCommentCountDelta={handleCommentCountDelta}
          onSelectAuthor={onSelectAuthor}
        />
      )}
    </Card>
  );
}
