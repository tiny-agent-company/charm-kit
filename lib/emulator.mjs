// charm-kit emulator: the Charm on an Android emulator. The Charm runs Android 16, and Muse draws a widget in a WebView
// in a 225 px box 4 px in from a 233 px screen, on a page that pads its body 8 px top and bottom (examples/probe.html and
// examples/fit.html on a Charm, 2026-12-07). The emulator is an Android virtual device with the Charm's 466 px panel at
// a pixel ratio of 2, running a small app (emulator/android) that draws the screen's outline and notch and puts a
// WebView in that box. This file makes what the app shows: the page round the widget, and the screen's shape.
import { spawnSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync, readdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { NOTCH } from './theme.mjs';

export const SCREEN = { size: 233, box: { x: 4, y: 4, width: 225, height: 225 }, exponent: 4.5, notchWidth: 55, notchDepth: 23.55 };
export const AVD = 'charm';
const APP = 'sh.charmkit.emulator';
const FILES = '/sdcard/Android/data/' + APP + '/files';

// The screen's outline and notch as points in CSS px, from the same numbers the kit's frames and checks use.
export function screenShape(n = 160) {
  const half = SCREEN.size / 2, outline = [];
  for (let i = 0; i < n; i++) {
    const t = (2 * Math.PI * i) / n, c = Math.cos(t), s = Math.sin(t);
    const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / SCREEN.exponent), y = Math.sign(s) * Math.pow(Math.abs(s), 2 / SCREEN.exponent);
    outline.push([round(half + half * x), round(half + half * y)]);
  }
  const d = /d="(M[^"]+)"/.exec(NOTCH)[1].replace(/[MLZ]/g, ' ').trim().split(/\s+/).map(Number);
  const k = SCREEN.notchWidth / 65.4, left = half - SCREEN.notchWidth / 2, notch = [];
  for (let i = 0; i < d.length; i += 2) notch.push([round(left + d[i] * k), round(d[i + 1] * k)]);
  return { size: SCREEN.size, box: SCREEN.box, outline, notch };
}

const round = (v) => Math.round(v * 100) / 100;

// The page Muse builds round a widget on the Charm: its theme, the 8 px padding on the body, and hatchWidget, whose
// state lasts across reloads here as it does across Muse's turns, kept apart for each widget by its name. A vibration
// also reaches the app, which lights the screen's edge, since an emulator has no motor.
// With ask, the page first plays a spoken ask the way a Charm shows it: Muse listens (a pill of dots pulses at the top
// right while the person speaks, on a black screen, with a voice icon at the centre whose rings pulse while it listens), works, then offers the widget as a closed card with an Open button. A tap on Open, or
// the open option after a pause, shows the widget. The words are not on screen, as on a Charm: a recording carries the voice.
export function musePage(widgetHtml, { ask = '', name = 'widget' } = {}) {
  const key = JSON.stringify('ck-state:' + name);
  return '<!doctype html><html><head><meta charset="utf-8"><style>' +
    ':root{color-scheme:dark;--hatch-widget-background:#000;--hatch-widget-text:#f5f5f5}' +
    'html,body{background:#000;margin:0}body{padding:8px 0}' +
    (ask ? ASK_CSS : '') +
    '</style><script>' +
    'window.hatchWidget={getState:function(d){try{var s=localStorage.getItem(' + key + ');return s?JSON.parse(s):d;}catch(e){return d;}},' +
    'setState:function(s){try{localStorage.setItem(' + key + ',JSON.stringify(s));}catch(e){}}};' +
    '(function(){var v=navigator.vibrate&&navigator.vibrate.bind(navigator);navigator.vibrate=function(p){' +
    'try{window.CharmKitEmulator&&CharmKitEmulator.vibrate(JSON.stringify(Array.isArray(p)?p:[p]));}catch(e){}return v?v(p):true;};})();' +
    '</script></head><body>' + widgetHtml +
    (ask ? '<div id="ck-ask"></div><script>(' + askScene.toString() + ')(' + JSON.stringify(ask) + ')</script>' : '') +
    '</body></html>';
}

const ASK_CSS = '#ck-ask{position:fixed;inset:0;z-index:99;background:#000;transition:opacity .35s;font:500 13px/1.2 system-ui,sans-serif;color:#f5f5f5}' +
  '#ck-ask .pill{position:absolute;right:14px;top:16px;width:62px;height:22px;border-radius:11px;background:#1f6fe0;display:flex;align-items:center;justify-content:center;gap:3px;transform:rotate(24deg)}' +
  '#ck-ask .pill b{width:3px;height:3px;border-radius:2px;background:#cfe2ff;animation:ck-say .5s ease-in-out infinite alternate}' +
  '#ck-ask .pill b:nth-child(2n){animation-delay:.15s}#ck-ask .pill b:nth-child(3n){animation-delay:.3s}' +
  '#ck-ask.work .pill{background:#ffffff24}#ck-ask.work .pill b{animation:none;background:#ffffff90}#ck-ask .wk{position:absolute;right:34px;bottom:30px;transform:rotate(-24deg);opacity:0;transition:opacity .3s;color:#ffffffd0;font-size:12px}' +
  '#ck-ask.work .wk{opacity:1}#ck-ask.card .pill,#ck-ask.card .wk,#ck-ask.card .mic{display:none}' +
  '#ck-ask .mic{position:absolute;left:50%;top:50%;width:76px;height:76px;margin:-38px 0 0 -38px;border-radius:50%;background:#1f6fe0;display:flex;align-items:center;justify-content:center;transition:background .4s,transform .4s}' +
  '#ck-ask .mic svg{width:34px;height:34px}#ck-ask .mic i{position:absolute;inset:0;border-radius:50%;border:2px solid #4c9bff;animation:ck-ring 1.6s ease-out infinite}' +
  '#ck-ask .mic i+i{animation-delay:.8s}#ck-ask.work .mic{background:#ffffff1f;transform:scale(.8)}#ck-ask.work .mic i{animation:none;opacity:0}' +
  '@keyframes ck-ring{from{transform:scale(1);opacity:.9}to{transform:scale(1.9);opacity:0}}' +
  '#ck-ask .cd{display:none;position:absolute;left:18px;right:18px;top:50%;transform:translateY(-50%)}#ck-ask.card .cd{display:block}' +
  '#ck-ask .cd p{margin:0 0 12px 6px;font-size:15px;font-weight:600}#ck-ask .cd p i{font-style:normal;color:#4c9bff;margin-right:6px}' +
  '#ck-ask .cd button{width:100%;height:40px;border:0;border-radius:20px;background:#7cc6f5;color:#fff;font:600 15px system-ui}' +
  '@keyframes ck-say{to{height:12px}}';

// Runs in the page: plays the ask, then shows the widget. Written without the kit, since it is the host, not a widget.
function askScene(ask) {
  var box = document.getElementById('ck-ask'), words = ask.split(/\s+/).length;
  box.innerHTML = '<div class="mic"><i></i><i></i><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round">' +
    '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></div><div class="pill"><b></b><b></b><b></b><b></b><b></b><b></b><b></b></div>' +
    '<div class="wk">✲ Working</div><div class="cd"><p><i>&lt;/&gt;</i>HTML</p><button>Open</button></div>';
  function open() { box.style.opacity = 0; setTimeout(function () { box.remove(); }, 350); }
  box.querySelector('button').onclick = open;
  setTimeout(function () {
    box.className = 'work';
    setTimeout(function () { box.className = 'card'; }, 2600);
  }, 900 + words * 330);
}

// Where the Android tools are: ANDROID_HOME, else the usual install places.
export function sdk() {
  const roots = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, join(homedir(), 'Library/Android/sdk'),
    '/opt/homebrew/share/android-commandlinetools', join(homedir(), 'Android/Sdk')].filter(Boolean);
  const root = roots.find((r) => existsSync(join(r, 'platform-tools')));
  if (!root) throw new Error('No Android SDK found. Install Android Studio or the command-line tools, or set ANDROID_HOME.');
  const avdmanager = join(root, 'cmdline-tools/latest/bin/avdmanager');
  return { root, adb: join(root, 'platform-tools/adb'), emulator: join(root, 'emulator/emulator'), avdmanager };
}

const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', ...opts });

// Make the Charm's virtual device once: Android 16, a 466 px square panel at 320 dpi, no keyboard and no skin.
export function makeDevice(tools = sdk()) {
  const list = run(tools.emulator, ['-list-avds']).stdout || '';
  if (list.split('\n').includes(AVD)) return false;
  const images = join(tools.root, 'system-images');
  const api = existsSync(images) ? readdirSync(images).filter((d) => /^android-\d+$/.test(d)).sort((a, b) => b.split('-')[1] - a.split('-')[1])[0] : null;
  if (!api) throw new Error('No Android system image. Run: sdkmanager "system-images;android-36;google_apis;arm64-v8a"');
  const flavor = readdirSync(join(images, api))[0], abi = readdirSync(join(images, api, flavor))[0];
  const r = run(tools.avdmanager, ['create', 'avd', '-n', AVD, '-k', ['system-images', api, flavor, abi].join(';'), '--force'], { input: 'no\n' });
  if (r.status !== 0) throw new Error('Could not make the Charm device: ' + (r.stderr || r.stdout));
  const ini = join(homedir(), '.android/avd', AVD + '.avd', 'config.ini');
  const extra = ['hw.lcd.width=466', 'hw.lcd.height=466', 'hw.lcd.density=320', 'hw.keyboard=no', 'hw.mainKeys=yes',
    'skin.name=466x466', 'skin.dynamic=yes', 'showDeviceFrame=no', 'hw.initialOrientation=portrait'];
  const keys = new Set(extra.map((l) => l.split('=')[0]));
  const kept = (run('cat', [ini]).stdout || '').split('\n').filter((l) => l && !keys.has(l.split('=')[0]));
  writeFileSync(ini, kept.concat(extra).join('\n') + '\n');
  return true;
}

// The running emulator's serial, so a phone on adb at the same time is never the one written to.
function serial(tools) {
  const m = /^(emulator-\d+)\s+device/m.exec(run(tools.adb, ['devices']).stdout || '');
  return m ? m[1] : null;
}

// How the device draws, tried in order. ANGLE draws on the Mac's GPU through Metal: a deck swipe's median frame takes
// 20 ms there against 34 ms in software, and its slowest tenth 38 ms against 125 ms (M5, 2026-12-08). Some Macs cannot
// boot on the GPU, so software drawing is the fallback.
export const GPU_MODES = ['angle_indirect', 'swiftshader_indirect'];

// A snapshot of the device just booted and set up, one for each way of drawing, since a snapshot taken on the GPU
// does not load in software drawing. Starting from it skips Android's boot. Nothing a run does is saved into it, so
// every start begins from the same clean device.
export const snapshotName = (gpu) => 'charm-kit-' + gpu;
const snapshotDir = (gpu) => join(homedir(), '.android/avd', AVD + '.avd', 'snapshots', snapshotName(gpu));

// The emulator's arguments for one way of drawing: headless, with the screen shown by mirror() instead. With a
// snapshot it starts from that snapshot, and without one it boots Android from the start.
export function emulatorArgs(gpu, { snapshot = false } = {}) {
  return ['-avd', AVD, '-no-boot-anim', '-no-snapshot-save', '-no-window', '-gpu', gpu,
    ...(snapshot ? ['-snapshot', snapshotName(gpu)] : ['-no-snapshot-load'])];
}

// A property lives only in the device's memory, so it is there after a start only when the start came from the snapshot.
const FROM_SNAPSHOT = 'debug.charmkit.snapshot';

// Start the device on one way of drawing and wait for it to boot, from its snapshot when it has one. Returns its
// serial, or null when it did not boot.
function bootOn(gpu, tools) {
  const child = spawn(tools.emulator, emulatorArgs(gpu, { snapshot: existsSync(snapshotDir(gpu)) }), { detached: true, stdio: 'ignore' });
  child.unref();
  let id = null;
  for (let i = 0; i < 900 && !id; i++) { pause(100); id = serial(tools); }
  for (let i = 0; id && i < 1200; i++) {
    if ((run(tools.adb, ['-s', id, 'shell', 'getprop', 'sys.boot_completed']).stdout || '').trim() === '1') return id;
    pause(100);
  }
  if (id) run(tools.adb, ['-s', id, 'emu', 'kill']);
  try { process.kill(child.pid); } catch {}
  spawnSync('sleep', ['3']);
  return null;
}

const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// Start the device when none is running, on the first way of drawing that boots, and from its snapshot when it has
// one. A start that booted Android from the start sets the device up and saves the snapshot the next start uses.
// Returns { id, ms, from }: the serial, how long the start took, and whether the device was already 'running', came
// from the 'snapshot', or 'booted'.
export function start(tools = sdk()) {
  const began = Date.now();
  let id = serial(tools);
  if (id) return { id, ms: 0, from: 'running' };
  let gpu = null;
  for (const g of GPU_MODES) { id = bootOn(g, tools); if (id) { gpu = g; break; } }
  if (!id) throw new Error('The Charm device did not start. Run: ' + tools.emulator + ' ' + emulatorArgs(GPU_MODES.at(-1)).join(' '));
  const adb = (...a) => run(tools.adb, ['-s', id, ...a]);
  if ((adb('shell', 'getprop', FROM_SNAPSHOT).stdout || '').trim() === '1') return { id, ms: Date.now() - began, from: 'snapshot' };
  // No "Viewing full screen" hint over the widget the first time the app hides the bars.
  adb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed');
  adb('shell', 'setprop', FROM_SNAPSHOT, '1');
  const saved = adb('emu', 'avd', 'snapshot', 'save', snapshotName(gpu));
  adb('shell', 'setprop', FROM_SNAPSHOT, '0');
  if (saved.status !== 0 || !/OK/.test(saved.stdout || '')) console.error('Could not save the Charm device\'s snapshot, so the next start boots Android again.');
  return { id, ms: Date.now() - began, from: 'booted' };
}

// The serial of the running device, started if none is.
export function boot(tools = sdk()) { return start(tools).id; }

// Stop the running device. Returns false when none was running.
export function stop(tools = sdk()) {
  const id = serial(tools);
  if (!id) return false;
  run(tools.adb, ['-s', id, 'emu', 'kill']);
  for (let i = 0; i < 100 && serial(tools); i++) pause(100);
  return true;
}

// Open a window on the device's screen with scrcpy, at the Charm's size. Returns false when scrcpy is missing.
// A window already open on the device is kept, so a second run opens no second window.
export function mirror(id, tools = sdk()) {
  if (run('which', ['scrcpy']).status !== 0) return false;
  if (run('pgrep', ['-f', 'scrcpy -s ' + id]).status === 0) return true;
  spawn('scrcpy', ['-s', id, '--window-title', 'Charm', '--window-width', '466', '--window-height', '466', '--no-audio', '--stay-awake'],
    { detached: true, stdio: 'ignore', env: { ...process.env, ADB: tools.adb } }).unref();
  return true;
}

// Show a built widget on the device: write the page and the screen's shape where the app reads them, and open the app.
export function show(widgetHtml, { apk, tools = sdk(), id = serial(tools), ask = '', name = 'widget' } = {}) {
  if (!id) throw new Error('No Charm device is running. Run charm-kit emulator FILE to start one.');
  const adb = (...a) => run(tools.adb, ['-s', id, ...a]);
  const installed = (adb('shell', 'pm', 'list', 'packages', APP).stdout || '').includes(APP);
  if (!installed) {
    if (!apk || !existsSync(apk)) throw new Error('Build the emulator app first: cd emulator/android && ./gradlew assembleDebug');
    const r = adb('install', '-r', apk);
    if (r.status !== 0) throw new Error('Could not install the emulator app: ' + r.stderr);
  }
  const dir = mkdtempSync(join(tmpdir(), 'charm-kit-emu-'));
  writeFileSync(join(dir, 'screen.json'), JSON.stringify(screenShape()));
  writeFileSync(join(dir, 'page.html'), musePage(widgetHtml, { ask, name }));
  adb('shell', 'mkdir', '-p', FILES);
  for (const f of ['screen.json', 'page.html']) {
    const r = adb('push', join(dir, f), FILES + '/' + f);
    if (r.status !== 0) throw new Error('Could not copy ' + f + ' to the device: ' + r.stderr);
  }
  adb('shell', 'am', 'start', '-n', APP + '/.MainActivity');
}
