import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InputField } from '@/components/ui/InputField';
import { appEnv } from '@/lib/env';
import { useI18n } from '@/i18n/I18nContext';

export function LoginPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError(t.auth.loginEmptyError);
      return;
    }
    setError(
      appEnv.isSupabaseConfigured
        ? t.auth.loginStage2Notice
        : t.auth.loginSupabaseMissing
    );
  };

  return (
    <div className="min-h-[100dvh] bg-navy-950">
      <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-5 py-8">
        <Link
          to="/"
          className="mb-4 inline-flex min-h-[44px] w-fit items-center gap-1.5 rounded-xl px-1 text-xs font-semibold text-slate-300 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.common.backHome}</span>
        </Link>

        <div className="mb-6">
          <BrandLogo size="lg" showTagline tagline={t.tagline} />
        </div>

        <Card>
          <h1 className="text-lg font-extrabold text-white">{t.auth.loginTitle}</h1>
          <p className="mt-1 text-xs text-slate-300">{t.auth.loginSubtitle}</p>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <InputField
              id="login-email"
              label={t.auth.emailLabel}
              type="email"
              autoComplete="email"
              placeholder={t.auth.emailPlaceholder}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
            />
            <InputField
              id="login-password"
              label={t.auth.passwordLabel}
              type="password"
              autoComplete="current-password"
              placeholder={t.auth.passwordPlaceholder}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
            />

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-brand-500/35 bg-brand-600/15 p-3 text-xs text-slate-100"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" fullWidth>
              {t.common.signIn}
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-300">
            {t.auth.newToApp}{' '}
            <Link
              to="/signup"
              className="inline-flex min-h-[44px] items-center px-1 font-semibold text-brand-400 hover:text-white"
            >
              {t.auth.createAccountLink}
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
}
