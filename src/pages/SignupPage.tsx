import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InputField } from '@/components/ui/InputField';
import { appEnv } from '@/lib/env';
import { useI18n } from '@/i18n/I18nContext';

export function SignupPage() {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !handle.trim() || !email.trim() || password.length < 8) {
      setNotice('Complete all fields and use a password of at least 8 characters.');
      return;
    }
    setNotice(
      appEnv.isSupabaseConfigured
        ? 'Account creation will be wired to Supabase Auth in Stage 2.'
        : 'Supabase is not configured yet. Real signup will be enabled in Stage 2 once .env.local is connected.'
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
          <h1 className="text-lg font-extrabold text-white">Create your account</h1>
          <p className="mt-1 text-xs text-slate-300">
            Join GlimfyChat — built for creators and communities worldwide.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
            <InputField
              id="signup-name"
              label="Display name"
              type="text"
              autoComplete="name"
              placeholder="Your name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (notice) setNotice('');
              }}
            />
            <InputField
              id="signup-handle"
              label="Username"
              type="text"
              autoComplete="username"
              placeholder="yourhandle"
              helperText="Letters, numbers, and underscores."
              value={handle}
              onChange={(e) => {
                setHandle(e.target.value);
                if (notice) setNotice('');
              }}
            />
            <InputField
              id="signup-email"
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (notice) setNotice('');
              }}
            />
            <InputField
              id="signup-password"
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (notice) setNotice('');
              }}
            />

            {notice && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-brand-500/35 bg-brand-600/15 p-3 text-xs text-slate-100"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
                <span>{notice}</span>
              </div>
            )}

            <Button type="submit" fullWidth>
              {t.common.signUp}
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-300">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-brand-400 hover:text-white">
              Log in
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
}
