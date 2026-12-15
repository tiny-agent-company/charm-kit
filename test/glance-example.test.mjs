import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { errandsServer } from '../examples/glances/server.mjs';
import { mcpHandler } from '../lib/mcp.mjs';
import { serveHttp } from '../lib/http.mjs';
import { browsers } from '../lib/preview.mjs';

const noChrome = browsers().length ? false : 'no Chrome on this computer';

/* The example served over HTTP, called the way Muse calls a connector: one JSON-RPC message per POST. */
async function muse() {
  const file = join(mkdtempSync(join(tmpdir(), 'ck-errands-')), 'errands.json');
  const { server, url } = await serveHttp(mcpHandler({ name: 'errands', version: '1.0.0', tools: errandsServer({ file }) }), { port: 0 });
  let id = 0;
  const rpc = async (method, params) => (await (await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) })).json());
  const call = async (name, args) => {
    const r = (await rpc('tools/call', { name, arguments: args })).result;
    const text = r.content[0].text;
    return r.isError ? { error: text } : JSON.parse(text);
  };
  return { rpc, call, close: () => server.close() };
}

const seedIn = (html) => JSON.parse(/CK_SEED=(\{.*?\});<\/script>/.exec(html)[1]);

/* What the person sees on the Charm: the rows' text and the last line. */
function seen(html) {
  const page = join(mkdtempSync(join(tmpdir(), 'ck-errands-')), 'w.html');
  writeFileSync(page, '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;width:225px;height:225px">' + html +
    '<script>setTimeout(function(){document.body.setAttribute("data-t",[].map.call(document.querySelectorAll(".ck-row"),function(r){return r.textContent}).join("|")+"#"+document.getElementById("as-of").textContent+"#"+document.getElementById("app").className)},300)</script></body></html>');
  for (const chrome of browsers()) {
    const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--virtual-time-budget=2000', '--dump-dom', 'file://' + page], { encoding: 'utf8', timeout: 60000 });
    const m = /data-t="([^"]*)"/.exec(r.stdout || '');
    if (m) return m[1];
  }
  throw new Error('Chrome could not show the glance');
}

test('the example serves the three glance tools, and show_glance seeds the list with when it was read', async () => {
  const m = await muse();
  try {
    const names = (await m.rpc('tools/list')).result.tools.map((t) => t.name).sort();
    assert.deepEqual(names, ['glance_act', 'glance_read', 'show_glance']);
    const out = await m.call('show_glance', { name: 'errands' });
    assert.equal(out.display_text, 'Errands');
    const seed = seedIn(out.html);
    assert.deepEqual(seed.items.map((i) => i.text), ['Post office', 'Pick up the dry cleaning']);
    assert.equal(seed.ckGlance.ttl, 300);
  } finally { m.close(); }
});

test('a spoken change reaches glance_act, is kept, and the next glance shows it', async () => {
  const m = await muse();
  try {
    await m.call('glance_act', { name: 'errands', action: 'add', args: { text: 'Stamps' } });
    const out = await m.call('glance_act', { name: 'errands', action: 'done', args: { n: 1 } });
    assert.equal(out.version, 2);
    const again = await m.call('show_glance', { name: 'errands' });
    assert.deepEqual(seedIn(again.html).items, [{ text: 'Post office', done: true }, { text: 'Pick up the dry cleaning', done: false }, { text: 'Stamps', done: false }]);
  } finally { m.close(); }
});

test('a number the list does not have is refused with how long the list is', async () => {
  const m = await muse();
  try {
    const out = await m.call('glance_act', { name: 'errands', action: 'remove', args: { n: 9 } });
    assert.match(out.error, /There is no errand 9\. The list has 2\./);
  } finally { m.close(); }
});

test('on the Charm the glance numbers the errands and says when the list was read', { skip: noChrome }, async () => {
  const m = await muse();
  try {
    await m.call('glance_act', { name: 'errands', action: 'done', args: { n: 2 } });
    const [rows, asOf, cls] = seen((await m.call('show_glance', { name: 'errands' })).html).split('#');
    assert.equal(rows, '1Post office|2Pick up the dry cleaning');
    assert.match(asOf, /^As of \d/);
    assert.doesNotMatch(cls, /ck-old/);
  } finally { m.close(); }
});
