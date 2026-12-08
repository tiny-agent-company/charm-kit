import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { request } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// serve and connect are held back from the CLI until they are documented again.
process.env.CHARM_KIT_SERVE = '1';

const CLI = fileURLToPath(new URL('../bin/charm-kit.mjs', import.meta.url));

// A widget written from scratch, as someone new to the kit would write it.
const focus = (word) => `<title>Focus timer</title>
<meta name="description" content="A 25 minute focus timer.">
<!-- charm-kit -->
<div class="ck ck-field ck-sea"><p class="ck-title" id="t">${word}</p></div>
<script>var s = ck.state({ left: 25 }); document.getElementById('t').textContent += ' ' + s.left;</script>`;

function folderWith(files) {
  const dir = mkdtempSync(join(tmpdir(), 'charm-kit-widgets-'));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return dir;
}

// Start `charm-kit serve` and wait for the line that names its address.
function start(args, env = {}) {
  return new Promise((resolve, reject) => {
    const config = mkdtempSync(join(tmpdir(), 'charm-kit-config-'));
    const p = spawn(process.execPath, [CLI, 'serve', ...args, '--port', '0'], { env: { ...process.env, CHARM_KIT_TOKEN: '', XDG_CONFIG_HOME: config, ...env } });
    let err = '';
    p.stderr.on('data', (d) => {
      err += d;
      const url = / at (\S+\/mcp)/.exec(err)?.[1];
      if (url) resolve({ url, stop: () => p.kill() });
    });
    p.on('exit', () => reject(new Error(err)));
  });
}

// An MCP client in a few lines: POST one message, read one reply.
function client(url, headers = {}) {
  let id = 0;
  const post = async (method, params) => {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }) });
    return { status: res.status, body: res.status === 200 ? await res.json() : null };
  };
  const call = async (name, args) => (await post('tools/call', { name, arguments: args })).body.result;
  return { post, call };
}

test('Muse connects, lists a fresh folder\'s widget and gets it built, started in a named state', async (t) => {
  const dir = folderWith({ 'focus-timer.html': focus('Focus'), 'focus-timer.states.json': '{"paused": {"left": 12}}', 'notes.txt': 'not a widget' });
  const server = await start([dir], { CHARM_KIT_TOKEN: 's3cret' });
  t.after(server.stop);

  assert.equal((await client(server.url).post('ping')).status, 401);
  assert.equal((await client(server.url, { authorization: 'Bearer wrong' }).post('ping')).status, 401);

  const muse = client(server.url, { authorization: 'Bearer s3cret' });
  const init = await muse.post('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } });
  assert.equal(init.body.result.serverInfo.name, 'charm-kit widgets');
  assert.deepEqual((await muse.post('tools/list')).body.result.tools.map((x) => x.name), ['list_widgets', 'show_widget']);
  assert.deepEqual((await muse.call('list_widgets', {})).structuredContent, { widgets: ['focus-timer'] });

  const shown = (await muse.call('show_widget', { name: 'focus-timer', state: 'paused' })).structuredContent;
  assert.equal(shown.display_text, 'Focus timer');
  assert.equal(shown.fallback_text, 'A 25 minute focus timer.');
  assert.match(shown.html, /CK_SEED=\{"left":12\}/);
  assert.match(shown.html, /^[\x20-\x7e]+$/, 'one line of ASCII, as Muse takes it');
  assert.doesNotMatch(shown.html, /<title|<meta/, 'the labels go to the card, not into the widget');

  const missing = await muse.call('show_widget', { name: '../focus-timer' });
  assert.equal(missing.isError, true);
});

test('a git repository is read at the ref each call names, else the one it was started on', async (t) => {
  const repo = folderWith({ 'focus-timer.html': focus('Version one') });
  const git = (...a) => execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { stdio: 'pipe' });
  git('init', '--quiet', '-b', 'main'); git('add', '.'); git('commit', '--quiet', '-m', 'one'); git('tag', 'v1');
  writeFileSync(join(repo, 'focus-timer.html'), focus('Version two'));
  git('commit', '--quiet', '-am', 'two');

  const server = await start(['file://' + repo, '--ref', 'main'], { CHARM_KIT_TOKEN: 't' }); // cloned, as a remote repository is
  t.after(server.stop);
  const muse = client(server.url, { authorization: 'Bearer t' });
  assert.match((await muse.call('show_widget', { name: 'focus-timer' })).structuredContent.html, /Version two/);
  assert.match((await muse.call('show_widget', { name: 'focus-timer', ref: 'v1' })).structuredContent.html, /Version one/);
  assert.equal((await muse.call('show_widget', { name: 'focus-timer', ref: '--upload-pack=x' })).isError, true);
});

test('with no token, a web page is refused, so a site you visit cannot reach your local server', async (t) => {
  const server = await start([folderWith({ 'focus-timer.html': focus('Focus') }), '--no-token']);
  t.after(server.stop);
  assert.equal((await client(server.url, { origin: 'https://example.com' }).post('ping')).status, 401);
  assert.equal((await client(server.url).post('ping')).status, 200);
});

test('the server speaks HTTPS with a certificate, and refuses plain HTTP on a network', { skip: !hasOpenssl() && 'needs openssl' }, async (t) => {
  const dir = folderWith({ 'focus-timer.html': focus('Focus') });
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=localhost', '-addext', 'subjectAltName=IP:127.0.0.1',
    '-keyout', join(dir, 'key.pem'), '-out', join(dir, 'cert.pem')], { stdio: 'pipe' });
  const server = await start([dir, '--cert', join(dir, 'cert.pem'), '--key', join(dir, 'key.pem'), '--no-token']);
  t.after(server.stop);
  assert.match(server.url, /^https:/);

  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'list_widgets', arguments: {} } });
  const reply = await new Promise((resolve, reject) => {
    const req = request(server.url, { method: 'POST', ca: readFileSync(join(dir, 'cert.pem')), headers: { 'content-type': 'application/json' } }, (res) => {
      let text = '';
      res.on('data', (d) => (text += d));
      res.on('end', () => resolve({ hsts: res.headers['strict-transport-security'], json: JSON.parse(text) }));
    });
    req.on('error', reject);
    req.end(body);
  });
  assert.deepEqual(reply.json.result.structuredContent, { widgets: ['focus-timer'] });
  assert.ok(reply.hsts);

  await assert.rejects(start([dir, '--host', '0.0.0.0']), /plain HTTP/);
});

function hasOpenssl() {
  try { execFileSync('openssl', ['version'], { stdio: 'pipe' }); return true; } catch { return false; }
}

test('with no token set, serve keeps one of its own and prints the message to paste into Muse', async (t) => {
  const config = mkdtempSync(join(tmpdir(), 'charm-kit-config-'));
  const p = spawn(process.execPath, [CLI, 'serve', folderWith({ 'focus-timer.html': focus('Focus') }), '--port', '0', '--public-url', 'https://widgets.example.com'],
    { env: { ...process.env, CHARM_KIT_TOKEN: '', XDG_CONFIG_HOME: config } });
  t.after(() => p.kill());
  const [message, url] = await new Promise((resolve) => {
    let out = '', err = '';
    const done = () => { const u = / at (\S+\/mcp)/.exec(err)?.[1]; if (u && out.includes('ready')) resolve([out, u]); };
    p.stdout.on('data', (d) => { out += d; done(); });
    p.stderr.on('data', (d) => { err += d; done(); });
  });

  const token = readFileSync(join(config, 'charm-kit', 'token'), 'utf8').trim();
  assert.match(token, /^[0-9a-f]{48}$/);
  assert.ok(message.includes('https://widgets.example.com/mcp?key=' + token + ' '));
  assert.equal((await client(url).post('ping')).status, 401);
  assert.equal((await client(url, { authorization: 'Bearer ' + token }).post('ping')).status, 200);
});
