import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { build } from '../lib/build.mjs';
import { browsers, shot } from '../lib/preview.mjs';
import { playFlow } from '../lib/flow.mjs';
import { looker } from '../lib/look.mjs';

const noChrome = !browsers().length && 'no Chrome on this machine';
const noEmulator = process.env.CHARM_KIT_EMULATOR !== '1' && 'set CHARM_KIT_EMULATOR=1 to run on the emulator';
const dir = () => mkdtempSync(join(tmpdir(), 'ck-err-'));
const widget = (script) => build('<div class="ck"><p>Hi</p></div><script>' + script + '</script>').html;

test('a widget that throws as it starts fails shot with the error', { skip: noChrome }, () => {
  const s = shot(widget('null.go();'), join(dir(), 'w.png'));
  assert.equal(s.errors.length, 1);
  assert.match(s.errors[0], /^threw TypeError: Cannot read properties of null/);
});

test('console.error is an error, console.warn is a warning, and an image that does not load is an error', { skip: noChrome }, () => {
  const s = shot(widget('console.error("no rows", { n: 0 }); console.warn("slow"); var i = new Image(); i.src = "missing.png"; document.body.appendChild(i);'), join(dir(), 'w.png'));
  assert.ok(s.errors.includes('logged an error: no rows {"n":0}'), s.errors.join('; '));
  assert.ok(s.errors.some((e) => /^could not load the img .*missing\.png$/.test(e)), s.errors.join('; '));
  assert.deepEqual(s.warnings, ['logged a warning: slow']);
});

test('a widget that runs clean reports no errors or warnings', { skip: noChrome }, () => {
  const s = shot(widget('document.querySelector("p").textContent = "Hello";'), join(dir(), 'w.png'));
  assert.deepEqual([s.errors, s.warnings], [[], []]);
});

test('a flow step whose widget logs an error fails, naming the error', { skip: noChrome }, () => {
  const d = dir();
  writeFileSync(join(d, 'w.html'), '<div class="ck"><button class="go">Go</button></div><script>document.querySelector(".go").onclick = function () { console.error("cart is empty"); };</script>');
  writeFileSync(join(d, 'w.flow.json'), JSON.stringify({ steps: [{ widget: 'w.html', tap: ['.go'] }] }));
  const r = playFlow(join(d, 'w.flow.json'), { out: join(d, 'out') });
  assert.equal(r.ok, false);
  assert.ok(r.steps[0].problems.includes('the widget logged an error: cart is empty'), r.steps[0].problems.join('; '));
});

test('on the emulator, a widget that throws as it starts reports the error', { skip: noEmulator }, async () => {
  const at = await looker({ on: 'emulator' });
  const s = shot(widget('null.go();'), join(dir(), 'w.png'), { at });
  assert.equal(s.errors.length, 1);
  assert.match(s.errors[0], /^threw TypeError: Cannot read properties of null/);
});
