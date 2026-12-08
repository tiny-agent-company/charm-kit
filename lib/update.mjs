// The kit keeps itself current: once a day, the first build moves Muse's copy of the kit to the newest release.
// It follows release tags (vX.Y.Z), never main, so only a version we released reaches a Charm. It moves only the copy
// Muse sets up, a shallow clone, or a checkout marked with `git config charmkit.autoupdate true`, and never one with
// changes of its own. A failure never stops a build: the build goes on with the copy it has.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const KIT_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CHECK_EVERY_MS = 24 * 60 * 60 * 1000;
// The folders a copy of the kit holds, the examples included, so an agent can show one as it is.
export const KIT_FOLDERS = ['bin', 'lib', 'kit', 'skills', 'examples'];

const git = (root, args, timeout = 15000) => spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', timeout });

// The parts of a version, so 0.10.0 sorts after 0.9.0.
const parts = (v) => String(v).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);

export function isNewer(a, b) {
  const x = parts(a), y = parts(b);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

// The newest vX.Y.Z tag in `git ls-remote --tags` output, or null.
export function newestRelease(lsRemote) {
  let best = null;
  for (const m of String(lsRemote).matchAll(/refs\/tags\/(v\d+\.\d+\.\d+)$/gm)) if (!best || isNewer(m[1], best)) best = m[1];
  return best;
}

// Whether this checkout is one the kit may move: Muse's shallow clone, or one marked for it.
export function managed(root = KIT_ROOT) {
  const mark = (git(root, ['config', '--get', 'charmkit.autoupdate']).stdout || '').trim();
  if (mark === 'true') return true;
  if (mark === 'false') return false;
  return existsSync(join(root, '.git', 'shallow'));
}

// Move the kit to the newest release when one is out. `force` skips the once-a-day wait, for `charm-kit update`.
// Returns { status: 'skipped' | 'current' | 'updated' | 'failed', version?, reason? }.
export function update(root = KIT_ROOT, { force = false, now = Date.now() } = {}) {
  if (!existsSync(join(root, '.git'))) return { status: 'skipped', reason: 'not a git checkout' };
  if (!managed(root)) return { status: 'skipped', reason: 'this checkout is yours, so the kit leaves it alone; use git pull' };
  const stamp = join(root, '.git', 'charm-kit-checked');
  if (!force && existsSync(stamp) && now - statSync(stamp).mtimeMs < CHECK_EVERY_MS) return { status: 'skipped', reason: 'checked today' };
  writeFileSync(stamp, new Date(now).toISOString() + '\n');
  if ((git(root, ['status', '--porcelain', '--untracked-files=no']).stdout || '').trim()) return { status: 'failed', reason: 'the kit has changes of its own' };
  const ls = git(root, ['ls-remote', '--tags', '--refs', 'origin', 'v*'], 8000);
  if (ls.status !== 0) return { status: 'failed', reason: 'could not reach the kit\'s repository' };
  const newest = newestRelease(ls.stdout);
  const current = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
  if (!newest || !isNewer(newest, current)) return { status: 'current', version: current };
  const shallow = existsSync(join(root, '.git', 'shallow'));
  const fetch = git(root, ['fetch', '-q', ...(shallow ? ['--depth', '1'] : []), 'origin', 'tag', newest, '--no-tags'], 60000);
  if (fetch.status !== 0) return { status: 'failed', reason: 'could not fetch ' + newest };
  if ((git(root, ['config', '--get', 'core.sparseCheckout']).stdout || '').trim() === 'true') git(root, ['sparse-checkout', 'set', ...KIT_FOLDERS]);
  if (git(root, ['reset', '-q', '--hard', 'refs/tags/' + newest]).status !== 0) return { status: 'failed', reason: 'could not move to ' + newest };
  return { status: 'updated', version: newest.slice(1) };
}
