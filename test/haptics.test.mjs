import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const ck = (() => {
  const ctx = { window: { addEventListener() {} }, document: { querySelectorAll: () => [], querySelector: () => null, getElementById: () => ({}), addEventListener() {} }, navigator: {} };
  ctx.window.window = ctx.window;
  new Script(readFileSync(new URL('../kit/kit.js', import.meta.url), 'utf8') + ';this.ck=ck;').runInNewContext(ctx);
  return ctx.ck;
})();
const total = (p) => p.reduce((a, b) => a + b, 0);

test('a full-strength curve is one long buzz, and no strength is silence', () => {
  assert.deepEqual([...ck.wave(() => 1, 400, 40)], [400]);
  assert.deepEqual([...ck.wave(() => 0, 400, 40)], [0, 400]);
});

test('a swell runs the motor longest in the middle and lasts as long as asked', () => {
  const p = ck.wave((t) => Math.sin(Math.PI * t), 600, 40);
  assert.equal(total(p), 600);
  const ons = p.filter((_, i) => i % 2 === 0);
  assert.ok(Math.max(...ons) > ons[0] && Math.max(...ons) > ons[ons.length - 1]);
});

test('a rhythm plays its notes at the tempo, with rests silent', () => {
  assert.deepEqual([...ck.rhythm('q q', 120)], [400, 100, 400, 100]);
  assert.deepEqual([...ck.rhythm('rq h', 60)], [0, 1000, 1600, 400]);
  assert.equal(total(ck.rhythm('q. e', 120)), 1000);
});
