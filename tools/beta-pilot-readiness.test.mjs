import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const root = read('src/app/_layout.tsx');
const tracker = read('src/beta-activity.ts');
const settings = read('src/app/settings.tsx');
const migration = read('supabase/migrations/20261130000000_beta_active_days.sql');
const pilot = read('docs/beta-pilot-20261130.md');
const query = read('docs/sql/ovrlee-beta-metrics.sql');

// Only count members who have passed OVRLEE's full onboarding guard.
assert.match(root, /if \(isFirstRun \|\| !privateAccess\) return;\s+return startBetaActivityTracking\(\)/);
assert.match(tracker, /AppState\.addEventListener\('change'/);
assert.match(tracker, /new Date\(\)\.toISOString\(\)\.slice\(0, 10\)/);
assert.match(tracker, /supabase\.from\('beta_active_days'\)\.insert\(\{ user_id: user\.id \}\)/);
assert.match(tracker, /error\.code === '23505'/, 'Repeated opens must be idempotent');
assert.doesNotMatch(tracker, /supabase\\.from\\('(posts|messages|listening_presence|music_dna)'\\)/i,
  'Daily beta activity tracking must not query music posts, private messages or listening data');

// An exposed public table with server-only read and authenticated self-insert.
assert.match(migration, /on delete cascade/i);
assert.match(migration, /enable row level security/i);
assert.match(migration, /revoke all on table public\.beta_active_days from anon, authenticated/i);
assert.match(migration, /grant insert on table public\.beta_active_days to authenticated/i);
assert.match(migration, /\(select auth\.uid\(\)\) = user_id/i);
assert.doesNotMatch(migration, /for select\s+to authenticated/i);
assert.doesNotMatch(migration, /security definer/i);

// A tester must be able to submit practical feedback without a new feature tab.
assert.match(settings, /Send beta feedback/);
assert.match(settings, /support@ovrlee\.com/);
assert.match(settings, /What were you trying to do/);
assert.match(settings, /Please avoid including passwords or private messages/);

// Avoid claiming a beta is publicly launched because static checks pass.
assert.match(pilot, /No contacts, addresses, invitations, or install links are invented/);
assert.match(pilot, /cannot be certified by CI/);
assert.match(pilot, /Do not.*activate automated official question publication/i);
assert.match(query, /auth\.users/);
assert.match(query, /returned_on_exact_day_7/);
assert.match(query, /post_replies/);
console.log('Beta pilot privacy, QA and feedback contracts passed');
