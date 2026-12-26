-- ============================================================================
-- GlimfyChat Stage 3 — Migration 003:
-- Security Remediation — Private Server-Side Cooldown Ledger &
-- Tightened Direct-Table SELECT RLS Policies
-- File: supabase/migrations/20261226_003_security_remediation.sql
-- Safe & Idempotent: Can be re-run safely in Supabase SQL Editor.
-- Note: Does NOT modify Migration 001 or Migration 002 files, Stage 2 auth
--       triggers, profile columns, or public feed/comment RPC signatures.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Private Server-Side Cooldown Ledger (Medium #1 Fix)
--    - Tracks last_post_at and last_comment_at per user independently of
--      public.posts and public.post_comments so deleting content cannot
--      reset or bypass server-side cooldowns.
--    - Zero direct client privileges + RLS enabled with no client policies.
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.user_rate_limits (
  user_id uuid PRIMARY KEY REFERENCES public.profiles (id) ON DELETE CASCADE,
  last_post_at timestamptz,
  last_comment_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

REVOKE ALL ON TABLE public.user_rate_limits FROM PUBLIC, anon, authenticated;
ALTER TABLE public.user_rate_limits ENABLE ROW LEVEL SECURITY;

-- One-time idempotent backfill so users with recent activity prior to
-- Migration 003 are immediately covered by the ledger.
INSERT INTO public.user_rate_limits (user_id, last_post_at, last_comment_at, updated_at)
SELECT
  pr.id,
  (SELECT pg_catalog.max(p.created_at) FROM public.posts p WHERE p.author_id = pr.id),
  (SELECT pg_catalog.max(c.created_at) FROM public.post_comments c WHERE c.author_id = pr.id),
  pg_catalog.now()
FROM public.profiles pr
WHERE EXISTS (SELECT 1 FROM public.posts p WHERE p.author_id = pr.id)
   OR EXISTS (SELECT 1 FROM public.post_comments c WHERE c.author_id = pr.id)
ON CONFLICT (user_id) DO UPDATE
  SET last_post_at = NULLIF(
        GREATEST(
          COALESCE(public.user_rate_limits.last_post_at, '-infinity'::timestamptz),
          COALESCE(EXCLUDED.last_post_at, '-infinity'::timestamptz)
        ),
        '-infinity'::timestamptz
      ),
      last_comment_at = NULLIF(
        GREATEST(
          COALESCE(public.user_rate_limits.last_comment_at, '-infinity'::timestamptz),
          COALESCE(EXCLUDED.last_comment_at, '-infinity'::timestamptz)
        ),
        '-infinity'::timestamptz
      ),
      updated_at = pg_catalog.now();

-- ----------------------------------------------------------------------------
-- 2. Concurrency-Safe SECURITY DEFINER Cooldown Triggers (Medium #1 Fix)
--    - SECURITY DEFINER with empty search_path and schema-qualified references.
--    - Strict auth.uid() author guard prevents impersonation.
--    - pg_advisory_xact_lock serializes concurrent requests per user/action.
--    - Because the ledger upsert runs inside the BEFORE INSERT transaction,
--      rolled-back inserts do not consume a user's cooldown, while committed
--      inserts retain their cooldown timestamp even if the row is deleted.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.enforce_post_cooldown()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now timestamptz;
  v_last_post_at timestamptz;
BEGIN
  IF auth.uid() IS NULL OR NEW.author_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'INVALID_AUTHOR'
      USING ERRCODE = '42501',
            HINT = 'Authenticated user must match author_id.';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('glimfychat:post_cooldown:' || NEW.author_id::text, 0)
  );

  v_now := pg_catalog.clock_timestamp();

  SELECT rl.last_post_at
    INTO v_last_post_at
    FROM public.user_rate_limits rl
   WHERE rl.user_id = NEW.author_id;

  IF v_last_post_at IS NOT NULL
     AND v_last_post_at > v_now - interval '15 seconds' THEN
    RAISE EXCEPTION 'RATE_LIMITED_POST'
      USING ERRCODE = 'P0001',
            HINT = 'Please wait 15 seconds before publishing another post.';
  END IF;

  INSERT INTO public.user_rate_limits (user_id, last_post_at, updated_at)
  VALUES (NEW.author_id, v_now, v_now)
  ON CONFLICT (user_id) DO UPDATE
    SET last_post_at = EXCLUDED.last_post_at,
        updated_at = EXCLUDED.updated_at;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_post_cooldown() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_posts_cooldown ON public.posts;
CREATE TRIGGER trg_posts_cooldown
  BEFORE INSERT ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_post_cooldown();

CREATE OR REPLACE FUNCTION public.enforce_comment_cooldown()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now timestamptz;
  v_last_comment_at timestamptz;
BEGIN
  IF auth.uid() IS NULL OR NEW.author_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'INVALID_AUTHOR'
      USING ERRCODE = '42501',
            HINT = 'Authenticated user must match author_id.';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('glimfychat:comment_cooldown:' || NEW.author_id::text, 0)
  );

  v_now := pg_catalog.clock_timestamp();

  SELECT rl.last_comment_at
    INTO v_last_comment_at
    FROM public.user_rate_limits rl
   WHERE rl.user_id = NEW.author_id;

  IF v_last_comment_at IS NOT NULL
     AND v_last_comment_at > v_now - interval '5 seconds' THEN
    RAISE EXCEPTION 'RATE_LIMITED_COMMENT'
      USING ERRCODE = 'P0001',
            HINT = 'Please wait 5 seconds before posting another comment.';
  END IF;

  INSERT INTO public.user_rate_limits (user_id, last_comment_at, updated_at)
  VALUES (NEW.author_id, v_now, v_now)
  ON CONFLICT (user_id) DO UPDATE
    SET last_comment_at = EXCLUDED.last_comment_at,
        updated_at = EXCLUDED.updated_at;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_comment_cooldown() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_post_comments_cooldown ON public.post_comments;
CREATE TRIGGER trg_post_comments_cooldown
  BEFORE INSERT ON public.post_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_comment_cooldown();

-- ----------------------------------------------------------------------------
-- 3. Tightened Direct-Table SELECT RLS Policies (Low #2 Remediation)
--    - Restricts direct PostgREST SELECT on profiles, posts, and post_comments
--      to the authenticated user's own rows only.
--    - Stage 2 profileService.ts only queries/updates auth.uid() = id.
--    - Stage 3 create/delete calls only return own rows (auth.uid() = author_id).
--    - Cross-user and guest reads continue working via SECURITY DEFINER RPCs
--      public.get_community_feed and public.get_post_comments, which expose
--      only public author fields (username, display_name, avatar_url).
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Authenticated users can view posts" ON public.posts;
DROP POLICY IF EXISTS "Users can view their own posts" ON public.posts;
CREATE POLICY "Users can view their own posts"
  ON public.posts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "Authenticated users can view comments" ON public.post_comments;
DROP POLICY IF EXISTS "Users can view their own comments" ON public.post_comments;
CREATE POLICY "Users can view their own comments"
  ON public.post_comments
  FOR SELECT
  TO authenticated
  USING (auth.uid() = author_id);
