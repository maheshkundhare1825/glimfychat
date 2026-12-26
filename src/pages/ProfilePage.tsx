import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Database, Globe, LogOut, Mail, Pencil, UserRound } from 'lucide-react';
import { Button, getButtonClasses } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LoadingState } from '@/components/ui/LoadingState';
import { StageBadge } from '@/components/ui/StageBadge';
import { appEnv } from '@/lib/env';
import { useI18n } from '@/i18n/I18nContext';
import { LOCALE_LABELS } from '@/i18n/translations';
import { useAuth } from '@/features/auth/AuthContext';
import { EditProfileForm } from '@/features/profile/EditProfileForm';

export function ProfilePage() {
  const { t } = useI18n();
  const {
    user,
    profile,
    isLoading,
    isProfileLoading,
    signOut,
    refreshProfile,
    setProfileState,
  } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      setIsEditing(false);
      await signOut();
    } finally {
      setIsSigningOut(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-12">
        <LoadingState label={t.profile.loadingProfile} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {user ? (
        <Card className="space-y-4">
          {isProfileLoading && !profile ? (
            <div className="py-6">
              <LoadingState label={t.profile.loadingProfile} />
            </div>
          ) : profile ? (
            isEditing ? (
              <EditProfileForm
                profile={profile}
                onSaved={(updated) => {
                  setProfileState(updated);
                  setIsEditing(false);
                }}
                onCancel={() => setIsEditing(false)}
              />
            ) : (
              <>
                <div className="flex items-start gap-3.5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-600 to-brand-400 text-xl font-extrabold text-white shadow-glow">
                    {profile.display_name.slice(0, 1).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h1 className="truncate text-lg font-extrabold text-white">
                      {profile.display_name}
                    </h1>
                    <p className="truncate text-xs font-semibold text-brand-400">
                      @{profile.username}
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-navy-950/70 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                      <Globe className="h-3 w-3 text-brand-400" aria-hidden="true" />
                      <span>
                        {t.profile.languageLabel}: {LOCALE_LABELS[profile.preferred_locale]}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-200">
                  {profile.bio || (
                    <span className="text-slate-400">{t.profile.noBioYet}</span>
                  )}
                </p>

                {user.email && (
                  <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-navy-950/60 px-3 py-2.5 text-xs text-slate-300">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-brand-400" aria-hidden="true" />
                    <span className="truncate">{user.email}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Button
                    type="button"
                    variant="primary"
                    fullWidth
                    onClick={() => setIsEditing(true)}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    <span>{t.profile.editProfile}</span>
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"
                    fullWidth
                    disabled={isSigningOut}
                    onClick={handleSignOut}
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{isSigningOut ? t.common.signingOut : t.common.signOut}</span>
                  </Button>
                </div>
              </>
            )
          ) : (
            <div className="space-y-3 py-4 text-center">
              <p className="text-xs text-slate-300">{t.profile.profileUnavailable}</p>
              <div className="flex items-center justify-center gap-2.5">
                <Button type="button" variant="primary" onClick={() => void refreshProfile()}>
                  {t.common.retry}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isSigningOut}
                  onClick={handleSignOut}
                >
                  {t.common.signOut}
                </Button>
              </div>
            </div>
          )}
        </Card>
      ) : (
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
      )}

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
