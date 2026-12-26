import { Link } from 'react-router-dom';
import { Loader2, UserCheck, UserPlus } from 'lucide-react';
import { useI18n } from '@/i18n/I18nContext';

export interface FollowButtonProps {
  targetUsername: string;
  isFollowing: boolean;
  isOwnProfile: boolean;
  isAuthenticated: boolean;
  isPending: boolean;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  onToggle: () => void;
}

export function FollowButton({
  targetUsername,
  isFollowing,
  isOwnProfile,
  isAuthenticated,
  isPending,
  size = 'sm',
  fullWidth = false,
  onToggle,
}: FollowButtonProps) {
  const { t } = useI18n();

  if (isOwnProfile) {
    return null;
  }

  const sizeClasses =
    size === 'sm'
      ? 'min-h-[38px] rounded-xl px-3 py-1.5 text-xs'
      : 'min-h-[44px] rounded-2xl px-4 py-2.5 text-sm';

  const widthClass = fullWidth ? 'w-full' : '';

  if (!isAuthenticated) {
    return (
      <Link
        to="/login"
        aria-label={`${t.follow.loginToFollow} @${targetUsername}`}
        className={`inline-flex items-center justify-center gap-1.5 font-semibold border border-white/15 bg-navy-900 text-slate-200 transition hover:border-brand-400/50 hover:text-white active:scale-[0.98] ${sizeClasses} ${widthClass}`}
      >
        <UserPlus className="h-3.5 w-3.5 shrink-0 text-brand-400" aria-hidden="true" />
        <span>{size === 'sm' ? t.follow.follow : t.follow.loginToFollow}</span>
      </Link>
    );
  }

  const actionLabel = isFollowing
    ? `${t.follow.unfollow} @${targetUsername}`
    : `${t.follow.follow} @${targetUsername}`;

  const stateClasses = isFollowing
    ? 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-200 hover:border-rose-400/45 hover:bg-rose-500/15 hover:text-rose-200'
    : 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-glow hover:from-brand-500 hover:to-brand-400';

  return (
    <button
      type="button"
      disabled={isPending}
      aria-pressed={isFollowing}
      aria-busy={isPending}
      aria-label={actionLabel}
      onClick={onToggle}
      className={`inline-flex items-center justify-center gap-1.5 font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${sizeClasses} ${widthClass} ${stateClasses}`}
    >
      {isPending ? (
        <>
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
          <span>{t.follow.updating}</span>
        </>
      ) : isFollowing ? (
        <>
          <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.follow.following}</span>
        </>
      ) : (
        <>
          <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.follow.follow}</span>
        </>
      )}
    </button>
  );
}
