import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build } from '../lib/build.mjs';
import { readWidget } from '../lib/slots.mjs';

const html = build(readWidget(fileURLToPath(new URL('../examples/probe.html', import.meta.url)))).html;
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

// Open the probe on one screen, with Muse's saved state shared by every screen.
function open(saved, width, height, ratio) {
  const els = {};
  const el = () => ({ style: {}, remove() {}, getBoundingClientRect: () => ({ left: 0 }) });
  const muse = { getState: () => saved.state, setState: (s) => { saved.state = s; } };
  const window = {
    hatchWidget: muse, addEventListener() {}, matchMedia: () => ({ matches: false }),
    screen: { width, height }, innerWidth: width, innerHeight: height, devicePixelRatio: ratio,
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 16; wv) Chrome/150.0', maxTouchPoints: 5 },
    getComputedStyle: () => ({ paddingTop: '0px' }),
    document: {
      body: { appendChild() {} }, createElement: el,
      getElementById: (id) => (els[id] = els[id] || el()), querySelector: () => el(), querySelectorAll: () => []
    }
  };
  Object.assign(window, { window, self: window, top: window }, window);
  const ctx = Object.assign({}, window);
  for (const s of scripts) new Script(s).runInNewContext(ctx);
  return { tap: () => { els.tap.onpointerdown(); els.tap.onclick(); } };
}

test('the phone and the Charm each keep their own readings in one saved state', () => {
  const saved = { state: null };
  const phone = open(saved, 412, 915, 2.63);
  phone.tap();
  const charm = open(saved, 240, 240, 2);
  charm.tap();
  charm.tap();
  const runs = saved.state.runs;
  assert.deepEqual(Object.keys(runs).sort(), ['240x240@2', '412x915@2.63']);
  assert.equal(runs['412x915@2.63'].clicks, 1, 'the phone keeps its one tap');
  assert.equal(runs['240x240@2'].clicks, 2, 'the Charm counts its own two taps');
  assert.equal(runs['240x240@2'].screen, '240x240');
  assert.equal(runs['240x240@2'].webview, 'wv 150');
});
