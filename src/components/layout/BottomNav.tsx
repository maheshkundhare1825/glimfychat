import { NavLink } from 'react-router-dom';
import { Compass, Home, PlusCircle, Radio, User } from 'lucide-react';
import { useI18n } from '@/i18n/I18nContext';

export function BottomNav() {
  const { t } = useI18n();

  const items = [
    { to: '/', label: t.nav.home, icon: Home, end: true },
    { to: '/explore', label: t.nav.explore, icon: Compass, end: false },
    { to: '/create', label: t.nav.create, icon: PlusCircle, end: false, highlight: true },
    { to: '/rooms', label: t.nav.rooms, icon: Radio, end: false },
    { to: '/profile', label: t.nav.profile, icon: User, end: false },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="safe-bottom fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-white/10 bg-navy-950/95 px-2 pt-1.5 backdrop-blur-md"
    >
      <ul className="grid grid-cols-5 items-center">
        {items.map(({ to, label, icon: Icon, end, highlight }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1 text-[11px] font-semibold transition ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-8 w-10 items-center justify-center rounded-xl transition ${
                      highlight
                        ? isActive
                          ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-glow'
                          : 'bg-brand-600/20 text-brand-400'
                        : isActive
                          ? 'bg-white/10 text-brand-400'
                          : ''
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="truncate">{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
