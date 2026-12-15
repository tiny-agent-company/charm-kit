import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { build } from '../lib/build.mjs';
import { browsers } from '../lib/preview.mjs';
import { glanceState, nextState, seedOf, isFresh, SCHEMA } from '../lib/glance.mjs';

const noChrome = !browsers().length && 'no Chrome on this machine';
const READ = { version: 3, asOf: '2026-12-15T10:02:00Z', ttl: 300, data: { items: 2 } };

test('a store state comes back whole, named ck.glance/1', () => {
  assert.deepEqual(glanceState(READ), { schema: SCHEMA, ...READ, asOf: '2026-12-15T10:02:00.000Z' });
});

test('a store state that breaks the contract is refused with what is wrong', () => {
  assert.throws(() => glanceState({ ...READ, version: -1 }), /version/);
  assert.throws(() => glanceState({ ...READ, asOf: 'yesterday' }), /asOf/);
  assert.throws(() => glanceState({ ...READ, ttl: 0 }), /ttl/);
  assert.throws(() => glanceState({ ...READ, data: [] }), /data/);
  assert.throws(() => glanceState({ ...READ, schema: 'ck.glance/2' }), /ck.glance\/2/);
});

test('a change raises the version and reads now, keeping the ttl', () => {
  const n = nextState(READ, { items: 3 }, new Date('2026-12-15T10:05:00Z'));
  assert.deepEqual([n.version, n.asOf, n.ttl, n.data.items], [4, '2026-12-15T10:05:00.000Z', 300, 3]);
});

test('data stays fresh for its ttl and no longer', () => {
  const at = Date.parse(READ.asOf);
  assert.equal(isFresh(READ, at + 299000), true);
  assert.equal(isFresh(READ, at + 301000), false);
  assert.equal(isFresh({ ...READ, ttl: null }, at + 9e12), true);
});

/* Shows a glance seeded from a state at a frozen moment and reads its label and whether it dimmed. */
function shown(state, at) {
  const page = join(mkdtempSync(join(tmpdir(), 'ck-glance-')), 'w.html');
  const widget = '<!-- charm-kit -->\n<div class="ck ck-field ck-sea" id="app"><p id="t"></p></div>\n<script>\nck.state({});\nck.asOf(function (r) { document.getElementById(\'t\').textContent = r.label; });\n</script>';
  writeFileSync(page, '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;width:225px;height:225px">' +
    '<script>window.CK_SEED=' + JSON.stringify({ ...seedOf(state), at }) + '</script>' + build(widget).html +
    '<script>setTimeout(function(){var r=document.querySelector(".ck");document.body.setAttribute("data-t",r.className+"|"+document.getElementById("t").textContent)},300)</script></body></html>');
  for (const chrome of browsers()) {
    const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--virtual-time-budget=2000', '--dump-dom', 'file://' + page], { encoding: 'utf8', timeout: 60000, env: { ...process.env, TZ: 'UTC' } });
    const m = /data-t="([^"]*)"/.exec(r.stdout || '');
    if (m) return m[1];
  }
  throw new Error('Chrome could not show the glance');
}

test('a glance inside its ttl says when its data was read and stays bright', { skip: noChrome }, () => {
  const out = shown(READ, '2026-12-15T10:04:00Z');
  assert.match(out, /As of/);
  assert.doesNotMatch(out, /ck-old/);
});

test('a glance past its ttl dims and says its data is old', { skip: noChrome }, () => {
  const out = shown(READ, '2026-12-15T10:30:00Z');
  assert.match(out, /ck-old/);
  assert.match(out, /Old: as of/);
});
