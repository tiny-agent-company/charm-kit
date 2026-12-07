// Fill a bundled widget with data, on a server. This file has no imports: charm-kit bundle copies it
// whole into the module it writes, so a server can render a widget without installing the kit.
//
//   {{name}}                                a value
//   <!-- ck-each products -->...<!-- /ck-each -->  repeat once per item
//   <!-- ck-if field -->...<!-- /ck-if -->          keep only when the value is there
//
// Every value comes out as plain ASCII with no dollar sign, the same as a build: Muse refuses
// anything else. In markup a value is escaped for HTML, inside a <script> for a JS string.

const EACH = /<!--\s*ck-each\s+([\w.]+)\s*(?::[\s\S]*?)?-->([\s\S]*?)<!--\s*\/ck-each[\s\S]*?-->/;
const IF = /<!--\s*ck-if\s+([\w.]+)\s*-->([\s\S]*?)<!--\s*\/ck-if\s*-->/;
const VALUE = /\{\{\s*([\w.]+)\s*\}\}/g;

const get = (scope, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), scope);
const present = (v) => v != null && v !== '' && !(Array.isArray(v) && !v.length);
const hex = (n) => n.toString(16).padStart(4, '0');

function inHtml(v) {
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/\$/g, '&#36;')
    .replace(/[^\x20-\x7e]/gu, (c) => '&#x' + c.codePointAt(0).toString(16) + ';');
}

function inScript(v) {
  return String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/'/g, "\\'").replace(/</g, '\\u003c')
    .replace(/\$/g, '\\u0024').replace(/\n/g, '\\n')
    .replace(/[^\x20-\x7e]/g, (c) => '\\u' + hex(c.charCodeAt(0)));
}

function blocks(src, scope) {
  for (;;) {
    const e = src.match(EACH), c = src.match(IF);
    const m = e && (!c || e.index <= c.index) ? e : c;
    if (!m) break;
    const out = m === e
      ? (get(scope, m[1]) || []).map((item) => blocks(m[2], Object.assign({}, scope, item))).join('')
      : (present(get(scope, m[1])) ? m[2] : '');
    src = src.slice(0, m.index) + out + src.slice(m.index + m[0].length);
  }
  return src.split(/(<script\b[^>]*>[\s\S]*?<\/script>)/i).map((part, i) =>
    part.replace(VALUE, (_, path) => { const v = get(scope, path); return v == null ? '' : i % 2 ? inScript(v) : inHtml(v); })
  ).join('');
}

export function render(source, data) { return blocks(source, data || {}); }
