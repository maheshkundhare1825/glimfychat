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
  EXPLORE_PAGE_SIZE,
  MAX_EXPLORE_RPC_LIMIT,
  MAX_SEARCH_QUERY_LENGTH,
  SEARCH_DEBOUNCE_MS,
  PUBLIC_CREATOR_FIELDS,
  FORBIDDEN_PRIVATE_FIELDS,
  createRequestSequenceGuard,
  normalizeSearchQuery,
  escapeLikeWildcards,
  normalizePublicUsername,
  computeExplorePaginationLimits,
  sliceExploreRows,
  mergeUniqueCreators,
  toPublicCreator,
} = loadTsModule('src/features/explore/exploreHelpers.ts');

const migration004 = fs.readFileSync(
  path.join(ROOT, 'supabase/migrations/20261226_004_explore_creator_search.sql'),
  'utf8'
);
const exploreServiceSrc = fs.readFileSync(
  path.join(ROOT, 'src/features/explore/exploreService.ts'),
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
const creatorCardSrc = fs.readFileSync(
  path.join(ROOT, 'src/features/explore/CreatorCard.tsx'),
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

/**
 * In-memory behavioral model of Migration 004's public.search_creators and
 * public.get_public_profile RPCs (matching SQL wildcard escaping, self-exclusion,
 * composite cursor, limit clamping, and strict 7-field projection).
 */
class ExploreRpcHarness {
  constructor(profiles, posts = []) {
    this.profiles = profiles;
    this.posts = posts;
  }

  _postsCount(authorId) {
    return this.posts.filter((p) => p.author_id === authorId).length;
  }

  _projectPublic(pr) {
    return {
      id: pr.id,
      username: pr.username,
      display_name: pr.display_name,
      avatar_url: pr.avatar_url,
      bio: pr.bio,
      posts_count: this._postsCount(pr.id),
      created_at: pr.created_at,
    };
  }

  _likeMatches(haystack, escapedNeedle) {
    let regexStr = '^.*';
    for (let i = 0; i < escapedNeedle.length; i++) {
      const ch = escapedNeedle[i];
      if (ch === '\\' && i + 1 < escapedNeedle.length) {
        const next = escapedNeedle[++i];
        regexStr += next.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      } else if (ch === '%') {
        regexStr += '.*';
      } else if (ch === '_') {
        regexStr += '.';
      } else {
        regexStr += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }
    }
    regexStr += '.*$';
    return new RegExp(regexStr, 's').test(haystack.toLowerCase());
  }

  searchCreators({
    authUid = null,
    p_query = null,
    p_cursor_created_at = null,
    p_cursor_id = null,
    p_limit = 15,
  } = {}) {
    if ((p_cursor_created_at === null) !== (p_cursor_id === null)) {
      throw new Error('INVALID_CURSOR');
    }

    const vQuery = (p_query ?? '').trim().replace(/^@+/, '');
    if (vQuery.length > 50) {
      throw new Error('INVALID_QUERY');
    }

    const vLimit = Math.min(Math.max(p_limit ?? 15, 1), 30);
    const vEscaped = vQuery ? escapeLikeWildcards(vQuery.toLowerCase()) : null;

    const sorted = [...this.profiles].sort((a, b) => {
      if (a.created_at !== b.created_at) {
        return a.created_at < b.created_at ? 1 : -1;
      }
      return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
    });

    return sorted
      .filter((pr) => authUid === null || pr.id !== authUid)
      .filter((pr) => {
        if (!vEscaped) return true;
        return (
          this._likeMatches(pr.username, vEscaped) ||
          this._likeMatches(pr.display_name, vEscaped)
        );
      })
      .filter((pr) => {
        if (p_cursor_created_at === null && p_cursor_id === null) return true;
        return (
          pr.created_at < p_cursor_created_at ||
          (pr.created_at === p_cursor_created_at && pr.id < p_cursor_id)
        );
      })
      .slice(0, vLimit)
      .map((pr) => this._projectPublic(pr));
  }

  getPublicProfile({ p_username = '' } = {}) {
    const cleaned = (p_username ?? '').trim().replace(/^@+/, '').toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(cleaned)) {
      return [];
    }
    const found = this.profiles.find((pr) => pr.username.toLowerCase() === cleaned);
    return found ? [this._projectPublic(found)] : [];
  }
}

// ---------------------------------------------------------------------------
// 1. SQL Static Security Tests
// ---------------------------------------------------------------------------
test('SQL static security: Migration 004 hardens RPCs, preserves RLS, avoids dynamic SQL, and documents scalability honestly', () => {
  const searchFnMatch = migration004.match(
    /CREATE OR REPLACE FUNCTION public\.search_creators\([\s\S]*?\$\$;/
  );
  const profileFnMatch = migration004.match(
    /CREATE OR REPLACE FUNCTION public\.get_public_profile\([\s\S]*?\$\$;/
  );
  assert.ok(searchFnMatch, 'public.search_creators must be defined');
  assert.ok(profileFnMatch, 'public.get_public_profile must be defined');

  for (const [name, fnSql] of [
    ['search_creators', searchFnMatch[0]],
    ['get_public_profile', profileFnMatch[0]],
  ]) {
    assert.match(fnSql, /STABLE/, `${name} must be STABLE`);
    assert.match(fnSql, /SECURITY DEFINER/, `${name} must be SECURITY DEFINER`);
    assert.match(fnSql, /SET search_path = ''/, `${name} must set empty search_path`);
    assert.doesNotMatch(
      fnSql,
      /\bEXECUTE\b/i,
      `${name} must NEVER use dynamic SQL EXECUTE`
    );
  }

  // Exact wildcard escaping, cursor validation, query length cap, self-exclusion
  assert.match(searchFnMatch[0], /INVALID_CURSOR/);
  assert.match(searchFnMatch[0], /INVALID_QUERY/);
  assert.match(searchFnMatch[0], /ESCAPE '\\'/);
  assert.match(searchFnMatch[0], /v_uid IS NULL OR pr\.id <> v_uid/);
  assert.match(searchFnMatch[0], /LEAST\(GREATEST\(COALESCE\(p_limit, 15\), 1\), 30\)/);

  // Privilege hygiene: REVOKE from PUBLIC, GRANT only to anon, authenticated
  assert.match(
    migration004,
    /REVOKE ALL ON FUNCTION public\.search_creators\(text, timestamptz, uuid, integer\)\s+FROM PUBLIC, anon, authenticated;/
  );
  assert.match(
    migration004,
    /GRANT EXECUTE ON FUNCTION public\.search_creators\(text, timestamptz, uuid, integer\)\s+TO anon, authenticated;/
  );
  assert.match(
    migration004,
    /REVOKE ALL ON FUNCTION public\.get_public_profile\(text\)\s+FROM PUBLIC, anon, authenticated;/
  );
  assert.match(
    migration004,
    /GRANT EXECUTE ON FUNCTION public\.get_public_profile\(text\)\s+TO anon, authenticated;/
  );

  // Must NOT alter profiles RLS policies or touch user_rate_limits
  assert.doesNotMatch(migration004, /\b(CREATE|DROP|ALTER)\s+POLICY\b/i);
  assert.doesNotMatch(migration004, /\bALTER\s+TABLE\s+public\.profiles\b/i);
  assert.doesNotMatch(migration004, /FROM\s+public\.user_rate_limits/i);

  // Discovery pagination index present; no dead text_pattern_ops indexes created for '%query%'
  assert.match(migration004, /CREATE INDEX IF NOT EXISTS profiles_explore_cursor_idx/);
  assert.doesNotMatch(migration004, /CREATE INDEX[\s\S]*text_pattern_ops/i);
  assert.match(migration004, /Scraping & Enumeration Risk Disclosure/i);
  assert.match(migration004, /CANNOT use standard B-tree or text_pattern_ops indexes/i);
});

// ---------------------------------------------------------------------------
// 2. Search Helper Tests
// ---------------------------------------------------------------------------
test('Search helpers: query normalization, debounce constant, and public username validation', () => {
  assert.equal(SEARCH_DEBOUNCE_MS, 350);
  assert.equal(EXPLORE_PAGE_SIZE, 15);
  assert.equal(MAX_EXPLORE_RPC_LIMIT, 30);
  assert.equal(MAX_SEARCH_QUERY_LENGTH, 50);

  assert.deepEqual(normalizeSearchQuery(''), { value: null, errorCode: null });
  assert.deepEqual(normalizeSearchQuery('   '), { value: null, errorCode: null });
  assert.deepEqual(normalizeSearchQuery('@@@'), { value: null, errorCode: null });
  assert.deepEqual(normalizeSearchQuery('  @mk_9075  '), {
    value: 'mk_9075',
    errorCode: null,
  });
  assert.deepEqual(normalizeSearchQuery('a'.repeat(50)), {
    value: 'a'.repeat(50),
    errorCode: null,
  });
  assert.deepEqual(normalizeSearchQuery('a'.repeat(51)), {
    value: null,
    errorCode: 'query_too_long',
  });

  assert.equal(normalizePublicUsername('mk_9075'), 'mk_9075');
  assert.equal(normalizePublicUsername('  @MK_1825 '), 'mk_1825');
  assert.equal(normalizePublicUsername('ab'), null);
  assert.equal(normalizePublicUsername('a'.repeat(25)), null);
  assert.equal(normalizePublicUsername("mk'; DROP TABLE profiles;--"), null);
  assert.equal(normalizePublicUsername('../profile'), null);
});

// ---------------------------------------------------------------------------
// 3. Wildcard Escaping Tests
// ---------------------------------------------------------------------------
test('Wildcard escaping: neutralizes %, _, and backslash so inputs match literally', () => {
  assert.equal(escapeLikeWildcards('mk_9075'), 'mk\\_9075');
  assert.equal(escapeLikeWildcards('100%'), '100\\%');
  assert.equal(escapeLikeWildcards('a\\b'), 'a\\\\b');
  assert.equal(escapeLikeWildcards('%_\\admin%'), '\\%\\_\\\\admin\\%');
  assert.equal(escapeLikeWildcards("' OR 1=1 --"), "' OR 1=1 --");

  const harness = new ExploreRpcHarness([
    {
      id: 'u1',
      username: 'mk_9075',
      display_name: 'Mk2',
      avatar_url: null,
      bio: '',
      created_at: '2026-12-26T10:00:00Z',
    },
    {
      id: 'u2',
      username: 'mkx9075',
      display_name: 'MkX',
      avatar_url: null,
      bio: '',
      created_at: '2026-12-26T09:00:00Z',
    },
  ]);

  const underscoreResults = harness.searchCreators({ p_query: 'mk_9075' });
  assert.deepEqual(
    underscoreResults.map((r) => r.username),
    ['mk_9075']
  );

  const percentResults = harness.searchCreators({ p_query: '%' });
  assert.equal(percentResults.length, 0);
});

// ---------------------------------------------------------------------------
// 4. Pagination Duplicate / Skip Tests
// ---------------------------------------------------------------------------
test('Pagination: composite cursor + limit + 1 prevents duplicates, skips, and false hasMore', () => {
  assert.deepEqual(computeExplorePaginationLimits(15, 30), {
    pageSize: 15,
    requestLimit: 16,
  });
  assert.deepEqual(computeExplorePaginationLimits(30, 30), {
    pageSize: 29,
    requestLimit: 30,
  });
  assert.deepEqual(computeExplorePaginationLimits(0, 30), {
    pageSize: 1,
    requestLimit: 2,
  });

  const profiles30 = Array.from({ length: 30 }, (_, idx) => {
    const groupIdx = Math.floor(idx / 3);
    return {
      id: `creator-${String(30 - idx).padStart(2, '0')}`,
      username: `creator_${String(30 - idx).padStart(2, '0')}`,
      display_name: `Creator ${30 - idx}`,
      avatar_url: null,
      bio: '',
      created_at: new Date(1_700_000_000_000 - groupIdx * 1000).toISOString(),
    };
  });

  const harness = new ExploreRpcHarness(profiles30);
  const { pageSize, requestLimit } = computeExplorePaginationLimits(15, 30);

  const rawPage1 = harness.searchCreators({ p_limit: requestLimit });
  const page1 = sliceExploreRows(rawPage1, pageSize);
  assert.equal(page1.items.length, 15);
  assert.equal(page1.hasMore, true);
  assert.ok(page1.nextCursor);

  const rawPage2 = harness.searchCreators({
    p_cursor_created_at: page1.nextCursor.createdAt,
    p_cursor_id: page1.nextCursor.id,
    p_limit: requestLimit,
  });
  const page2 = sliceExploreRows(rawPage2, pageSize);
  assert.equal(page2.items.length, 15);
  assert.equal(page2.hasMore, false, 'Exact multiple of pageSize must set hasMore = false');

  const combined = mergeUniqueCreators(page1.items, page2.items);
  assert.equal(combined.length, 30);
  assert.equal(new Set(combined.map((c) => c.id)).size, 30);

  assert.throws(
    () =>
      harness.searchCreators({
        p_cursor_created_at: '2026-12-26T10:00:00Z',
        p_cursor_id: null,
      }),
    /INVALID_CURSOR/
  );
});

// ---------------------------------------------------------------------------
// 5. Anonymous & Authenticated Behavior Tests
// ---------------------------------------------------------------------------
test('Anonymous vs authenticated behavior: self-exclusion for logged-in users and full public discovery for guests', () => {
  const profiles = [
    {
      id: 'user-a',
      username: 'mk_1825',
      display_name: 'MK',
      avatar_url: null,
      bio: 'Founder',
      email: 'private-a@example.com',
      preferred_locale: 'mr',
      updated_at: '2026-12-26T10:00:00Z',
      created_at: '2026-12-25T10:00:00Z',
    },
    {
      id: 'user-b',
      username: 'mk_9075',
      display_name: 'Mk2',
      avatar_url: null,
      bio: 'Community tester',
      email: 'private-b@example.com',
      preferred_locale: 'en',
      updated_at: '2026-12-26T11:00:00Z',
      created_at: '2026-12-26T08:00:00Z',
    },
  ];
  const posts = [{ id: 'p1', author_id: 'user-a' }];
  const harness = new ExploreRpcHarness(profiles, posts);

  const anonAll = harness.searchCreators({ authUid: null });
  assert.deepEqual(
    anonAll.map((c) => c.username),
    ['mk_9075', 'mk_1825']
  );

  const userADiscover = harness.searchCreators({ authUid: 'user-a' });
  assert.deepEqual(
    userADiscover.map((c) => c.username),
    ['mk_9075']
  );
  const userASearchSelf = harness.searchCreators({
    authUid: 'user-a',
    p_query: 'mk_1825',
  });
  assert.equal(userASearchSelf.length, 0);

  const userBSearch = harness.searchCreators({
    authUid: 'user-b',
    p_query: 'MK',
  });
  assert.deepEqual(
    userBSearch.map((c) => c.username),
    ['mk_1825']
  );
  assert.equal(userBSearch[0].posts_count, 1);

  const profileResult = harness.getPublicProfile({ p_username: '@MK_1825' });
  assert.equal(profileResult.length, 1);
  assert.equal(profileResult[0].username, 'mk_1825');
  assert.equal(profileResult[0].posts_count, 1);

  assert.equal(harness.getPublicProfile({ p_username: 'nonexistent_user' }).length, 0);
  assert.equal(harness.getPublicProfile({ p_username: '!!' }).length, 0);
});

// ---------------------------------------------------------------------------
// 6. Private Data Exposure Tests
// ---------------------------------------------------------------------------
test('Private data protection: RPCs, helpers, and UI never expose email, preferred_locale, updated_at, or user_rate_limits', () => {
  const returnsBlocks = [
    ...migration004.matchAll(/RETURNS TABLE\s*\(([\s\S]*?)\)\s*LANGUAGE/g),
  ];
  assert.equal(returnsBlocks.length, 2, 'Expected 2 RETURNS TABLE blocks in Migration 004');

  for (const match of returnsBlocks) {
    const colNames = match[1]
      .split(',')
      .map((line) => line.trim().split(/\s+/)[0])
      .filter(Boolean);
    assert.deepEqual(colNames, [...PUBLIC_CREATOR_FIELDS]);
    for (const forbidden of FORBIDDEN_PRIVATE_FIELDS) {
      assert.ok(
        !colNames.includes(forbidden),
        `RETURNS TABLE must never expose ${forbidden}`
      );
    }
  }

  const sanitized = toPublicCreator({
    id: 'u1',
    username: 'mk_1825',
    display_name: 'MK',
    avatar_url: 'javascript:alert(1)',
    bio: 'Hello',
    posts_count: 3,
    created_at: '2026-12-25T10:00:00Z',
    email: 'secret@example.com',
    preferred_locale: 'mr',
    updated_at: '2026-12-26T10:00:00Z',
    last_post_at: '2026-12-26T10:00:00Z',
    last_comment_at: '2026-12-26T10:00:00Z',
    user_rate_limits: { blocked: true },
  });
  assert.deepEqual(Object.keys(sanitized).sort(), [...PUBLIC_CREATOR_FIELDS].sort());
  assert.equal(sanitized.avatar_url, null, 'Non-https avatar URLs must be rejected');
  for (const forbidden of FORBIDDEN_PRIVATE_FIELDS) {
    assert.equal(Object.prototype.hasOwnProperty.call(sanitized, forbidden), false);
  }

  for (const [label, src] of [
    ['exploreService.ts', exploreServiceSrc],
    ['ExplorePage.tsx', explorePageSrc],
    ['PublicProfilePage.tsx', publicProfilePageSrc],
    ['CreatorCard.tsx', creatorCardSrc],
  ]) {
    assert.doesNotMatch(
      src,
      /\.from\(\s*['"]profiles['"]\s*\)/,
      `${label} must not query profiles table directly`
    );
    assert.doesNotMatch(
      src,
      /\.from\(\s*['"]user_rate_limits['"]\s*\)/,
      `${label} must not reference user_rate_limits`
    );
  }

  assert.match(publicProfilePageSrc, /fetchCommunityFeed/);
  assert.match(creatorCardSrc, /actionSlot\?: ReactNode/);
});

// ---------------------------------------------------------------------------
// 7. BUG 1 Regression Test: ExplorePage search changing while Load More pending
// ---------------------------------------------------------------------------
test('BUG 1 fix: changing Explore search while Load More is pending discards stale page and never leaves isLoadingMore stuck true', async () => {
  // Verify ExplorePage.tsx wires searchGuardRef + loadMoreGuardRef and resets isLoadingMore
  assert.match(explorePageSrc, /searchGuardRef = useRef\(createRequestSequenceGuard\(\)\)/);
  assert.match(explorePageSrc, /loadMoreGuardRef = useRef\(createRequestSequenceGuard\(\)\)/);
  assert.match(explorePageSrc, /loadMoreGuardRef\.current\.invalidate\(\);\s*setIsLoadingMore\(false\);/);
  assert.match(explorePageSrc, /finally\s*\{\s*if \(loadMoreGuardRef\.current\.isCurrent\(loadMoreToken\)\)\s*\{\s*setIsLoadingMore\(false\);\s*\}\s*\}/);

  // Behavioral simulation using the exact createRequestSequenceGuard from exploreHelpers.ts
  const searchGuard = createRequestSequenceGuard();
  const loadMoreGuard = createRequestSequenceGuard();

  const state = {
    creators: [{ id: 'c1', username: 'alpha' }],
    isLoading: false,
    isLoadingMore: false,
  };

  const loadCreatorsSim = async (fetchPromise) => {
    const searchToken = searchGuard.next();
    loadMoreGuard.invalidate();
    state.isLoadingMore = false;
    state.isLoading = true;
    try {
      const result = await fetchPromise;
      if (!searchGuard.isCurrent(searchToken)) return;
      state.creators = result;
    } finally {
      if (searchGuard.isCurrent(searchToken)) {
        state.isLoading = false;
      }
    }
  };

  const loadMoreSim = async (fetchPromise) => {
    const activeSearchToken = searchGuard.current();
    const loadMoreToken = loadMoreGuard.next();
    state.isLoadingMore = true;
    try {
      const result = await fetchPromise;
      if (!searchGuard.isCurrent(activeSearchToken) || !loadMoreGuard.isCurrent(loadMoreToken)) {
        return;
      }
      state.creators = mergeUniqueCreators(state.creators, result);
    } finally {
      if (loadMoreGuard.isCurrent(loadMoreToken)) {
        state.isLoadingMore = false;
      }
    }
  };

  // Start initial Load More (slow network)
  const slowLoadMore = deferred();
  const loadMorePromise = loadMoreSim(slowLoadMore.promise);
  assert.equal(state.isLoadingMore, true);

  // User types a new search while Load More is still pending
  const newSearch = deferred();
  const newSearchPromise = loadCreatorsSim(newSearch.promise);

  // Immediately upon new search start, isLoadingMore MUST be false (never stuck!)
  assert.equal(state.isLoadingMore, false);
  assert.equal(state.isLoading, true);

  // New search resolves first with new creator list
  newSearch.resolve([{ id: 'c-new', username: 'mk_9075' }]);
  await newSearchPromise;
  assert.equal(state.isLoading, false);
  assert.equal(state.isLoadingMore, false);
  assert.deepEqual(
    state.creators.map((c) => c.id),
    ['c-new']
  );

  // Stale Load More resolves AFTER the new search completed
  slowLoadMore.resolve([{ id: 'c-stale-page2', username: 'stale_user' }]);
  await loadMorePromise;

  // Stale Load More must NOT append to new search results and isLoadingMore must remain false
  assert.equal(state.isLoadingMore, false);
  assert.deepEqual(
    state.creators.map((c) => c.id),
    ['c-new']
  );
});

// ---------------------------------------------------------------------------
// 8. BUG 2 Regression Test: PublicProfilePage username changing while posts pending
// ---------------------------------------------------------------------------
test('BUG 2 fix: switching PublicProfile username while previous creator posts are pending discards stale posts response', async () => {
  // Verify PublicProfilePage.tsx guards profile, posts, and loadMorePosts sequences
  assert.match(publicProfilePageSrc, /profileGuardRef = useRef\(createRequestSequenceGuard\(\)\)/);
  assert.match(publicProfilePageSrc, /postsGuardRef = useRef\(createRequestSequenceGuard\(\)\)/);
  assert.match(publicProfilePageSrc, /loadMorePostsGuardRef = useRef\(createRequestSequenceGuard\(\)\)/);
  assert.match(publicProfilePageSrc, /postsGuardRef\.current\.invalidate\(\);\s*loadMorePostsGuardRef\.current\.invalidate\(\);/);
  assert.match(
    publicProfilePageSrc,
    /!profileGuardRef\.current\.isCurrent\(expectedProfileToken\)\s*\|\|\s*!postsGuardRef\.current\.isCurrent\(postsToken\)/
  );

  // Behavioral simulation using the exact createRequestSequenceGuard from exploreHelpers.ts
  const profileGuard = createRequestSequenceGuard();
  const postsGuard = createRequestSequenceGuard();
  const loadMorePostsGuard = createRequestSequenceGuard();

  const state = {
    creator: null,
    posts: [],
    isLoadingProfile: false,
    isLoadingPosts: false,
    isLoadingMorePosts: false,
  };

  const loadPostsSim = async (postsPromise, expectedProfileToken) => {
    const postsToken = postsGuard.next();
    loadMorePostsGuard.invalidate();
    state.isLoadingMorePosts = false;
    state.isLoadingPosts = true;
    try {
      const result = await postsPromise;
      if (!profileGuard.isCurrent(expectedProfileToken) || !postsGuard.isCurrent(postsToken)) {
        return;
      }
      state.posts = result;
    } finally {
      if (profileGuard.isCurrent(expectedProfileToken) && postsGuard.isCurrent(postsToken)) {
        state.isLoadingPosts = false;
      }
    }
  };

  const loadProfileSim = async (profilePromise, postsPromiseFactory) => {
    const profileToken = profileGuard.next();
    postsGuard.invalidate();
    loadMorePostsGuard.invalidate();
    state.isLoadingPosts = false;
    state.isLoadingMorePosts = false;
    state.isLoadingProfile = true;
    state.creator = null;
    state.posts = [];

    try {
      const creator = await profilePromise;
      if (!profileGuard.isCurrent(profileToken)) return null;
      state.creator = creator;
      return { postsPromise: loadPostsSim(postsPromiseFactory(creator.id), profileToken) };
    } finally {
      if (profileGuard.isCurrent(profileToken)) {
        state.isLoadingProfile = false;
      }
    }
  };

  // Navigate to /u/mk_1825 (User A): profile resolves quickly, but User A's posts are slow
  const profileA = deferred();
  const postsA = deferred();
  const flowA = loadProfileSim(profileA.promise, () => postsA.promise);

  profileA.resolve({ id: 'user-a', username: 'mk_1825' });
  const { postsPromise: postsAPromise } = await flowA;
  assert.equal(state.creator?.username, 'mk_1825');
  assert.equal(state.isLoadingPosts, true);

  // Before User A's posts return, user navigates to /u/mk_9075 (User B)
  const profileB = deferred();
  const postsB = deferred();
  const flowB = loadProfileSim(profileB.promise, () => postsB.promise);

  // Loading posts for User A is immediately cleared when switching profile
  assert.equal(state.isLoadingPosts, false);

  // User B's profile and posts resolve cleanly
  profileB.resolve({ id: 'user-b', username: 'mk_9075' });
  const { postsPromise: postsBPromise } = await flowB;
  postsB.resolve([{ id: 'post-b1', author_id: 'user-b', content: 'Hello from B' }]);
  await postsBPromise;

  assert.equal(state.creator?.username, 'mk_9075');
  assert.equal(state.isLoadingPosts, false);
  assert.deepEqual(
    state.posts.map((p) => p.id),
    ['post-b1']
  );

  // Now User A's stale posts response finally arrives — MUST NOT overwrite User B's posts!
  postsA.resolve([{ id: 'post-a1', author_id: 'user-a', content: 'Stale post from A' }]);
  await postsAPromise;

  assert.equal(state.creator?.username, 'mk_9075');
  assert.equal(state.isLoadingPosts, false);
  assert.deepEqual(
    state.posts.map((p) => p.id),
    ['post-b1']
  );
});
