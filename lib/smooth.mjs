// How much drawing a widget costs: the milliseconds Chrome spends each second to keep it on screen, at rest and while a
// finger turns it round its middle. Read from Chrome's own trace of its work, drawn in software, as a small device without
// a strong GPU draws.
//
//   smoothness(html, { seed, seconds })  ->  { rest: { busy }, turn: { busy } }
//
// busy is ms of work per second of screen time. A face that sits still costs almost nothing; every moving layer, filter
// and repaint adds to it, and on a Charm that work is what shows as a stutter. The numbers compare widgets and versions
// on one machine; they are not a Charm's frame rate.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { browsers, staticPage } from './preview.mjs';
import { devtools, connect } from './record.mjs';

/* The most a face may cost at rest, in ms a second. */
export const BUDGET = { rest: 40 };

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

export async function smoothness(html, { seed = null, seconds = 3 } = {}) {
  const chrome = browsers()[0];
  if (!chrome) throw new Error('No Chrome found. Install Chrome or Chromium, or set CHROME to its path.');
  const dir = mkdtempSync(join(tmpdir(), 'charm-kit-smooth-'));
  const page = join(dir, 'w.html');
  writeFileSync(page, staticPage(html, { seed, frame: 'charm' }));
  const { proc, url } = await devtools(chrome, join(dir, 'profile'));
  try {
    const cdp = await connect(url);
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => cdp.send(m, p, sessionId);
    await s('Page.enable');
    await s('Emulation.setDeviceMetricsOverride', { width: 280, height: 280, deviceScaleFactor: 2, mobile: true });
    const loaded = cdp.next('Page.loadEventFired');
    await s('Page.navigate', { url: 'file://' + page });
    await loaded;
    await wait(1500);
    const evalJs = async (expression) => (await s('Runtime.evaluate', { expression, returnByValue: true })).result.value;

    /* Every task Chrome ran in the window, on every thread, added up. */
    const busy = async (during) => {
      const events = [];
      const collected = (async () => {
        for (;;) {
          const ev = await cdp.nextAny(['Tracing.dataCollected', 'Tracing.tracingComplete']);
          if (ev.method === 'Tracing.tracingComplete') return;
          events.push(...ev.params.value);
        }
      })();
      await s('Tracing.start', { traceConfig: { includedCategories: ['toplevel'] }, transferMode: 'ReportEvents' });
      const t0 = Date.now();
      await during();
      const ms = Date.now() - t0;
      await s('Tracing.end');
      await collected;
      const work = events.filter((e) => e.ph === 'X' && e.name === 'ThreadControllerImpl::RunTask' && e.dur).reduce((a, e) => a + e.dur / 1000, 0);
      return { busy: Math.round(work / (ms / 1000)) };
    };

    const rest = await busy(() => wait(seconds * 1000));

    /* A finger on the widget's root, turning round its middle, a point every 16 ms. */
    const box = await evalJs(`(function () { var r = (document.querySelector('.ck') || document.body).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.min(r.width, r.height) * 0.38 }; })()`);
    const at = (a) => ({ x: box.x + box.r * Math.sin(a), y: box.y - box.r * Math.cos(a) });
    const mouse = (type, p) => s('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'mouse' });
    await mouse('mousePressed', at(0));
    let a = 0;
    const turn = await busy(async () => {
      const t0 = Date.now();
      while (Date.now() - t0 < seconds * 1000) { a += 0.06; await mouse('mouseMoved', at(a)); await wait(16); }
    });
    await mouse('mouseReleased', at(a));
    cdp.close();
    return { rest, turn };
  } finally {
    await new Promise((ok) => { proc.once('exit', ok); proc.kill(); setTimeout(ok, 3000); });
    try { rmSync(dir, { recursive: true, force: true }); } catch { /* Chrome can hold a file a moment longer */ }
  }
}
