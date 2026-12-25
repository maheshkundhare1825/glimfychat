import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <section
      className={`rounded-3xl border border-white/10 bg-navy-900/90 p-4 shadow-sm ${className}`}
    >
      {children}
    </section>
  );
}
