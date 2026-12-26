-- ============================================================================
-- GlimfyChat Stage 2 — Migration 001 (Hardened): Profiles, Triggers & Strict RLS
-- File: supabase/migrations/20261226_001_profiles_rls.sql
-- Safe & Idempotent: Can be re-run safely in Supabase SQL Editor.
-- ============================================================================

-- 1. Create public.profiles table (no private email stored here)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  username text NOT NULL,
  display_name text NOT NULL,
  bio text NOT NULL DEFAULT '',
  avatar_url text,
  preferred_locale text NOT NULL DEFAULT 'en',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT profiles_username_unique UNIQUE (username),
  CONSTRAINT profiles_username_format CHECK (username ~ '^[a-z0-9_]{3,24}$'),
  CONSTRAINT profiles_display_name_length CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 50),
  CONSTRAINT profiles_bio_length CHECK (char_length(bio) <= 160),
  CONSTRAINT profiles_locale_valid CHECK (preferred_locale IN ('en', 'hi', 'mr')),
  CONSTRAINT profiles_avatar_url_https CHECK (avatar_url IS NULL OR avatar_url ~ '^https://')
);

-- Ensure timestamptz defaults use now() even if table pre-existed
ALTER TABLE public.profiles
  ALTER COLUMN created_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET DEFAULT now();

-- Enforce case-insensitive uniqueness on username at database level
CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower_uidx
  ON public.profiles (lower(username));

-- 2. Least-privilege column-level permissions (defense-in-depth alongside RLS)
--    - No anon access
--    - No client INSERT (profiles are created strictly by signup trigger)
--    - No client DELETE
--    - Client UPDATE restricted strictly to editable profile columns (id, created_at, updated_at immutable by client)
REVOKE ALL ON TABLE public.profiles FROM PUBLIC;
REVOKE ALL ON TABLE public.profiles FROM anon;
REVOKE ALL ON TABLE public.profiles FROM authenticated;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (username, display_name, bio, avatar_url, preferred_locale)
  ON TABLE public.profiles TO authenticated;

-- 3. Enable strict Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 4. Idempotent RLS Policies (SELECT + self-only UPDATE; no INSERT or DELETE policy)
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;

DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;
CREATE POLICY "Authenticated users can view profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 5. Automatic updated_at timestamp trigger (uses now() directly for timestamptz)
CREATE OR REPLACE FUNCTION public.set_profiles_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.set_profiles_updated_at() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profiles_updated_at();

-- 6. Concurrency-safe automatic profile creation trigger on auth.users signup
--    - SECURITY DEFINER with empty search_path (all objects schema-qualified)
--    - Handles concurrent duplicate username races via unique_violation catch
--    - Never overwrites another user's profile (ON CONFLICT (id) DO NOTHING only)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  raw_name text;
  raw_handle text;
  clean_handle text;
  candidate_handle text;
  raw_locale text;
  safe_locale text;
  uid_hex text;
  attempt integer := 0;
BEGIN
  uid_hex := replace(NEW.id::text, '-', '');

  raw_name := COALESCE(
    NULLIF(btrim(NEW.raw_user_meta_data ->> 'display_name'), ''),
    'GlimfyChat User'
  );
  raw_name := left(raw_name, 50);

  raw_locale := lower(COALESCE(NEW.raw_user_meta_data ->> 'preferred_locale', 'en'));
  IF raw_locale IN ('en', 'hi', 'mr') THEN
    safe_locale := raw_locale;
  ELSE
    safe_locale := 'en';
  END IF;

  raw_handle := lower(COALESCE(NEW.raw_user_meta_data ->> 'username', ''));
  clean_handle := regexp_replace(raw_handle, '[^a-z0-9_]', '', 'g');
  clean_handle := left(clean_handle, 24);

  IF char_length(clean_handle) < 3 THEN
    clean_handle := 'u_' || left(uid_hex, 16);
  END IF;

  candidate_handle := clean_handle;

  LOOP
    BEGIN
      INSERT INTO public.profiles (id, username, display_name, preferred_locale)
      VALUES (NEW.id, candidate_handle, raw_name, safe_locale)
      ON CONFLICT (id) DO NOTHING;

      EXIT;
    EXCEPTION
      WHEN unique_violation THEN
        attempt := attempt + 1;
        IF attempt = 1 THEN
          -- Deterministic high-entropy fallback from user's UUID (18 chars, fits 3..24)
          candidate_handle := 'u_' || left(uid_hex, 16);
        ELSIF attempt <= 5 THEN
          -- Additional collision-resistant fallback using UUID + attempt hash
          candidate_handle := 'u_' || left(md5(uid_hex || ':' || attempt::text), 16);
        ELSE
          RAISE;
        END IF;
    END;
  END LOOP;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
