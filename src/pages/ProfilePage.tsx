import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Database,
  Globe,
  LogOut,
  Mail,
  Pencil,
  PenSquare,
  UserRound,
  Users,
} from 'lucide-react';
import { Button, getButtonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LoadingState } from '@/components/ui/LoadingState';
import { StageBadge } from '@/components/ui/StageBadge';
import { appEnv } from '@/lib/env';
import { useI18n } from '@/i18n/I18nContext';
import { LOCALE_LABELS } from '@/i18n/translations';
import { useAuth } from '@/features/auth/AuthContext';
import { createRequestSequenceGuard } from '@/features/explore/exploreHelpers';
import { createEmptyFollowSummary } from '@/features/follow/followHelpers';
import { fetchFollowSummaries } from '@/features/follow/followService';
import { EditProfileForm } from '@/features/profile/EditProfileForm';
import { PostCard } from '@/features/feed/PostCard';
import {
  FEED_PAGE_SIZE,
  fetchCommunityFeed,
  type FeedErrorCode,
} from '@/features/feed/postService';
import type { CompositeCursor, FeedPost, FollowSummary } from '@/types/database';

export function ProfilePage() {
  const { t } = useI18n();
  const {
    user,
    profile,
    isLoading,
    isProfileLoading,
    signOut,
    refreshProfile,
    setProfileState,
  } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [followSummary, setFollowSummary] = useState<FollowSummary | null>(null);

  const [myPosts, setMyPosts] = useState<FeedPost[]>([]);
  const [postsCursor, setPostsCursor] = useState<CompositeCursor | null>(null);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [isLoadingMorePosts, setIsLoadingMorePosts] = useState(false);
  const [postsError, setPostsError] = useState('');
  const [loadMorePostsError, setLoadMorePostsError] = useState('');

  const followSummaryGuardRef = useRef(createRequestSequenceGuard());

  useEffect(() => {
    const guard = followSummaryGuardRef.current;
    return () => {
      guard.invalidate();
    };
  }, []);

  const mapPostsError = useCallback(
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

  const loadOwnFollowSummary = useCallback(async () => {
    const token = followSummaryGuardRef.current.next();
    if (!user || !appEnv.isSupabaseConfigured) {
      setFollowSummary(null);
      return;
    }

    const result = await fetchFollowSummaries([user.id]);
    if (!followSummaryGuardRef.current.isCurrent(token)) {
      return;
    }
    if (!result.errorCode) {
      setFollowSummary(
        result.summaries[user.id] ?? createEmptyFollowSummary(user.id)
      );
    }
  }, [user]);

  const loadOwnPosts = useCallback(async () => {
    if (!user || !appEnv.isSupabaseConfigured) {
      setMyPosts([]);
      setPostsCursor(null);
      setHasMorePosts(false);
      setPostsError('');
      setLoadMorePostsError('');
      return;
    }

    setIsLoadingPosts(true);
    setPostsError('');
    setLoadMorePostsError('');
    const result = await fetchCommunityFeed({
      authorId: user.id,
      limit: FEED_PAGE_SIZE,
    });
    if (result.errorCode) {
      setPostsError(mapPostsError(result.errorCode));
    } else {
      setMyPosts(result.posts);
      setPostsCursor(result.nextCursor);
      setHasMorePosts(result.hasMore);
    }
    setIsLoadingPosts(false);
  }, [user, mapPostsError]);

  useEffect(() => {
    void loadOwnPosts();
    void loadOwnFollowSummary();
  }, [loadOwnPosts, loadOwnFollowSummary]);

  const handleLoadMoreOwnPosts = async () => {
    if (!user || !hasMorePosts || !postsCursor || isLoadingMorePosts) return;
    setIsLoadingMorePosts(true);
    setLoadMorePostsError('');
    const result = await fetchCommunityFeed({
      authorId: user.id,
      cursor: postsCursor,
      limit: FEED_PAGE_SIZE,
    });
    if (result.errorCode) {
      setLoadMorePostsError(mapPostsError(result.errorCode));
    } else {
      setMyPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...result.posts.filter((p) => !seen.has(p.id))];
      });
      setPostsCursor(result.nextCursor);
      setHasMorePosts(result.hasMore);
    }
    setIsLoadingMorePosts(false);
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      setIsEditing(false);
      await signOut();
    } finally {
      setIsSigningOut(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-12">
        <LoadingState label={t.profile.loadingProfile} />
      </div>
    );
  }

  const ownFollowersCount = followSummary?.followers_count ?? 0;
  const ownFollowingCount = followSummary?.following_count ?? 0;
  const ownFollowerUnit =
    ownFollowersCount === 1
      ? t.follow.followerSingular
      : t.follow.followerPlural;

  return (
    <div className="space-y-4">
      {user ? (
        <>
          <Card className="space-y-4">
            {isProfileLoading && !profile ? (
              <div className="py-6">
                <LoadingState label={t.profile.loadingProfile} />
              </div>
            ) : profile ? (
              isEditing ? (
                <EditProfileForm
                  profile={profile}
                  onSaved={(updated) => {
                    setProfileState(updated);
                    setMyPosts((prev) =>
                      prev.map((post) =>
                        post.author_id === updated.id
                          ? {
                              ...post,
                              author_display_name: updated.display_name,
                              author_username: updated.username,
                              author_avatar_url: updated.avatar_url,
                            }
                          : post
                      )
                    );
                    setIsEditing(false);
                  }}
                  onCancel={() => setIsEditing(false)}
                />
              ) : (
                <>
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-600 to-brand-400 text-xl font-extrabold text-white shadow-glow">
                      {profile.display_name.slice(0, 1).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h1 className="truncate text-lg font-extrabold text-white">
                        {profile.display_name}
                      </h1>
                      <p className="truncate text-xs font-semibold text-brand-400">
                        @{profile.username}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-navy-950/70 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                          <Globe className="h-3 w-3 text-brand-400" aria-hidden="true" />
                          <span>
                            {t.profile.languageLabel}: {LOCALE_LABELS[profile.preferred_locale]}
                          </span>
                        </span>

                        <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-navy-950/70 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                          <Users className="h-3 w-3 text-brand-400" aria-hidden="true" />
                          <span>
                            {ownFollowersCount} {ownFollowerUnit}
                          </span>
                        </span>

                        <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-navy-950/70 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                          <span>
                            {ownFollowingCount} {t.follow.followingCountLabel}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-200">
                    {profile.bio || (
                      <span className="text-slate-400">{t.profile.noBioYet}</span>
                    )}
                  </p>

                  {user.email && (
                    <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-navy-950/60 px-3 py-2.5 text-xs text-slate-300">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-brand-400" aria-hidden="true" />
                      <span className="truncate">{user.email}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <Button
                      type="button"
                      variant="primary"
                      fullWidth
                      onClick={() => setIsEditing(true)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      <span>{t.profile.editProfile}</span>
                    </Button>

                    <Button
                      type="button"
                      variant="secondary"
                      fullWidth
                      disabled={isSigningOut}
                      onClick={handleSignOut}
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>{isSigningOut ? t.common.signingOut : t.common.signOut}</span>
                    </Button>
                  </div>
                </>
              )
            ) : (
              <div className="space-y-3 py-4 text-center">
                <p className="text-xs text-slate-300">{t.profile.profileUnavailable}</p>
                <div className="flex items-center justify-center gap-2.5">
                  <Button type="button" variant="primary" onClick={() => void refreshProfile()}>
                    {t.common.retry}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={isSigningOut}
                    onClick={handleSignOut}
                  >
                    {t.common.signOut}
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-white">{t.feed.myPostsTitle}</h2>
              <Link
                to="/create"
                className={getButtonClasses({ variant: 'secondary' }) + ' min-h-[36px] px-3 py-1 text-xs'}
              >
                <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.feed.newPostCta}</span>
              </Link>
            </div>

            {isLoadingPosts ? (
              <div className="py-6">
                <LoadingState label={t.feed.loadingFeed} />
              </div>
            ) : postsError ? (
              <Card className="space-y-2 text-center">
                <p className="text-xs text-rose-200">{postsError}</p>
                <Button type="button" variant="secondary" onClick={() => void loadOwnPosts()}>
                  {t.common.retry}
                </Button>
              </Card>
            ) : myPosts.length === 0 ? (
              <Card className="py-6 text-center text-xs text-slate-400">
                {t.feed.noOwnPosts}
              </Card>
            ) : (
              <div className="space-y-3">
                {myPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onPostUpdated={(updated) =>
                      setMyPosts((prev) =>
                        prev.map((p) => (p.id === updated.id ? updated : p))
                      )
                    }
                    onPostDeleted={(id) =>
                      setMyPosts((prev) => prev.filter((p) => p.id !== id))
                    }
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
                        onClick={() => void handleLoadMoreOwnPosts()}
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
                    onClick={() => void handleLoadMoreOwnPosts()}
                  >
                    {isLoadingMorePosts ? t.feed.loadingMore : t.feed.loadMore}
                  </Button>
                )}
              </div>
            )}
          </section>
        </>
      ) : (
        <Card className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-600 to-brand-400 text-white shadow-glow">
            <UserRound className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-3 text-lg font-extrabold text-white">
            {t.profile.guestTitle}
          </h1>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-300">
            {t.profile.guestBody}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link
              to="/login"
              className={getButtonClasses({ variant: 'primary', fullWidth: true })}
            >
              {t.common.signIn}
            </Link>
            <Link
              to="/signup"
              className={getButtonClasses({ variant: 'secondary', fullWidth: true })}
            >
              {t.common.signUp}
            </Link>
          </div>
        </Card>
      )}

      <Card className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Database className="h-4 w-4 text-brand-400 shrink-0" aria-hidden="true" />
          <div className="text-xs font-medium text-slate-200">
            {appEnv.isSupabaseConfigured
              ? t.common.supabaseReady
              : t.common.supabasePending}
          </div>
        </div>
        <StageBadge
          label={appEnv.isSupabaseConfigured ? 'Ready' : 'Pending'}
          tone={appEnv.isSupabaseConfigured ? 'emerald' : 'slate'}
        />
      </Card>
    </div>
  );
}
