-- ============================================================================
-- GlimfyChat Stage 4.2 — Migration 005:
-- Follow System — user_follows Table, Strict RLS, Indexes & Summary RPC
-- File: supabase/migrations/20261226_005_follow_system.sql
-- Safe & Idempotent: Can be re-run safely in Supabase SQL Editor.
--
-- Security & Isolation Guarantees:
-- - Does NOT modify Migration 001, 002, 003, or 004 files, tables, triggers,
--   RPCs, or existing RLS policies (self-only SELECT RLS on public.profiles
--   and private public.user_rate_limits remain strictly intact).
-- - Final security enforcement lives in PostgreSQL: composite PRIMARY KEY,
--   CHECK (follower_id <> following_id), least-privilege table grants, and
--   strict row-level security (RLS) on public.user_follows.
-- - Uses static parameterized PL/pgSQL queries only (zero dynamic SQL).
-- - SECURITY DEFINER with STABLE, SET search_path = '', and fully
--   schema-qualified object references (public.*, pg_catalog.*, auth.uid()).
-- - PUBLIC execute is revoked; EXECUTE on get_follow_summaries is granted
--   only to anon and authenticated.
--
-- Public Counts Scraping & Enumeration Risk Disclosure:
-- - In Stage 4.2, followers_count and following_count are intentionally kept
--   public (callable by both anon and authenticated) so guest visitors and
--   logged-in users can view creator stats on Explore and /u/:username.
-- - IMPORTANT: The 30 UUID array cap on public.get_follow_summaries is a
--   PER-REQUEST payload/resource limit ONLY; it is NOT complete scraping
--   protection against automated scripts issuing repeated requests.
-- - Mitigations in Stage 4.2 (100% free tier):
--     1. Strict 4-field output only (profile_id, followers_count,
--        following_count, is_following) — zero private profile fields and
--        zero follower/following identity lists exposed.
--     2. Per-request cap of 30 UUIDs (checked before deduplication) and
--        deduplication guaranteeing at most 1 summary row per profile_id.
--     3. Strict self-only SELECT RLS on public.user_follows so clients cannot
--        dump another user's follow graph directly.
-- - Future Defense-in-Depth Option:
--     If automated scraping or high-frequency polling abuse occurs in
--     production, add server-side rate limiting (e.g., edge/API rate limiter
--     or DB-backed request throttling) and/or restrict EXECUTE on
--     public.get_follow_summaries to authenticated users only.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Table: public.user_follows
--    - Composite PK (follower_id, following_id) prevents duplicate follows
--      (PostgreSQL SQLSTATE 23505).
--    - CHECK (follower_id <> following_id) prevents self-follows
--      (PostgreSQL SQLSTATE 23514).
--    - ON DELETE CASCADE cleans up edges if a profile is deleted.
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.user_follows (
  follower_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CONSTRAINT user_follows_pkey PRIMARY KEY (follower_id, following_id),
  CONSTRAINT user_follows_no_self_follow CHECK (follower_id <> following_id)
);

-- ----------------------------------------------------------------------------
-- 2. Indexes on public.user_follows
--    - user_follows_following_created_idx supports followers_count lookups
--      and future paginated followers lists.
--    - user_follows_follower_created_idx supports following_count lookups
--      and future paginated following lists.
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS user_follows_following_created_idx
  ON public.user_follows (following_id, created_at DESC, follower_id DESC);

CREATE INDEX IF NOT EXISTS user_follows_follower_created_idx
  ON public.user_follows (follower_id, created_at DESC, following_id DESC);

-- ----------------------------------------------------------------------------
-- 3. Least-Privilege Grants & Strict RLS on public.user_follows
--    - Zero anon table access (guests cannot follow, unfollow, or read raw
--      follow rows).
--    - Zero UPDATE grant (follow rows are immutable; only INSERT/DELETE).
--    - Column-scoped INSERT (follower_id, following_id) prevents client
--      tampering with created_at.
-- ----------------------------------------------------------------------------

REVOKE ALL ON TABLE public.user_follows FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT (follower_id, following_id), DELETE
  ON TABLE public.user_follows
  TO authenticated;

ALTER TABLE public.user_follows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_follows_select_own" ON public.user_follows;
CREATE POLICY "user_follows_select_own"
  ON public.user_follows
  FOR SELECT
  TO authenticated
  USING (auth.uid() = follower_id);

DROP POLICY IF EXISTS "user_follows_insert_own" ON public.user_follows;
CREATE POLICY "user_follows_insert_own"
  ON public.user_follows
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = follower_id
    AND follower_id <> following_id
  );

DROP POLICY IF EXISTS "user_follows_delete_own" ON public.user_follows;
CREATE POLICY "user_follows_delete_own"
  ON public.user_follows
  FOR DELETE
  TO authenticated
  USING (auth.uid() = follower_id);

-- ----------------------------------------------------------------------------
-- 4. Scoped Read-Only RPC: public.get_follow_summaries
--    - Batch fetches followers_count (BIGINT), following_count (BIGINT), and
--      viewer's is_following status for up to 30 profile IDs per request.
--    - Deduplicates duplicate UUIDs in p_profile_ids and joins public.profiles
--      so at most ONE summary row is returned per valid profile_id.
--    - For anon callers (auth.uid() IS NULL), is_following is always false.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_follow_summaries(
  p_profile_ids uuid[]
)
RETURNS TABLE (
  profile_id uuid,
  followers_count bigint,
  following_count bigint,
  is_following boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_total integer;
BEGIN
  IF p_profile_ids IS NULL THEN
    RETURN;
  END IF;

  v_total := pg_catalog.cardinality(p_profile_ids);
  IF v_total = 0 THEN
    RETURN;
  END IF;

  -- Per-request cap checked BEFORE deduplication to bound per-call work.
  -- Note: This is a per-request limit, not complete scraping protection.
  IF v_total > 30 THEN
    RAISE EXCEPTION 'INVALID_PROFILE_IDS'
      USING ERRCODE = '22023',
            HINT = 'At most 30 profile IDs may be requested per call.';
  END IF;

  RETURN QUERY
  WITH dedup_ids AS (
    SELECT DISTINCT u.id
      FROM pg_catalog.unnest(p_profile_ids) AS u(id)
     WHERE u.id IS NOT NULL
  )
  SELECT
    p.id AS profile_id,
    (
      SELECT pg_catalog.count(*)::bigint
        FROM public.user_follows uf
       WHERE uf.following_id = p.id
    ) AS followers_count,
    (
      SELECT pg_catalog.count(*)::bigint
        FROM public.user_follows uf
       WHERE uf.follower_id = p.id
    ) AS following_count,
    CASE
      WHEN v_uid IS NULL THEN false
      ELSE EXISTS (
        SELECT 1
          FROM public.user_follows uf
         WHERE uf.follower_id = v_uid
           AND uf.following_id = p.id
      )
    END AS is_following
  FROM dedup_ids d
  INNER JOIN public.profiles p
    ON p.id = d.id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_follow_summaries(uuid[])
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_follow_summaries(uuid[])
  TO anon, authenticated;
