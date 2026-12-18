import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { build } from '../lib/build.mjs';
import { browsers, shot } from '../lib/preview.mjs';
import { readWidget } from '../lib/slots.mjs';

const noChrome = !browsers().length && 'no Chrome on this machine';
const out = () => join(mkdtempSync(join(tmpdir(), 'ck-edge-')), 'w.png');

test('shot names a square frame and a corner word the round screen hides', { skip: noChrome }, () => {
  const html = build('<div style="border:1px solid #fff;height:215px;margin:0;padding:0"><p style="margin:0;font-size:14px">Corner</p></div>').html;
  const hidden = shot(html, out()).clipped;
  assert.ok(hidden.some((h) => /line along the top/.test(h)), hidden.join('; '));
  assert.ok(hidden.some((h) => /text "Corner"/.test(h)), hidden.join('; '));
});

test('the product list example keeps clear of the corners and the notch', { skip: noChrome }, () => {
  const src = readWidget(fileURLToPath(new URL('../examples/product-list.html', import.meta.url)));
  assert.deepEqual(shot(build(src).html, out()).clipped, []);
});

test('the phone frame is not read for the Charm', { skip: noChrome }, () => {
  const html = build('<div style="border:1px solid #fff;height:215px">Corner</div>').html;
  assert.deepEqual(shot(html, out(), { frame: 'phone' }).clipped, []);
});

test('a fill that covers the whole screen is a background, and the screen\'s edge cutting it is no warning', { skip: noChrome }, () => {
  const html = build('<div style="position:relative;height:225px"><div style="position:absolute;inset:0;background:rgba(38,43,56,.72)"></div></div>').html;
  assert.deepEqual(shot(html, out()).clipped, []);
});

test('a fill that reaches the corners without covering the screen still warns', { skip: noChrome }, () => {
  const html = build('<div style="position:relative;height:225px"><div style="position:absolute;left:0;right:0;top:0;height:120px;background:#333"></div></div>').html;
  const hidden = shot(html, out()).clipped;
  assert.ok(hidden.some((h) => /the fill of/.test(h)), hidden.join('; '));
});
