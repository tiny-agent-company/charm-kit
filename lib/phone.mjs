// Optional: hand a widget to Muse through an Android phone over adb, using Android's own share sheet.
// Nothing is typed. Only Muse's Send button is tapped, found by its accessibility label.
import { execFileSync } from 'node:child_process';
import { writeFileSync, existsSync } from 'node:fs';
import { basename } from 'node:path';

const MUSE = process.env.MUSE_PACKAGE || 'com.facebook.aura';
const SHARE = MUSE + '/.share.AuraShareIntentHandlerActivity';
const RENDER = 'Render the attached file as an inline HTML widget, exactly as written. Change nothing.';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function adb(args, binary = false) {
  try {
    return execFileSync('adb', args, { encoding: binary ? 'buffer' : 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000, maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error('adb is not installed. Install Android platform-tools and put adb on your PATH.');
    throw new Error('adb ' + args.slice(0, 2).join(' ') + ' failed: ' + String(e.stderr || e.message).trim());
  }
}
// adb joins arguments into one line for the phone's shell, so quote each one.
const q = (s) => "'" + String(s).replace(/'/g, "'\\''") + "'";
const shell = (...a) => adb(['shell', a.map(q).join(' ')]);

function ready() {
  const devices = adb(['devices']).split('\n').slice(1).filter((l) => /\tdevice$/.test(l.trim()) || l.trim().endsWith('device'));
  if (!devices.length) throw new Error('No phone is connected. Pair it with `adb pair` and `adb connect`.');
  if (devices.length > 1 && !process.env.ANDROID_SERIAL) throw new Error('More than one device is connected. Set ANDROID_SERIAL.');
  if (shell('dumpsys', 'window').includes('isKeyguardShowing=true')) throw new Error('The phone is locked. Unlock it and run the command again.');
  if (!shell('pm', 'list', 'packages', MUSE).includes(MUSE)) throw new Error('The Muse app (' + MUSE + ') is not on this phone.');
}

function screen() {
  shell('uiautomator', 'dump', '/sdcard/charm-ui.xml');
  const xml = shell('cat', '/sdcard/charm-ui.xml');
  return [...xml.matchAll(/<node\b([^>]*)>?/g)].map((m) => {
    const at = (k) => ((m[1].match(new RegExp(k + '="([^"]*)"')) || [])[1] || '');
    return { text: at('text'), label: at('content-desc'), kind: at('class').split('.').pop(), box: (at('bounds').match(/\d+/g) || []).map(Number) };
  });
}
const lines = (nodes) => nodes.filter((n) => n.kind === 'TextView' && n.text.trim()).map((n) => n.text);

async function sendAndWait(before, waitS) {
  let send;
  for (let i = 0; i < 20 && !send; i++) {
    send = screen().find((n) => n.label === 'Send' || n.label === 'Send message');
    if (!send) await sleep(500);
  }
  if (!send) throw new Error('Muse opened but showed no Send button. Run `charm-kit phone shot` to see the screen.');
  const [x1, y1, x2, y2] = send.box;
  shell('input', 'tap', String((x1 + x2) >> 1), String((y1 + y2) >> 1));
  if (shell('dumpsys', 'input_method').includes('mInputShown=true')) shell('input', 'keyevent', 'KEYCODE_BACK');
  let last = null, steady = 0;
  const start = Date.now();
  await sleep(4000);
  while (Date.now() - start < waitS * 1000) {
    const now = lines(screen());
    steady = JSON.stringify(now) === JSON.stringify(last) && JSON.stringify(now) !== JSON.stringify(before) ? steady + 1 : 0;
    if (steady >= 3) break;
    last = now;
    await sleep(3000);
  }
  return (last || []).filter((t) => !before.includes(t));
}

function share(text, uri) {
  const a = ['am', 'start', '-n', SHARE, '-a', 'android.intent.action.SEND', '-t', 'text/plain', '--es', 'android.intent.extra.TEXT', text];
  if (uri) a.push('--eu', 'android.intent.extra.STREAM', uri, '--grant-read-uri-permission');
  shell(...a);
}

export async function phone(cmd, args, opts) {
  if (cmd === 'shot') {
    const out = args[0] || 'charm-phone-' + Date.now() + '.png';
    writeFileSync(out, adb(['exec-out', 'screencap', '-p'], true));
    return console.log(out);
  }
  ready();
  if (cmd === 'doctor') return console.log('ok: ' + shell('getprop', 'ro.product.model').trim() + ', unlocked, Muse installed.');
  if (cmd === 'read') return console.log(lines(screen()).slice(-3).join('\n'));
  const before = lines(screen());
  if (cmd === 'say') { share(args.join(' ')); }
  else if (cmd === 'show') {
    const file = args[0];
    if (!file || !existsSync(file)) throw new Error('No such file: ' + file);
    // A widget goes into the message itself: Muse reads a shared text reliably, and an attached file not always.
    const { readFileSync } = await import('node:fs');
    share((opts.message || RENDER.replace('the attached file', 'this')) + '\n\n' + readFileSync(file, 'utf8'));
  } else throw new Error('Unknown phone command: ' + cmd + '. Try show, say, read, shot or doctor.');
  console.log((await sendAndWait(before, opts.wait || 240)).join('\n'));
  if (cmd === 'show') console.log('(shared ' + basename(args[0]) + ')');
}
