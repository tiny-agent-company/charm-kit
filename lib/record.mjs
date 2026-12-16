// Record a page as it runs, frame by frame, on a clock Chrome holds: each frame moves the page's time on by exactly
// one frame and takes a screenshot, so CSS transitions, animations and timers play smoothly whatever the machine's speed.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { browsers } from './preview.mjs';

export function devtools(chrome, dir) {
  const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0',
    '--user-data-dir=' + dir, '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  return new Promise((resolve, reject) => {
    let err = '';
    const t = setTimeout(() => { proc.kill(); reject(new Error('Chrome did not open its DevTools port')); }, 20000);
    proc.stderr.on('data', (d) => {
      err += d;
      const m = /DevTools listening on (ws:\/\/\S+)/.exec(err);
      if (m) { clearTimeout(t); resolve({ proc, url: m[1] }); }
    });
  });
}

export function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const waiting = new Map(), events = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && waiting.has(msg.id)) {
      const { ok, no } = waiting.get(msg.id); waiting.delete(msg.id);
      msg.error ? no(new Error(msg.error.message)) : ok(msg.result);
    } else if (msg.method) {
      for (const e of events.splice(0)) { if (e.method === msg.method || (e.any && e.any.includes(msg.method))) e.ok(e.any ? msg : msg.params); else events.push(e); }
    }
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
    const n = ++id; waiting.set(n, { ok, no }); ws.send(JSON.stringify({ id: n, method, params, sessionId }));
  });
  const next = (method) => new Promise((ok) => events.push({ method, ok }));
  const nextAny = (any) => new Promise((ok) => events.push({ any, ok }));
  return new Promise((ok) => { ws.onopen = () => ok({ send, next, nextAny, close: () => ws.close() }); });
}

/* Record `seconds` of the page at `fps`, after `settle` ms of its own time, as numbered PNGs in a new folder. Returns the folder.
   With `live`, the page runs on its own clock and each frame is taken as fast as Chrome gives one, its length in ms written to
   times.json: for a page that holds the paused clock's screenshots, at fewer frames a second. */
export async function record(page, { width, height, scale = 2, fps = 30, seconds, settle = 1500, live = false }) {
  const chrome = browsers()[0];
  if (!chrome) throw new Error('No Chrome found. Install Chrome or Chromium, or set CHROME to its path.');
  const profile = mkdtempSync(join(tmpdir(), 'charm-kit-rec-profile-'));
  const out = mkdtempSync(join(tmpdir(), 'charm-kit-rec-'));
  const { proc, url } = await devtools(chrome, profile);
  try {
    const cdp = await connect(url);
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => cdp.send(m, p, sessionId);
    await s('Page.enable');
    await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false });
    await s('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    if (live) {
      const loaded = cdp.next('Page.loadEventFired');
      await s('Page.navigate', { url: 'file://' + page });
      await loaded; await new Promise((ok) => setTimeout(ok, 500 + settle));
      const times = [], end = Date.now() + seconds * 1000;
      for (let i = 0; Date.now() < end; i++) {
        const at = Date.now(), r = await s('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(out, 'f-' + String(i).padStart(5, '0') + '.png'), Buffer.from(r.data, 'base64'));
        times.push(at);
        const wait = 1000 / fps - (Date.now() - at);
        if (wait > 0) await new Promise((ok) => setTimeout(ok, wait));
      }
      writeFileSync(join(out, 'times.json'), JSON.stringify(times.map((t, i) => Math.max(16, (times[i + 1] || t + 1000 / fps) - t))));
      cdp.close();
      return out;
    }
    await s('Emulation.setVirtualTimePolicy', { policy: 'pause' });
    const loaded = cdp.next('Page.loadEventFired');
    await s('Page.navigate', { url: 'file://' + page });
    const run = async (ms) => { const done = cdp.next('Emulation.virtualTimeBudgetExpired'); await s('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: ms }); await done; };
    await run(500); await loaded; await run(settle);
    const count = Math.round(seconds * fps);
    for (let i = 0; i < count; i++) {
      /* Chrome can hold a screenshot back until it draws a new frame, which a paused clock never asks for:
         while it waits, the clock moves on a frame at a time until the same screenshot comes. */
      const shot = s('Page.captureScreenshot', { format: 'png' }).then((r) => r.data);
      let data = null;
      for (let tries = 0; !data && tries < 20; tries++) {
        data = await Promise.race([shot, new Promise((ok) => setTimeout(() => ok(null), 1500))]);
        if (!data) await run(16);
      }
      if (!data) throw new Error('Chrome took no screenshot of frame ' + i);
      writeFileSync(join(out, 'f-' + String(i).padStart(5, '0') + '.png'), Buffer.from(data, 'base64'));
      await run(1000 / fps);
    }
    cdp.close();
  } finally {
    await new Promise((ok) => { proc.once('exit', ok); proc.kill(); setTimeout(ok, 3000); });
    try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome can leave a file behind for a moment; the temp folder is cleared later */ }
  }
  return out;
}
