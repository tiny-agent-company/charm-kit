// charm-kit serve: two MCP tool servers, both storing nothing between calls.
//
//   serve()           the kit's tools over stdio (guide, codebook, check, build), so an agent can build with it
//   serveWidgets()    your widgets over HTTPS (list_widgets, show_widget), so Muse can show them on the Charm
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';
import { fill, hasSlots } from './slots.mjs';
import { mcpHandler, error } from './mcp.mjs';
import { serveHttp, checkSetup } from './http.mjs';
import { widgetSource } from './widgets.mjs';
import { widgetTools } from './widget-tools.mjs';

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

const html = { type: 'string', description: 'The widget source, with <!-- charm-kit --> where the kit goes' };
const data = { type: 'object', description: 'Values for its {{slots}}, if it has any' };
const listed = (items) => items.map((e) => '- ' + (e.line ? 'line ' + e.line + ': ' : '') + e.msg).join('\n');

// check and build share one pass: fill the slots, build, and refuse on any error.
function built(args) {
  if (typeof args.html !== 'string' || !args.html.trim()) throw new Error('Send the widget source as html.');
  const b = build(hasSlots(args.html) ? fill(args.html, args.data || {}) : args.html);
  if (b.errors.length) throw new Error('Not ready. Fix these, then check again:\n' + listed(b.errors) + (b.warnings.length ? '\nAlso worth a look:\n' + listed(b.warnings) : ''));
  return b;
}

export const kitTools = [
  { name: 'guide', description: "Read first. Charm Kit's rules for a widget on the Muse Charm, who builds it, and how.", inputSchema: { type: 'object', properties: {} },
    run: () => kit('AGENTS.md') + '\n\n' + ROUTING + '\n\n' + kit('skills/build-widget/SKILL.md') },
  { name: 'codebook', description: 'Which kit component shows which kind of information, with the limits on the Charm.', inputSchema: { type: 'object', properties: {} },
    run: () => kit('skills/show/SKILL.md') },
  { name: 'check', description: "Check a widget's HTML against Muse's rules and the known quirks. Returns each problem with its line.", inputSchema: { type: 'object', properties: { html, data }, required: ['html'] },
    run: (args) => { const b = built(args); return 'Passes. ' + (b.bytes / 1024).toFixed(1) + ' KB built.' + (b.warnings.length ? '\nWorth a look:\n' + listed(b.warnings) : ''); } },
  { name: 'build', description: 'Build the one line Muse renders. Refuses a widget that check rejects.', inputSchema: { type: 'object', properties: { html, data }, required: ['html'] },
    run: (args) => built(args).html },
];

// The kit's own tools over stdio, for an agent on this computer.
export function serve(input = process.stdin, output = process.stdout) {
  const handle = mcpHandler({ name: 'charm-kit', version: VERSION, tools: kitTools });
  let buf = '', queue = Promise.resolve();
  const answer = (line) => {
    let msg;
    try { msg = JSON.parse(line); } catch { return error(null, -32700, 'Not JSON'); }
    return handle(msg);
  };
  input.setEncoding('utf8');
  input.on('data', (chunk) => {
    buf += chunk;
    let at;
    while ((at = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, at).trim();
      buf = buf.slice(at + 1);
      // Replies keep the order the messages came in.
      if (line) queue = queue.then(() => answer(line)).then((out) => { if (out) output.write(JSON.stringify(out) + '\n'); });
    }
  });
}

// Your widgets over HTTPS, from a folder or a git repository, for Muse to show on the Charm.
export async function serveWidgets(where, opts) {
  const problem = checkSetup(opts);
  if (problem) throw new Error(problem);
  const source = widgetSource(where, { ref: opts.ref });
  const handle = mcpHandler({ name: 'charm-kit widgets', version: VERSION, tools: widgetTools(source) });
  const { url } = await serveHttp(handle, opts);
  return { url, source };
}
