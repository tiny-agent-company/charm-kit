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
const FACES = readdirSync(fileURLToPath(new URL('../examples/', import.meta.url))).filter((f) => /^weather-.*\.html$/.test(f));

/* Shows a face on the Charm's 225 px with a seed, as Muse does, and reads the words on its screen. */
function words(file, seed) {
  const dir = mkdtempSync(join(tmpdir(), 'ck-weather-'));
  const page = join(dir, 'w.html');
  writeFileSync(page, '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;width:225px">' +
    '<script>window.CK_SEED=' + JSON.stringify(seed) + '</script>' + build(readWidget(EX(file))).html +
    '<script>setTimeout(function(){document.body.setAttribute("data-t",document.querySelector(".ck").innerText.replace(/\\s+/g," "))},300)</script></body></html>');
  for (const chrome of browsers()) {
    const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--virtual-time-budget=2000', '--dump-dom', 'file://' + page], { encoding: 'utf8', timeout: 60000 });
    const m = /data-t="([^"]*)"/.exec(r.stdout || '');
    if (m) return m[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"');
  }
  throw new Error('Chrome could not show ' + file);
}

const SF = { place: 'San Francisco', asOf: '5:54 pm', now: { temp: 52, feels: 50, sky: 'Partly cloudy', wind: { speed: 3, from: 'NNE' } },
  hours: [{ at: '6 pm', temp: 53, rain: 1 }, { at: '7 pm', temp: 52, rain: 2 }], days: [{ day: 'Today', hi: 58, lo: 44 }, { day: 'Tue', hi: 61, lo: 44 }],
  sun: { rise: '7:13 am', set: '4:50 pm' } };

test('every weather face Muse leaves unfilled says it has no source, and shows no weather', { skip: noChrome }, () => {
  assert.equal(FACES.length, 6);
  for (const f of FACES) {
    const t = words(f, {});
    assert.match(t, /Muse has no source for/, f + ' reads: ' + t);
    assert.doesNotMatch(t, /\d+°/, f + ' shows a temperature: ' + t);
  }
});

test('the weather now shows what Muse read, with the time it read it', { skip: noChrome }, () => {
  const t = words('weather-now.html', SF);
  assert.match(t, /52°/);
  assert.match(t, /Partly cloudy, feels 50°/);
  assert.match(t, /As of 5:54 pm/);
});

test('the wind shows no gusts when its source has none', { skip: noChrome }, () => {
  assert.doesNotMatch(words('weather-wind.html', SF), /gust/i);
  assert.match(words('weather-wind.html', { now: { wind: { speed: 18, from: 'NW', gust: 31 } } }), /Gusts to 31/);
});

test('the week shows only the days Muse has, and says how many', { skip: noChrome }, () => {
  const t = words('weather-week.html', SF);
  assert.match(t, /Today/);
  assert.match(t, /Tue/);
  assert.match(t, /Muse has 2 days/);
});

test('rain soon reads the hours and says when the rain starts', { skip: noChrome }, () => {
  assert.match(words('weather-rain.html', SF), /No rain Dry At most 2% until 7 pm/);
  assert.match(words('weather-rain.html', { hours: [{ at: '3 pm', rain: 20 }, { at: '4 pm', rain: 60 }, { at: '5 pm', rain: 80 }] }), /Rain at 4 pm/);
});
