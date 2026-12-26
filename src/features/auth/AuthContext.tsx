import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { useI18n } from '@/i18n/I18nContext';
import type { Locale } from '@/i18n/translations';
import type { Profile } from '@/types/database';
import { fetchProfileById, normalizeUsername } from '@/features/profile/profileService';

export interface SignUpParams {
  email: string;
  password: string;
  displayName: string;
  username: string;
  preferredLocale: Locale;
}

export interface SignUpResult {
  error: string | null;
  needsEmailConfirmation: boolean;
}

export interface SignInParams {
  email: string;
  password: string;
}

export interface SignInResult {
  error: string | null;
}

export interface SignOutResult {
  error: string | null;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  isProfileLoading: boolean;
  signUp: (params: SignUpParams) => Promise<SignUpResult>;
  signIn: (params: SignInParams) => Promise<SignInResult>;
  signOut: () => Promise<SignOutResult>;
  refreshProfile: () => Promise<void>;
  setProfileState: (next: Profile | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { applyAccountLocale, restoreGuestLocale } = useI18n();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(supabase));
  const [isProfileLoading, setIsProfileLoading] = useState<boolean>(false);

  const activeUserIdRef = useRef<string | null>(null);
  const syncedLocaleUserIdRef = useRef<string | null>(null);
  const wasAuthenticatedRef = useRef<boolean>(false);

  const loadProfileForUser = useCallback(
    async (userId: string) => {
      setIsProfileLoading(true);
      try {
        let fetched = await fetchProfileById(userId);
        if (!fetched && activeUserIdRef.current === userId) {
          // Brief retry in case signup trigger is still committing
          await new Promise((resolve) => setTimeout(resolve, 450));
          if (activeUserIdRef.current !== userId) return;
          fetched = await fetchProfileById(userId);
        }

        if (activeUserIdRef.current !== userId) return;

        setProfile(fetched);

        if (fetched && syncedLocaleUserIdRef.current !== userId) {
          syncedLocaleUserIdRef.current = userId;
          applyAccountLocale(fetched.preferred_locale);
        }
      } finally {
        if (activeUserIdRef.current === userId) {
          setIsProfileLoading(false);
        }
      }
    },
    [applyAccountLocale]
  );

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    const handleSessionChange = (nextSession: Session | null) => {
      if (!isMounted) return;
      setSession(nextSession);

      const nextUserId = nextSession?.user?.id ?? null;
      activeUserIdRef.current = nextUserId;

      if (nextUserId) {
        wasAuthenticatedRef.current = true;
        void loadProfileForUser(nextUserId);
      } else {
        setProfile(null);
        setIsProfileLoading(false);
        syncedLocaleUserIdRef.current = null;
        if (wasAuthenticatedRef.current) {
          wasAuthenticatedRef.current = false;
          restoreGuestLocale();
        }
      }
    };

    supabase.auth
      .getSession()
      .then(({ data }) => {
        handleSessionChange(data.session ?? null);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      handleSessionChange(nextSession);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfileForUser, restoreGuestLocale]);

  const signUp = useCallback(
    async ({
      email,
      password,
      displayName,
      username,
      preferredLocale,
    }: SignUpParams): Promise<SignUpResult> => {
      if (!supabase) {
        return {
          error: 'Supabase is not configured.',
          needsEmailConfirmation: false,
        };
      }

      const cleanUsername = normalizeUsername(username);
      const emailRedirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo,
          data: {
            display_name: displayName.trim(),
            username: cleanUsername,
            preferred_locale: preferredLocale,
          },
        },
      });

      if (error) {
        return { error: error.message, needsEmailConfirmation: false };
      }

      const needsEmailConfirmation = Boolean(data.user && !data.session);
      return { error: null, needsEmailConfirmation };
    },
    []
  );

  const signIn = useCallback(
    async ({ email, password }: SignInParams): Promise<SignInResult> => {
      if (!supabase) {
        return { error: 'Supabase is not configured.' };
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        return { error: error.message };
      }

      return { error: null };
    },
    []
  );

  const signOut = useCallback(async (): Promise<SignOutResult> => {
    let errorMessage: string | null = null;

    try {
      if (supabase) {
        const { error } = await supabase.auth.signOut();
        if (error) {
          errorMessage = error.message;
          try {
            await supabase.auth.signOut({ scope: 'local' });
          } catch {
            // Local cleanup fallback failed; React state still clears in finally
          }
        }
      }
    } catch (err) {
      errorMessage =
        err instanceof Error ? err.message : 'Unable to complete sign out.';
      if (supabase) {
        try {
          await supabase.auth.signOut({ scope: 'local' });
        } catch {
          // Local cleanup fallback failed; React state still clears in finally
        }
      }
    } finally {
      activeUserIdRef.current = null;
      syncedLocaleUserIdRef.current = null;
      setSession(null);
      setProfile(null);
      setIsProfileLoading(false);
      if (wasAuthenticatedRef.current) {
        wasAuthenticatedRef.current = false;
        restoreGuestLocale();
      }
    }

    return { error: errorMessage };
  }, [restoreGuestLocale]);

  const refreshProfile = useCallback(async () => {
    if (session?.user) {
      await loadProfileForUser(session.user.id);
    }
  }, [session, loadProfileForUser]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        isLoading,
        isProfileLoading,
        signUp,
        signIn,
        signOut,
        refreshProfile,
        setProfileState: setProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
