// Slots, for widgets the agent fills in with fresh data every turn.
//
//   {{name}}                                 a value
//   <!-- ck-each products: what to copy -->  repeat this bit once per item
//   <!-- /ck-each End of the row. -->
//   <!-- ck-if was_price_text -->            only keep this bit if the value's there
//   <!-- /ck-if -->
//
// fill() drops sample data in, for the preview, screenshots and the phone.
// placeholders() turns slots into CAPITALS, which is what the agent sees in the skill.
import { existsSync, readFileSync } from 'node:fs';

const EACH = /<!--\s*ck-each\s+([\w.]+)\s*(?::([\s\S]*?))?-->([\s\S]*?)<!--\s*\/ck-each\s*([\s\S]*?)-->/;
const IF = /<!--\s*ck-if\s+([\w.]+)\s*-->([\s\S]*?)<!--\s*\/ck-if\s*-->/;
const VALUE = /\{\{\s*([\w.]+)\s*\}\}/g;

export const hasSlots = (src) => /\{\{\s*[\w.]+\s*\}\}|<!--\s*ck-(each|if)\b/.test(src);

// Sample data lives next to the widget: product-list.html -> product-list.sample.json.
export function sampleFor(file) {
  const path = file.replace(/\.html?$/i, '') + '.sample.json';
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
}

// The states a widget can be in, from NAME.states.json next to it: { "name": { ...seed } }.
export function statesFor(file) {
  const path = file.replace(/\.html?$/i, '') + '.states.json';
  if (!existsSync(path)) return null;
  const states = JSON.parse(readFileSync(path, 'utf8'));
  for (const [name, seed] of Object.entries(states)) {
    if (!/^[a-z0-9-]+$/.test(name)) throw new Error(path + ': name "' + name + '" goes into a file name, so use lowercase letters, digits and dashes.');
    if (!seed || typeof seed !== 'object' || Array.isArray(seed)) throw new Error(path + ': "' + name + '" should be an object of state, like {"added": []}.');
  }
  return states;
}

const get = (scope, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), scope);
const present = (v) => v != null && v !== '' && !(Array.isArray(v) && !v.length);
const html = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const js = (v) => String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/'/g, "\\'").replace(/</g, '\\u003c').replace(/\$/g, '\\u0024').replace(/\n/g, '\\n');

// Blocks first, then values. Inside a <script> a value is escaped for a JS string, elsewhere for HTML.
function fillBlocks(src, scope) {
  for (;;) {
    const e = src.match(EACH), c = src.match(IF);
    const m = e && (!c || e.index <= c.index) ? e : c;
    if (!m) break;
    const out = m === e
      ? (get(scope, m[1]) || []).map((item) => fillBlocks(m[3], Object.assign({}, scope, item))).join('')
      : (present(get(scope, m[1])) ? m[2] : '');
    src = src.slice(0, m.index) + out + src.slice(m.index + m[0].length);
  }
  return fillValues(src, scope);
}

function fillValues(src, scope) {
  return src.split(/(<script\b[^>]*>[\s\S]*?<\/script>)/i).map((part, i) => {
    const inScript = i % 2 === 1;
    return part.replace(VALUE, (_, path) => { const v = get(scope, path); return v == null ? '' : inScript ? js(v) : html(v); });
  }).join('');
}

export function fill(src, data) { return fillBlocks(src, data || {}); }

// Slots as CAPITALS, one copy of each repeated row. The row's comments get a <!--! mark so they survive
// when the build strips the other comments.
export function placeholders(src) {
  let m;
  while ((m = src.match(EACH))) {
    const lead = (m[2] || '').trim(), end = (m[4] || '').trim();
    src = src.slice(0, m.index) + (lead ? '<!--! ' + lead + ' -->' : '') + m[3] + (end ? '<!--! ' + end + ' -->' : '') + src.slice(m.index + m[0].length);
  }
  while ((m = src.match(IF))) src = src.slice(0, m.index) + m[2] + src.slice(m.index + m[0].length);
  return src.replace(VALUE, (_, path) => path.replace(/\./g, '_').toUpperCase());
}

// Read a widget file, filled with data (or its sample) if it has slots.
export function readWidget(file, data) {
  const src = readFileSync(file, 'utf8');
  return hasSlots(src) ? fill(src, data || sampleFor(file) || {}) : src;
}
