// charm-kit serve: the kit as an MCP tool server over stdio, so any agent that takes tool servers can build with it.
// It stores nothing and remembers nothing between calls. No dependencies: MCP over stdio is one JSON message per line.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';
import { fill, hasSlots } from './slots.mjs';

const kit = (path) => readFileSync(fileURLToPath(new URL('../' + path, import.meta.url)), 'utf8');
const VERSION = JSON.parse(kit('package.json')).version;

// Given to every builder, Muse first: who builds, and that nothing reaches the Charm unchecked.
const ROUTING = `## Who builds

1. Look at your own connections. If a coding agent is connected (Claude Code, Codex, Grok, ChatGPT, or any MCP tool server or connector) and the person asked for it, or the widget is big, hand it the work.
2. The first time, ask the person which connected agent to use. Remember their choice yourself; Charm Kit stores nothing.
3. Send that agent the ask and this line: "Build it with Charm Kit's tools (guide, codebook, check, build), or AGENTS.md if you work in a repo."
4. Run check yourself on whatever comes back. Nothing reaches the Charm unchecked.
5. With nothing connected, build it yourself.

## How to build

Pick the kind of information first (codebook), then the kit's components for it. Write free-form HTML only where no component fits. Put <!-- charm-kit --> where the kit goes. Run check until it reports no errors, then build, and render the line build returns.`;

const TOOLS = [
  { name: 'guide', description: "Read first. Charm Kit's rules for a widget on the Muse Charm, who builds it, and how.", inputSchema: { type: 'object', properties: {} } },
  { name: 'codebook', description: 'Which kit component shows which kind of information, with the limits on the Charm.', inputSchema: { type: 'object', properties: {} } },
  { name: 'check', description: "Check a widget's HTML against Muse's rules and the known quirks. Returns each problem with its line.", inputSchema: { type: 'object', properties: { html: { type: 'string', description: 'The widget source, with <!-- charm-kit --> where the kit goes' }, data: { type: 'object', description: 'Values for its {{slots}}, if it has any' } }, required: ['html'] } },
  { name: 'build', description: 'Build the one line Muse renders. Refuses a widget that check rejects.', inputSchema: { type: 'object', properties: { html: { type: 'string' }, data: { type: 'object' } }, required: ['html'] } },
];

const text = (t, isError = false) => ({ content: [{ type: 'text', text: t }], ...(isError ? { isError: true } : {}) });
const listed = (items) => items.map((e) => '- ' + (e.line ? 'line ' + e.line + ': ' : '') + e.msg).join('\n');

export function callTool(name, args = {}) {
  if (name === 'guide') return text(kit('AGENTS.md') + '\n\n' + ROUTING + '\n\n' + kit('skills/build-widget/SKILL.md'));
  if (name === 'codebook') return text(kit('skills/show/SKILL.md'));
  if (name === 'check' || name === 'build') {
    if (typeof args.html !== 'string' || !args.html.trim()) return text('Send the widget source as html.', true);
    const src = hasSlots(args.html) ? fill(args.html, args.data || {}) : args.html;
    const b = build(src);
    if (b.errors.length) return text('Not ready. Fix these, then check again:\n' + listed(b.errors) + (b.warnings.length ? '\nAlso worth a look:\n' + listed(b.warnings) : ''), true);
    if (name === 'check') return text('Passes. ' + (Buffer.byteLength(b.html) / 1024).toFixed(1) + ' KB built.' + (b.warnings.length ? '\nWorth a look:\n' + listed(b.warnings) : ''));
    return text(b.html);
  }
  return text('No tool named ' + name + '.', true);
}

export function handle(msg) {
  const reply = (result) => ({ jsonrpc: '2.0', id: msg.id, result });
  if (msg.id === undefined) return null; // a notification, such as notifications/initialized
  if (msg.method === 'initialize') return reply({ protocolVersion: msg.params?.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'charm-kit', version: VERSION } });
  if (msg.method === 'ping') return reply({});
  if (msg.method === 'tools/list') return reply({ tools: TOOLS });
  if (msg.method === 'tools/call') return reply(callTool(msg.params?.name, msg.params?.arguments));
  return { jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: 'No method ' + msg.method } };
}

export function serve(input = process.stdin, output = process.stdout) {
  let buf = '';
  input.setEncoding('utf8');
  input.on('data', (chunk) => {
    buf += chunk;
    let at;
    while ((at = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, at).trim();
      buf = buf.slice(at + 1);
      if (!line) continue;
      let out;
      try { out = handle(JSON.parse(line)); } catch { out = { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Not JSON' } }; }
      if (out) output.write(JSON.stringify(out) + '\n');
    }
  });
}
