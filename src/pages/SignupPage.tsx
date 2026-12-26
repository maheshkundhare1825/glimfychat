import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Info, MailCheck } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button, getButtonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InputField } from '@/components/ui/InputField';
import { appEnv } from '@/lib/env';
import { useI18n } from '@/i18n/I18nContext';
import { useAuth } from '@/features/auth/AuthContext';
import { isValidUsername, normalizeUsername } from '@/features/profile/profileService';

export function SignupPage() {
  const { locale, t } = useI18n();
  const { user, signUp } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/profile', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanHandle = normalizeUsername(handle);

    if (!cleanName || !cleanHandle || !email.trim() || password.length < 8) {
      setError(t.auth.signupValidationError);
      return;
    }

    if (!isValidUsername(cleanHandle)) {
      setError(t.auth.usernameFormatError);
      return;
    }

    if (!appEnv.isSupabaseConfigured) {
      setError(t.auth.signupSupabaseMissing);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signUp({
        email,
        password,
        displayName: cleanName,
        username: cleanHandle,
        preferredLocale: locale,
      });

      if (result.error) {
        setError(result.error);
        return;
      }

      if (result.needsEmailConfirmation) {
        setNeedsConfirmation(true);
        return;
      }

      navigate('/profile', { replace: true });
    } finally {
      setIsSubmitting(false);
    }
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

        {needsConfirmation ? (
          <Card className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
              <MailCheck className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-lg font-extrabold text-white">
              {t.auth.confirmEmailTitle}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {t.auth.confirmEmailBody}
            </p>
            <div className="mt-5">
              <Link
                to="/login"
                className={getButtonClasses({ variant: 'primary', fullWidth: true })}
              >
                {t.auth.goToLogin}
              </Link>
            </div>
          </Card>
        ) : (
          <Card>
            <h1 className="text-lg font-extrabold text-white">{t.auth.signupTitle}</h1>
            <p className="mt-1 text-xs text-slate-300">{t.auth.signupSubtitle}</p>

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
              <InputField
                id="signup-name"
                label={t.auth.displayNameLabel}
                type="text"
                autoComplete="name"
                maxLength={50}
                placeholder={t.auth.displayNamePlaceholder}
                value={name}
                disabled={isSubmitting}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
              />
              <InputField
                id="signup-handle"
                label={t.auth.usernameLabel}
                type="text"
                autoComplete="username"
                maxLength={24}
                placeholder={t.auth.usernamePlaceholder}
                helperText={t.auth.usernameHelper}
                value={handle}
                disabled={isSubmitting}
                onChange={(e) => {
                  setHandle(e.target.value);
                  if (error) setError('');
                }}
              />
              <InputField
                id="signup-email"
                label={t.auth.emailLabel}
                type="email"
                autoComplete="email"
                placeholder={t.auth.emailPlaceholder}
                value={email}
                disabled={isSubmitting}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
              />
              <InputField
                id="signup-password"
                label={t.auth.passwordLabel}
                type="password"
                autoComplete="new-password"
                placeholder={t.auth.newPasswordPlaceholder}
                value={password}
                disabled={isSubmitting}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
              />

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-100"
                >
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" fullWidth disabled={isSubmitting}>
                {isSubmitting ? t.auth.creatingAccount : t.common.signUp}
              </Button>
            </form>

            <p className="mt-4 text-center text-xs text-slate-300">
              {t.auth.alreadyHaveAccount}{' '}
              <Link
                to="/login"
                className="inline-flex min-h-[44px] items-center px-1 font-semibold text-brand-400 hover:text-white"
              >
                {t.auth.loginLink}
              </Link>
            </p>
          </Card>
        )}
      </main>
    </div>
  );
}
