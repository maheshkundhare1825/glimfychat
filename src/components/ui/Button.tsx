import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

interface ButtonStyleOptions {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  className?: string;
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-glow hover:brightness-110 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed',
  secondary:
    'bg-navy-800 text-white border border-white/15 hover:bg-navy-700 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed',
  ghost:
    'bg-transparent text-slate-300 hover:text-white hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed',
};

export function getButtonClasses({
  variant = 'primary',
  fullWidth = false,
  className = '',
}: ButtonStyleOptions = {}): string {
  return `inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${variantClasses[variant]} ${fullWidth ? 'w-full' : ''} ${className}`.trim();
}

export function Button({
  variant = 'primary',
  fullWidth = false,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={getButtonClasses({ variant, fullWidth, className })}
      {...props}
    >
      {children}
    </button>
  );
}
