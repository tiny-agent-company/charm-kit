// A store behind another MCP server: an agent's own server, or one in front of Claude, Codex or Gemini.
//
//   mcpStore({ url, headers, read, act, toState })
//
// read names the tool that returns the data. act is one tool, called with { action, args }, or a map from a change's
// name to the tool that makes it, called with args. Each tool answers with ck.glance/1, as structured content or as
// JSON text, or toState(result, args) turns its answer into one.
let ids = 0;

export function mcpStore({ url, headers = {}, read, act, toState = (j) => j }) {
  if (!/^https:\/\/|^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url || '')) throw new Error('Give the MCP server\'s https address. Plain http works only on this computer.');
  if (typeof read !== 'string') throw new Error('Name the tool that reads the data: read: "get_cart".');
  let session = null, ready = null;

  async function rpc(method, params, notify) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...(session ? { 'mcp-session-id': session } : {}), ...headers },
      body: JSON.stringify({ jsonrpc: '2.0', method, params, ...(notify ? {} : { id: ++ids }) }),
    });
    session = res.headers.get('mcp-session-id') || session;
    const text = await res.text();
    if (!res.ok) throw new Error('The MCP server answered ' + res.status + (text ? ': ' + text.slice(0, 200) : '') + '.');
    if (notify) return null;
    const json = JSON.parse(/^\s*\{/.test(text) ? text : text.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5)).pop() || '{}');
    if (json.error) throw new Error('The MCP server refused ' + method + ': ' + json.error.message);
    return json.result;
  }

  const start = () => (ready ||= rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'charm-kit', version: '1' } })
    .then(() => rpc('notifications/initialized', {}, true))
    .catch((e) => { ready = null; throw e; }));

  async function tool(name, args) {
    await start();
    const r = await rpc('tools/call', { name, arguments: args });
    const text = (r.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');
    if (r.isError) throw new Error(name + ' failed: ' + text);
    if (r.structuredContent) return r.structuredContent;
    try { return JSON.parse(text); } catch { throw new Error(name + ' did not answer with JSON.'); }
  }

  const store = { read: async (args) => toState(await tool(read, args), args) };
  if (typeof act === 'string') store.act = async (action, args) => toState(await tool(act, { action, args }), args);
  else if (act && typeof act === 'object') store.act = async (action, args) => {
    if (!act[action]) throw new Error('No change named ' + action + '. This store takes: ' + Object.keys(act).join(', ') + '.');
    return toState(await tool(act[action], args), args);
  };
  return store;
}
