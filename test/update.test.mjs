import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, existsSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { update, newestRelease, isNewer, CHECK_EVERY_MS } from '../lib/update.mjs';

const git = (cwd, ...a) => {
  const r = spawnSync('git', a, { cwd, encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.com' } });
  if (r.status !== 0) throw new Error(a.join(' ') + ': ' + r.stderr);
  return r.stdout;
};

// An origin with a release per version given, each a commit whose package.json names it, plus a commit on main after.
function origin(versions) {
  const dir = mkdtempSync(join(tmpdir(), 'ck-origin-'));
  git(dir, 'init', '-q', '-b', 'main');
  for (const d of ['bin', 'lib', 'kit', 'skills', 'examples']) { mkdirSync(join(dir, d)); writeFileSync(join(dir, d, 'f.txt'), d); }
  for (const v of versions) {
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ version: v }));
    git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'v' + v); git(dir, 'tag', 'v' + v);
  }
  writeFileSync(join(dir, 'kit', 'f.txt'), 'work in progress');
  git(dir, 'commit', '-qam', 'unreleased');
  return dir;
}

const version = (dir) => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).version;

// A copy set up the way Muse's is: shallow, sparse, at a given release.
function museCopy(from, at) {
  const dir = join(mkdtempSync(join(tmpdir(), 'ck-muse-')), 'charm-kit');
  git(tmpdir(), 'clone', '-q', '--depth', '1', '--branch', 'v' + at, '--sparse', 'file://' + from, dir);
  git(dir, 'sparse-checkout', 'set', 'bin', 'lib', 'kit', 'skills');
  return dir;
}

test('releases sort as versions, so 0.10.0 is newer than 0.9.0', () => {
  assert.ok(isNewer('0.10.0', '0.9.0'));
  assert.ok(!isNewer('0.5.0', '0.5.0'));
  assert.equal(newestRelease('a\trefs/tags/v0.9.0\nb\trefs/tags/v0.10.0\nc\trefs/tags/v0.4.1\n'), 'v0.10.0');
});

test('Muse\'s copy moves to the newest release, never to unreleased work on main, and gains the examples', () => {
  const dir = museCopy(origin(['0.5.0', '0.6.0']), '0.5.0');
  const r = update(dir);
  assert.deepEqual(r, { status: 'updated', version: '0.6.0' });
  assert.equal(version(dir), '0.6.0');
  assert.equal(readFileSync(join(dir, 'kit', 'f.txt'), 'utf8'), 'kit');
  assert.ok(existsSync(join(dir, 'examples', 'f.txt')));
});

test('the kit checks once a day: a second build the same day does not reach the repository', () => {
  const from = origin(['0.5.0']);
  const dir = museCopy(from, '0.5.0');
  assert.equal(update(dir).status, 'current');
  git(from, 'tag', 'v0.7.0');
  assert.equal(update(dir).status, 'skipped');
  const stamp = join(dir, '.git', 'charm-kit-checked'), old = (Date.now() - CHECK_EVERY_MS - 1000) / 1000;
  utimesSync(stamp, old, old);
  assert.equal(update(dir).status, 'updated');
});

test('a developer\'s own checkout is never moved, and a copy with changes of its own is left as it is', () => {
  const from = origin(['0.5.0', '0.6.0']);
  const mine = join(mkdtempSync(join(tmpdir(), 'ck-dev-')), 'charm-kit');
  git(tmpdir(), 'clone', '-q', '--branch', 'v0.5.0', 'file://' + from, mine);
  assert.equal(update(mine, { force: true }).status, 'skipped');
  assert.equal(version(mine), '0.5.0');
  const dir = museCopy(from, '0.5.0');
  writeFileSync(join(dir, 'kit', 'f.txt'), 'edited');
  assert.equal(update(dir).status, 'failed');
  assert.equal(readFileSync(join(dir, 'kit', 'f.txt'), 'utf8'), 'edited');
});

test('when the repository cannot be reached, the update fails quietly and the copy stays as it was', () => {
  const dir = museCopy(origin(['0.5.0', '0.6.0']), '0.5.0');
  git(dir, 'remote', 'set-url', 'origin', 'file:///nowhere/charm-kit');
  assert.equal(update(dir).status, 'failed');
  assert.equal(version(dir), '0.5.0');
});
