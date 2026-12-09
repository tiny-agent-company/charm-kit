import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { build } from '../lib/build.mjs';
import { readWidget } from '../lib/slots.mjs';
import { browsers } from '../lib/preview.mjs';

const noChrome = !browsers().length && 'no Chrome on this machine';
const EX = (f) => fileURLToPath(new URL('../examples/' + f, import.meta.url));

/* Shows a face on the Charm's 225 px at a frozen moment, as the gallery does, and reads the words on its screen. */
function words(file, seed) {
  const dir = mkdtempSync(join(tmpdir(), 'ck-clock-'));
  const page = join(dir, 'w.html');
  writeFileSync(page, '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;width:225px;height:225px">' +
    '<script>window.CK_SEED=' + JSON.stringify(seed) + '</script>' + build(readWidget(EX(file))).html +
    '<script>setTimeout(function(){document.body.setAttribute("data-t",document.querySelector(".ck").textContent.replace(/\\s+/g," "))},300)</script></body></html>');
  for (const chrome of browsers()) {
    const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--virtual-time-budget=2000', '--dump-dom', 'file://' + page], { encoding: 'utf8', timeout: 60000 });
    const m = /data-t="([^"]*)"/.exec(r.stdout || '');
    if (m) return m[1];
  }
  throw new Error('Chrome could not show ' + file);
}

const TOKYO = { at: '2026-12-08T18:42:07Z', city: 'Tokyo', tz: 'Asia/Tokyo' };

test('there are four clock faces', () => {
  assert.deepEqual(readdirSync(fileURLToPath(new URL('../examples/', import.meta.url))).filter((f) => /^clock-.*\.html$/.test(f)).sort(),
    ['clock-blocks.html', 'clock-dial.html', 'clock-digits.html', 'clock-ring.html']);
});

test('digits show the time in the city the seed names', { skip: noChrome }, () => {
  assert.match(words('clock-digits.html', TOKYO), /Tokyo ?03 ?42/);
});

test('the day left counts down to the city\'s midnight', { skip: noChrome }, () => {
  assert.match(words('clock-blocks.html', { at: TOKYO.at, tz: TOKYO.tz }), /20 h 18 m left/);
});

test('the ring shows the time and how much of the day has gone', { skip: noChrome }, () => {
  const t = words('clock-ring.html', { at: TOKYO.at, tz: TOKYO.tz });
  assert.match(t, /3:42/);
  assert.match(t, /15% of today/);
});

test('the dial carries the city\'s date for a hold', { skip: noChrome }, () => {
  assert.match(words('clock-dial.html', TOKYO), /Wed 9 Dec, Tokyo/);
});

test('a time zone the device does not know reads the device\'s own time', { skip: noChrome }, () => {
  assert.doesNotThrow(() => words('clock-digits.html', { at: TOKYO.at, tz: 'Not/AZone' }));
  assert.match(words('clock-digits.html', { at: TOKYO.at, tz: 'Not/AZone' }), /\d\d ?\d\d/);
});
