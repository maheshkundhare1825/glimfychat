import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PenSquare, RefreshCw, Sparkles, Users, X } from 'lucide-react';
import { Button, getButtonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { StageBadge } from '@/components/ui/StageBadge';
import { useAuth } from '@/features/auth/AuthContext';
import { FeedFilterBar } from '@/features/feed/FeedFilterBar';
import { PostCard } from '@/features/feed/PostCard';
import {
  FEED_PAGE_SIZE,
  fetchCommunityFeed,
  type FeedErrorCode,
} from '@/features/feed/postService';
import { useI18n } from '@/i18n/I18nContext';
import type { Locale } from '@/i18n/translations';
import { appEnv } from '@/lib/env';
import type { CompositeCursor, FeedPost, PostCategory } from '@/types/database';

export function HomePage() {
  const { t } = useI18n();
  const { user } = useAuth();

  const [selectedLocale, setSelectedLocale] = useState<Locale | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<PostCategory | null>(null);
  const [authorFilter, setAuthorFilter] = useState<{ id: string; label: string } | null>(
    null
  );

  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [cursor, setCursor] = useState<CompositeCursor | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');

  const requestSeqRef = useRef(0);

  const mapErrorText = useCallback(
    (code: FeedErrorCode | null): string => {
      switch (code) {
        case 'not_configured':
          return t.feed.supabaseMissingFeed;
        case 'invalid_cursor':
          return t.feed.invalidCursorError;
        case 'invalid_author':
          return t.feed.invalidAuthorError;
        default:
          return t.feed.loadError;
      }
    },
    [t]
  );

  const loadFeed = useCallback(async () => {
    const requestId = ++requestSeqRef.current;

    if (!appEnv.isSupabaseConfigured) {
      setPosts([]);
      setCursor(null);
      setHasMore(false);
      setErrorMessage(t.feed.supabaseMissingFeed);
      setLoadMoreError('');
      setIsLoading(false);
      setIsLoadingMore(false);
      return;
    }

    setIsLoading(true);
    setIsLoadingMore(false);
    setErrorMessage('');
    setLoadMoreError('');

    const result = await fetchCommunityFeed({
      locale: selectedLocale,
      category: selectedCategory,
      authorId: authorFilter?.id ?? null,
      limit: FEED_PAGE_SIZE,
    });

    if (requestId !== requestSeqRef.current) return;

    if (result.errorCode) {
      setErrorMessage(mapErrorText(result.errorCode));
      setPosts([]);
      setCursor(null);
      setHasMore(false);
    } else {
      setPosts(result.posts);
      setCursor(result.nextCursor);
      setHasMore(result.hasMore);
    }
    setIsLoading(false);
  }, [selectedLocale, selectedCategory, authorFilter, mapErrorText, t]);

  useEffect(() => {
    void loadFeed();
    return () => {
      requestSeqRef.current += 1;
    };
  }, [loadFeed, user?.id]);

  const handleLoadMore = async () => {
    if (!hasMore || !cursor || isLoadingMore) return;
    const requestId = requestSeqRef.current;
    setIsLoadingMore(true);
    setLoadMoreError('');

    const result = await fetchCommunityFeed({
      locale: selectedLocale,
      category: selectedCategory,
      authorId: authorFilter?.id ?? null,
      cursor,
      limit: FEED_PAGE_SIZE,
    });

    if (requestId !== requestSeqRef.current) return;

    if (result.errorCode) {
      setLoadMoreError(mapErrorText(result.errorCode));
    } else {
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const next = result.posts.filter((p) => !seen.has(p.id));
        return [...prev, ...next];
      });
      setCursor(result.nextCursor);
      setHasMore(result.hasMore);
    }
    setIsLoadingMore(false);
  };

  const handlePostUpdated = (updated: FeedPost) => {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handlePostDeleted = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  return (
    <div className="space-y-4">
      <Card className="bg-gradient-to-br from-navy-800 via-navy-900 to-brand-700/25">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <StageBadge label={t.feed.liveBadge} tone="emerald" />
            <h1 className="pt-1 text-xl font-extrabold tracking-tight text-white">
              {t.home.title}
            </h1>
            <p className="text-xs leading-relaxed text-slate-300">
              {t.home.subtitle}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-600/25 text-brand-400">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          {user ? (
            <Link
              to="/create"
              className={getButtonClasses({ variant: 'primary' }) + ' flex-1 text-xs'}
            >
              <PenSquare className="h-4 w-4" aria-hidden="true" />
              <span>{t.feed.newPostCta}</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className={getButtonClasses({ variant: 'primary' }) + ' flex-1 text-xs'}
            >
              <span>{t.feed.loginToInteract}</span>
            </Link>
          )}

          <Button
            type="button"
            variant="secondary"
            disabled={isLoading}
            onClick={() => void loadFeed()}
            aria-label={t.feed.refresh}
            className="shrink-0 px-3.5 text-xs"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{t.feed.refresh}</span>
          </Button>
        </div>
      </Card>

      <FeedFilterBar
        selectedLocale={selectedLocale}
        selectedCategory={selectedCategory}
        onLocaleChange={setSelectedLocale}
        onCategoryChange={setSelectedCategory}
      />

      {authorFilter && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-brand-500/30 bg-brand-600/15 px-3.5 py-2 text-xs text-white">
          <span>
            {t.feed.filteringByAuthor}{' '}
            <strong className="text-brand-300">{authorFilter.label}</strong>
          </span>
          <button
            type="button"
            onClick={() => setAuthorFilter(null)}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-xl border border-white/15 bg-navy-950/60 px-2.5 text-xs font-semibold text-slate-200 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.feed.clearAuthorFilter}</span>
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="py-10">
          <LoadingState label={t.feed.loadingFeed} />
        </div>
      ) : errorMessage && posts.length === 0 ? (
        <Card className="space-y-3 text-center">
          <p className="text-xs text-rose-200">{errorMessage}</p>
          <Button type="button" variant="primary" onClick={() => void loadFeed()}>
            {t.common.retry}
          </Button>
        </Card>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
          title={t.home.emptyTitle}
          description={t.home.emptyBody}
        />
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onPostUpdated={handlePostUpdated}
              onPostDeleted={handlePostDeleted}
              onSelectAuthor={(id, label) => setAuthorFilter({ id, label })}
            />
          ))}

          {loadMoreError && (
            <Card className="border-rose-500/35 bg-rose-500/10">
              <div
                role="alert"
                className="flex items-center justify-between gap-2 text-xs text-rose-100"
              >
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
            </Card>
          )}

          {hasMore && (
            <Button
              type="button"
              variant="secondary"
              fullWidth
              disabled={isLoadingMore}
              onClick={() => void handleLoadMore()}
            >
              {isLoadingMore ? t.feed.loadingMore : t.feed.loadMore}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
