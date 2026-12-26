import { supabase } from '@/lib/supabase';
import type { Locale } from '@/i18n/translations';
import type { Profile, ProfileUpdateInput } from '@/types/database';

const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/^@+/, '');
}

export function isValidUsername(username: string): boolean {
  return USERNAME_REGEX.test(username);
}

function toSafeLocale(value: string): Locale {
  if (value === 'hi' || value === 'mr') {
    return value;
  }
  return 'en';
}

function mapRowToProfile(row: {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  preferred_locale: string;
  created_at: string;
  updated_at: string;
}): Profile {
  return {
    id: row.id,
    username: row.username,
    display_name: row.display_name,
    bio: row.bio,
    avatar_url: row.avatar_url,
    preferred_locale: toSafeLocale(row.preferred_locale),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function fetchProfileById(userId: string): Promise<Profile | null> {
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, display_name, bio, avatar_url, preferred_locale, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return mapRowToProfile(data);
}

export type ProfileUpdateErrorCode =
  | 'not_configured'
  | 'invalid_input'
  | 'duplicate_username'
  | 'unknown';

export interface ProfileUpdateResult {
  profile: Profile | null;
  errorCode: ProfileUpdateErrorCode | null;
}

export async function updateOwnProfile(
  userId: string,
  input: ProfileUpdateInput
): Promise<ProfileUpdateResult> {
  if (!supabase) {
    return { profile: null, errorCode: 'not_configured' };
  }

  const cleanUsername = normalizeUsername(input.username);
  const cleanDisplayName = input.display_name.trim();
  const cleanBio = input.bio.trim();

  if (
    !isValidUsername(cleanUsername) ||
    cleanDisplayName.length < 1 ||
    cleanDisplayName.length > 50 ||
    cleanBio.length > 160
  ) {
    return { profile: null, errorCode: 'invalid_input' };
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      username: cleanUsername,
      display_name: cleanDisplayName,
      bio: cleanBio,
      preferred_locale: input.preferred_locale,
    })
    .eq('id', userId)
    .select('id, username, display_name, bio, avatar_url, preferred_locale, created_at, updated_at')
    .single();

  if (error) {
    if (error.code === '23505') {
      return { profile: null, errorCode: 'duplicate_username' };
    }
    return { profile: null, errorCode: 'unknown' };
  }

  return { profile: mapRowToProfile(data), errorCode: null };
}
