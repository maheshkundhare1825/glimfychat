import { Link } from 'react-router-dom';
import { Film, Lock, Mic } from 'lucide-react';
import { getButtonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LoadingState } from '@/components/ui/LoadingState';
import { StageBadge } from '@/components/ui/StageBadge';
import { useAuth } from '@/features/auth/AuthContext';
import { CreatePostForm } from '@/features/feed/CreatePostForm';
import { useI18n } from '@/i18n/I18nContext';

export function CreatePage() {
  const { t } = useI18n();
  const { user, isLoading } = useAuth();

  const futureFormats = [
    {
      title: t.feed.shortVideoTitle,
      description: t.feed.shortVideoDesc,
      icon: Film,
    },
    {
      title: t.feed.liveAudioTitle,
      description: t.feed.liveAudioDesc,
      icon: Mic,
    },
  ];

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold tracking-tight text-white">
            {t.create.title}
          </h1>
          <StageBadge label={t.feed.liveBadge} tone="emerald" />
        </div>
        <p className="text-xs text-slate-300">{t.create.subtitle}</p>
      </header>

      {isLoading ? (
        <div className="py-10">
          <LoadingState label={t.common.loading} />
        </div>
      ) : user ? (
        <CreatePostForm />
      ) : (
        <Card className="space-y-3 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600/20 text-brand-400">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-extrabold text-white">
            {t.feed.guestCreateTitle}
          </h2>
          <p className="mx-auto max-w-xs text-xs leading-relaxed text-slate-300">
            {t.feed.guestCreateBody}
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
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
      )}

      <div className="space-y-2.5 pt-1">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          {t.feed.futureFormatsTitle}
        </h2>
        {futureFormats.map(({ title, description, icon: Icon }) => (
          <Card key={title} className="flex items-start gap-3.5 opacity-80">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-600/20 text-brand-400">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">{title}</h3>
                <StageBadge label={t.feed.futureStageBadge} tone="slate" />
              </div>
              <p className="text-xs leading-relaxed text-slate-300">{description}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
