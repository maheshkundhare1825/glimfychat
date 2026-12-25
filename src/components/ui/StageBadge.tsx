interface StageBadgeProps {
  label: string;
  tone?: 'purple' | 'slate' | 'emerald';
}

const tones = {
  purple: 'bg-brand-600/20 text-brand-400 border-brand-500/35',
  slate: 'bg-white/5 text-slate-300 border-white/15',
  emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
};

export function StageBadge({ label, tone = 'purple' }: StageBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide ${tones[tone]}`}
    >
      {label}
    </span>
  );
}
