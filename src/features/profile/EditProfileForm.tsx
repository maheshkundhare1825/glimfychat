import { useState, type FormEvent } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { InputField } from '@/components/ui/InputField';
import { useI18n } from '@/i18n/I18nContext';
import { LOCALE_LABELS, type Locale } from '@/i18n/translations';
import type { Profile } from '@/types/database';
import {
  isValidUsername,
  normalizeUsername,
  updateOwnProfile,
} from '@/features/profile/profileService';

const LOCALES: Locale[] = ['en', 'hi', 'mr'];

interface EditProfileFormProps {
  profile: Profile;
  onSaved: (updated: Profile) => void;
  onCancel: () => void;
}

export function EditProfileForm({ profile, onSaved, onCancel }: EditProfileFormProps) {
  const { t, setLocale } = useI18n();
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [preferredLocale, setPreferredLocale] = useState<Locale>(profile.preferred_locale);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedNotice('');

    const cleanName = displayName.trim();
    const cleanHandle = normalizeUsername(username);
    const cleanBio = bio.trim();

    if (cleanName.length < 1 || cleanName.length > 50) {
      setError(t.profile.displayNameError);
      return;
    }

    if (!isValidUsername(cleanHandle)) {
      setError(t.auth.usernameFormatError);
      return;
    }

    if (cleanBio.length > 160) {
      setError(t.profile.bioTooLongError);
      return;
    }

    setIsSaving(true);
    try {
      const result = await updateOwnProfile(profile.id, {
        display_name: cleanName,
        username: cleanHandle,
        bio: cleanBio,
        preferred_locale: preferredLocale,
      });

      if (result.errorCode === 'duplicate_username') {
        setError(t.profile.duplicateUsernameError);
        return;
      }

      if (result.errorCode || !result.profile) {
        setError(t.profile.saveFailedError);
        return;
      }

      setLocale(result.profile.preferred_locale);
      setSavedNotice(t.profile.savedSuccess);
      onSaved(result.profile);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 text-left">
      <InputField
        id="edit-display-name"
        label={t.auth.displayNameLabel}
        type="text"
        maxLength={50}
        value={displayName}
        onChange={(e) => {
          setDisplayName(e.target.value);
          if (error) setError('');
        }}
      />

      <InputField
        id="edit-username"
        label={t.auth.usernameLabel}
        type="text"
        maxLength={24}
        helperText={t.auth.usernameHelper}
        value={username}
        onChange={(e) => {
          setUsername(e.target.value);
          if (error) setError('');
        }}
      />

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="edit-bio"
            className="block text-xs font-semibold text-slate-200"
          >
            {t.profile.bioLabel}
          </label>
          <span className="text-[11px] text-slate-400">{bio.length}/160</span>
        </div>
        <textarea
          id="edit-bio"
          rows={3}
          maxLength={160}
          placeholder={t.profile.bioPlaceholder}
          value={bio}
          onChange={(e) => {
            setBio(e.target.value);
            if (error) setError('');
          }}
          className="w-full rounded-2xl border border-white/15 bg-navy-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 transition focus:border-brand-400 focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <span className="block text-xs font-semibold text-slate-200">
          {t.profile.languageLabel}
        </span>
        <div className="grid grid-cols-3 gap-2">
          {LOCALES.map((loc) => {
            const active = preferredLocale === loc;
            return (
              <button
                key={loc}
                type="button"
                onClick={() => setPreferredLocale(loc)}
                aria-pressed={active}
                className={`inline-flex min-h-[44px] items-center justify-center rounded-2xl border text-xs font-semibold transition ${
                  active
                    ? 'border-brand-400 bg-brand-600/25 text-white'
                    : 'border-white/15 bg-navy-950/80 text-slate-300 hover:border-white/30 hover:text-white'
                }`}
              >
                {LOCALE_LABELS[loc]}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-100"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs text-emerald-100"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <Button type="button" variant="secondary" fullWidth onClick={onCancel} disabled={isSaving}>
          {t.common.cancel}
        </Button>
        <Button type="submit" variant="primary" fullWidth disabled={isSaving}>
          {isSaving ? t.profile.saving : t.profile.saveChanges}
        </Button>
      </div>
    </form>
  );
}
