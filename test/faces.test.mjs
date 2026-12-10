import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FACES } from '../lib/gallery.mjs';

const face = (name) => FACES.find((f) => f.name === name);

test('the README shows three clocks and three weather faces in motion', () => {
  assert.deepEqual(FACES.map((f) => f.name), ['dial', 'blocks', 'ring', 'sky', 'answer', 'rain']);
});

test('the dial runs a whole minute at real speed, and the minute hand steps on inside it', () => {
  const dial = face('dial');
  assert.equal(dial.speed, 1);
  assert.ok(dial.seconds > 60);
  const start = Date.parse(dial.start);
  assert.ok(new Date(start).getUTCSeconds() === 59, 'the minute turns in the first second');
  assert.ok(new Date(start + dial.seconds * 1000).getUTCMinutes() === new Date(start).getUTCMinutes() + 2, 'and again at the end');
});

test('the ring runs from midnight to the next midnight', () => {
  const ring = face('ring');
  assert.equal(new Date(ring.start).getUTCHours(), 0);
  assert.ok(ring.speed * ring.seconds >= 24 * 3600);
});

test('a finger turns the sky through every hour of its forecast', () => {
  const [, kind, from, to] = face('sky').plan[0];
  assert.equal(kind, 'turn');
  assert.ok(to - from >= 330);
});

test('rain ends where it began, so the loop has no jump', () => {
  const [first, second] = face('rain').parts;
  assert.ok(!first.seed.alt);
  assert.equal(second.seed.alt, true);
  assert.deepEqual([first.plan, second.plan].map((p) => p.length), [1, 1]);
});
