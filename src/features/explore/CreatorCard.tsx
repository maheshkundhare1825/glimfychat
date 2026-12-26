import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, FileText } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { useI18n } from '@/i18n/I18nContext';
import type { PublicCreator } from '@/types/database';

export interface CreatorCardProps {
  creator: PublicCreator;
  /**
   * Optional right-side action slot reserved for Stage 4.2 Follow System
   * (e.g., Follow / Following button).
   */
  actionSlot?: ReactNode;
}

export function CreatorCard({ creator, actionSlot }: CreatorCardProps) {
  const { t } = useI18n();
  const initial = (creator.display_name || creator.username || 'G')
    .slice(0, 1)
    .toUpperCase();
  const postsLabel =
    creator.posts_count === 1 ? t.explore.postSingular : t.explore.postPlural;

  return (
    <Card className="p-0 transition hover:border-brand-500/35">
      <div className="flex items-start justify-between gap-3 p-3.5">
        <Link
          to={`/u/${encodeURIComponent(creator.username)}`}
          className="flex min-w-0 flex-1 items-start gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 rounded-2xl"
        >
          {creator.avatar_url ? (
            <img
              src={creator.avatar_url}
              alt={creator.display_name}
              className="h-12 w-12 shrink-0 rounded-2xl object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-400 text-base font-extrabold text-white shadow-glow">
              {initial}
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-1">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-white">
                {creator.display_name}
              </h2>
              <p className="truncate text-xs font-semibold text-brand-400">
                @{creator.username}
              </p>
            </div>

            {creator.bio ? (
              <p className="line-clamp-2 break-words text-xs leading-relaxed text-slate-300">
                {creator.bio}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-navy-950/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                <FileText className="h-3 w-3 text-brand-400" aria-hidden="true" />
                <span>
                  {creator.posts_count} {postsLabel}
                </span>
              </span>
            </div>
          </div>
        </Link>

        <div className="flex shrink-0 items-center self-center">
          {actionSlot ?? (
            <Link
              to={`/u/${encodeURIComponent(creator.username)}`}
              aria-label={`${t.explore.viewProfile} @${creator.username}`}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-2xl border border-white/10 bg-navy-950/60 text-slate-300 transition hover:border-brand-400/50 hover:text-white"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}
