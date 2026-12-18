import { test } from 'node:test';
import assert from 'node:assert/strict';
import { screenShape, musePage, GPU_MODES, emulatorArgs, snapshotName } from '../lib/emulator.mjs';

test('the emulator draws the Charm screen the kit measured: a 233 px outline with the widget box 4 px in', () => {
  const s = screenShape();
  assert.equal(s.size, 233);
  assert.deepEqual(s.box, { x: 4, y: 4, width: 225, height: 225 });
  const xs = s.outline.map((p) => p[0]), ys = s.outline.map((p) => p[1]);
  assert.equal(Math.min(...xs), 0); assert.equal(Math.max(...xs), 233);
  assert.equal(Math.min(...ys), 0); assert.equal(Math.max(...ys), 233);
});

test('the notch sits at the top centre, 55 px wide and 23.5 px deep', () => {
  const n = screenShape().notch, xs = n.map((p) => p[0]), ys = n.map((p) => p[1]);
  assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 55) < 0.2);
  assert.ok(Math.abs((Math.max(...xs) + Math.min(...xs)) / 2 - 116.5) < 0.2);
  assert.ok(Math.max(...ys) > 22 && Math.max(...ys) < 24);
});

test('the page round a widget pads the body 8 px as Muse does on the Charm, and keeps state across reloads', () => {
  const page = musePage('<div class="ck" id="app"></div>');
  assert.match(page, /body\{padding:8px 0\}/);
  assert.match(page, /hatchWidget=\{getState/);
  assert.match(page, /localStorage/);
  assert.ok(page.includes('<div class="ck" id="app"></div>'));
});

test('a vibration reaches the emulator app, which shows it on screen', () => {
  assert.match(musePage(''), /CharmKitEmulator\.vibrate/);
});

test('a spoken ask plays before the widget, and each widget keeps its own state', () => {
  const page = musePage('<div class="ck" id="app"></div>', { ask: 'Make me a timer', name: 'timer.html' });
  assert.match(page, /id="ck-ask"/);
  assert.match(page, /"Make me a timer"/);
  assert.match(page, /ck-state:timer\.html/);
  assert.doesNotMatch(musePage('<div></div>'), /ck-ask/);
});

test('the emulator starts drawing on the Mac\'s GPU, and falls back to software drawing when that does not boot', () => {
  assert.deepEqual(GPU_MODES, ['angle_indirect', 'swiftshader_indirect']);
  const args = emulatorArgs(GPU_MODES[0]);
  assert.equal(args[args.indexOf('-gpu') + 1], 'angle_indirect');
  assert.ok(args.includes('-no-window'));
});

test('a device with a snapshot starts from it and saves nothing back, so every start begins from the same clean device', () => {
  const args = emulatorArgs('angle_indirect', { snapshot: true });
  assert.equal(args[args.indexOf('-snapshot') + 1], 'charm-kit-angle_indirect');
  assert.ok(args.includes('-no-snapshot-save'));
  assert.ok(!args.includes('-no-snapshot-load'));
});

test('a device with no snapshot boots Android from the start, and each way of drawing keeps a snapshot of its own', () => {
  const args = emulatorArgs('swiftshader_indirect');
  assert.ok(args.includes('-no-snapshot-load'));
  assert.ok(!args.includes('-snapshot'));
  assert.notEqual(snapshotName('angle_indirect'), snapshotName('swiftshader_indirect'));
});
