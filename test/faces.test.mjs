import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FACES } from '../lib/gallery.mjs';

test('the README shows three clocks and three weather faces in motion', () => {
  assert.deepEqual(FACES.map((f) => f.name), ['dial', 'blocks', 'ring', 'sky', 'answer', 'rain']);
});

test('the dial runs a whole minute, a second a frame, before the minute hand steps on', () => {
  const dial = FACES.find((f) => f.name === 'dial');
  const ats = dial.steps.map(([seed]) => seed.at);
  assert.equal(ats[0], '2026-12-08T10:09:00Z');
  assert.equal(ats[59], '2026-12-08T10:09:59Z');
  assert.equal(ats[60], '2026-12-08T10:10:00Z');
  assert.ok(dial.steps.slice(0, 60).every(([, secs]) => secs === 1));
});

test('the sky looks at every hour of its forecast', () => {
  const sky = FACES.find((f) => f.name === 'sky');
  const hours = sky.steps.map(([seed]) => seed.hour);
  assert.equal(hours[0], -1);
  assert.deepEqual(hours.slice(1), sky.steps[0][0].hours.map((_, i) => i));
});
