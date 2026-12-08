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

export const SCREEN = { size: 233, box: { x: 4, y: 4, width: 225, height: 225 }, exponent: 4, notchWidth: 54.1, notchDepth: 23.1 };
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
// With ask, the page first plays a spoken ask the way it happens on a Charm: the screen listens, the words come in as
// they are said, Muse works, and the widget arrives.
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
    (ask ? '<div id="ck-ask"><i></i><p></p></div><script>(' + askScene.toString() + ')(' + JSON.stringify(ask) + ')</script>' : '') +
    '</body></html>';
}

const ASK_CSS = '#ck-ask{position:fixed;inset:0;z-index:99;background:#000;display:flex;flex-direction:column;align-items:center;' +
  'justify-content:center;gap:18px;padding:0 22px;transition:opacity .5s;font:500 19px/1.3 system-ui,sans-serif;color:#f5f5f5;text-align:center}' +
  '#ck-ask i{width:46px;height:46px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#9ad0ff 40%,#3a6cff);' +
  'box-shadow:0 0 24px #4a8cff88;animation:ck-listen 1.1s ease-in-out infinite}' +
  '#ck-ask.work i{animation:ck-work .9s linear infinite;background:conic-gradient(#fff,#3a6cff,#fff0 70%);box-shadow:none}' +
  '#ck-ask p{margin:0;min-height:3.9em}#ck-ask.work p{color:#ffffffa0}' +
  '@keyframes ck-listen{50%{transform:scale(1.18);box-shadow:0 0 36px #4a8cffcc}}@keyframes ck-work{to{transform:rotate(1turn)}}';

// Runs in the page: plays the ask, then fades to the widget. Written without the kit, since it is the host, not a widget.
function askScene(ask) {
  var box = document.getElementById('ck-ask'), p = box.querySelector('p'), words = ask.split(/\s+/), n = 0;
  var t = { listen: 900, word: 330, work: 2600 };
  setTimeout(function step() {
    if (n < words.length) { p.textContent = '\u201c' + words.slice(0, ++n).join(' ') + (n === words.length ? '\u201d' : ''); setTimeout(step, t.word); return; }
    box.className = 'work';
    setTimeout(function () { box.style.opacity = 0; setTimeout(function () { box.remove(); }, 500); }, t.work);
  }, t.listen);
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

// Start the device when none is running, and wait for it to finish booting. Returns its serial.
export function boot(tools = sdk()) {
  let id = serial(tools);
  if (id) return id;
  // Headless with software rendering: the emulator's own window and its host GPU path crash on some Macs.
  // The screen is shown by mirror() instead.
  spawn(tools.emulator, ['-avd', AVD, '-no-boot-anim', '-no-snapshot-save', '-no-window', '-gpu', 'swiftshader_indirect'], { detached: true, stdio: 'ignore' }).unref();
  for (let i = 0; i < 180 && !id; i++) { spawnSync('sleep', ['1']); id = serial(tools); }
  if (!id) throw new Error('The Charm device did not start. Run: ' + tools.emulator + ' -avd ' + AVD);
  for (let i = 0; i < 180; i++) {
    if ((run(tools.adb, ['-s', id, 'shell', 'getprop', 'sys.boot_completed']).stdout || '').trim() === '1') break;
    spawnSync('sleep', ['1']);
  }
  // No "Viewing full screen" hint over the widget the first time the app hides the bars.
  run(tools.adb, ['-s', id, 'shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed']);
  return id;
}

// Open a window on the device's screen with scrcpy, at the Charm's size. Returns false when scrcpy is missing.
export function mirror(id, tools = sdk()) {
  if (run('which', ['scrcpy']).status !== 0) return false;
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
