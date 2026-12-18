import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { looker } from '../lib/look.mjs';
import { musePage } from '../lib/emulator.mjs';
import { build } from '../lib/build.mjs';
import { readWidget } from '../lib/slots.mjs';
import { shot } from '../lib/preview.mjs';

const noSdk = { sdk() { throw new Error('No Android SDK found.'); } };
const device = (seen) => ({
  sdk: () => ({}), makeDevice: () => false, appReady: () => true,
  start: () => ({ id: 'emulator-5554', ms: 2300, from: 'snapshot' }),
  look: (html, opts) => { seen.push(opts); return { tall: false, height: 225, state: { n: 1 }, missing: [], errors: [], clipped: [] }; },
});

test('shot and flow take their pictures on the emulator when it can start', async () => {
  const seen = [];
  const at = await looker({ emu: device(seen) });
  assert.equal(at.name, 'emulator');
  assert.match(at.started, /from its snapshot in 2\.3 s/);
  const shots = shot('<div>hi</div>', '/x/hi.png', { at });
  assert.deepEqual([...shots], ['/x/hi.png']);
  assert.deepEqual(seen[0], { seed: null, scroll: 'top', out: '/x/hi.png' });
});

test('with no emulator, the pictures are taken in Chrome and the reason is said', async () => {
  const notes = [];
  const at = await looker({ emu: noSdk, note: (m) => notes.push(m) });
  assert.equal(at.name, 'chrome');
  assert.match(notes[0], /in Chrome, since the Charm's emulator could not start: No Android SDK found/);
});

test('--emulator fails with the reason when the emulator cannot start, instead of falling back', async () => {
  await assert.rejects(looker({ on: 'emulator', emu: noSdk }), /emulator could not start: No Android SDK found/);
});

test('an emulator with no app to install and none on the device is a reason to use Chrome', async () => {
  const notes = [];
  const at = await looker({ emu: { ...device([]), appReady: () => false }, note: (m) => notes.push(m) });
  assert.equal(at.name, 'chrome');
  assert.match(notes[0], /charm-kit emulator setup/);
});

test('the phone frame is drawn in Chrome, and --emulator with --phone is refused', async () => {
  assert.equal((await looker({ phone: true, emu: device([]) })).name, 'chrome');
  await assert.rejects(looker({ phone: true, on: 'emulator', emu: device([]) }), /emulator is the Charm alone/);
});

test('a picture on the emulator starts the widget from the seed, keeps no state from before, and reports what it read', () => {
  const page = musePage('<div class="ck"></div>', { probe: { run: 'r1', seed: { mode: 'done' }, scroll: 'bottom', taps: ['.go'] } });
  assert.match(page, /var CK_RUN=\{run:"r1",scroll:"bottom",taps:\[".go"\]/);
  assert.match(page, /var CK_SEED=\{"mode":"done"\}/);
  assert.match(page, /CharmKitEmulator\.report\(/);
  assert.match(page, /function clipped\(doc, win, ox, oy\)/);
  assert.doesNotMatch(page, /localStorage/);
  assert.ok(page.indexOf('CK_RUN=') < page.indexOf('<div class="ck">'), 'errors are caught from the widget\'s first script');
});

test('the emulator takes a picture of a widget and reads the state it starts with', { skip: process.env.CHARM_KIT_EMULATOR !== '1' && 'set CHARM_KIT_EMULATOR=1 to run on the emulator' }, async () => {
  const at = await looker({ on: 'emulator' });
  const out = join(mkdtempSync(join(tmpdir(), 'ck-emu-')), 'hello.png');
  const read = at.look(build(readWidget(new URL('../examples/hello.html', import.meta.url).pathname)).html, { seed: { turn: 3 }, out });
  assert.ok(existsSync(out));
  assert.equal(read.state.turn, 3);
  assert.deepEqual(read.errors, []);
});

test('the sky\'s storm layer, which covers the whole screen, raises no edge warning on the emulator', { skip: process.env.CHARM_KIT_EMULATOR !== '1' && 'set CHARM_KIT_EMULATOR=1 to run on the emulator' }, async () => {
  const at = await looker({ on: 'emulator' });
  const file = new URL('../examples/weather-sky.html', import.meta.url).pathname;
  const states = JSON.parse(readFileSync(file.replace(/\.html$/, '.states.json'), 'utf8'));
  const out = join(mkdtempSync(join(tmpdir(), 'ck-emu-')), 'storm.png');
  assert.deepEqual(at.look(build(readWidget(file)).html, { seed: states.storm, out }).clipped, []);
});
