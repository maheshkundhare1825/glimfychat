import type { InputHTMLAttributes } from 'react';

interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
  helperText?: string;
}

export function InputField({
  id,
  label,
  error,
  helperText,
  className = '',
  ...props
}: InputFieldProps) {
  const describedBy = error ? `${id}-error` : helperText ? `${id}-help` : undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-slate-200">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`min-h-[46px] w-full rounded-2xl border bg-navy-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 transition ${
          error
            ? 'border-rose-400/80'
            : 'border-white/15 focus:border-brand-400'
        } ${className}`}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-rose-300">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={`${id}-help`} className="text-xs text-slate-400">
          {helperText}
        </p>
      )}
    </div>
  );
}
