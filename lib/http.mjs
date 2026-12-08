// MCP over HTTPS: each POST to /mcp carries one JSON-RPC message and gets its reply as JSON, the
// plain form of MCP's Streamable HTTP transport. No streams, no sessions, nothing kept between calls.
//
// HTTPS comes first. The server speaks plain HTTP only on this computer, or behind a host that serves
// HTTPS in front of it. Anything reachable from a network needs a token, unless you say otherwise.
import { createServer as createHttp } from 'node:http';
import { createServer as createHttps } from 'node:https';
import { createHash, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { error } from './mcp.mjs';

const LIMIT = 1024 * 1024;
const LOOPBACK = new Set(['127.0.0.1', '::1', 'localhost']);

// Hashing both sides first keeps the comparison constant-time whatever their lengths.
const digest = (s) => createHash('sha256').update(String(s)).digest();
const same = (a, b) => timingSafeEqual(digest(a), digest(b));

// Refuse a setup that would send widgets or a token in the clear, or serve a network with no lock.
export function checkSetup({ host, token, cert, key, behindHttps, noToken }) {
  if (!cert !== !key) return 'Give both --cert and --key.';
  const local = LOOPBACK.has(host);
  if (!local && !cert && !behindHttps) return 'Serving ' + host + ' over plain HTTP would send everything in the clear. Give --cert and --key, or --behind-https when your host serves HTTPS in front of this server.';
  if (!local && !token && !noToken) return 'Anyone who finds ' + host + ' could use this server. Set CHARM_KIT_TOKEN, or pass --no-token to serve it open.';
  return null;
}

// The token comes as "Authorization: Bearer TOKEN", or as ?key=TOKEN for apps that only take a URL.
function authorized(req, url, token) {
  if (!token) return !req.headers.origin; // with no token, a web page you visit can't reach a local server
  const bearer = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '')?.[1];
  const given = bearer || url.searchParams.get('key');
  return given != null && same(given, token);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > LIMIT) { reject(Object.assign(new Error('Too large'), { status: 413 })); req.destroy(); }
      else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function serveHttp(handle, { port = 8787, host = '127.0.0.1', token, cert, key, behindHttps } = {}) {
  const secure = Boolean(cert) || Boolean(behindHttps);

  async function respond(req, res) {
    const send = (status, body, headers = {}) => {
      res.writeHead(status, { ...(secure ? { 'strict-transport-security': 'max-age=31536000' } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...headers });
      res.end(body ? JSON.stringify(body) : undefined);
    };
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    if (url.pathname !== '/mcp') return send(404, { error: 'The MCP endpoint is /mcp.' });
    if (req.method !== 'POST') return send(405, { error: 'POST one JSON-RPC message to /mcp.' }, { allow: 'POST' });
    if (!authorized(req, url, token)) return send(401, { error: 'Send the token as "Authorization: Bearer TOKEN".' }, { 'www-authenticate': 'Bearer' });

    let msg;
    try { msg = JSON.parse(await readBody(req)); }
    catch (e) { return send(e.status || 400, e.status ? { error: 'Messages are limited to 1 MB.' } : error(null, -32700, 'Not JSON')); }
    const reply = await handle(msg);
    return reply ? send(200, reply) : send(202);
  }

  const onRequest = (req, res) => respond(req, res).catch(() => { if (!res.headersSent) res.writeHead(500); res.end(); });
  const server = cert ? createHttps({ cert: readFileSync(cert), key: readFileSync(key) }, onRequest) : createHttp(onRequest);
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      const at = server.address();
      const shown = at.family === 'IPv6' ? '[' + at.address + ']' : at.address;
      resolve({ server, url: (cert ? 'https' : 'http') + '://' + shown + ':' + at.port + '/mcp' });
    });
  });
}
