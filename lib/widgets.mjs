// Where widgets come from: a folder on disk, or a git repository at any branch, tag or commit.
// Both give the same two calls, so the server never cares which one it has:
//
//   names(ref)       the widgets there, by name (focus-timer.html is "focus-timer")
//   read(path, ref)  a file's text, or null when it isn't there
//
// A folder has no refs; a repository reads the ref it is asked for, else the one it was started on.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const widgetNames = (files) => files.filter((f) => /^[\w-]+\.html$/.test(f)).map((f) => f.slice(0, -5)).sort();

export function folder(dir) {
  dir = resolve(dir);
  if (!existsSync(dir)) throw new Error('No such folder: ' + dir);
  return {
    describe: dir,
    refs: false,
    names: async () => widgetNames(readdirSync(dir)),
    read: async (path) => { const file = join(dir, path); return existsSync(file) ? readFileSync(file, 'utf8') : null; },
  };
}

// A repository is kept as a bare clone in the temp folder and fetched again at most every few seconds,
// so a push shows up on the next call without a restart.
const FRESH_MS = 5000;

export function repository(url, { ref = 'HEAD' } = {}) {
  const local = existsSync(url);
  const dir = local ? resolve(url) : join(tmpdir(), 'charm-kit-repos', createHash('sha256').update(url).digest('hex').slice(0, 16));
  const git = (...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  let fetched = 0;

  function update() {
    if (local || Date.now() - fetched < FRESH_MS) return;
    if (!existsSync(dir)) { mkdirSync(dir, { recursive: true }); execFileSync('git', ['clone', '--bare', '--quiet', url, dir], { stdio: 'pipe' }); }
    else git('fetch', '--quiet', '--prune', 'origin', '+refs/heads/*:refs/heads/*', '+refs/tags/*:refs/tags/*');
    fetched = Date.now();
  }

  // A ref goes onto git's command line, so it may not look like an option or reach outside the repository.
  function commit(r = ref) {
    if (!/^[\w][\w./-]*$/.test(r) || r.includes('..')) throw new Error('Not a branch, tag or commit: ' + r);
    update();
    try { return git('rev-parse', '--verify', '--quiet', r + '^{commit}').trim(); }
    catch { throw new Error('No branch, tag or commit named ' + r + ' in ' + url); }
  }

  return {
    describe: url + ' at ' + ref,
    refs: true,
    names: async (r) => widgetNames(git('ls-tree', '--name-only', commit(r)).split('\n')),
    read: async (path, r) => { const at = commit(r); try { return git('show', at + ':' + path); } catch { return null; } },
  };
}

// A git checkout is served as a folder, as it is on disk, unless a ref is named.
export function widgetSource(where, { ref } = {}) {
  const isRepo = /^(https?:|git@|ssh:|file:)/.test(where) || where.endsWith('.git') || (ref && existsSync(join(where, '.git')));
  return isRepo ? repository(where, { ref }) : folder(where);
}
