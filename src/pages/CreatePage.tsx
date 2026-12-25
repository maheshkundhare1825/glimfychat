import { Film, ImagePlus, Mic } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { StageBadge } from '@/components/ui/StageBadge';
import { useI18n } from '@/i18n/I18nContext';

const STUDIO_FORMATS = [
  {
    title: 'Community Post',
    description: 'Share text, photos, and multilingual updates with your followers.',
    icon: ImagePlus,
    stage: 'Stage 2',
  },
  {
    title: 'Short Video',
    description: 'Vertical short-form creator videos.',
    icon: Film,
    stage: 'Future Stage',
  },
  {
    title: 'Live Audio Room',
    description: 'Host interactive voice rooms with co-hosts, speakers, and listeners.',
    icon: Mic,
    stage: 'Future Stage',
  },
];

export function CreatePage() {
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold tracking-tight text-white">
            {t.create.title}
          </h1>
          <StageBadge label={t.common.stage1Badge} />
        </div>
        <p className="text-xs text-slate-300">{t.create.subtitle}</p>
      </header>

      <div className="rounded-2xl border border-brand-500/30 bg-brand-600/10 p-3.5 text-xs leading-relaxed text-slate-200">
        {t.create.notice}
      </div>

      <div className="space-y-3">
        {STUDIO_FORMATS.map(({ title, description, icon: Icon, stage }) => (
          <Card key={title} className="flex items-start gap-3.5 opacity-85">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-600/20 text-brand-400">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white">{title}</h2>
                <StageBadge label={stage} tone="slate" />
              </div>
              <p className="text-xs leading-relaxed text-slate-300">{description}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
