// A glance server you can run: an errands list kept in a JSON file, shown on the Charm, and changed by voice.
//
//   node examples/glances/server.mjs
//
// It serves show_glance, glance_read and glance_act over MCP at http://127.0.0.1:8787/mcp. Put it behind HTTPS and run
// charm-kit connect with its address for the message to paste into Muse. Swap fileStore for apiStore or mcpStore and the
// same glance reads your own API or agent instead.
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { folder } from '../../lib/widgets.mjs';
import { glanceTools } from '../../lib/glance-tools.mjs';
import { fileStore } from '../../lib/stores/file.mjs';
import { mcpHandler } from '../../lib/mcp.mjs';
import { serveHttp } from '../../lib/http.mjs';

const at = (items, n) => {
  const i = Number(n) - 1;
  if (!Number.isInteger(i) || i < 0 || i >= items.length) throw new Error('There is no errand ' + n + '. The list has ' + items.length + '.');
  return i;
};

// What the person can say, as changes to the list. Each takes the list and returns the next one.
export const actions = {
  add: (d, { text }) => {
    if (typeof text !== 'string' || !text.trim()) throw new Error('Say what to add, as text.');
    return { items: [...d.items, { text: text.trim(), done: false }] };
  },
  done: (d, { n }) => { const i = at(d.items, n); return { items: d.items.map((it, j) => (j === i ? { ...it, done: true } : it)) }; },
  remove: (d, { n }) => { const i = at(d.items, n); return { items: d.items.filter((_, j) => j !== i) }; },
};

export function errandsServer({ file = process.env.ERRANDS_FILE || join(tmpdir(), 'charm-kit-errands.json'), ttl = 300 } = {}) {
  const store = fileStore(file, { ttl, actions, data: { items: [{ text: 'Post office', done: false }, { text: 'Pick up the dry cleaning', done: false }] } });
  const widgets = folder(fileURLToPath(new URL('.', import.meta.url)));
  return glanceTools(widgets, {
    errands: { widget: 'errands', store, description: 'Today\'s errands. Changes: add { text }, done { n }, remove { n }, where n is the number shown.' },
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const handle = mcpHandler({ name: 'errands', version: '1.0.0', tools: errandsServer() });
  const { url } = await serveHttp(handle, { port: Number(process.env.PORT) || 8787, token: process.env.CHARM_KIT_TOKEN });
  console.error('Serving the errands glance at ' + url);
}
