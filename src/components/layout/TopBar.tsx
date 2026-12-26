import { Link } from 'react-router-dom';
import { Globe, LogIn, UserCheck } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { useI18n } from '@/i18n/I18nContext';
import { LOCALE_LABELS, type Locale } from '@/i18n/translations';
import { useAuth } from '@/features/auth/AuthContext';

const LOCALES: Locale[] = ['en', 'hi', 'mr'];

export function TopBar() {
  const { locale, setLocale, t } = useI18n();
  const { user, profile } = useAuth();

  const cycleLocale = () => {
    const idx = LOCALES.indexOf(locale);
    setLocale(LOCALES[(idx + 1) % LOCALES.length]);
  };

  return (
    <header className="safe-top sticky top-0 z-30 border-b border-white/10 bg-navy-950/90 px-4 pb-3 backdrop-blur-md">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/"
          aria-label="GlimfyChat Home"
          className="inline-flex min-h-[44px] items-center rounded-xl"
        >
          <BrandLogo size="sm" />
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={cycleLocale}
            aria-label="Switch display language"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-navy-900 px-3 text-xs font-semibold text-slate-200 transition hover:border-brand-400 hover:text-white"
          >
            <Globe className="h-3.5 w-3.5 text-brand-400" aria-hidden="true" />
            <span>{LOCALE_LABELS[locale]}</span>
          </button>

          {user ? (
            <Link
              to="/profile"
              className="inline-flex min-h-[44px] max-w-[130px] items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/35 transition hover:bg-emerald-500/25 hover:text-white"
            >
              <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {profile?.username ? `@${profile.username}` : t.nav.profile}
              </span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-brand-600/20 px-3.5 text-xs font-semibold text-brand-400 ring-1 ring-brand-500/40 transition hover:bg-brand-600/30 hover:text-white"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.common.signIn}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
