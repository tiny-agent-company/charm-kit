// Serve the preview: the host page, and the widget rebuilt whenever its file changes.
import { createServer } from 'node:http';
import { readFileSync, statSync, writeFileSync, mkdtempSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir, homedir } from 'node:os';
import { join, basename } from 'node:path';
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
export function staticPage(html, { seed = null, frame = 'charm' } = {}) {
  const data = JSON.stringify({ html, seed, frame }).replace(/</g, '\\u003c');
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
export function capture(page, out, width, height, scale = 2, clear = false) {
  const tried = browsers();
  if (!tried.length) throw new Error('No Chrome found. Install Chrome or Chromium, or set CHROME to its path.');
  for (const chrome of tried) {
    if (existsSync(out)) rmSync(out);
    spawnSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=' + scale,
      '--window-size=' + width + ',' + height, '--virtual-time-budget=4000', ...(clear ? ['--default-background-color=00000000'] : []), '--screenshot=' + out, 'file://' + page], { stdio: 'ignore', timeout: 90000 });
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

// Screenshot the widget in the Charm or phone frame.
export function shot(html, out, { seed = null, frame = 'charm' } = {}) {
  const page = join(mkdtempSync(join(tmpdir(), 'charm-kit-')), 'shot.html');
  writeFileSync(page, staticPage(html, { seed, frame }));
  return frame === 'phone' ? capture(page, out, 400, 680) : capture(page, out, 340, 340);
}
