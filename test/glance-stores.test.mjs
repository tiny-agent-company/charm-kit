import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mcpHandler } from '../lib/mcp.mjs';
import { apiStore } from '../lib/stores/api.mjs';
import { mcpStore } from '../lib/stores/mcp.mjs';
import { glanceState } from '../lib/glance.mjs';

const state = (items, version = 1) => ({ version, asOf: '2026-12-15T10:00:00Z', ttl: 300, data: { items } });

/* A local server answering with handler(req, body); returns its address and the requests it saw. */
async function local(handler) {
  const seen = [];
  const srv = createServer(async (req, res) => {
    let body = '';
    for await (const c of req) body += c;
    seen.push({ method: req.method, url: req.url, headers: req.headers, body: body ? JSON.parse(body) : null });
    const out = await handler(req, body ? JSON.parse(body) : null, res);
    if (out !== undefined) { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(out)); }
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { url: 'http://127.0.0.1:' + srv.address().port, seen, close: () => srv.close() };
}

test('an API store reads with the args in the query and sends its key', async () => {
  const api = await local(() => state(['mug']));
  const s = apiStore({ url: api.url + '/cart', headers: { authorization: 'Bearer k' } });
  assert.deepEqual(glanceState(await s.read({ id: 'c1' })).data.items, ['mug']);
  assert.equal(api.seen[0].url, '/cart?id=c1');
  assert.equal(api.seen[0].headers.authorization, 'Bearer k');
  api.close();
});

test('an API store sends a change as one POST and returns the new state', async () => {
  const api = await local((req, body) => state(['mug', body.args.item], 2));
  const next = await apiStore({ url: api.url + '/cart' }).act('add', { item: 'filters' });
  assert.deepEqual([next.version, next.data.items], [2, ['mug', 'filters']]);
  assert.deepEqual(api.seen[0].body, { action: 'add', args: { item: 'filters' } });
  api.close();
});

test('an API store turns its own answer into ck.glance/1 through toState', async () => {
  const api = await local(() => ({ cart: ['mug'], rev: 9, at: '2026-12-15T10:00:00Z' }));
  const s = apiStore({ url: api.url, toState: (j) => ({ version: j.rev, asOf: j.at, ttl: 60, data: { items: j.cart } }) });
  assert.equal(glanceState(await s.read()).version, 9);
  api.close();
});

test('an API error reaches the caller with its status', async () => {
  const api = await local((req, body, res) => { res.writeHead(503); res.end('down'); });
  await assert.rejects(apiStore({ url: api.url }).read(), /answered 503: down/);
  api.close();
});

test('a store refuses a plain http address off this computer', () => {
  assert.throws(() => apiStore({ url: 'http://example.com/cart' }), /https/);
  assert.throws(() => mcpStore({ url: 'http://example.com/mcp', read: 'get' }), /https/);
});

/* An MCP server built with the kit's own handler, with a session it insists on after initialize. */
async function mcpServer({ sse = false } = {}) {
  let items = ['mug'], version = 1;
  const handle = mcpHandler({ name: 'cart', version: '1', tools: [
    { name: 'get_cart', description: 'cart', inputSchema: { type: 'object' }, run: () => state(items, version) },
    { name: 'add_item', description: 'add', inputSchema: { type: 'object' }, run: (a) => { items = [...items, a.item]; return state(items, ++version); } },
  ] });
  return local(async (req, body, res) => {
    if (body.method !== 'initialize' && req.headers['mcp-session-id'] !== 's1') { res.writeHead(400); res.end('no session'); return; }
    const out = await handle(body);
    const head = { 'content-type': sse ? 'text/event-stream' : 'application/json', ...(body.method === 'initialize' ? { 'mcp-session-id': 's1' } : {}) };
    res.writeHead(out ? 200 : 202, head);
    res.end(out ? (sse ? 'event: message\ndata: ' + JSON.stringify(out) + '\n\n' : JSON.stringify(out)) : undefined);
  });
}

test('an MCP store reads through the server\'s tool, keeping the session it was given', async () => {
  const srv = await mcpServer();
  const s = mcpStore({ url: srv.url, read: 'get_cart', act: { add: 'add_item' } });
  assert.deepEqual((await s.read()).data.items, ['mug']);
  assert.deepEqual((await s.act('add', { item: 'filters' })).data.items, ['mug', 'filters']);
  assert.deepEqual(srv.seen.map((r) => r.body.method), ['initialize', 'notifications/initialized', 'tools/call', 'tools/call']);
  srv.close();
});

test('an MCP store reads a reply sent as a server-sent event', async () => {
  const srv = await mcpServer({ sse: true });
  assert.equal((await mcpStore({ url: srv.url, read: 'get_cart' }).read()).version, 1);
  srv.close();
});

test('an MCP store names the changes it takes when asked for another', async () => {
  const srv = await mcpServer();
  await assert.rejects(mcpStore({ url: srv.url, read: 'get_cart', act: { add: 'add_item' } }).act('empty', {}), /This store takes: add/);
  srv.close();
});

test('a tool error on the MCP server reaches the caller', async () => {
  const srv = await mcpServer();
  await assert.rejects(mcpStore({ url: srv.url, read: 'no_such_tool' }).read(), /no_such_tool failed: No tool named no_such_tool/);
  srv.close();
});
