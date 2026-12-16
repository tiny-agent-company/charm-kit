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
  hours: [{ at: '6 pm', temp: 53, rain: 1 }, { at: '7 pm', temp: 52, rain: 2 }], days: [{ day: 'Today', hi: 58, lo: 44 }, { day: 'Wed', hi: 61, lo: 44 }],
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
  assert.match(t, /Wed/);
  assert.match(t, /Muse has 2 days/);
});

test('rain soon reads the hours and says when the rain starts', { skip: noChrome }, () => {
  assert.match(words('weather-rain.html', SF), /No rain Dry At most 2% until 7 pm/);
  assert.match(words('weather-rain.html', { hours: [{ at: '3 pm', rain: 20 }, { at: '4 pm', rain: 60 }, { at: '5 pm', rain: 80 }] }), /Rain at 4 pm/);
});

/* Turns the sky face's dial with a finger, as on the Charm, and reads the hour named beside the knob, and the day above the
   temperature when it is a later one, after each move.
   Each move is [x, y] as a share of the face, or 'down' and 'up'. */
function turned(seed, moves, read) {
  const dir = mkdtempSync(join(tmpdir(), 'ck-dial-'));
  const page = join(dir, 'w.html');
  const play = 'var app=document.getElementById("app"),r=app.getBoundingClientRect(),seen=[],at=[0.5,0.1];' +
    'function ev(t){app.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:1,clientX:r.left+at[0]*r.width,clientY:r.top+at[1]*r.height}))}' +
    JSON.stringify(moves) + '.forEach(function(m){if(m==="down"){ev("pointerdown")}else if(m==="up"){ev("pointerup")}else{at=m;ev("pointermove")}});' +
    'setTimeout(function(){document.body.setAttribute("data-t",' + (read || '(app.querySelector(".when").textContent+" "+app.querySelector(".day").textContent).trim()') + ')},100)';
  writeFileSync(page, '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;width:225px">' +
    '<script>window.CK_SEED=' + JSON.stringify(seed) + '</script>' + build(readWidget(EX('weather-sky.html'))).html +
    '<script>setTimeout(function(){' + play.replace(/<\//g, '<\\/') + '},200)</script></body></html>');
  for (const chrome of browsers()) {
    const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--virtual-time-budget=1000', '--dump-dom', 'file://' + page], { encoding: 'utf8', timeout: 60000 });
    const m = /data-t="([^"]*)"/.exec(r.stdout || '');
    if (m) return m[1];
  }
  throw new Error('Chrome could not turn the dial');
}

const DAY = { place: 'San Francisco', asOf: '7:34 pm', at: '2026-12-08T19:34:00', now: { temp: 50, sky: 'Clear' }, sun: { rise: '7:12 am', set: '4:50 pm' },
  hours: Array.from({ length: 24 }, (_, i) => { const h = (20 + i) % 24; return { at: (h % 12 || 12) + (h < 12 ? ' am' : ' pm'), temp: 50, rain: 1, sky: 'Clear' }; }) };

test('a touch on the sky dial picks it up where the knob is, and moves nothing', { skip: noChrome }, () => {
  assert.equal(turned(DAY, [[0.5, 0.9], 'down', [0.5, 0.9]]), '', 'at now no hour shows beside the knob');
});

/* A finger that starts at `from` and turns clockwise round the middle through `quarters` quarter turns. */
const turn = (from, quarters) => [from, 'down'].concat(Array.from({ length: quarters * 5 }, (_, i) => {
  const a = Math.atan2(from[0] - 0.5, 0.5 - from[1]) + (i + 1) / 5 * Math.PI / 2;
  return [0.5 + 0.4 * Math.sin(a), 0.5 - 0.4 * Math.cos(a)];
}));

test('a quarter turn clockwise looks three hours ahead, wherever the finger starts', { skip: noChrome }, () => {
  assert.equal(turned(DAY, turn([0.5, 0.1], 1)), '11 pm');
  assert.equal(turned(DAY, turn([0.1, 0.5], 1)), '11 pm');
});

test('a full turn looks twelve hours ahead and names the next day', { skip: noChrome }, () => {
  assert.equal(turned(DAY, turn([0.5, 0.1], 4)), '8 am Tomorrow');
});

test('a second turn draws its trail inside the ring and stops at the last hour Muse read', { skip: noChrome }, () => {
  const inner = 'app.querySelector(".arc2").getAttribute("stroke-dasharray").split(" ")[0]';
  assert.equal(turned(DAY, turn([0.5, 0.1], 3), inner), '0.0', 'no inner trail inside the first turn');
  assert.ok(+turned(DAY, turn([0.5, 0.1], 6), inner) > 0, 'an inner trail on the second turn');
  assert.equal(turned(DAY, turn([0.5, 0.1], 10)), '7 pm Tomorrow');
});

test('turning the sky dial back from now stays at now', { skip: noChrome }, () => {
  assert.equal(turned(DAY, [[0.5, 0.1], 'down', [0.3, 0.15], [0.15, 0.3], [0.1, 0.5]]), '');
});

test('the sky fills the whole face, with no horizon below it', { skip: noChrome }, () => {
  const fill = 'Math.round(app.querySelector(".band").getBoundingClientRect().height)+"/"+Math.round(app.getBoundingClientRect().height)+"/"+!!app.querySelector(".foot")';
  const [band, face, foot] = turned(DAY, [], fill).split('/');
  assert.equal(band, face);
  assert.equal(foot, 'false');
});

test('the clock\'s hour marks and numerals stay on the outer ring on the second turn', { skip: noChrome }, () => {
  const ring = '[].map.call(app.querySelectorAll(".marks line, .marks text"),function(e){return (e.getAttribute("y1")||e.getAttribute("y"))}).join(",")+"|"+app.querySelectorAll(".marks").length';
  const first = turned(DAY, turn([0.5, 0.1], 1), ring), second = turned(DAY, turn([0.5, 0.1], 6), ring);
  assert.equal(first.split('|')[1], '1');
  assert.equal(second, first);
});

test('the hour beside the knob never covers the temperature, its words or the knob, at any hour of either turn', { skip: noChrome }, () => {
  const hit = '(function(){function q(x){return app.querySelector(x).getBoundingClientRect()}var w=q(".when");return [".air b",".air span",".knob"].filter(function(x){var b=q(x);return Math.min(w.right,b.right)>Math.max(w.left,b.left)&&Math.min(w.bottom,b.bottom)>Math.max(w.top,b.top)}).join(" ")||"clear"})()';
  /* A finger turning clockwise from the top through `hours` hours, two moves an hour. */
  const hours = (n) => [[0.5, 0.1], 'down'].concat(Array.from({ length: n * 2 }, (_, i) => {
    const a = (i + 1) / 2 * Math.PI / 6;
    return [0.5 + 0.4 * Math.sin(a), 0.5 - 0.4 * Math.cos(a)];
  }));
  for (let n = 1; n <= 23; n++) { assert.equal(turned(DAY, hours(n), hit), 'clear', n + ' hours ahead'); }
});

test('a tap on the sky face switches the temperature between F and C', { skip: noChrome }, () => {
  const temp = 'app.querySelector(".air b").textContent';
  assert.equal(turned(DAY, [], temp), '50\u00b0F');
  assert.equal(turned(DAY, [[0.5, 0.4], 'down', 'up'], temp), '10\u00b0C');
});

test('the sky face draws the moon at its phase for the night shown', { skip: noChrome }, () => {
  /* The lit side's inner edge bulges out past the middle when the moon is more than half lit, and in when it is less. */
  const past = 'app.querySelector(".body path").getAttribute("d").split(" ").slice(-3)[0]';
  assert.equal(turned(Object.assign({}, DAY, { at: '2026-12-24T21:00:00' }), [], past), '1', 'the full moon on Dec 24 is lit across');
  assert.equal(turned(Object.assign({}, DAY, { at: '2026-12-09T21:00:00' }), [], past), '0', 'the moon near new on Dec 9 is a thin crescent');
});
