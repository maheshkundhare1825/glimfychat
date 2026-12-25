interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = 'Loading...' }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-white/10 bg-navy-900/70 px-6 py-10 text-center"
    >
      <div
        aria-hidden="true"
        className="h-9 w-9 animate-spin rounded-full border-[3px] border-brand-500/30 border-t-brand-400"
      />
      <p className="text-sm font-medium text-slate-300">{label}</p>
    </div>
  );
}
