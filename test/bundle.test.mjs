import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { build } from '../lib/build.mjs';
import { readWidget, sampleFor } from '../lib/slots.mjs';

const EX = (f) => fileURLToPath(new URL('../examples/' + f, import.meta.url));
const CLI = fileURLToPath(new URL('../bin/charm-kit.mjs', import.meta.url));

async function bundled(file) {
  const out = join(mkdtempSync(join(tmpdir(), 'ck-bundle-')), 'widget.mjs');
  execFileSync('node', [CLI, 'bundle', file, '--out', out], { stdio: 'pipe' });
  return { out, mod: await import(pathToFileURL(out).href) };
}

test('a server fills a bundled widget into exactly what the build makes from the same data', async () => {
  const { mod } = await bundled(EX('product-list.html'));
  assert.equal(mod.fill(sampleFor(EX('product-list.html'))), build(readWidget(EX('product-list.html'))).html);
});

test('a bundle written as .mjs gets types beside it for a TypeScript server', async () => {
  const { out } = await bundled(EX('product-list.html'));
  assert.match(readFileSync(out.replace(/\.mjs$/, '.d.mts'), 'utf8'), /export declare function fill\(data: unknown\): string;/);
});

test('a server-filled widget stays ASCII with no dollar sign, whatever the data holds', async () => {
  const { mod } = await bundled(EX('product-list.html'));
  const html = mod.fill({ title: 'Café <mugs>', products: [{ product_id: 'p1', name: 'Mug "large" ☕', store: 'A & B', price_text: '$12.00', url: 'https://example.com/m' }] });
  assert.doesNotMatch(html, /[^\x20-\x7e]|\$/);
  assert.match(html, /Caf&#xe9; &lt;mugs&gt;/);
  assert.match(html, /&#36;12\.00/);
  assert.doesNotMatch(html, /<s>/, 'a missing was_price_text drops its line');
});

test('bundle --check tells a server its copy is out of date', async () => {
  const { out } = await bundled(EX('product-list.html'));
  execFileSync('node', [CLI, 'bundle', EX('product-list.html'), '--out', out, '--check'], { stdio: 'pipe' });
  writeFileSync(out, readFileSync(out, 'utf8').replace('View', 'Open'));
  assert.throws(() => execFileSync('node', [CLI, 'bundle', EX('product-list.html'), '--out', out, '--check'], { stdio: 'pipe' }));
});

test('a space inside an optional bit survives the bundle', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ck-space-'));
  const file = join(dir, 'w.html');
  writeFileSync(file, '<div class="ck"><p>{{store}}<!-- ck-if detail --> &middot; {{detail}}<!-- /ck-if --></p></div>');
  const out = join(dir, 'w.mjs');
  execFileSync('node', [CLI, 'bundle', file, '--out', out], { stdio: 'pipe' });
  const mod = await import(pathToFileURL(out).href);
  assert.match(mod.fill({ store: 'Brew Supply', detail: 'Natural' }), /Brew Supply &middot; Natural/);
  assert.match(mod.fill({ store: 'Brew Supply' }), /<p>Brew Supply<\/p>/);
});
