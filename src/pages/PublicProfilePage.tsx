import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  FileText,
  Pencil,
  UserRoundX,
  Users,
} from 'lucide-react';
import { Button, getButtonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { appEnv } from '@/lib/env';
import { useI18n } from '@/i18n/I18nContext';
import { useAuth } from '@/features/auth/AuthContext';
import { createRequestSequenceGuard } from '@/features/explore/exploreHelpers';
import {
  fetchPublicProfile,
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
import { PostCard } from '@/features/feed/PostCard';
import {
  FEED_PAGE_SIZE,
  fetchCommunityFeed,
  type FeedErrorCode,
} from '@/features/feed/postService';
import type {
  CompositeCursor,
  FeedPost,
  FollowSummary,
  PublicCreator,
} from '@/types/database';

function formatJoinedDate(isoDate: string): string {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return '';
  return new Date(parsed).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
  });
}

export function PublicProfilePage() {
  const { username = '' } = useParams<{ username: string }>();
  const { t } = useI18n();
  const { user } = useAuth();

  const [creator, setCreator] = useState<PublicCreator | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [profileNotFound, setProfileNotFound] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [followSummary, setFollowSummary] = useState<FollowSummary | null>(null);
  const [isPendingFollow, setIsPendingFollow] = useState(false);
  const [followError, setFollowError] = useState('');

  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [postsCursor, setPostsCursor] = useState<CompositeCursor | null>(null);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [isLoadingMorePosts, setIsLoadingMorePosts] = useState(false);
  const [postsError, setPostsError] = useState('');
  const [loadMorePostsError, setLoadMorePostsError] = useState('');

  const profileGuardRef = useRef(createRequestSequenceGuard());
  const postsGuardRef = useRef(createRequestSequenceGuard());
  const loadMorePostsGuardRef = useRef(createRequestSequenceGuard());
  const followSummaryGuardRef = useRef(createRequestSequenceGuard());
  const followLockRef = useRef(createPerTargetLock());
  const creatorIdRef = useRef<string | null>(null);
  const prevAuthUserIdRef = useRef<string | null>(user?.id ?? null);

  const mapExploreError = useCallback(
    (code: ExploreErrorCode | null): string => {
      if (code === 'not_configured') return t.explore.supabaseMissing;
      return t.explore.publicProfileLoadError;
    },
    [t]
  );

  const mapFeedError = useCallback(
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

  // Invalidate all in-flight profile/posts/follow requests on unmount
  useEffect(() => {
    const profileGuard = profileGuardRef.current;
    const postsGuard = postsGuardRef.current;
    const loadMorePostsGuard = loadMorePostsGuardRef.current;
    const followSummaryGuard = followSummaryGuardRef.current;
    const followLock = followLockRef.current;
    return () => {
      profileGuard.invalidate();
      postsGuard.invalidate();
      loadMorePostsGuard.invalidate();
      followSummaryGuard.invalidate();
      followLock.clear();
    };
  }, []);

  const loadFollowSummary = useCallback(
    async (
      profileId: string,
      expectedProfileToken: number,
      options: { ignoreLock?: boolean } = {}
    ) => {
      if (!appEnv.isSupabaseConfigured) return;

      const summaryToken = followSummaryGuardRef.current.next();
      const result = await fetchFollowSummaries([profileId]);

      if (
        !profileGuardRef.current.isCurrent(expectedProfileToken) ||
        !followSummaryGuardRef.current.isCurrent(summaryToken)
      ) {
        return;
      }

      // Never overwrite an active optimistic follow toggle with a stale background fetch
      if (!options.ignoreLock && followLockRef.current.isLocked(profileId)) {
        return;
      }

      if (!result.errorCode) {
        setFollowSummary(
          result.summaries[profileId] ?? createEmptyFollowSummary(profileId)
        );
      }
    },
    []
  );

  const loadCreatorPosts = useCallback(
    async (authorId: string, expectedProfileToken: number) => {
      if (!appEnv.isSupabaseConfigured) return;

      const postsToken = postsGuardRef.current.next();
      loadMorePostsGuardRef.current.invalidate();
      setIsLoadingMorePosts(false);
      setIsLoadingPosts(true);
      setPostsError('');
      setLoadMorePostsError('');

      try {
        const result = await fetchCommunityFeed({
          authorId,
          limit: FEED_PAGE_SIZE,
        });

        if (
          !profileGuardRef.current.isCurrent(expectedProfileToken) ||
          !postsGuardRef.current.isCurrent(postsToken)
        ) {
          return;
        }

        if (result.errorCode) {
          setPostsError(mapFeedError(result.errorCode));
          setPosts([]);
          setPostsCursor(null);
          setHasMorePosts(false);
        } else {
          setPosts(result.posts);
          setPostsCursor(result.nextCursor);
          setHasMorePosts(result.hasMore);
        }
      } finally {
        if (
          profileGuardRef.current.isCurrent(expectedProfileToken) &&
          postsGuardRef.current.isCurrent(postsToken)
        ) {
          setIsLoadingPosts(false);
        }
      }
    },
    [mapFeedError]
  );

  const loadProfile = useCallback(async () => {
    const profileToken = profileGuardRef.current.next();
    // Invalidate any in-flight posts, Load More, and follow summary requests from a previous username
    postsGuardRef.current.invalidate();
    loadMorePostsGuardRef.current.invalidate();
    followSummaryGuardRef.current.invalidate();
    setIsLoadingPosts(false);
    setIsLoadingMorePosts(false);
    setIsPendingFollow(false);
    setFollowError('');
    setFollowSummary(null);

    if (!appEnv.isSupabaseConfigured) {
      setCreator(null);
      setProfileNotFound(false);
      setProfileError(t.explore.supabaseMissing);
      setIsLoadingProfile(false);
      return;
    }

    setIsLoadingProfile(true);
    setProfileNotFound(false);
    setProfileError('');
    creatorIdRef.current = null;
    setCreator(null);
    setPosts([]);
    setPostsCursor(null);
    setHasMorePosts(false);
    setPostsError('');
    setLoadMorePostsError('');

    try {
      const result = await fetchPublicProfile(username);
      if (!profileGuardRef.current.isCurrent(profileToken)) return;

      if (result.errorCode === 'not_found' || !result.creator) {
        setProfileNotFound(result.errorCode === 'not_found' || !result.errorCode);
        if (result.errorCode && result.errorCode !== 'not_found') {
          setProfileError(mapExploreError(result.errorCode));
        }
        return;
      }

      creatorIdRef.current = result.creator.id;
      setCreator(result.creator);
      setFollowSummary(createEmptyFollowSummary(result.creator.id));
      void loadFollowSummary(result.creator.id, profileToken);
      void loadCreatorPosts(result.creator.id, profileToken);
    } finally {
      if (profileGuardRef.current.isCurrent(profileToken)) {
        setIsLoadingProfile(false);
      }
    }
  }, [
    username,
    t.explore.supabaseMissing,
    mapExploreError,
    loadFollowSummary,
    loadCreatorPosts,
  ]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  // Refresh viewer follow status ONLY when auth user actually changes while viewing a creator
  useEffect(() => {
    const nextAuthUserId = user?.id ?? null;
    if (prevAuthUserIdRef.current === nextAuthUserId) {
      return;
    }
    prevAuthUserIdRef.current = nextAuthUserId;
    const activeCreatorId = creatorIdRef.current;
    if (!activeCreatorId) return;
    void loadFollowSummary(activeCreatorId, profileGuardRef.current.current());
  }, [user?.id, loadFollowSummary]);

  const handleToggleFollow = async () => {
    if (!creator) return;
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

    const expectedProfileToken = profileGuardRef.current.current();
    const previous = followSummary ?? createEmptyFollowSummary(creator.id);
    const nextFollowing = !previous.is_following;
    const optimistic = applyOptimisticFollowToggle(previous, nextFollowing);

    setFollowError('');
    setIsPendingFollow(true);
    setFollowSummary(optimistic);

    try {
      if (nextFollowing) {
        const res = await followCreator({
          followerId: user!.id,
          targetId: creator.id,
        });

        if (!profileGuardRef.current.isCurrent(expectedProfileToken)) {
          return;
        }

        if (!res.ok) {
          setFollowSummary(previous);
          setFollowError(
            res.errorCode === 'self_follow'
              ? t.follow.selfFollowError
              : t.follow.followError
          );
          return;
        }

        if (res.alreadyExisted) {
          await loadFollowSummary(creator.id, expectedProfileToken, {
            ignoreLock: true,
          });
        }
      } else {
        const res = await unfollowCreator({
          followerId: user!.id,
          targetId: creator.id,
        });

        if (!profileGuardRef.current.isCurrent(expectedProfileToken)) {
          return;
        }

        if (!res.ok) {
          setFollowSummary(previous);
          setFollowError(t.follow.unfollowError);
          return;
        }

        if (res.affectedRows === 0) {
          await loadFollowSummary(creator.id, expectedProfileToken, {
            ignoreLock: true,
          });
        }
      }
    } finally {
      followLockRef.current.release(creator.id);
      if (profileGuardRef.current.isCurrent(expectedProfileToken)) {
        setIsPendingFollow(false);
      }
    }
  };

  const handleLoadMorePosts = async () => {
    if (!creator || !hasMorePosts || !postsCursor || isLoadingMorePosts) return;
    const expectedProfileToken = profileGuardRef.current.current();
    const expectedPostsToken = postsGuardRef.current.current();
    const loadMoreToken = loadMorePostsGuardRef.current.next();

    setIsLoadingMorePosts(true);
    setLoadMorePostsError('');

    try {
      const result = await fetchCommunityFeed({
        authorId: creator.id,
        cursor: postsCursor,
        limit: FEED_PAGE_SIZE,
      });

      if (
        !profileGuardRef.current.isCurrent(expectedProfileToken) ||
        !postsGuardRef.current.isCurrent(expectedPostsToken) ||
        !loadMorePostsGuardRef.current.isCurrent(loadMoreToken)
      ) {
        return;
      }

      if (result.errorCode) {
        setLoadMorePostsError(mapFeedError(result.errorCode));
      } else {
        setPosts((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...result.posts.filter((p) => !seen.has(p.id))];
        });
        setPostsCursor(result.nextCursor);
        setHasMorePosts(result.hasMore);
      }
    } finally {
      if (loadMorePostsGuardRef.current.isCurrent(loadMoreToken)) {
        setIsLoadingMorePosts(false);
      }
    }
  };

  const isOwnProfile = Boolean(user && creator && user.id === creator.id);
  const avatarInitial = (creator?.display_name || creator?.username || 'G')
    .slice(0, 1)
    .toUpperCase();
  const joinedLabel = creator ? formatJoinedDate(creator.created_at) : '';
  const postsUnit =
    creator?.posts_count === 1 ? t.explore.postSingular : t.explore.postPlural;

  const activeSummary = creator
    ? followSummary ?? createEmptyFollowSummary(creator.id)
    : null;
  const followerUnit =
    activeSummary?.followers_count === 1
      ? t.follow.followerSingular
      : t.follow.followerPlural;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/explore"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-2xl border border-white/10 bg-navy-900 px-3 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.explore.backToExplore}</span>
        </Link>
      </div>

      {isLoadingProfile ? (
        <div className="py-12">
          <LoadingState label={t.explore.loadingPublicProfile} />
        </div>
      ) : profileError ? (
        <Card className="border-rose-500/35 bg-rose-500/10 text-center">
          <div role="alert" className="space-y-3">
            <p className="text-xs text-rose-100">{profileError}</p>
            <Button
              type="button"
              variant="secondary"
              onClick={() => void loadProfile()}
            >
              {t.common.retry}
            </Button>
          </div>
        </Card>
      ) : profileNotFound || !creator ? (
        <div className="space-y-3">
          <EmptyState
            icon={<UserRoundX className="h-6 w-6" aria-hidden="true" />}
            title={t.explore.creatorNotFoundTitle}
            description={t.explore.creatorNotFoundBody}
          />
          <div className="flex justify-center">
            <Link
              to="/explore"
              className={getButtonClasses({ variant: 'primary' })}
            >
              {t.explore.backToExplore}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <Card className="space-y-4">
            <div className="flex items-start gap-3.5">
              {creator.avatar_url ? (
                <img
                  src={creator.avatar_url}
                  alt={creator.display_name}
                  className="h-16 w-16 shrink-0 rounded-3xl object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-600 to-brand-400 text-xl font-extrabold text-white shadow-glow">
                  {avatarInitial}
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-1">
                <h1 className="truncate text-lg font-extrabold text-white">
                  {creator.display_name}
                </h1>
                <p className="truncate text-xs font-semibold text-brand-400">
                  @{creator.username}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-navy-950/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                    <FileText className="h-3 w-3 text-brand-400" aria-hidden="true" />
                    <span>
                      {creator.posts_count} {postsUnit}
                    </span>
                  </span>

                  {activeSummary && (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-navy-950/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                        <Users className="h-3 w-3 text-brand-400" aria-hidden="true" />
                        <span>
                          {activeSummary.followers_count} {followerUnit}
                        </span>
                      </span>

                      <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-navy-950/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                        <span>
                          {activeSummary.following_count}{' '}
                          {t.follow.followingCountLabel}
                        </span>
                      </span>
                    </>
                  )}

                  {joinedLabel && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-navy-950/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                      <Calendar className="h-3 w-3 text-brand-400" aria-hidden="true" />
                      <span>
                        {t.explore.joinedLabel} {joinedLabel}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-200">
              {creator.bio || (
                <span className="text-slate-400">{t.explore.noBio}</span>
              )}
            </p>

            {followError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-100"
              >
                {followError}
              </div>
            )}

            {isOwnProfile ? (
              <div className="pt-1">
                <Link
                  to="/profile"
                  className={getButtonClasses({ variant: 'secondary', fullWidth: true })}
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  <span>{t.explore.manageOwnProfile}</span>
                </Link>
              </div>
            ) : (
              <div className="pt-1">
                <FollowButton
                  targetUsername={creator.username}
                  isFollowing={Boolean(activeSummary?.is_following)}
                  isOwnProfile={false}
                  isAuthenticated={Boolean(user)}
                  isPending={isPendingFollow}
                  size="md"
                  fullWidth
                  onToggle={() => void handleToggleFollow()}
                />
              </div>
            )}
          </Card>

          <section className="space-y-3">
            <h2 className="text-sm font-extrabold text-white">
              {t.explore.creatorPostsTitle}
            </h2>

            {isLoadingPosts ? (
              <div className="py-6">
                <LoadingState label={t.feed.loadingFeed} />
              </div>
            ) : postsError ? (
              <Card className="space-y-2 text-center">
                <p className="text-xs text-rose-200">{postsError}</p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    void loadCreatorPosts(
                      creator.id,
                      profileGuardRef.current.current()
                    )
                  }
                >
                  {t.common.retry}
                </Button>
              </Card>
            ) : posts.length === 0 ? (
              <Card className="py-6 text-center text-xs text-slate-400">
                {t.explore.creatorNoPosts}
              </Card>
            ) : (
              <div className="space-y-3">
                {posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onPostUpdated={(updated) =>
                      setPosts((prev) =>
                        prev.map((p) => (p.id === updated.id ? updated : p))
                      )
                    }
                    onPostDeleted={(id) => {
                      setPosts((prev) => prev.filter((p) => p.id !== id));
                      setCreator((prev) =>
                        prev
                          ? {
                              ...prev,
                              posts_count: Math.max(0, prev.posts_count - 1),
                            }
                          : prev
                      );
                    }}
                  />
                ))}

                {loadMorePostsError && (
                  <Card className="border-rose-500/35 bg-rose-500/10">
                    <div
                      role="alert"
                      className="flex items-center justify-between gap-2 text-xs text-rose-100"
                    >
                      <span>{loadMorePostsError}</span>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={isLoadingMorePosts}
                        onClick={() => void handleLoadMorePosts()}
                      >
                        {t.common.retry}
                      </Button>
                    </div>
                  </Card>
                )}

                {hasMorePosts && (
                  <Button
                    type="button"
                    variant="secondary"
                    fullWidth
                    disabled={isLoadingMorePosts}
                    onClick={() => void handleLoadMorePosts()}
                  >
                    {isLoadingMorePosts ? t.feed.loadingMore : t.feed.loadMore}
                  </Button>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
