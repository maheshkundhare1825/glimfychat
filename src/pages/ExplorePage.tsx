import { Compass, Search } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { StageBadge } from '@/components/ui/StageBadge';
import { useI18n } from '@/i18n/I18nContext';

const PLANNED_CATEGORIES = [
  'Local Communities',
  'Creators',
  'Music & Audio',
  'Tech & Learning',
  'Sports',
  'Entertainment',
];

export function ExplorePage() {
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold tracking-tight text-white">
            {t.explore.title}
          </h1>
          <StageBadge label={t.common.stage2Badge} tone="slate" />
        </div>
        <p className="text-xs text-slate-300">{t.explore.subtitle}</p>
      </header>

      <div className="flex min-h-[46px] items-center gap-2.5 rounded-2xl border border-white/10 bg-navy-900 px-3.5 text-slate-400">
        <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
        <input
          type="search"
          disabled
          aria-label={t.explore.searchPlaceholder}
          placeholder={t.explore.searchPlaceholder}
          className="w-full cursor-not-allowed bg-transparent text-xs text-slate-400 placeholder-slate-400"
        />
      </div>

      <Card>
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Planned Discovery Circles
        </p>
        <div className="flex flex-wrap gap-2">
          {PLANNED_CATEGORIES.map((cat) => (
            <span
              key={cat}
              className="rounded-full border border-white/10 bg-navy-950/80 px-3 py-1.5 text-xs font-medium text-slate-200"
            >
              {cat}
            </span>
          ))}
        </div>
      </Card>

      <EmptyState
        icon={<Compass className="h-6 w-6" aria-hidden="true" />}
        title={t.explore.emptyTitle}
        description={t.explore.emptyBody}
      />
    </div>
  );
}
