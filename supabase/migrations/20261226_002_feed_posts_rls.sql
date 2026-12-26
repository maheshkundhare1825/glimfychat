-- ============================================================================
-- GlimfyChat Stage 3 — Migration 002 (Hardened v2):
-- Community Feed (posts, post_likes, post_comments), Atomic Counters,
-- Concurrency-Safe Cooldowns (with Author Guard), Strict RLS &
-- Scoped Read-Only RPCs (with Strict Cursor Validation)
-- File: supabase/migrations/20261226_002_feed_posts_rls.sql
-- Safe & Idempotent: Can be re-run safely in Supabase SQL Editor.
-- Note: Does NOT modify Stage 2 public.profiles table, RLS, grants, or triggers.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tables, Constraints & Indexes
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.posts (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  content text NOT NULL,
  locale text NOT NULL DEFAULT 'en',
  category text NOT NULL DEFAULT 'general',
  likes_count integer NOT NULL DEFAULT 0,
  comments_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT posts_content_length
    CHECK (pg_catalog.char_length(pg_catalog.btrim(content)) BETWEEN 1 AND 1000),
  CONSTRAINT posts_locale_valid
    CHECK (locale IN ('en', 'hi', 'mr')),
  CONSTRAINT posts_category_valid
    CHECK (category IN ('general', 'community', 'tech', 'creative', 'local')),
  CONSTRAINT posts_likes_count_non_negative
    CHECK (likes_count >= 0),
  CONSTRAINT posts_comments_count_non_negative
    CHECK (comments_count >= 0)
);

CREATE INDEX IF NOT EXISTS posts_feed_cursor_idx
  ON public.posts (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS posts_locale_cursor_idx
  ON public.posts (locale, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS posts_category_cursor_idx
  ON public.posts (category, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS posts_author_cursor_idx
  ON public.posts (author_id, created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS public.post_likes (
  post_id uuid NOT NULL REFERENCES public.posts (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  PRIMARY KEY (post_id, user_id)
);

CREATE INDEX IF NOT EXISTS post_likes_user_post_idx
  ON public.post_likes (user_id, post_id);

CREATE TABLE IF NOT EXISTS public.post_comments (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts (id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT post_comments_content_length
    CHECK (pg_catalog.char_length(pg_catalog.btrim(content)) BETWEEN 1 AND 500)
);

CREATE INDEX IF NOT EXISTS post_comments_post_cursor_idx
  ON public.post_comments (post_id, created_at ASC, id ASC);

CREATE INDEX IF NOT EXISTS post_comments_author_created_idx
  ON public.post_comments (author_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 2. Least-Privilege Table & Column-Level Grants (Defense-in-Depth)
-- ----------------------------------------------------------------------------

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- public.posts
REVOKE ALL ON TABLE public.posts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.posts TO authenticated;
GRANT INSERT (author_id, content, locale, category) ON TABLE public.posts TO authenticated;
GRANT UPDATE (content, locale, category) ON TABLE public.posts TO authenticated;
GRANT DELETE ON TABLE public.posts TO authenticated;

-- public.post_likes
REVOKE ALL ON TABLE public.post_likes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.post_likes TO authenticated;
GRANT INSERT (post_id, user_id) ON TABLE public.post_likes TO authenticated;
GRANT DELETE ON TABLE public.post_likes TO authenticated;

-- public.post_comments
REVOKE ALL ON TABLE public.post_comments FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.post_comments TO authenticated;
GRANT INSERT (post_id, author_id, content) ON TABLE public.post_comments TO authenticated;
GRANT DELETE ON TABLE public.post_comments TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. Strict Row Level Security (RLS)
-- ----------------------------------------------------------------------------

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

-- public.posts policies
DROP POLICY IF EXISTS "Authenticated users can view posts" ON public.posts;
CREATE POLICY "Authenticated users can view posts"
  ON public.posts
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can create their own posts" ON public.posts;
CREATE POLICY "Users can create their own posts"
  ON public.posts
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Users can update their own posts" ON public.posts;
CREATE POLICY "Users can update their own posts"
  ON public.posts
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Users can delete their own posts" ON public.posts;
CREATE POLICY "Users can delete their own posts"
  ON public.posts
  FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

-- public.post_likes policies (self-only SELECT, INSERT, DELETE; no UPDATE)
DROP POLICY IF EXISTS "Users can view their own likes" ON public.post_likes;
CREATE POLICY "Users can view their own likes"
  ON public.post_likes
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can like posts as themselves" ON public.post_likes;
CREATE POLICY "Users can like posts as themselves"
  ON public.post_likes
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can unlike their own likes" ON public.post_likes;
CREATE POLICY "Users can unlike their own likes"
  ON public.post_likes
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- public.post_comments policies (no UPDATE in Stage 3)
DROP POLICY IF EXISTS "Authenticated users can view comments" ON public.post_comments;
CREATE POLICY "Authenticated users can view comments"
  ON public.post_comments
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can create their own comments" ON public.post_comments;
CREATE POLICY "Users can create their own comments"
  ON public.post_comments
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Users can delete their own comments" ON public.post_comments;
CREATE POLICY "Users can delete their own comments"
  ON public.post_comments
  FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

-- ----------------------------------------------------------------------------
-- 4. Automatic updated_at Trigger on Editable Post Content Changes Only
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_posts_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF NEW.content IS DISTINCT FROM OLD.content
     OR NEW.locale IS DISTINCT FROM OLD.locale
     OR NEW.category IS DISTINCT FROM OLD.category THEN
    NEW.updated_at := pg_catalog.now();
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.set_posts_updated_at() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_posts_updated_at ON public.posts;
CREATE TRIGGER trg_posts_updated_at
  BEFORE UPDATE ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_posts_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Concurrency-Safe Per-User Cooldown Triggers (with Author Guard)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.enforce_post_cooldown()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  last_post_at timestamptz;
BEGIN
  IF auth.uid() IS NULL OR NEW.author_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'INVALID_AUTHOR'
      USING ERRCODE = '42501',
            HINT = 'Authenticated user must match author_id.';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('glimfychat:post_cooldown:' || NEW.author_id::text, 0)
  );

  SELECT MAX(p.created_at)
    INTO last_post_at
    FROM public.posts p
   WHERE p.author_id = NEW.author_id;

  IF last_post_at IS NOT NULL
     AND last_post_at > pg_catalog.now() - interval '15 seconds' THEN
    RAISE EXCEPTION 'RATE_LIMITED_POST'
      USING ERRCODE = 'P0001',
            HINT = 'Please wait 15 seconds before publishing another post.';
  END IF;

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
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  last_comment_at timestamptz;
BEGIN
  IF auth.uid() IS NULL OR NEW.author_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'INVALID_AUTHOR'
      USING ERRCODE = '42501',
            HINT = 'Authenticated user must match author_id.';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('glimfychat:comment_cooldown:' || NEW.author_id::text, 0)
  );

  SELECT MAX(c.created_at)
    INTO last_comment_at
    FROM public.post_comments c
   WHERE c.author_id = NEW.author_id;

  IF last_comment_at IS NOT NULL
     AND last_comment_at > pg_catalog.now() - interval '5 seconds' THEN
    RAISE EXCEPTION 'RATE_LIMITED_COMMENT'
      USING ERRCODE = 'P0001',
            HINT = 'Please wait 5 seconds before posting another comment.';
  END IF;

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
-- 6. Atomic Counter Triggers (SECURITY DEFINER, search_path = '', no client EXEC)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.sync_post_likes_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts
       SET likes_count = likes_count + 1
     WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts
       SET likes_count = GREATEST(0, likes_count - 1)
     WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_post_likes_count() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_post_likes_count ON public.post_likes;
CREATE TRIGGER trg_post_likes_count
  AFTER INSERT OR DELETE ON public.post_likes
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_post_likes_count();

CREATE OR REPLACE FUNCTION public.sync_post_comments_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.posts
       SET comments_count = comments_count + 1
     WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.posts
       SET comments_count = GREATEST(0, comments_count - 1)
     WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_post_comments_count() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_post_comments_count ON public.post_comments;
CREATE TRIGGER trg_post_comments_count
  AFTER INSERT OR DELETE ON public.post_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_post_comments_count();

-- ----------------------------------------------------------------------------
-- 7. Scoped Read-Only RPCs for Guest (anon) & Authenticated Users
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_community_feed(
  p_locale text DEFAULT NULL,
  p_category text DEFAULT NULL,
  p_author_id uuid DEFAULT NULL,
  p_cursor_created_at timestamptz DEFAULT NULL,
  p_cursor_id uuid DEFAULT NULL,
  p_limit integer DEFAULT 15
)
RETURNS TABLE (
  id uuid,
  author_id uuid,
  author_username text,
  author_display_name text,
  author_avatar_url text,
  content text,
  locale text,
  category text,
  likes_count integer,
  comments_count integer,
  created_at timestamptz,
  updated_at timestamptz,
  liked_by_me boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 15), 1), 30);
  v_uid uuid := auth.uid();
BEGIN
  IF (p_cursor_created_at IS NULL) <> (p_cursor_id IS NULL) THEN
    RAISE EXCEPTION 'INVALID_CURSOR'
      USING ERRCODE = '22023',
            HINT = 'Both p_cursor_created_at and p_cursor_id must be provided together, or both omitted.';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.author_id,
    pr.username AS author_username,
    pr.display_name AS author_display_name,
    pr.avatar_url AS author_avatar_url,
    p.content,
    p.locale,
    p.category,
    p.likes_count,
    p.comments_count,
    p.created_at,
    p.updated_at,
    (
      v_uid IS NOT NULL
      AND EXISTS (
        SELECT 1
          FROM public.post_likes pl
         WHERE pl.post_id = p.id
           AND pl.user_id = v_uid
      )
    ) AS liked_by_me
  FROM public.posts p
  INNER JOIN public.profiles pr
    ON pr.id = p.author_id
  WHERE (p_locale IS NULL OR p.locale = p_locale)
    AND (p_category IS NULL OR p.category = p_category)
    AND (p_author_id IS NULL OR p.author_id = p_author_id)
    AND (
      (p_cursor_created_at IS NULL AND p_cursor_id IS NULL)
      OR (p.created_at, p.id) < (p_cursor_created_at, p_cursor_id)
    )
  ORDER BY p.created_at DESC, p.id DESC
  LIMIT v_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.get_community_feed(text, text, uuid, timestamptz, uuid, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_community_feed(text, text, uuid, timestamptz, uuid, integer)
  TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_post_comments(
  p_post_id uuid,
  p_cursor_created_at timestamptz DEFAULT NULL,
  p_cursor_id uuid DEFAULT NULL,
  p_limit integer DEFAULT 20
)
RETURNS TABLE (
  id uuid,
  post_id uuid,
  author_id uuid,
  author_username text,
  author_display_name text,
  author_avatar_url text,
  content text,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 20), 1), 50);
BEGIN
  IF (p_cursor_created_at IS NULL) <> (p_cursor_id IS NULL) THEN
    RAISE EXCEPTION 'INVALID_CURSOR'
      USING ERRCODE = '22023',
            HINT = 'Both p_cursor_created_at and p_cursor_id must be provided together, or both omitted.';
  END IF;

  RETURN QUERY
  SELECT
    c.id,
    c.post_id,
    c.author_id,
    pr.username AS author_username,
    pr.display_name AS author_display_name,
    pr.avatar_url AS author_avatar_url,
    c.content,
    c.created_at
  FROM public.post_comments c
  INNER JOIN public.profiles pr
    ON pr.id = c.author_id
  WHERE c.post_id = p_post_id
    AND (
      (p_cursor_created_at IS NULL AND p_cursor_id IS NULL)
      OR (c.created_at, c.id) > (p_cursor_created_at, p_cursor_id)
    )
  ORDER BY c.created_at ASC, c.id ASC
  LIMIT v_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.get_post_comments(uuid, timestamptz, uuid, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_post_comments(uuid, timestamptz, uuid, integer)
  TO anon, authenticated;
