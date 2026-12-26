import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function loadTsModule(relPath) {
  const fullPath = path.join(ROOT, relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const mod = { exports: {} };
  const fn = new Function('exports', 'module', transpiled.outputText);
  fn(mod.exports, mod);
  return mod.exports;
}

const {
  computePaginationLimits,
  slicePaginatedRows,
  hasDeletedRow,
} = loadTsModule('src/features/feed/feedSecurityHelpers.ts');

const migration003 = fs.readFileSync(
  path.join(ROOT, 'supabase/migrations/20261226_003_security_remediation.sql'),
  'utf8'
);

const postServiceSource = fs.readFileSync(
  path.join(ROOT, 'src/features/feed/postService.ts'),
  'utf8'
);

/**
 * In-memory behavioral model of Migration 003's private user_rate_limits ledger,
 * pg_advisory_xact_lock serialization, transactional rollback, and content tables.
 */
class CooldownLedgerHarness {
  constructor() {
    this.posts = new Map();
    this.comments = new Map();
    this.rateLimits = new Map(); // userId -> { lastPostAtMs, lastCommentAtMs }
    this.locks = new Map(); // lockKey -> Promise chain
  }

  async withAdvisoryLock(lockKey, fn) {
    const prev = this.locks.get(lockKey) ?? Promise.resolve();
    let release;
    const next = new Promise((resolve) => {
      release = resolve;
    });
    const chained = prev.then(() => next);
    this.locks.set(lockKey, chained);

    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  async insertPost({ authUid, authorId, postId, nowMs, failAfterTrigger = false }) {
    if (!authUid || authorId !== authUid) {
      throw new Error('INVALID_AUTHOR');
    }

    return this.withAdvisoryLock(`glimfychat:post_cooldown:${authorId}`, async () => {
      // Simulate async DB I/O while holding pg_advisory_xact_lock
      await new Promise((r) => setTimeout(r, 5));

      const current = this.rateLimits.get(authorId) ?? {
        lastPostAtMs: null,
        lastCommentAtMs: null,
      };
      if (current.lastPostAtMs !== null && current.lastPostAtMs > nowMs - 15_000) {
        throw new Error('RATE_LIMITED_POST');
      }

      const previousSnapshot = { ...current };
      this.rateLimits.set(authorId, {
        ...current,
        lastPostAtMs: nowMs,
      });

      if (failAfterTrigger) {
        // Transaction rollback restores ledger state
        this.rateLimits.set(authorId, previousSnapshot);
        throw new Error('CHECK_VIOLATION');
      }

      this.posts.set(postId, { id: postId, authorId, createdAtMs: nowMs });
      return { id: postId };
    });
  }

  deletePost({ authUid, postId }) {
    const existing = this.posts.get(postId);
    if (!existing || existing.authorId !== authUid) {
      return [];
    }
    this.posts.delete(postId);
    // Notice: user_rate_limits is intentionally NOT cleared on delete.
    return [{ id: postId }];
  }

  async insertComment({ authUid, authorId, commentId, nowMs }) {
    if (!authUid || authorId !== authUid) {
      throw new Error('INVALID_AUTHOR');
    }

    return this.withAdvisoryLock(`glimfychat:comment_cooldown:${authorId}`, async () => {
      await new Promise((r) => setTimeout(r, 5));

      const current = this.rateLimits.get(authorId) ?? {
        lastPostAtMs: null,
        lastCommentAtMs: null,
      };
      if (current.lastCommentAtMs !== null && current.lastCommentAtMs > nowMs - 5_000) {
        throw new Error('RATE_LIMITED_COMMENT');
      }

      this.rateLimits.set(authorId, {
        ...current,
        lastCommentAtMs: nowMs,
      });

      this.comments.set(commentId, { id: commentId, authorId, createdAtMs: nowMs });
      return { id: commentId };
    });
  }

  deleteComment({ authUid, commentId }) {
    const existing = this.comments.get(commentId);
    if (!existing || existing.authorId !== authUid) {
      return [];
    }
    this.comments.delete(commentId);
    return [{ id: commentId }];
  }
}

test('Migration 003 enforces private cooldown ledger, SECURITY DEFINER, empty search_path, and tightened RLS', () => {
  // Private ledger table with zero client access
  assert.match(migration003, /CREATE TABLE IF NOT EXISTS public\.user_rate_limits/);
  assert.match(
    migration003,
    /REVOKE ALL ON TABLE public\.user_rate_limits FROM PUBLIC, anon, authenticated;/
  );
  assert.match(
    migration003,
    /ALTER TABLE public\.user_rate_limits ENABLE ROW LEVEL SECURITY;/
  );
  assert.doesNotMatch(
    migration003,
    /CREATE POLICY[\s\S]*ON public\.user_rate_limits/i,
    'user_rate_limits must have zero client RLS policies'
  );

  // Cooldown functions hardened with SECURITY DEFINER, search_path = '', advisory locks, and intervals
  const postFnMatch = migration003.match(
    /CREATE OR REPLACE FUNCTION public\.enforce_post_cooldown\(\)[\s\S]*?\$\$;/
  );
  const commentFnMatch = migration003.match(
    /CREATE OR REPLACE FUNCTION public\.enforce_comment_cooldown\(\)[\s\S]*?\$\$;/
  );
  assert.ok(postFnMatch, 'enforce_post_cooldown must be defined in Migration 003');
  assert.ok(commentFnMatch, 'enforce_comment_cooldown must be defined in Migration 003');

  for (const [label, fnSql, expectedInterval, expectedErr] of [
    ['post', postFnMatch[0], "interval '15 seconds'", 'RATE_LIMITED_POST'],
    ['comment', commentFnMatch[0], "interval '5 seconds'", 'RATE_LIMITED_COMMENT'],
  ]) {
    assert.match(fnSql, /SECURITY DEFINER/, `${label} trigger must be SECURITY DEFINER`);
    assert.match(fnSql, /SET search_path = ''/, `${label} trigger must set empty search_path`);
    assert.match(fnSql, /INVALID_AUTHOR/, `${label} trigger must guard auth.uid()`);
    assert.match(fnSql, /pg_catalog\.pg_advisory_xact_lock/, `${label} trigger must serialize concurrently`);
    assert.match(fnSql, /public\.user_rate_limits/, `${label} trigger must use schema-qualified ledger`);
    assert.ok(fnSql.includes(expectedInterval), `${label} trigger must enforce ${expectedInterval}`);
    assert.ok(fnSql.includes(expectedErr), `${label} trigger must raise ${expectedErr}`);
  }

  assert.match(
    migration003,
    /REVOKE ALL ON FUNCTION public\.enforce_post_cooldown\(\) FROM PUBLIC, anon, authenticated;/
  );
  assert.match(
    migration003,
    /REVOKE ALL ON FUNCTION public\.enforce_comment_cooldown\(\) FROM PUBLIC, anon, authenticated;/
  );

  // Tightened direct-table SELECT RLS policies (Low #2)
  assert.match(
    migration003,
    /DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public\.profiles;/
  );
  assert.match(
    migration003,
    /CREATE POLICY "Users can view their own profile"[\s\S]*ON public\.profiles[\s\S]*USING \(auth\.uid\(\) = id\);/
  );
  assert.match(
    migration003,
    /DROP POLICY IF EXISTS "Authenticated users can view posts" ON public\.posts;/
  );
  assert.match(
    migration003,
    /CREATE POLICY "Users can view their own posts"[\s\S]*ON public\.posts[\s\S]*USING \(auth\.uid\(\) = author_id\);/
  );
  assert.match(
    migration003,
    /DROP POLICY IF EXISTS "Authenticated users can view comments" ON public\.post_comments;/
  );
  assert.match(
    migration003,
    /CREATE POLICY "Users can view their own comments"[\s\S]*ON public\.post_comments[\s\S]*USING \(auth\.uid\(\) = author_id\);/
  );
});

test('Medium #1: delete-then-repost cannot bypass the 15-second post cooldown', async () => {
  const db = new CooldownLedgerHarness();
  const baseMs = 1_700_000_000_000;

  await db.insertPost({ authUid: 'user-a', authorId: 'user-a', postId: 'p1', nowMs: baseMs });
  const deleted = db.deletePost({ authUid: 'user-a', postId: 'p1' });
  assert.equal(deleted.length, 1);

  await assert.rejects(
    () =>
      db.insertPost({
        authUid: 'user-a',
        authorId: 'user-a',
        postId: 'p2',
        nowMs: baseMs + 2_000,
      }),
    /RATE_LIMITED_POST/
  );

  // Allowed once full 15 seconds have elapsed
  const allowed = await db.insertPost({
    authUid: 'user-a',
    authorId: 'user-a',
    postId: 'p3',
    nowMs: baseMs + 15_000,
  });
  assert.equal(allowed.id, 'p3');
});

test('Medium #1: delete-then-recomment cannot bypass the 5-second comment cooldown', async () => {
  const db = new CooldownLedgerHarness();
  const baseMs = 1_700_000_000_000;

  await db.insertComment({
    authUid: 'user-a',
    authorId: 'user-a',
    commentId: 'c1',
    nowMs: baseMs,
  });
  assert.equal(db.deleteComment({ authUid: 'user-a', commentId: 'c1' }).length, 1);

  await assert.rejects(
    () =>
      db.insertComment({
        authUid: 'user-a',
        authorId: 'user-a',
        commentId: 'c2',
        nowMs: baseMs + 4_999,
      }),
    /RATE_LIMITED_COMMENT/
  );

  const allowed = await db.insertComment({
    authUid: 'user-a',
    authorId: 'user-a',
    commentId: 'c3',
    nowMs: baseMs + 5_000,
  });
  assert.equal(allowed.id, 'c3');
});

test('Medium #1: concurrent post and comment requests are serialized and cannot bypass cooldowns', async () => {
  const db = new CooldownLedgerHarness();
  const baseMs = 1_700_000_000_000;

  const postResults = await Promise.allSettled([
    db.insertPost({ authUid: 'user-a', authorId: 'user-a', postId: 'p1', nowMs: baseMs }),
    db.insertPost({ authUid: 'user-a', authorId: 'user-a', postId: 'p2', nowMs: baseMs }),
    db.insertPost({ authUid: 'user-a', authorId: 'user-a', postId: 'p3', nowMs: baseMs }),
  ]);

  const fulfilledPosts = postResults.filter((r) => r.status === 'fulfilled');
  const rejectedPosts = postResults.filter((r) => r.status === 'rejected');
  assert.equal(fulfilledPosts.length, 1);
  assert.equal(rejectedPosts.length, 2);
  for (const r of rejectedPosts) {
    assert.match(r.reason.message, /RATE_LIMITED_POST/);
  }

  // Different user is unaffected by user-a's cooldown
  const userBPost = await db.insertPost({
    authUid: 'user-b',
    authorId: 'user-b',
    postId: 'p-b1',
    nowMs: baseMs,
  });
  assert.equal(userBPost.id, 'p-b1');

  // Concurrent comments for user-a
  const commentResults = await Promise.allSettled([
    db.insertComment({ authUid: 'user-a', authorId: 'user-a', commentId: 'c1', nowMs: baseMs }),
    db.insertComment({ authUid: 'user-a', authorId: 'user-a', commentId: 'c2', nowMs: baseMs }),
  ]);
  assert.equal(commentResults.filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal(commentResults.filter((r) => r.status === 'rejected').length, 1);

  // Author impersonation is rejected and rolled-back inserts do not consume cooldown
  await assert.rejects(
    () =>
      db.insertPost({
        authUid: 'user-b',
        authorId: 'user-a',
        postId: 'spoof',
        nowMs: baseMs + 20_000,
      }),
    /INVALID_AUTHOR/
  );

  await assert.rejects(
    () =>
      db.insertPost({
        authUid: 'user-c',
        authorId: 'user-c',
        postId: 'bad-post',
        nowMs: baseMs,
        failAfterTrigger: true,
      }),
    /CHECK_VIOLATION/
  );
  const retryAfterRollback = await db.insertPost({
    authUid: 'user-c',
    authorId: 'user-c',
    postId: 'good-post',
    nowMs: baseMs + 100,
  });
  assert.equal(retryAfterRollback.id, 'good-post');
});

test('Low #3: limit + 1 pagination detects exact hasMore without skipping or duplicating records', () => {
  // Default limits stay within RPC upper bounds
  assert.deepEqual(computePaginationLimits(15, 30), { pageSize: 15, requestLimit: 16 });
  assert.deepEqual(computePaginationLimits(20, 50), { pageSize: 20, requestLimit: 21 });

  // Boundary clamp prevents RPC from truncating the +1 lookahead row
  assert.deepEqual(computePaginationLimits(30, 30), { pageSize: 29, requestLimit: 30 });
  assert.deepEqual(computePaginationLimits(50, 50), { pageSize: 49, requestLimit: 50 });

  // Build 30 synthetic posts (exact multiple of 15) and walk all pages
  const dataset30 = Array.from({ length: 30 }, (_, idx) => ({
    id: `post-${String(30 - idx).padStart(2, '0')}`,
    created_at: new Date(1_700_000_000_000 - idx * 1000).toISOString(),
  }));

  const fetchMockPage = (dataset, cursor, limit, maxRpc) => {
    const { pageSize, requestLimit } = computePaginationLimits(limit, maxRpc);
    const filtered = cursor
      ? dataset.filter(
          (row) =>
            row.created_at < cursor.createdAt ||
            (row.created_at === cursor.createdAt && row.id < cursor.id)
        )
      : dataset;
    return slicePaginatedRows(filtered.slice(0, requestLimit), pageSize);
  };

  const page1 = fetchMockPage(dataset30, null, 15, 30);
  assert.equal(page1.items.length, 15);
  assert.equal(page1.hasMore, true);
  assert.equal(page1.nextCursor.id, dataset30[14].id);

  const page2 = fetchMockPage(dataset30, page1.nextCursor, 15, 30);
  assert.equal(page2.items.length, 15);
  assert.equal(page2.hasMore, false, 'Exact multiple of pageSize must set hasMore = false');

  const collectedIds = [...page1.items, ...page2.items].map((r) => r.id);
  assert.equal(collectedIds.length, 30);
  assert.equal(new Set(collectedIds).size, 30, 'Zero duplicate records across pages');
  assert.deepEqual(
    collectedIds,
    dataset30.map((r) => r.id),
    'Zero skipped records across pages'
  );
});

test('Low #4: post and comment deletion detect zero affected rows and return safe not_found error', () => {
  assert.equal(hasDeletedRow(null), false);
  assert.equal(hasDeletedRow(undefined), false);
  assert.equal(hasDeletedRow([]), false);
  assert.equal(hasDeletedRow([{ id: 'row-1' }]), true);

  // Verify postService.ts checks returned rows for both deleteOwnPost and deleteOwnComment
  assert.match(postServiceSource, /\| 'not_found'/);
  const deletePostBlock = postServiceSource.match(
    /export async function deleteOwnPost[\s\S]*?^}/m
  );
  const deleteCommentBlock = postServiceSource.match(
    /export async function deleteOwnComment[\s\S]*?^}/m
  );
  assert.ok(deletePostBlock, 'deleteOwnPost must exist');
  assert.ok(deleteCommentBlock, 'deleteOwnComment must exist');

  for (const [name, block] of [
    ['deleteOwnPost', deletePostBlock[0]],
    ['deleteOwnComment', deleteCommentBlock[0]],
  ]) {
    assert.match(block, /\.select\('id'\)/, `${name} must request deleted row IDs`);
    assert.match(block, /if \(!hasDeletedRow\(data\)\)/, `${name} must detect 0 affected rows`);
    assert.match(block, /return \{ errorCode: 'not_found' \};/, `${name} must return safe not_found`);
  }
});
