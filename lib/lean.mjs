// Trim the kit down to what a widget actually uses. An agent might write the widget out every turn,
// so size matters. CSS rules stay if the widget uses their classes; functions stay if something calls them.
import { readFileSync } from 'node:fs';

const KIT = new URL('../kit/', import.meta.url);
// Classes the preview or Muse adds, not the widget.
const HOST_CLASSES = [];

// Every word inside quotes. Class names live there, in markup and in scripts.
export function classWords(src) {
  const words = new Set();
  for (const m of src.matchAll(/(["'`])((?:\\.|(?!\1)[^\\\n])*)\1/g)) {
    for (const w of m[2].matchAll(/[A-Za-z][\w-]*/g)) words.add(w[0]);
  }
  return words;
}

// Split CSS into top-level { head, body } blocks.
function blocks(css) {
  const out = [];
  let i = 0;
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open < 0) break;
    let depth = 1, j = open + 1;
    while (j < css.length && depth) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; j++; }
    const head = css.slice(i, open).trim();
    if (head.startsWith('@') && !/;\s*$/.test(head)) out.push({ head, body: css.slice(open + 1, j - 1) });
    else {
      const semi = head.lastIndexOf(';');
      out.push({ head: semi >= 0 ? head.slice(semi + 1).trim() : head, body: css.slice(open + 1, j - 1) });
    }
    i = j;
  }
  return out;
}

function keepSelector(sel, used) {
  // A class inside :not() is one the element must lack, so the widget need not use it.
  const classes = [...sel.replace(/:not\([^)]*\)/g, '').matchAll(/\.(ck(?:-[\w-]+)?)\b/g)].map((m) => m[1]);
  return classes.every((c) => used.has(c));
}

function shakeCss(css, used) {
  const kept = [];
  const frames = [];
  for (const b of blocks(css)) {
    if (/^@keyframes\s/.test(b.head)) { frames.push(b); continue; }
    if (b.head.startsWith('@')) {
      const inner = shakeCss(b.body, used).css;
      if (inner) kept.push(b.head + '{' + inner + '}');
      continue;
    }
    const sels = b.head.split(',').map((s) => s.trim()).filter((s) => keepSelector(s, used));
    if (sels.length) kept.push(sels.join(',') + '{' + b.body.trim() + '}');
  }
  const body = kept.join('\n');
  const anims = frames.filter((f) => body.includes(f.head.replace(/^@keyframes\s+/, '').trim())).map((f) => f.head + '{' + f.body.trim() + '}');
  return { css: [...anims, body].filter(Boolean).join('\n') };
}

// Split kit.js into its top-level pieces, noting the name each one defines.
function members(js) {
  const open = js.indexOf('(function () {') + '(function () {'.length;
  const ret = js.lastIndexOf('  return {');
  const head = js.slice(0, open), body = js.slice(open, ret);
  const lines = body.split('\n');
  const parts = [];
  let cur = null, pending = [], inComment = false;
  for (const line of lines) {
    if (inComment) { pending.push(line); if (line.includes('*/')) inComment = false; continue; }
    const top = /^ {2}[^\s}]/.test(line);
    if (top && /^ {2}\/\*/.test(line) && (!line.includes('*/') || /\*\/\s*$/.test(line))) {
      pending.push(line);
      if (!line.includes('*/')) inComment = true;
      continue;
    }
    if (top) {
      cur = { text: [...pending, line].join('\n'), names: [] };
      pending = [];
      const m = line.match(/^ {2}(?:function\s+([\w]+)|var\s+([\w]+))/);
      if (m) cur.names.push(m[1] || m[2]);
      parts.push(cur);
    } else if (cur) cur.text += '\n' + line;
  }
  return { head, parts, tail: '\n})();\n' };
}

// The trimmed kit for one widget.
export function leanKit(src) {
  const css = readFileSync(new URL('kit.css', KIT), 'utf8');
  const js = readFileSync(new URL('kit.js', KIT), 'utf8');
  const { head, parts, tail } = members(js);
  const exported = (js.slice(js.lastIndexOf('return {')).match(/return\s*\{([^}]*)\}/) || [, ''])[1]
    .split(',').map((s) => s.split(':')[0].trim()).filter(Boolean);
  const calls = new Set([...src.matchAll(/\bck\.(\w+)/g)].map((m) => m[1]).filter((n) => exported.includes(n)));

  // A big number fits itself to its line, so a widget that shows one gets the fit even if its script calls nothing.
  if (/\bck-display\b/.test(src) && exported.includes('fit')) calls.add('fit');

  let script = '';
  if (calls.size) {
    const named = new Map();
    parts.forEach((p) => p.names.forEach((n) => named.set(n, p)));
    const keep = new Set(parts.filter((p) => !p.names.length || ['H', 'S', 'listeners', 'copy', 'emit'].some((n) => p.names.includes(n))));
    const want = [...calls];
    while (want.length) {
      const p = named.get(want.pop());
      if (!p || keep.has(p)) continue;
      keep.add(p);
      for (const n of named.keys()) if (new RegExp('\\b' + n + '\\b').test(p.text.replace(/^[^\n]*?(function\s+\w+|var\s+\w+)/, ''))) want.push(n);
    }
    // Pull in anything the kept pieces mention.
    for (const p of keep) for (const n of named.keys()) if (new RegExp('\\b' + n + '\\b').test(p.text) && !keep.has(named.get(n))) keep.add(named.get(n));
    const kept = parts.filter((p) => keep.has(p));
    const names = exported.filter((n) => kept.some((p) => p.names.includes(n)));
    script = head + kept.map((p) => p.text).join('\n') + '\n  return { ' + names.map((n) => n + ': ' + n).join(', ') + ' };' + tail;
  }

  const used = classWords(src + script);
  for (const c of HOST_CLASSES) used.add(c);
  const style = /\bck\b/.test([...used].join(' ')) ? shakeCss(css, used).css : '';
  return (style ? '<style>' + style + '</style>' : '') + (script ? '<script>' + script + '</script>' : '');
}
