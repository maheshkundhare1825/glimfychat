import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-white/15 bg-navy-900/60 px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600/20 text-brand-400">
        {icon}
      </div>
      <h2 className="text-base font-bold text-white">{title}</h2>
      <p className="max-w-xs text-xs leading-relaxed text-slate-300">{description}</p>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
