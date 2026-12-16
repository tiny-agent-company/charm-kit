import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

// The kit on a fake page: one 233 px box, pointer events sent by hand, frames run at once.
function page() {
  const sent = [], handlers = {}, classes = new Set();
  const box = {};
  const svg = { setAttribute: (k, v) => { box[k] = v; }, querySelector: () => ({ setAttribute() {} }), querySelectorAll: () => [], remove() {}, set innerHTML(v) {} };
  const el = {
    clientWidth: 233, clientHeight: 233, style: {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 233, height: 233 }),
    addEventListener: (t, f) => { handlers[t] = f; }, removeEventListener() {},
    appendChild() {}, setPointerCapture() {},
    classList: { add: (...c) => c.forEach((x) => classes.add(x)), remove: (...c) => c.forEach((x) => classes.delete(x)), toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) }
  };
  const ctx = {
    window: { addEventListener: (t, f) => { handlers['window:' + t] = f; }, removeEventListener() {} },
    document: { querySelectorAll: () => [], querySelector: () => null, getElementById: () => ({}), addEventListener() {}, createElementNS: () => svg },
    navigator: { vibrate: (p) => { sent.push(p); return true; } },
    getComputedStyle: () => ({ position: 'relative' }),
    requestAnimationFrame: (f) => { ctx.frame += 5000; f(ctx.frame); return 1; }, frame: 0, cancelAnimationFrame() {}, setTimeout: (f) => { f(); return 1; }, clearTimeout() {},
    Date: { now: () => (ctx.t += 100) }, t: 0
  };
  ctx.window.window = ctx.window;
  new Script(readFileSync(new URL('../kit/kit.js', import.meta.url), 'utf8') + ';this.ck=ck;').runInNewContext(ctx);
  const at = (deg, r = 90) => ({ pointerId: 1, clientX: 116.5 + r * Math.sin(deg * Math.PI / 180), clientY: 116.5 - r * Math.cos(deg * Math.PI / 180), type: 'pointermove' });
  // A finger goes down at one angle and turns to another a degree at a time.
  const turn = (from, to, r) => {
    handlers.pointerdown({ ...at(from, r), type: 'pointerdown' });
    for (let d = from; from < to ? d <= to : d >= to; d += from < to ? 1 : -1) handlers.pointermove(at(d, r));
    handlers.pointerup({ ...at(to, r), type: 'pointerup' });
  };
  return { ck: ctx.ck, el, sent, turn, handlers, at, classes, box };
}

test('a quarter turn of a circle moves a quarter of a turn\'s worth, from wherever the finger lands', () => {
  const p = page();
  const d = p.ck.dial(p.el, { value: 10, perTurn: 60 });
  p.turn(200, 290);
  assert.ok(Math.abs(d.value() - 25) < 0.5, String(d.value()));
});

test('on the screen\'s edge a turn counts the way along the outline, so a quarter of it is still a quarter', () => {
  const p = page();
  const d = p.ck.dial(p.el, { value: 0, perTurn: 60, path: 'edge', inset: 10 });
  p.turn(0, 90, 100);
  assert.ok(Math.abs(d.value() - 15) < 1, String(d.value()));
});

test('each step ticks, a landmark is firmer, an end knocks once and holds, and letting go settles', () => {
  const p = page();
  const d = p.ck.dial(p.el, { value: 0, min: 0, max: 6, perTurn: 60, mark: (k) => k === 5 });
  p.turn(0, 90);
  assert.equal(d.value(), 6);
  assert.deepEqual(p.sent, [4, 4, 4, 4, 9, 4, 14, 5]);
});

test('a landmark can name its own buzz, so a clock ticks lightly and firmer at its quarters', () => {
  const p = page();
  p.ck.dial(p.el, { value: 0, min: 0, max: 6, perTurn: 60, mark: (k) => (k === 3 ? 9 : k === 6 ? 14 : false) });
  p.turn(0, 60);
  assert.deepEqual(p.sent.slice(0, 6), [4, 4, 9, 4, 4, 14]);
});

test('a touch that turns nothing is a tap, and no buzz comes on touch-down', () => {
  const p = page();
  let tapped = 0;
  p.ck.dial(p.el, { value: 3, onTap: () => tapped++ });
  p.handlers.pointerdown({ ...p.at(40), type: 'pointerdown' });
  p.handlers.pointerup({ ...p.at(40), type: 'pointerup' });
  assert.equal(tapped, 1);
  assert.deepEqual(p.sent, []);
});

test('let go and a dial that goes back lands home with a double tick', () => {
  const p = page();
  const d = p.ck.dial(p.el, { value: 0, home: 0, perTurn: 60, letGo: 'back' });
  p.turn(0, 60);
  assert.equal(d.value(), 0);
  assert.equal(JSON.stringify(p.sent.at(-1)), JSON.stringify([4, 46, 7]));
  assert.ok(!p.classes.has('ck-turning'));
});

test('with a zone, a touch away from the path is left to the page', () => {
  const p = page();
  const d = p.ck.dial(p.el, { value: 0, perTurn: 60, zone: 30 });
  p.turn(0, 90, 20);
  assert.equal(d.value(), 0);
  p.turn(0, 90, 92);
  assert.ok(d.value() > 10);
});

test('a dial first drawn in a sliver of a frame redraws at full size once the frame opens', () => {
  const p = page();
  p.el.clientWidth = 60; p.el.clientHeight = 60;
  p.ck.dial(p.el, { value: 25, perTurn: 60 });
  assert.equal(p.box.viewBox, '0 0 60 60');
  p.el.clientWidth = 349; p.el.clientHeight = 225;
  p.handlers['window:resize']();
  assert.equal(p.box.viewBox, '0 0 349 225');
});

test('a dial with two laps says which lap it is on, and buzzes firmer going into the second and lighter coming out', () => {
  const p = page();
  const laps = [];
  p.ck.dial(p.el, { value: 0, home: 0, perTurn: 60, laps: 2, show: 'none', step: 100, onTurn: (v, id, lap) => laps.push(lap) });
  p.turn(0, 420);
  assert.equal(laps.at(-1), 1);
  assert.ok(p.sent.includes(16), JSON.stringify(p.sent));
  p.sent.length = 0;
  p.turn(60, -10);
  assert.equal(laps.at(-1), 0);
  assert.ok(p.sent.includes(10), JSON.stringify(p.sent));
});

test('a dial can set its own buzz for any kind, and none at all for a kind set to 0', () => {
  const p = page();
  p.ck.dial(p.el, { value: 0, home: 0, max: 80, perTurn: 60, laps: 2, show: 'none', step: 100, feel: { lap: 18, stop: 0 } });
  p.turn(0, 600);
  assert.ok(p.sent.includes(18), JSON.stringify(p.sent));
  assert.ok(!p.sent.includes(14) && !p.sent.includes(16), JSON.stringify(p.sent));
});

test('an end given as a function is read as the dial turns, so an end that moves holds the dial where it is now', () => {
  const p = page();
  let last = 20;
  const d = p.ck.dial(p.el, { value: 0, min: 0, max: () => last, perTurn: 60 });
  p.turn(0, 180);
  assert.equal(d.value(), 20);
  last = 40;
  p.turn(0, 180);
  assert.equal(d.value(), 40);
});
