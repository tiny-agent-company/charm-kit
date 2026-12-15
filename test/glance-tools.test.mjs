import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { folder } from '../lib/widgets.mjs';
import { glanceTools } from '../lib/glance-tools.mjs';
import { fileStore } from '../lib/stores/file.mjs';

const CART = '<!-- charm-kit -->\n<title>Cart</title>\n<meta name="description" content="What is in the cart">\n<div class="ck ck-field ck-sea" id="app"></div>\n<script>\nck.on(function (S) { document.getElementById(\'app\').textContent = (S.items || []).length + \' items\'; });\nck.state({ items: [] });\n</script>\n';

function server(opts = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'ck-glances-'));
  writeFileSync(join(dir, 'cart.html'), CART);
  const store = fileStore(join(dir, 'cart.json'), { data: { items: ['mug'] }, ttl: 300, actions: { add: (d, a) => ({ items: [...d.items, a.item] }) } });
  const tools = glanceTools(folder(dir), { cart: { widget: 'cart', store, description: 'The cart' }, ...opts });
  const run = (name, args) => tools.find((t) => t.name === name).run(args);
  return { dir, run };
}

const seedIn = (html) => JSON.parse(/CK_SEED=(\{.*?\});<\/script>/.exec(html)[1]);

test('show_glance builds the widget seeded with the store\'s data and when it was read', async () => {
  const { run } = server();
  const out = await run('show_glance', { name: 'cart' });
  assert.equal(out.display_text, 'Cart');
  assert.equal(out.fallback_text, 'What is in the cart');
  const seed = seedIn(out.html);
  assert.deepEqual(seed.items, ['mug']);
  assert.equal(seed.ckGlance.version, 0);
  assert.equal(seed.ckGlance.ttl, 300);
});

test('glance_act changes the data, raises the version and returns the changed glance', async () => {
  const { dir, run } = server();
  const out = await run('glance_act', { name: 'cart', action: 'add', args: { item: 'filters' } });
  assert.deepEqual(seedIn(out.html).items, ['mug', 'filters']);
  assert.equal(out.version, 1);
  assert.deepEqual((await run('glance_read', { name: 'cart' })).data.items, ['mug', 'filters']);
  assert.equal(JSON.parse(readFileSync(join(dir, 'cart.json'), 'utf8')).version, 1, 'the change is kept');
});

test('a change the store does not know is refused with the ones it takes', async () => {
  const { run } = server();
  await assert.rejects(run('glance_act', { name: 'cart', action: 'empty' }), /No change named empty\. This store takes: add/);
});

test('a glance whose store only reads refuses changes', async () => {
  const { run } = server({ cart: { widget: 'cart', store: { read: async () => ({ version: 1, asOf: '2026-12-15T10:00:00Z', ttl: null, data: { items: [] } }) } } });
  await assert.rejects(run('glance_act', { name: 'cart', action: 'add' }), /only shows its data/);
});

test('a store that breaks ck.glance/1 never reaches the Charm', async () => {
  const { run } = server({ cart: { widget: 'cart', store: { read: async () => ({ items: [] }) } } });
  await assert.rejects(run('show_glance', { name: 'cart' }), /version/);
});

test('an unknown glance names the ones the server shows', async () => {
  const { run } = server();
  await assert.rejects(run('show_glance', { name: 'orders' }), /No glance named orders\. This server shows: cart/);
});

test('a change kept by the store but not drawn says it was kept, so it is not made twice', async () => {
  const { dir, run } = server();
  writeFileSync(join(dir, 'cart.html'), '<!-- charm-kit -->\n<div class="ck" id="app"></div>\n');
  await assert.rejects(run('glance_act', { name: 'cart', action: 'add', args: { item: 'filters' } }), /The change was kept \(version 1\), but the glance could not be drawn, so do not make it again/);
  assert.equal(JSON.parse(readFileSync(join(dir, 'cart.json'), 'utf8')).version, 1);
});
