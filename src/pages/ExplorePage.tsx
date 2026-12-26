import { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, RefreshCw, Search, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { StageBadge } from '@/components/ui/StageBadge';
import { appEnv } from '@/lib/env';
import { useI18n } from '@/i18n/I18nContext';
import { useAuth } from '@/features/auth/AuthContext';
import { CreatorCard } from '@/features/explore/CreatorCard';
import {
  EXPLORE_PAGE_SIZE,
  MAX_SEARCH_QUERY_LENGTH,
  SEARCH_DEBOUNCE_MS,
  createRequestSequenceGuard,
  mergeUniqueCreators,
} from '@/features/explore/exploreHelpers';
import {
  searchCreators,
  type ExploreErrorCode,
} from '@/features/explore/exploreService';
import { FollowButton } from '@/features/follow/FollowButton';
import {
  applyOptimisticFollowToggle,
  canToggleFollow,
  createEmptyFollowSummary,
  createPerTargetLock,
} from '@/features/follow/followHelpers';
import {
  fetchFollowSummaries,
  followCreator,
  unfollowCreator,
} from '@/features/follow/followService';
import type {
  CompositeCursor,
  FollowSummary,
  PublicCreator,
} from '@/types/database';

export function ExplorePage() {
  const { t } = useI18n();
  const { user } = useAuth();

  const [queryInput, setQueryInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [creators, setCreators] = useState<PublicCreator[]>([]);
  const [cursor, setCursor] = useState<CompositeCursor | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');

  const [followSummaries, setFollowSummaries] = useState<
    Record<string, FollowSummary>
  >({});
  const [pendingFollowIds, setPendingFollowIds] = useState<
    Record<string, boolean>
  >({});
  const [followError, setFollowError] = useState('');

  const searchGuardRef = useRef(createRequestSequenceGuard());
  const loadMoreGuardRef = useRef(createRequestSequenceGuard());
  const followLockRef = useRef(createPerTargetLock());

  const mapError = useCallback(
    (code: ExploreErrorCode | null): string => {
      switch (code) {
        case 'not_configured':
          return t.explore.supabaseMissing;
        case 'invalid_query':
          return t.explore.queryTooLongError;
        case 'invalid_cursor':
          return t.explore.invalidCursorError;
        default:
          return t.explore.loadError;
      }
    },
    [t]
  );

  // Invalidate any in-flight requests on unmount
  useEffect(() => {
    const searchGuard = searchGuardRef.current;
    const loadMoreGuard = loadMoreGuardRef.current;
    const followLock = followLockRef.current;
    return () => {
      searchGuard.invalidate();
      loadMoreGuard.invalidate();
      followLock.clear();
    };
  }, []);

  // 350ms debounce for creator search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(queryInput.trim());
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [queryInput]);

  const loadFollowSummaries = useCallback(
    async (profileIds: string[], expectedSearchToken: number) => {
      if (profileIds.length === 0) {
        return;
      }

      const result = await fetchFollowSummaries(profileIds);

      // Discard stale summaries if a newer search/refresh or unmount occurred.
      // Page 1 and Load More share the same active search token so they never cancel each other.
      if (!searchGuardRef.current.isCurrent(expectedSearchToken)) {
        return;
      }

      if (result.errorCode) {
        return;
      }

      setFollowSummaries((prev) => {
        const next: Record<string, FollowSummary> = { ...prev };
        for (const [id, summary] of Object.entries(result.summaries)) {
          // Never clobber an active optimistic toggle in flight for this creator
          if (followLockRef.current.isLocked(id) && prev[id]) {
            next[id] = prev[id];
          } else {
            next[id] = summary;
          }
        }
        return next;
      });
    },
    []
  );

  const loadCreators = useCallback(
    async (activeQuery: string) => {
      const searchToken = searchGuardRef.current.next();
      // Cancel any pending Load More requests immediately (searchToken invalidates prior summaries)
      loadMoreGuardRef.current.invalidate();
      setIsLoadingMore(false);

      if (!appEnv.isSupabaseConfigured) {
        setCreators([]);
        setFollowSummaries({});
        setCursor(null);
        setHasMore(false);
        setErrorMessage('');
        setLoadMoreError('');
        setFollowError('');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setErrorMessage('');
      setLoadMoreError('');
      setFollowError('');

      try {
        const result = await searchCreators({
          query: activeQuery || null,
          limit: EXPLORE_PAGE_SIZE,
        });

        if (!searchGuardRef.current.isCurrent(searchToken)) {
          return;
        }

        if (result.errorCode) {
          setErrorMessage(mapError(result.errorCode));
          setCreators([]);
          setFollowSummaries({});
          setCursor(null);
          setHasMore(false);
        } else {
          setCreators(result.creators);
          setFollowSummaries({});
          setCursor(result.nextCursor);
          setHasMore(result.hasMore);
          void loadFollowSummaries(
            result.creators.map((c) => c.id),
            searchToken
          );
        }
      } finally {
        if (searchGuardRef.current.isCurrent(searchToken)) {
          setIsLoading(false);
        }
      }
    },
    [mapError, loadFollowSummaries]
  );

  // Re-run search when debounced query or auth user changes (for self-exclusion & follow status)
  useEffect(() => {
    void loadCreators(debouncedQuery);
  }, [debouncedQuery, user?.id, loadCreators]);

  const handleLoadMore = async () => {
    if (!hasMore || !cursor || isLoadingMore) return;
    const activeSearchToken = searchGuardRef.current.current();
    const loadMoreToken = loadMoreGuardRef.current.next();

    setIsLoadingMore(true);
    setLoadMoreError('');

    try {
      const result = await searchCreators({
        query: debouncedQuery || null,
        cursor,
        limit: EXPLORE_PAGE_SIZE,
      });

      if (
        !searchGuardRef.current.isCurrent(activeSearchToken) ||
        !loadMoreGuardRef.current.isCurrent(loadMoreToken)
      ) {
        return;
      }

      if (result.errorCode) {
        setLoadMoreError(mapError(result.errorCode));
      } else {
        setCreators((prev) => mergeUniqueCreators(prev, result.creators));
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
        void loadFollowSummaries(
          result.creators.map((c) => c.id),
          activeSearchToken
        );
      }
    } finally {
      if (loadMoreGuardRef.current.isCurrent(loadMoreToken)) {
        setIsLoadingMore(false);
      }
    }
  };

  const handleToggleFollow = async (creator: PublicCreator) => {
    const check = canToggleFollow(user?.id, creator.id);
    if (!check.allowed) {
      if (check.reason === 'self') {
        setFollowError(t.follow.selfFollowError);
      }
      return;
    }

    if (!followLockRef.current.acquire(creator.id)) {
      return;
    }

    const activeSearchToken = searchGuardRef.current.current();
    const previous =
      followSummaries[creator.id] ?? createEmptyFollowSummary(creator.id);
    const nextFollowing = !previous.is_following;
    const optimistic = applyOptimisticFollowToggle(previous, nextFollowing);

    setFollowError('');
    setPendingFollowIds((prev) => ({ ...prev, [creator.id]: true }));
    setFollowSummaries((prev) => ({ ...prev, [creator.id]: optimistic }));

    try {
      if (nextFollowing) {
        const res = await followCreator({
          followerId: user!.id,
          targetId: creator.id,
        });

        if (!searchGuardRef.current.isCurrent(activeSearchToken)) {
          return;
        }

        if (!res.ok) {
          setFollowSummaries((prev) => ({ ...prev, [creator.id]: previous }));
          setFollowError(
            res.errorCode === 'self_follow'
              ? t.follow.selfFollowError
              : t.follow.followError
          );
          return;
        }

        // If 23505 duplicate follow occurred, reconcile authoritative counts from DB
        if (res.alreadyExisted) {
          const synced = await fetchFollowSummaries([creator.id]);
          if (
            searchGuardRef.current.isCurrent(activeSearchToken) &&
            !synced.errorCode &&
            synced.summaries[creator.id]
          ) {
            setFollowSummaries((prev) => ({
              ...prev,
              [creator.id]: synced.summaries[creator.id],
            }));
          }
        }
      } else {
        const res = await unfollowCreator({
          followerId: user!.id,
          targetId: creator.id,
        });

        if (!searchGuardRef.current.isCurrent(activeSearchToken)) {
          return;
        }

        if (!res.ok) {
          setFollowSummaries((prev) => ({ ...prev, [creator.id]: previous }));
          setFollowError(t.follow.unfollowError);
          return;
        }

        // If 0 rows were affected (e.g., already unfollowed elsewhere), reconcile counts from DB
        if (res.affectedRows === 0) {
          const synced = await fetchFollowSummaries([creator.id]);
          if (
            searchGuardRef.current.isCurrent(activeSearchToken) &&
            !synced.errorCode &&
            synced.summaries[creator.id]
          ) {
            setFollowSummaries((prev) => ({
              ...prev,
              [creator.id]: synced.summaries[creator.id],
            }));
          }
        }
      }
    } finally {
      followLockRef.current.release(creator.id);
      setPendingFollowIds((prev) => {
        if (!prev[creator.id]) return prev;
        const next = { ...prev };
        delete next[creator.id];
        return next;
      });
    }
  };

  const handleClearSearch = () => {
    setQueryInput('');
    setDebouncedQuery('');
  };

  const isSearching = debouncedQuery.length > 0;

  return (
    <div className="space-y-4">
      <header className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-extrabold tracking-tight text-white">
            {t.explore.title}
          </h1>
          <StageBadge label={t.explore.liveBadge} tone="emerald" />
        </div>
        <p className="text-xs leading-relaxed text-slate-300">
          {t.explore.subtitle}
        </p>
      </header>

      <div className="space-y-1.5">
        <div className="flex min-h-[48px] items-center gap-2.5 rounded-2xl border border-white/15 bg-navy-900 px-3.5 text-slate-300 transition focus-within:border-brand-400/70 focus-within:ring-2 focus-within:ring-brand-500/25">
          <Search className="h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
          <input
            type="search"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            maxLength={MAX_SEARCH_QUERY_LENGTH}
            autoComplete="off"
            spellCheck={false}
            aria-label={t.explore.searchLabel}
            placeholder={t.explore.searchPlaceholder}
            className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
          />
          {queryInput.length > 0 && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label={t.explore.clearSearch}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="px-1 text-[11px] text-slate-400">{t.explore.searchHint}</p>
      </div>

      {followError && (
        <Card className="border-rose-500/35 bg-rose-500/10 py-2.5">
          <div
            role="alert"
            className="flex items-center justify-between gap-2 text-xs text-rose-100"
          >
            <span>{followError}</span>
            <button
              type="button"
              onClick={() => setFollowError('')}
              aria-label={t.common.cancel}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-rose-200 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </Card>
      )}

      {!appEnv.isSupabaseConfigured ? (
        <Card className="text-center text-xs text-slate-300">
          {t.explore.supabaseMissing}
        </Card>
      ) : (
        <section className="space-y-3" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-brand-400" aria-hidden="true" />
              <h2 className="text-sm font-extrabold text-white">
                {isSearching
                  ? t.explore.searchResultsHeading
                  : t.explore.discoverHeading}
              </h2>
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => void loadCreators(debouncedQuery)}
              aria-label={t.feed.refresh}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-white/10 bg-navy-900 px-2.5 text-xs font-semibold text-slate-300 transition hover:border-white/25 hover:text-white disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{t.feed.refresh}</span>
            </button>
          </div>

          {isLoading ? (
            <div className="py-10">
              <LoadingState label={t.explore.loadingCreators} />
            </div>
          ) : errorMessage ? (
            <Card className="border-rose-500/35 bg-rose-500/10 text-center">
              <div role="alert" className="space-y-3">
                <p className="text-xs text-rose-100">{errorMessage}</p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => void loadCreators(debouncedQuery)}
                >
                  {t.common.retry}
                </Button>
              </div>
            </Card>
          ) : creators.length === 0 ? (
            <div className="space-y-3">
              <EmptyState
                icon={<Compass className="h-6 w-6" aria-hidden="true" />}
                title={
                  isSearching
                    ? t.explore.noResultsTitle
                    : t.explore.emptyTitle
                }
                description={
                  isSearching
                    ? t.explore.noResultsBody
                    : t.explore.emptyBody
                }
              />
              {isSearching && (
                <div className="flex justify-center">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleClearSearch}
                  >
                    {t.explore.clearSearch}
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {creators.map((creator) => {
                const summary =
                  followSummaries[creator.id] ??
                  createEmptyFollowSummary(creator.id);
                const followerUnit =
                  summary.followers_count === 1
                    ? t.follow.followerSingular
                    : t.follow.followerPlural;

                return (
                  <CreatorCard
                    key={creator.id}
                    creator={creator}
                    actionSlot={
                      <div className="flex flex-col items-end gap-1">
                        <FollowButton
                          targetUsername={creator.username}
                          isFollowing={summary.is_following}
                          isOwnProfile={Boolean(user && user.id === creator.id)}
                          isAuthenticated={Boolean(user)}
                          isPending={Boolean(pendingFollowIds[creator.id])}
                          size="sm"
                          onToggle={() => void handleToggleFollow(creator)}
                        />
                        <span className="text-[10px] font-medium text-slate-400">
                          {summary.followers_count} {followerUnit}
                        </span>
                      </div>
                    }
                  />
                );
              })}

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
                  {isLoadingMore
                    ? t.explore.loadingMoreCreators
                    : t.explore.loadMoreCreators}
                </Button>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
