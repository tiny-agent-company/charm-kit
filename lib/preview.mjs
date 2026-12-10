// Serve the preview: the host page, and the widget rebuilt whenever its file changes.
import { createServer } from 'node:http';
import { readFileSync, statSync, writeFileSync, mkdtempSync, existsSync, readdirSync, rmSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir, homedir } from 'node:os';
import { join, basename, dirname } from 'node:path';
import { build } from './build.mjs';
import { readWidget } from './slots.mjs';
import { THEME, FRAME_CSS, NOTCH } from './theme.mjs';

const themeTag = () => '<style>' + FRAME_CSS + '</style><script>window.CK_THEME=' + JSON.stringify(THEME) + ';</script>';
const hostPage = () => readFileSync(HOST, 'utf8').replace('<!--NOTCH-->', NOTCH);

const HOST = new URL('host.html', import.meta.url);

export function preview(file, { port = 4567, seed = null } = {}) {
  const server = createServer((req, res) => {
    if (req.url.startsWith('/widget.json')) {
      let body;
      try {
        const b = build(readWidget(file));
        body = { ...b, stamp: statSync(file).mtimeMs, file: basename(file), seed };
      } catch (e) {
        body = { html: '', errors: [{ msg: e.message }], warnings: [], stamp: Date.now(), file: basename(file), bytes: 0 };
      }
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify(body));
    }
    if (req.url === '/' || req.url.startsWith('/?')) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(hostPage().replace('<script>', themeTag() + '<script>'));
    }
    res.writeHead(404).end();
  });
  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') { server.listen(++port, '127.0.0.1'); } else { throw e; }
  });
  server.on('listening', () => console.log('Preview of ' + basename(file) + ' at http://127.0.0.1:' + port + '/  (only this computer can open it)'));
  server.listen(port, '127.0.0.1');
}

// A static page with the widget in it, for a screenshot.
export function staticPage(html, { seed = null, frame = 'charm', scroll = 'top', taps = null } = {}) {
  const data = JSON.stringify({ html, seed, frame, scroll, taps }).replace(/</g, '\\u003c');
  return hostPage().replace('<script>', themeTag() + '<script>window.CK_STATIC=' + data + ';</script><script>');
}

// Browsers that can take a headless screenshot, best first: CHROME, Playwright's headless shell, then installed browsers.
export function browsers() {
  const out = [process.env.CHROME];
  const cache = join(homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright');
  if (existsSync(cache)) {
    for (const d of readdirSync(cache).filter((n) => n.startsWith('chromium_headless_shell')).sort().reverse()) {
      for (const sub of readdirSync(join(cache, d))) {
        for (const exe of ['chrome-headless-shell', 'headless_shell']) out.push(join(cache, d, sub, exe));
      }
    }
  }
  out.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe');
  for (const name of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    const r = spawnSync('which', [name], { encoding: 'utf8' });
    if (r.status === 0) out.push(r.stdout.trim());
  }
  return out.filter((c) => c && existsSync(c));
}

// Screenshot a page file at a window size, with the first browser that manages it.
export function capture(page, out, width, height, scale = 2, clear = false, budget = 4000) {
  mkdirSync(dirname(out) || '.', { recursive: true });
  const tried = browsers();
  if (!tried.length) throw new Error('No Chrome found. Install Chrome or Chromium, or set CHROME to its path.');
  for (const chrome of tried) {
    if (existsSync(out)) rmSync(out);
    spawnSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=' + scale,
      '--window-size=' + width + ',' + height, '--virtual-time-budget=' + budget, ...(clear ? ['--default-background-color=00000000'] : []), '--screenshot=' + out, 'file://' + page], { stdio: 'ignore', timeout: 90000 });
    if (existsSync(out) && statSync(out).size > 0) return out;
  }
  throw new Error('Chrome could not take the screenshot. Tried: ' + tried.join(', ') + '. Set CHROME to a working browser.');
}

// Which pictures one shot command takes: the --state given, else every state in the states file, else the default.
export function shotPlan(file, { state = null, states = null, out = null, phone = false } = {}) {
  const base = (out || file).replace(/\.[^.]+$/, '') + (out ? '' : phone ? '-phone' : '-charm');
  if (state || !states) return [{ name: null, seed: state, out: out || base + '.png' }];
  return Object.entries(states).map(([name, seed]) => ({ name, seed, out: base + '-' + name + '.png' }));
}

// What the page wrote on its body once the widget settled: whether it is taller than the screen, and after taps,
// the state it saved, the taps that found nothing to press, and any error the widget threw.
export function readPage(page, width, height) {
  const un = (v) => v.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  for (const chrome of browsers()) {
    const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--window-size=' + width + ',' + height, '--virtual-time-budget=8000', '--dump-dom', 'file://' + page], { encoding: 'utf8', timeout: 90000 });
    const body = /<body([^>]*)>/.exec(r.stdout || '');
    if (!body || !/data-ready="1"/.test(body[1])) continue;
    const attr = (name) => { const m = new RegExp('data-' + name + '="([^"]*)"').exec(body[1]); return m ? un(m[1]) : null; };
    return { tall: attr('tall') === '1', state: attr('state') ? JSON.parse(attr('state')) : null, missing: attr('missing') ? JSON.parse(attr('missing')) : [], errors: (attr('errors') || '').split('\n').filter(Boolean), clipped: attr('clipped') ? JSON.parse(attr('clipped')) : [], height: +(attr('height') || 0) };
  }
  throw new Error('Chrome could not lay out the page. Set CHROME to a working browser.');
}

// Screenshot the widget in the Charm or phone frame, from its top, as a person first sees it. A widget taller than
// the screen also gets a picture of its bottom, OUT-bottom.png, so both ends get looked at. Returns the paths.
export function shot(html, out, { seed = null, frame = 'charm' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'charm-kit-'));
  const [w, h] = frame === 'phone' ? [400, 680] : [280, 280];
  const page = (scroll) => { const f = join(dir, scroll + '.html'); writeFileSync(f, staticPage(html, { seed, frame, scroll })); return f; };
  const top = page('top');
  const shots = [capture(top, out, w, h)];
  const read = readPage(top, w, h);
  if (read.tall) shots.push(capture(page('bottom'), out.replace(/\.png$/i, '') + '-bottom.png', w, h));
  shots.clipped = frame === 'charm' ? read.clipped : [];
  return shots;
}
