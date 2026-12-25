import { Crown, Headphones, Mic, Radio, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { StageBadge } from '@/components/ui/StageBadge';
import { useI18n } from '@/i18n/I18nContext';

const ROOM_ROLES = [
  { name: 'Host', desc: 'Creates room & moderates stage', icon: Crown },
  { name: 'Co-Host', desc: 'Helps manage speakers & requests', icon: ShieldCheck },
  { name: 'Speaker', desc: 'Speaks live on stage', icon: Mic },
  { name: 'Listener', desc: 'Listens & raises hand to join', icon: Headphones },
];

export function RoomsPage() {
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold tracking-tight text-white">
            {t.rooms.title}
          </h1>
          <StageBadge label={t.common.stage2Badge} tone="slate" />
        </div>
        <p className="text-xs text-slate-300">{t.rooms.subtitle}</p>
      </header>

      <Card>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Planned Room Role Architecture
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {ROOM_ROLES.map(({ name, desc, icon: Icon }) => (
            <div
              key={name}
              className="rounded-2xl border border-white/10 bg-navy-950/80 p-3"
            >
              <Icon className="mb-1.5 h-4 w-4 text-brand-400" aria-hidden="true" />
              <div className="text-xs font-bold text-white">{name}</div>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </Card>

      <EmptyState
        icon={<Radio className="h-6 w-6" aria-hidden="true" />}
        title={t.rooms.emptyTitle}
        description={t.rooms.emptyBody}
      />
    </div>
  );
}
