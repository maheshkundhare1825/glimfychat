import { Sparkles, Users } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { StageBadge } from '@/components/ui/StageBadge';
import { useI18n } from '@/i18n/I18nContext';

export function HomePage() {
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <Card className="bg-gradient-to-br from-navy-800 via-navy-900 to-brand-700/25">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <StageBadge label={t.common.stage1Badge} />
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
      </Card>

      <EmptyState
        icon={<Users className="h-6 w-6" aria-hidden="true" />}
        title={t.home.emptyTitle}
        description={t.home.emptyBody}
      />
    </div>
  );
}
