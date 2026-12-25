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
      setError('Please enter both your email address and password.');
      return;
    }
    setError(
      appEnv.isSupabaseConfigured
        ? 'Authentication handlers will be wired in Stage 2.'
        : 'Supabase environment variables are not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local during Stage 2.'
    );
  };

  return (
    <div className="min-h-[100dvh] bg-navy-950">
      <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-5 py-8">
        <Link
          to="/"
          className="mb-6 inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.common.backHome}</span>
        </Link>

        <div className="mb-6">
          <BrandLogo size="lg" showTagline tagline={t.tagline} />
        </div>

        <Card>
          <h1 className="text-lg font-extrabold text-white">Log in to GlimfyChat</h1>
          <p className="mt-1 text-xs text-slate-300">
            Welcome back. Sign in to connect with your communities.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <InputField
              id="login-email"
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
            />
            <InputField
              id="login-password"
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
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

          <p className="mt-5 text-center text-xs text-slate-300">
            New to GlimfyChat?{' '}
            <Link to="/signup" className="font-semibold text-brand-400 hover:text-white">
              Create an account
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
}
