import { Link } from 'react-router-dom';
import { Database, UserRound } from 'lucide-react';
import { getButtonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StageBadge } from '@/components/ui/StageBadge';
import { appEnv } from '@/lib/env';
import { useI18n } from '@/i18n/I18nContext';

export function ProfilePage() {
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <Card className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-600 to-brand-400 text-white shadow-glow">
          <UserRound className="h-8 w-8" aria-hidden="true" />
        </div>
        <h1 className="mt-3 text-lg font-extrabold text-white">
          {t.profile.guestTitle}
        </h1>
        <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-300">
          {t.profile.guestBody}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <Link
            to="/login"
            className={getButtonClasses({ variant: 'primary', fullWidth: true })}
          >
            {t.common.signIn}
          </Link>
          <Link
            to="/signup"
            className={getButtonClasses({ variant: 'secondary', fullWidth: true })}
          >
            {t.common.signUp}
          </Link>
        </div>
      </Card>

      <Card className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Database className="h-4 w-4 text-brand-400 shrink-0" aria-hidden="true" />
          <div className="text-xs font-medium text-slate-200">
            {appEnv.isSupabaseConfigured
              ? t.common.supabaseReady
              : t.common.supabasePending}
          </div>
        </div>
        <StageBadge
          label={appEnv.isSupabaseConfigured ? 'Ready' : 'Pending'}
          tone={appEnv.isSupabaseConfigured ? 'emerald' : 'slate'}
        />
      </Card>
    </div>
  );
}
