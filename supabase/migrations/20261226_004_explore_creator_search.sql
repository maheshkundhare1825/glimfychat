-- ============================================================================
-- GlimfyChat Stage 4.1 — Migration 004:
-- Explore & Creator Search — Scoped Read-Only RPCs & Discovery Index
-- File: supabase/migrations/20261226_004_explore_creator_search.sql
-- Safe & Idempotent: Can be re-run safely in Supabase SQL Editor.
--
-- Security & Isolation Guarantees:
-- - Does NOT modify Migration 001, 002, or 003 files, tables, triggers, or
--   existing RLS policies (self-only SELECT RLS on public.profiles remains
--   strictly intact).
-- - Does NOT expose private columns (email, preferred_locale, updated_at) or
--   private tables (public.user_rate_limits).
-- - Uses static parameterized PL/pgSQL queries only (zero dynamic SQL).
-- - SECURITY DEFINER with SET search_path = '' and fully schema-qualified
--   object references.
-- - PUBLIC execute is revoked; EXECUTE is granted only to anon, authenticated.
--
-- Scraping & Enumeration Risk Disclosure:
-- - Because GlimfyChat supports public guest browsing (anon) and creator
--   discovery (authenticated), public.search_creators and
--   public.get_public_profile are intentionally callable by anon and
--   authenticated roles. Any public creator directory carries an inherent
--   automated scraping / profile enumeration risk.
-- - Mitigations enforced in Migration 004 (100% free tier):
--     1. Strict 7-field public-only projection (no email, locale, updated_at,
--        or rate-limit metadata).
--     2. Hard server-side row cap of 30 rows per call + composite cursor
--        pagination (created_at DESC, id DESC).
--     3. Strict query length cap (max 50 chars), LIKE wildcard escaping
--        ('\', '%', '_'), and regex validation on get_public_profile.
--     4. Future defense-in-depth option if scraping abuse occurs: add edge
--        rate-limiting or restrict EXECUTE to authenticated role only.
--
-- Search Index Performance & Scalability Limitations:
-- - Existing unique index profiles_username_lower_uidx (Migration 001) serves
--   exact case-insensitive equality lookups in get_public_profile.
-- - Existing index posts_author_cursor_idx (Migration 002) serves the
--   per-creator posts_count subquery on posts(author_id).
-- - profiles_explore_cursor_idx (created_at DESC, id DESC) serves default
--   Explore discovery pagination when p_query is NULL/empty.
-- - IMPORTANT LIMITATION: Substring matching (`LIKE '%query%'`) with a leading
--   wildcard CANNOT use standard B-tree or text_pattern_ops indexes. For
--   non-empty search queries, PostgreSQL performs a sequential/filtered scan
--   over public.profiles whose cost grows linearly O(N) with total profiles.
-- - No live EXPLAIN ANALYZE plan has been measured on production data yet;
--   acceptable latency for sequential scans on small tables is an estimate
--   only. When production growth and EXPLAIN ANALYZE warrant optimization,
--   a future migration can enable pg_trgm and add GIN (gin_trgm_ops) indexes
--   on lower(username) and lower(display_name) without changing RPC signatures.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Discovery Pagination Index on public.profiles
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS profiles_explore_cursor_idx
  ON public.profiles (created_at DESC, id DESC);

-- ----------------------------------------------------------------------------
-- 2. Scoped Read-Only RPC: public.search_creators
--    - Searches creators by username or display_name (case-insensitive).
--    - When p_query is NULL/blank, returns newest public creators for Explore.
--    - Excludes the currently authenticated user (pr.id <> auth.uid()).
--    - Returns ONLY 7 safe public fields.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.search_creators(
  p_query text DEFAULT NULL,
  p_cursor_created_at timestamptz DEFAULT NULL,
  p_cursor_id uuid DEFAULT NULL,
  p_limit integer DEFAULT 15
)
RETURNS TABLE (
  id uuid,
  username text,
  display_name text,
  avatar_url text,
  bio text,
  posts_count integer,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 15), 1), 30);
  v_uid uuid := auth.uid();
  v_query text;
  v_escaped text;
  v_pattern text;
BEGIN
  IF (p_cursor_created_at IS NULL) <> (p_cursor_id IS NULL) THEN
    RAISE EXCEPTION 'INVALID_CURSOR'
      USING ERRCODE = '22023',
            HINT = 'Both p_cursor_created_at and p_cursor_id must be provided together, or both omitted.';
  END IF;

  v_query := pg_catalog.ltrim(pg_catalog.btrim(COALESCE(p_query, '')), '@');

  IF pg_catalog.char_length(v_query) > 50 THEN
    RAISE EXCEPTION 'INVALID_QUERY'
      USING ERRCODE = '22023',
            HINT = 'Search query must be 50 characters or fewer.';
  END IF;

  IF v_query <> '' THEN
    v_escaped := pg_catalog.replace(
      pg_catalog.replace(
        pg_catalog.replace(pg_catalog.lower(v_query), '\', '\\'),
        '%', '\%'
      ),
      '_', '\_'
    );
    v_pattern := '%' || v_escaped || '%';
  ELSE
    v_pattern := NULL;
  END IF;

  RETURN QUERY
  SELECT
    pr.id,
    pr.username,
    pr.display_name,
    pr.avatar_url,
    pr.bio,
    (
      SELECT pg_catalog.count(*)::integer
        FROM public.posts p
       WHERE p.author_id = pr.id
    ) AS posts_count,
    pr.created_at
  FROM public.profiles pr
  WHERE (v_uid IS NULL OR pr.id <> v_uid)
    AND (
      v_pattern IS NULL
      OR pg_catalog.lower(pr.username) LIKE v_pattern ESCAPE '\'
      OR pg_catalog.lower(pr.display_name) LIKE v_pattern ESCAPE '\'
    )
    AND (
      (p_cursor_created_at IS NULL AND p_cursor_id IS NULL)
      OR (pr.created_at, pr.id) < (p_cursor_created_at, p_cursor_id)
    )
  ORDER BY pr.created_at DESC, pr.id DESC
  LIMIT v_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.search_creators(text, timestamptz, uuid, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.search_creators(text, timestamptz, uuid, integer)
  TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Scoped Read-Only RPC: public.get_public_profile
--    - Fetches a single creator's public profile by username for /u/:username.
--    - Validates username format before querying; returns empty set if invalid
--      or not found (no enumeration error oracle).
--    - Returns ONLY 7 safe public fields.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_public_profile(
  p_username text
)
RETURNS TABLE (
  id uuid,
  username text,
  display_name text,
  avatar_url text,
  bio text,
  posts_count integer,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_username text;
BEGIN
  v_username := pg_catalog.lower(
    pg_catalog.ltrim(pg_catalog.btrim(COALESCE(p_username, '')), '@')
  );

  IF v_username !~ '^[a-z0-9_]{3,24}$' THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    pr.id,
    pr.username,
    pr.display_name,
    pr.avatar_url,
    pr.bio,
    (
      SELECT pg_catalog.count(*)::integer
        FROM public.posts p
       WHERE p.author_id = pr.id
    ) AS posts_count,
    pr.created_at
  FROM public.profiles pr
  WHERE pg_catalog.lower(pr.username) = v_username
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_profile(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_profile(text)
  TO anon, authenticated;
