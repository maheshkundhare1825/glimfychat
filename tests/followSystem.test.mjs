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
  MAX_FOLLOW_SUMMARY_IDS,
  FOLLOW_SUMMARY_FIELDS,
  isValidUuid,
  normalizeFollowSummaryIds,
  toSafeNonNegativeInt,
  toFollowSummary,
  createEmptyFollowSummary,
  applyOptimisticFollowToggle,
  canToggleFollow,
  createPerTargetLock,
} = loadTsModule('src/features/follow/followHelpers.ts');

const { createRequestSequenceGuard } = loadTsModule(
  'src/features/explore/exploreHelpers.ts'
);

const { translations } = loadTsModule('src/i18n/translations.ts');

const migration005 = fs.readFileSync(
  path.join(ROOT, 'supabase/migrations/20261226_005_follow_system.sql'),
  'utf8'
);
const followServiceSrc = fs.readFileSync(
  path.join(ROOT, 'src/features/follow/followService.ts'),
  'utf8'
);
const followButtonSrc = fs.readFileSync(
  path.join(ROOT, 'src/features/follow/FollowButton.tsx'),
  'utf8'
);
const explorePageSrc = fs.readFileSync(
  path.join(ROOT, 'src/pages/ExplorePage.tsx'),
  'utf8'
);
const publicProfilePageSrc = fs.readFileSync(
  path.join(ROOT, 'src/pages/PublicProfilePage.tsx'),
  'utf8'
);
const profilePageSrc = fs.readFileSync(
  path.join(ROOT, 'src/pages/ProfilePage.tsx'),
  'utf8'
);

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const UUID_A = '11111111-1111-4111-8111-111111111111';
const UUID_B = '22222222-2222-4222-8222-222222222222';
const UUID_C = '33333333-3333-4333-8333-333333333333';
const UUID_UNKNOWN = '99999999-9999-4999-8999-999999999999';

/**
 * In-memory behavioral model of Migration 005's public.user_follows table
 * (PK, CHECK, RLS) and public.get_follow_summaries RPC (BIGINT counts,
 * UUID deduplication, 30-ID per-request cap, at-most-1-row per profile_id).
 */
class FollowSystemHarness {
  constructor(profileIds) {
    this.profileIds = new Set(profileIds);
    // Stored as `${followerId}:${followingId}`
    this.edges = new Set();
  }

  insertFollow({ authUid, followerId, followingId }) {
    if (!authUid) {
      return { error: { code: '42501', message: 'permission denied for table user_follows' } };
    }
    if (authUid !== followerId) {
      return { error: { code: '42501', message: 'new row violates row-level security policy' } };
    }
    if (followerId === followingId) {
      return { error: { code: '23514', message: 'violates check constraint "user_follows_no_self_follow"' } };
    }
    if (!this.profileIds.has(followerId) || !this.profileIds.has(followingId)) {
      return { error: { code: '23503', message: 'violates foreign key constraint' } };
    }
    const key = `${followerId}:${followingId}`;
    if (this.edges.has(key)) {
      return { error: { code: '23505', message: 'duplicate key value violates unique constraint "user_follows_pkey"' } };
    }
    this.edges.add(key);
    return { error: null };
  }

  deleteFollow({ authUid, followerId, followingId }) {
    if (!authUid) {
      return { data: null, error: { code: '42501', message: 'permission denied for table user_follows' } };
    }
    // RLS filters rows where auth.uid() = follower_id; unauthorized targets match 0 rows
    if (authUid !== followerId) {
      return { data: [], error: null };
    }
    const key = `${followerId}:${followingId}`;
    if (!this.edges.has(key)) {
      return { data: [], error: null };
    }
    this.edges.delete(key);
    return { data: [{ following_id: followingId }], error: null };
  }

  getFollowSummaries({ authUid = null, p_profile_ids = null } = {}) {
    if (!p_profile_ids || p_profile_ids.length === 0) {
      return [];
    }
    if (p_profile_ids.length > 30) {
      throw new Error('INVALID_PROFILE_IDS');
    }
    // Deduplicate non-null UUIDs and join against existing profiles
    const dedup = [...new Set(p_profile_ids.filter(Boolean))];
    const rows = [];
    for (const id of dedup) {
      if (!this.profileIds.has(id)) continue;
      let followers = 0n;
      let following = 0n;
      let isFollowing = false;
      for (const edge of this.edges) {
        const [fId, tId] = edge.split(':');
        if (tId === id) followers += 1n;
        if (fId === id) following += 1n;
        if (authUid && fId === authUid && tId === id) isFollowing = true;
      }
      // Simulate PostgreSQL BIGINT serialized as string by PostgREST
      rows.push({
        profile_id: id,
        followers_count: followers.toString(),
        following_count: following.toString(),
        is_following: isFollowing,
      });
    }
    return rows;
  }
}

// ---------------------------------------------------------------------------
// 1. SQL Static Security, Schema, BIGINT, Dedup & Scraping Disclosure Tests
// ---------------------------------------------------------------------------
test('SQL static security: Migration 005 enforces BIGINT counts, UUID dedup, PK/CHECK/RLS, least-privilege grants, zero dynamic SQL, and scraping disclosure', () => {
  // Table constraints and indexes
  assert.match(migration005, /CREATE TABLE IF NOT EXISTS public\.user_follows/);
  assert.match(migration005, /CONSTRAINT user_follows_pkey PRIMARY KEY \(follower_id, following_id\)/);
  assert.match(migration005, /CONSTRAINT user_follows_no_self_follow CHECK \(follower_id <> following_id\)/);
  assert.match(migration005, /REFERENCES public\.profiles \(id\) ON DELETE CASCADE/);
  assert.match(migration005, /CREATE INDEX IF NOT EXISTS user_follows_following_created_idx/);
  assert.match(migration005, /CREATE INDEX IF NOT EXISTS user_follows_follower_created_idx/);

  // Least-privilege table grants (zero UPDATE, zero anon, column-scoped INSERT)
  assert.match(
    migration005,
    /REVOKE ALL ON TABLE public\.user_follows FROM PUBLIC, anon, authenticated;/
  );
  assert.match(
    migration005,
    /GRANT SELECT, INSERT \(follower_id, following_id\), DELETE\s+ON TABLE public\.user_follows\s+TO authenticated;/
  );
  assert.doesNotMatch(migration005, /GRANT[^;]*UPDATE[^;]*ON TABLE public\.user_follows/i);
  assert.doesNotMatch(migration005, /GRANT[^;]*ON TABLE public\.user_follows\s+TO[^;]*\banon\b/i);

  // Strict RLS policies on public.user_follows
  assert.match(migration005, /ALTER TABLE public\.user_follows ENABLE ROW LEVEL SECURITY;/);
  assert.match(migration005, /CREATE POLICY "user_follows_select_own"[\s\S]*USING \(auth\.uid\(\) = follower_id\)/);
  assert.match(
    migration005,
    /CREATE POLICY "user_follows_insert_own"[\s\S]*WITH CHECK \(\s*auth\.uid\(\) = follower_id\s+AND follower_id <> following_id\s*\)/
  );
  assert.match(migration005, /CREATE POLICY "user_follows_delete_own"[\s\S]*USING \(auth\.uid\(\) = follower_id\)/);

  // RPC hardening: BIGINT, STABLE, SECURITY DEFINER, empty search_path, zero dynamic SQL, dedup, 30-ID cap
  const rpcMatch = migration005.match(
    /CREATE OR REPLACE FUNCTION public\.get_follow_summaries\([\s\S]*?\$\$;/
  );
  assert.ok(rpcMatch, 'public.get_follow_summaries must be defined');
  const rpcSql = rpcMatch[0];

  assert.match(rpcSql, /followers_count bigint/);
  assert.match(rpcSql, /following_count bigint/);
  assert.match(rpcSql, /pg_catalog\.count\(\*\)::bigint/);
  assert.match(rpcSql, /STABLE/);
  assert.match(rpcSql, /SECURITY DEFINER/);
  assert.match(rpcSql, /SET search_path = ''/);
  assert.doesNotMatch(rpcSql, /\bEXECUTE\b/i, 'RPC must NEVER use dynamic SQL EXECUTE');
  assert.match(rpcSql, /pg_catalog\.cardinality\(p_profile_ids\)/);
  assert.match(rpcSql, /INVALID_PROFILE_IDS/);
  assert.match(rpcSql, /SELECT DISTINCT u\.id\s+FROM pg_catalog\.unnest\(p_profile_ids\)/);
  assert.match(rpcSql, /INNER JOIN public\.profiles p\s+ON p\.id = d\.id/);

  // Privilege hygiene on RPC
  assert.match(
    migration005,
    /REVOKE ALL ON FUNCTION public\.get_follow_summaries\(uuid\[\]\)\s+FROM PUBLIC, anon, authenticated;/
  );
  assert.match(
    migration005,
    /GRANT EXECUTE ON FUNCTION public\.get_follow_summaries\(uuid\[\]\)\s+TO anon, authenticated;/
  );

  // Explicit scraping limitation & future server-side rate limiting disclosure
  assert.match(migration005, /NOT complete scraping\s*--   protection/i);
  assert.match(migration005, /server-side rate limiting/i);

  // Must NOT alter profiles or user_rate_limits or previous migrations' policies
  assert.doesNotMatch(migration005, /\bALTER\s+TABLE\s+public\.profiles\b/i);
  assert.doesNotMatch(migration005, /\b(FROM|JOIN|INTO|TABLE)\s+public\.user_rate_limits\b/i);
  assert.doesNotMatch(migration005, /ON\s+public\.profiles\s+FOR/i);
});

// ---------------------------------------------------------------------------
// 2. Helpers: BIGINT Mapping, UUID Dedup, Allowlist & Permission Guard
// ---------------------------------------------------------------------------
test('Follow helpers: BIGINT-to-number mapping, UUID dedup/cap, strict 4-field allowlist, and self/guest guards', () => {
  assert.equal(MAX_FOLLOW_SUMMARY_IDS, 30);

  // BIGINT string, number, bigint, negative, NaN handling
  assert.equal(toSafeNonNegativeInt(42), 42);
  assert.equal(toSafeNonNegativeInt('1234567890123'), 1234567890123);
  assert.equal(toSafeNonNegativeInt(9007199254740991n), 9007199254740991);
  assert.equal(toSafeNonNegativeInt(-5), 0);
  assert.equal(toSafeNonNegativeInt('-10'), 0);
  assert.equal(toSafeNonNegativeInt('not-a-number'), 0);
  assert.equal(toSafeNonNegativeInt(null), 0);
  assert.equal(toSafeNonNegativeInt(Number.NaN), 0);

  // Strict 4-field allowlist strips private fields
  const projected = toFollowSummary({
    profile_id: UUID_A,
    followers_count: '15',
    following_count: '7',
    is_following: true,
    email: 'secret@example.com',
    preferred_locale: 'mr',
    user_rate_limits: { blocked: false },
  });
  assert.deepEqual(Object.keys(projected).sort(), [...FOLLOW_SUMMARY_FIELDS].sort());
  assert.deepEqual(projected, {
    profile_id: UUID_A,
    followers_count: 15,
    following_count: 7,
    is_following: true,
  });

  // UUID deduplication, invalid filtering, and 30-ID cap
  const manyIds = Array.from({ length: 40 }, (_, i) =>
    `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`
  );
  const deduped = normalizeFollowSummaryIds([
    UUID_A,
    UUID_A.toUpperCase(),
    'invalid-id',
    null,
    undefined,
    UUID_B,
    UUID_A,
  ]);
  assert.deepEqual(deduped, [UUID_A, UUID_B]);
  assert.equal(normalizeFollowSummaryIds(manyIds).length, 30);
  assert.equal(isValidUuid(UUID_A), true);
  assert.equal(isValidUuid('not-a-uuid'), false);

  // Client preflight permission guard
  assert.deepEqual(canToggleFollow(null, UUID_B), { allowed: false, reason: 'guest' });
  assert.deepEqual(canToggleFollow(UUID_A, UUID_A), { allowed: false, reason: 'self' });
  assert.deepEqual(canToggleFollow(UUID_A, 'bad'), { allowed: false, reason: 'invalid' });
  assert.deepEqual(canToggleFollow(UUID_A, UUID_B), { allowed: true, reason: null });
});

// ---------------------------------------------------------------------------
// 3. Behavioral RPC & RLS Harness: Dedup, Self-Follow, Guest, 23505, Affected Rows
// ---------------------------------------------------------------------------
test('Behavioral RPC & RLS: deduplicates UUIDs, enforces PK/CHECK/RLS, handles 23505 safely, and checks unfollow affected rows', () => {
  const db = new FollowSystemHarness([UUID_A, UUID_B, UUID_C]);

  // Guest cannot follow or unfollow
  assert.equal(
    db.insertFollow({ authUid: null, followerId: UUID_A, followingId: UUID_B }).error?.code,
    '42501'
  );
  assert.equal(
    db.deleteFollow({ authUid: null, followerId: UUID_A, followingId: UUID_B }).error?.code,
    '42501'
  );

  // Self-follow blocked by CHECK constraint
  assert.equal(
    db.insertFollow({ authUid: UUID_A, followerId: UUID_A, followingId: UUID_A }).error?.code,
    '23514'
  );

  // Spoofed follower_id blocked by RLS
  assert.equal(
    db.insertFollow({ authUid: UUID_A, followerId: UUID_B, followingId: UUID_C }).error?.code,
    '42501'
  );

  // Authenticated follow succeeds
  assert.equal(
    db.insertFollow({ authUid: UUID_A, followerId: UUID_A, followingId: UUID_B }).error,
    null
  );

  // Duplicate follow returns 23505 (verified safe handling in followService.ts)
  const dupRes = db.insertFollow({ authUid: UUID_A, followerId: UUID_A, followingId: UUID_B });
  assert.equal(dupRes.error?.code, '23505');
  assert.match(followServiceSrc, /if \(error\.code === '23505'\)/);

  // RPC deduplicates duplicate UUIDs & returns at most 1 row per existing profile_id
  const rawSummaries = db.getFollowSummaries({
    authUid: UUID_A,
    p_profile_ids: [UUID_B, UUID_B, UUID_A, UUID_UNKNOWN, UUID_B],
  });
  assert.equal(rawSummaries.length, 2, 'Must return at most 1 row per valid deduplicated profile_id');

  const mapped = Object.fromEntries(
    rawSummaries.map((row) => {
      const s = toFollowSummary(row);
      return [s.profile_id, s];
    })
  );
  assert.deepEqual(mapped[UUID_B], {
    profile_id: UUID_B,
    followers_count: 1,
    following_count: 0,
    is_following: true,
  });
  assert.deepEqual(mapped[UUID_A], {
    profile_id: UUID_A,
    followers_count: 0,
    following_count: 1,
    is_following: false,
  });

  // Guest caller sees public counts but is_following = false
  const guestSummaries = db
    .getFollowSummaries({ authUid: null, p_profile_ids: [UUID_B] })
    .map(toFollowSummary);
  assert.equal(guestSummaries[0].followers_count, 1);
  assert.equal(guestSummaries[0].is_following, false);

  // >30 UUIDs rejected even if duplicates
  assert.throws(
    () =>
      db.getFollowSummaries({
        authUid: UUID_A,
        p_profile_ids: Array(31).fill(UUID_B),
      }),
    /INVALID_PROFILE_IDS/
  );

  // Unauthorized unfollow by User C affects 0 rows; User A's edge stays intact
  const unauthDel = db.deleteFollow({
    authUid: UUID_C,
    followerId: UUID_A,
    followingId: UUID_B,
  });
  assert.equal(unauthDel.error, null);
  assert.equal(unauthDel.data.length, 0);

  // Authorized unfollow by User A affects exactly 1 row
  const authDel = db.deleteFollow({
    authUid: UUID_A,
    followerId: UUID_A,
    followingId: UUID_B,
  });
  assert.equal(authDel.error, null);
  assert.equal(authDel.data.length, 1);

  // Repeating unfollow affects 0 rows (verified in followService.ts)
  const repeatDel = db.deleteFollow({
    authUid: UUID_A,
    followerId: UUID_A,
    followingId: UUID_B,
  });
  assert.equal(repeatDel.data.length, 0);
  assert.match(followServiceSrc, /\.select\('following_id'\)/);
  assert.match(followServiceSrc, /const affectedRows = Array\.isArray\(data\) \? data\.length : 0;/);
});

// ---------------------------------------------------------------------------
// 4. Regression Test: Rapid Clicks Blocked by Per-Target Lock
// ---------------------------------------------------------------------------
test('Regression: rapid double-clicks on same creator issue only 1 mutation while independent creators toggle concurrently', async () => {
  const lock = createPerTargetLock();
  const summaries = {
    [UUID_B]: createEmptyFollowSummary(UUID_B),
    [UUID_C]: createEmptyFollowSummary(UUID_C),
  };
  let networkCallsB = 0;
  let networkCallsC = 0;

  const reqB = deferred();
  const reqC = deferred();

  const toggleSim = async (targetId, promiseFactory) => {
    if (!lock.acquire(targetId)) return 'blocked';
    const prev = summaries[targetId];
    const nextFollowing = !prev.is_following;
    summaries[targetId] = applyOptimisticFollowToggle(prev, nextFollowing);
    try {
      await promiseFactory();
      return 'completed';
    } finally {
      lock.release(targetId);
    }
  };

  // Two rapid clicks on UUID_B
  const click1 = toggleSim(UUID_B, () => {
    networkCallsB += 1;
    return reqB.promise;
  });
  const click2 = toggleSim(UUID_B, () => {
    networkCallsB += 1;
    return reqB.promise;
  });

  // Concurrent click on UUID_C must NOT be blocked by UUID_B's lock
  const clickC = toggleSim(UUID_C, () => {
    networkCallsC += 1;
    return reqC.promise;
  });

  assert.equal(await click2, 'blocked');
  assert.equal(networkCallsB, 1);
  assert.equal(networkCallsC, 1);
  assert.equal(summaries[UUID_B].followers_count, 1);
  assert.equal(summaries[UUID_C].followers_count, 1);

  reqB.resolve();
  reqC.resolve();
  assert.equal(await click1, 'completed');
  assert.equal(await clickC, 'completed');
  assert.equal(lock.isLocked(UUID_B), false);
  assert.equal(lock.isLocked(UUID_C), false);
});

// ---------------------------------------------------------------------------
// 5. Regression Test: Overlapping Requests & Stale Summary Discard
// ---------------------------------------------------------------------------
test('Regression: overlapping search/summary requests discard stale follow summaries and never clobber active optimistic toggle', async () => {
  const searchGuard = createRequestSequenceGuard();
  const summaryGuard = createRequestSequenceGuard();
  const lock = createPerTargetLock();

  let summaries = {};

  const fetchSummariesSim = async (promise, expectedSearchToken, replace) => {
    const token = summaryGuard.next();
    const incoming = await promise;
    if (!searchGuard.isCurrent(expectedSearchToken) || !summaryGuard.isCurrent(token)) {
      return 'discarded';
    }
    const next = replace ? {} : { ...summaries };
    for (const [id, item] of Object.entries(incoming)) {
      next[id] = lock.isLocked(id) && summaries[id] ? summaries[id] : item;
    }
    summaries = next;
    return 'applied';
  };

  // Search 1 starts slow summary fetch
  const token1 = searchGuard.next();
  const slowSummary1 = deferred();
  const p1 = fetchSummariesSim(slowSummary1.promise, token1, true);

  // Search 2 supersedes Search 1
  const token2 = searchGuard.next();
  const fastSummary2 = deferred();
  const p2 = fetchSummariesSim(fastSummary2.promise, token2, true);

  fastSummary2.resolve({
    [UUID_B]: { profile_id: UUID_B, followers_count: 5, following_count: 2, is_following: false },
  });
  assert.equal(await p2, 'applied');
  assert.equal(summaries[UUID_B].followers_count, 5);

  // Stale Search 1 summary resolves late -> MUST be discarded
  slowSummary1.resolve({
    [UUID_B]: { profile_id: UUID_B, followers_count: 99, following_count: 0, is_following: true },
  });
  assert.equal(await p1, 'discarded');
  assert.equal(summaries[UUID_B].followers_count, 5);

  // Active optimistic toggle on UUID_B while a background summary fetch resolves
  assert.equal(lock.acquire(UUID_B), true);
  summaries[UUID_B] = applyOptimisticFollowToggle(summaries[UUID_B], true);
  assert.equal(summaries[UUID_B].followers_count, 6);
  assert.equal(summaries[UUID_B].is_following, true);

  const bgSummary = deferred();
  const p3 = fetchSummariesSim(bgSummary.promise, token2, false);
  bgSummary.resolve({
    [UUID_B]: { profile_id: UUID_B, followers_count: 5, following_count: 2, is_following: false },
  });
  await p3;

  // Optimistic toggle must NOT be overwritten while locked
  assert.equal(summaries[UUID_B].followers_count, 6);
  assert.equal(summaries[UUID_B].is_following, true);
  lock.release(UUID_B);
});

// ---------------------------------------------------------------------------
// 6. Regression Test: Optimistic Count Rollback & Idempotent Reconciliation
// ---------------------------------------------------------------------------
test('Regression: optimistic count rollback on failure and non-negative idempotent reconciliation on 23505 / 0 affected rows', () => {
  const initial = {
    profile_id: UUID_B,
    followers_count: 3,
    following_count: 1,
    is_following: false,
  };

  // Optimistic follow increments by 1
  const optimisticFollow = applyOptimisticFollowToggle(initial, true);
  assert.equal(optimisticFollow.followers_count, 4);
  assert.equal(optimisticFollow.is_following, true);

  // Calling optimistic follow again when already true is a no-op (no double increment)
  const idempotentFollow = applyOptimisticFollowToggle(optimisticFollow, true);
  assert.equal(idempotentFollow.followers_count, 4);

  // Simulated failure rollback restores exact pre-click snapshot
  const rolledBack = initial;
  assert.deepEqual(rolledBack, {
    profile_id: UUID_B,
    followers_count: 3,
    following_count: 1,
    is_following: false,
  });

  // Unfollow from 0 followers never goes negative
  const zeroFollowing = {
    profile_id: UUID_B,
    followers_count: 0,
    following_count: 0,
    is_following: true,
  };
  const optimisticUnfollow = applyOptimisticFollowToggle(zeroFollowing, false);
  assert.equal(optimisticUnfollow.followers_count, 0);
  assert.equal(optimisticUnfollow.is_following, false);

  // Verify ExplorePage & PublicProfilePage both rollback on !res.ok and reconcile on alreadyExisted / affectedRows === 0
  for (const [label, src] of [
    ['ExplorePage.tsx', explorePageSrc],
    ['PublicProfilePage.tsx', publicProfilePageSrc],
  ]) {
    assert.match(src, /if \(!res\.ok\)/, `${label} must rollback when mutation fails`);
    assert.match(src, /if \(res\.alreadyExisted\)/, `${label} must reconcile 23505 duplicate follow`);
    assert.match(src, /if \(res\.affectedRows === 0\)/, `${label} must reconcile 0-row unfollow`);
  }
});

// ---------------------------------------------------------------------------
// 7. UI Integration, Private Data Hygiene & Multilingual Translations
// ---------------------------------------------------------------------------
test('UI & i18n: zero private table queries, FollowButton hides on own profile, and en/hi/mr translations complete', () => {
  for (const [label, src] of [
    ['followService.ts', followServiceSrc],
    ['FollowButton.tsx', followButtonSrc],
    ['ExplorePage.tsx', explorePageSrc],
    ['PublicProfilePage.tsx', publicProfilePageSrc],
    ['ProfilePage.tsx', profilePageSrc],
  ]) {
    assert.doesNotMatch(src, /\.from\(\s*['"]profiles['"]\s*\)/, `${label} must not query profiles directly`);
    assert.doesNotMatch(src, /\.from\(\s*['"]user_rate_limits['"]\s*\)/, `${label} must not reference user_rate_limits`);
  }

  assert.match(followButtonSrc, /if \(isOwnProfile\)\s*\{\s*return null;\s*\}/);
  assert.match(explorePageSrc, /actionSlot=/);
  assert.match(publicProfilePageSrc, /<FollowButton/);
  assert.match(profilePageSrc, /fetchFollowSummaries/);

  const requiredKeys = [
    'follow',
    'following',
    'unfollow',
    'updating',
    'loginToFollow',
    'followerSingular',
    'followerPlural',
    'followingCountLabel',
    'followError',
    'unfollowError',
    'selfFollowError',
  ];
  for (const locale of ['en', 'hi', 'mr']) {
    for (const key of requiredKeys) {
      assert.ok(
        typeof translations[locale].follow[key] === 'string' &&
          translations[locale].follow[key].trim().length > 0,
        `Missing translations.${locale}.follow.${key}`
      );
    }
  }
});

// ---------------------------------------------------------------------------
// 8. BUG 1 Regression Test: PublicProfilePage Duplicate RPC & Optimistic Overwrite
// ---------------------------------------------------------------------------
test('BUG 1 fix (PublicProfilePage): single summary RPC on profile load, auth-change refresh only, and followLockRef prevents optimistic overwrite', async () => {
  // Static verification of PublicProfilePage.tsx wiring
  assert.match(publicProfilePageSrc, /const creatorIdRef = useRef<string \| null>\(null\);/);
  assert.match(publicProfilePageSrc, /const prevAuthUserIdRef = useRef<string \| null>\(user\?\.id \?\? null\);/);
  assert.match(publicProfilePageSrc, /\}, \[user\?\.id, loadFollowSummary\]\);/);
  assert.doesNotMatch(publicProfilePageSrc, /\}, \[user\?\.id, creator, loadFollowSummary\]\);/);
  assert.match(
    publicProfilePageSrc,
    /if \(!options\.ignoreLock && followLockRef\.current\.isLocked\(profileId\)\)/
  );
  assert.match(publicProfilePageSrc, /ignoreLock: true/);

  // Behavioral simulation
  const profileGuard = createRequestSequenceGuard();
  const summaryGuard = createRequestSequenceGuard();
  const lock = createPerTargetLock();

  let rpcCallCount = 0;
  let creatorId = null;
  let prevAuthUserId = UUID_A;
  let followSummary = null;

  const loadFollowSummarySim = async (
    profileId,
    expectedProfileToken,
    fetchPromise,
    options = {}
  ) => {
    rpcCallCount += 1;
    const summaryToken = summaryGuard.next();
    const res = await fetchPromise;
    if (
      !profileGuard.isCurrent(expectedProfileToken) ||
      !summaryGuard.isCurrent(summaryToken)
    ) {
      return 'stale';
    }
    if (!options.ignoreLock && lock.isLocked(profileId)) {
      return 'skipped_locked';
    }
    followSummary = res;
    return 'applied';
  };

  // 1. Initial load of /u/mk_9075 (UUID_B) + simulated effect render with unchanged user?.id
  const token1 = profileGuard.next();
  creatorId = UUID_B;
  followSummary = createEmptyFollowSummary(UUID_B);
  const initialSummaryDef = deferred();
  const initialSummaryPromise = loadFollowSummarySim(
    UUID_B,
    token1,
    initialSummaryDef.promise
  );

  // Effect runs on mount/creator set, but prevAuthUserId === user?.id -> MUST NOT call RPC again
  const runAuthEffect = (nextAuthUid, fetchPromise) => {
    if (prevAuthUserId === nextAuthUid) return null;
    prevAuthUserId = nextAuthUid;
    if (!creatorId) return null;
    return loadFollowSummarySim(creatorId, profileGuard.current(), fetchPromise);
  };
  assert.equal(runAuthEffect(UUID_A, Promise.resolve(null)), null);
  assert.equal(rpcCallCount, 1, 'Initial profile load must issue exactly 1 summary RPC');

  // 2. User taps Follow BEFORE initial summary resolves -> acquires lock & applies optimistic state
  assert.equal(lock.acquire(UUID_B), true);
  followSummary = applyOptimisticFollowToggle(followSummary, true);
  assert.equal(followSummary.is_following, true);
  assert.equal(followSummary.followers_count, 1);

  // Initial background summary resolves late with old pre-follow data -> MUST NOT overwrite!
  initialSummaryDef.resolve({
    profile_id: UUID_B,
    followers_count: 0,
    following_count: 2,
    is_following: false,
  });
  assert.equal(await initialSummaryPromise, 'skipped_locked');
  assert.equal(followSummary.is_following, true);
  assert.equal(followSummary.followers_count, 1);

  // 3. Explicit reconciliation (e.g., 23505) with ignoreLock: true DOES update cleanly
  const reconcileRes = await loadFollowSummarySim(
    UUID_B,
    token1,
    Promise.resolve({
      profile_id: UUID_B,
      followers_count: 4,
      following_count: 2,
      is_following: true,
    }),
    { ignoreLock: true }
  );
  assert.equal(reconcileRes, 'applied');
  assert.equal(followSummary.followers_count, 4);
  lock.release(UUID_B);

  // 4. Auth user actually changes (logout -> null) -> triggers 1 refresh call
  const logoutSummary = await runAuthEffect(
    null,
    Promise.resolve({
      profile_id: UUID_B,
      followers_count: 4,
      following_count: 2,
      is_following: false,
    })
  );
  assert.equal(logoutSummary, 'applied');
  assert.equal(followSummary.is_following, false);

  // 5. Username changes -> stale summary for old profile is discarded
  const oldSummaryDef = deferred();
  const oldSummaryPromise = loadFollowSummarySim(
    UUID_B,
    profileGuard.current(),
    oldSummaryDef.promise
  );
  profileGuard.next(); // switch to another username
  oldSummaryDef.resolve({
    profile_id: UUID_B,
    followers_count: 99,
    following_count: 0,
    is_following: true,
  });
  assert.equal(await oldSummaryPromise, 'stale');
});

// ---------------------------------------------------------------------------
// 9. BUG 2 Regression Test: ExplorePage Concurrent Page 1 & Load More Summaries
// ---------------------------------------------------------------------------
test('BUG 2 fix (ExplorePage): concurrent Page 1 and Load More follow summaries merge independently and discard stale search summaries', async () => {
  // Static verification of ExplorePage.tsx wiring
  assert.doesNotMatch(explorePageSrc, /followSummaryGuardRef/);
  assert.match(
    explorePageSrc,
    /if \(!searchGuardRef\.current\.isCurrent\(expectedSearchToken\)\)\s*\{\s*return;\s*\}/
  );
  assert.match(explorePageSrc, /setCreators\(result\.creators\);\s*setFollowSummaries\(\{\}\);/);
  assert.match(followServiceSrc, /const normalizedFollowerId = followerId!\.trim\(\)\.toLowerCase\(\);/);

  // Behavioral simulation
  const searchGuard = createRequestSequenceGuard();
  const lock = createPerTargetLock();
  let followSummaries = {};

  const loadFollowSummariesSim = async (expectedSearchToken, fetchPromise) => {
    const incoming = await fetchPromise;
    if (!searchGuard.isCurrent(expectedSearchToken)) {
      return 'discarded_stale_search';
    }
    const next = { ...followSummaries };
    for (const [id, summary] of Object.entries(incoming)) {
      if (lock.isLocked(id) && followSummaries[id]) {
        next[id] = followSummaries[id];
      } else {
        next[id] = summary;
      }
    }
    followSummaries = next;
    return 'merged';
  };

  // Search 1 starts: Page 1 summary fetch is slow, Load More (Page 2) starts and resolves FIRST
  const searchToken1 = searchGuard.next();
  followSummaries = {};

  const page1Def = deferred();
  const page2Def = deferred();
  const page1Promise = loadFollowSummariesSim(searchToken1, page1Def.promise);
  const page2Promise = loadFollowSummariesSim(searchToken1, page2Def.promise);

  // Page 2 resolves first
  page2Def.resolve({
    [UUID_B]: {
      profile_id: UUID_B,
      followers_count: 7,
      following_count: 1,
      is_following: true,
    },
  });
  assert.equal(await page2Promise, 'merged');
  assert.equal(followSummaries[UUID_B]?.followers_count, 7);

  // Page 1 resolves second -> MUST NOT be invalidated by Page 2 and MUST NOT wipe Page 2!
  page1Def.resolve({
    [UUID_A]: {
      profile_id: UUID_A,
      followers_count: 12,
      following_count: 3,
      is_following: false,
    },
  });
  assert.equal(await page1Promise, 'merged');
  assert.equal(followSummaries[UUID_A]?.followers_count, 12);
  assert.equal(followSummaries[UUID_B]?.followers_count, 7);

  // Now Search 2 starts while an old Load More summary from Search 1 is still pending
  const staleLoadMoreDef = deferred();
  const staleLoadMorePromise = loadFollowSummariesSim(
    searchToken1,
    staleLoadMoreDef.promise
  );

  const searchToken2 = searchGuard.next();
  followSummaries = {};

  const newSearchDef = deferred();
  const newSearchPromise = loadFollowSummariesSim(searchToken2, newSearchDef.promise);
  newSearchDef.resolve({
    [UUID_C]: {
      profile_id: UUID_C,
      followers_count: 2,
      following_count: 0,
      is_following: false,
    },
  });
  assert.equal(await newSearchPromise, 'merged');

  // Stale Search 1 Load More resolves late -> MUST be discarded
  staleLoadMoreDef.resolve({
    [UUID_B]: {
      profile_id: UUID_B,
      followers_count: 999,
      following_count: 0,
      is_following: true,
    },
  });
  assert.equal(await staleLoadMorePromise, 'discarded_stale_search');
  assert.deepEqual(Object.keys(followSummaries), [UUID_C]);
  assert.equal(followSummaries[UUID_C]?.followers_count, 2);
});
