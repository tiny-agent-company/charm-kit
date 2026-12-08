// The Model Context Protocol, as much of it as a tool server needs: initialize, ping, tools/list and
// tools/call. It knows nothing about how a message arrives; lib/serve.mjs reads them from stdio and
// lib/http.mjs from HTTP, and both hand each one to the handler made here.
//
// A tool is { name, description, inputSchema, run(args) }. run returns a string, or an object to send
// as structured content, and may be async. A thrown error goes back to the caller as the tool's error.

export const text = (t) => ({ content: [{ type: 'text', text: t }] });

const result = (out) => {
  if (typeof out === 'string') return text(out);
  if (out && Array.isArray(out.content)) return out;
  return { ...text(JSON.stringify(out)), structuredContent: out };
};

export function mcpHandler({ name, version, tools }) {
  const byName = new Map(tools.map((t) => [t.name, t]));
  const listed = tools.map(({ run, ...t }) => t);

  async function call(params = {}) {
    const tool = byName.get(params.name);
    if (!tool) return { ...text('No tool named ' + params.name + '.'), isError: true };
    try { return result(await tool.run(params.arguments || {})); }
    catch (e) { return { ...text(e.message), isError: true }; }
  }

  // One message in, one reply out, or null for a notification, which gets none.
  return async function handle(msg) {
    if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return error(null, -32600, 'Send one JSON-RPC message.');
    if (msg.id === undefined) return null;
    const reply = (r) => ({ jsonrpc: '2.0', id: msg.id, result: r });
    switch (msg.method) {
      case 'initialize': return reply({ protocolVersion: msg.params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name, version } });
      case 'ping': return reply({});
      case 'tools/list': return reply({ tools: listed });
      case 'tools/call': return reply(await call(msg.params));
      default: return error(msg.id, -32601, 'No method ' + msg.method);
    }
  };
}

export const error = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
