// Build a widget into the one line of ASCII Muse accepts, and check it against Muse's rules.
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { leanKit } from './lean.mjs';
import { placeholders } from './slots.mjs';

const KIT = new URL('../kit/', import.meta.url);
const MARKER = /<!--\s*charm-kit\s*-->/i;
const BLOCK = /<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi;

// The whole kit. Builds use the trimmed version from lean.mjs.
export function kit() {
  return '<style>' + readFileSync(new URL('kit.css', KIT), 'utf8') + '</style>' +
    '<script>' + readFileSync(new URL('kit.js', KIT), 'utf8') + '</script>';
}

// Split a fragment into its scripts, styles and the HTML around them.
function parts(src) {
  const out = [];
  let at = 0;
  for (const m of src.matchAll(BLOCK)) {
    if (m.index > at) out.push({ kind: 'html', text: src.slice(at, m.index) });
    out.push({ kind: m[1].toLowerCase(), attrs: m[2], text: m[3] });
    at = m.index + m[0].length;
  }
  if (at < src.length) out.push({ kind: 'html', text: src.slice(at) });
  return out;
}

// Remove comments and fold whitespace, leaving strings, template literals and regex literals untouched.
export function minifyJs(js) {
  let out = '', i = 0, last = '';
  const regexCanStart = () => /[(,=:[!&|?{};+\-*%<>~^]$|^$|\b(return|typeof|case|do|else|in|of|new|delete|void|throw)$/.test(out.trimEnd());
  while (i < js.length) {
    const c = js[i], d = js[i + 1];
    if (c === '/' && d === '/') { while (i < js.length && js[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { i = js.indexOf('*/', i + 2); i = i < 0 ? js.length : i + 2; out += ' '; continue; }
    if (c === '"' || c === "'" || c === '`' || (c === '/' && regexCanStart())) {
      let j = i + 1, inClass = false;
      while (j < js.length) {
        if (js[j] === '\\') { j += 2; continue; }
        if (c === '/' && js[j] === '[') inClass = true;
        else if (c === '/' && js[j] === ']') inClass = false;
        else if (js[j] === c && !inClass) break;
        else if (c !== '`' && js[j] === '\n') break;
        j++;
      }
      if (c === '/') { j++; while (/[a-z]/i.test(js[j] || '')) j++; out += js.slice(i, j); i = j; }
      else { out += js.slice(i, j + 1); i = j + 1; }
      last = 'x';
      continue;
    }
    if (/\s/.test(c)) {
      while (i < js.length && /\s/.test(js[i])) i++;
      const prev = out.slice(-1), next = js[i] || '';
      if (/[\w$\\]/.test(prev) && /[\w$\\]/.test(next)) out += ' ';
      else if ((prev === '+' && next === '+') || (prev === '-' && next === '-')) out += ' ';
      continue;
    }
    out += c; i++; last = c;
  }
  return out.trim();
}

function minifyCss(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ')
    .replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}').trim();
}

function minifyHtml(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s*\n\s*</g, '><').replace(/\s+/g, ' ');
}

const hex = (c) => c.charCodeAt(0).toString(16).padStart(4, '0');
const NON_ASCII = /[^\x20-\x7e]/g;

// Make every part plain ASCII with no dollar sign, in the escape its language reads.
function escape(kind, text) {
  if (kind === 'script') return text.replace(NON_ASCII, (c) => '\\u' + hex(c));
  if (kind === 'style') return text.replace(NON_ASCII, (c) => '\\' + hex(c) + ' ');
  return text.replace(NON_ASCII, (c) => '&#x' + c.codePointAt(0).toString(16) + ';')
    .replace(/[\udc00-\udfff]/g, '').replace(/\$/g, '&#36;');
}

const ERRORS = [
  [/<!doctype|<\/?(html|head|body)\b/i, 'html', 'Write a fragment: no <!DOCTYPE>, <html>, <head> or <body>.'],
  [/<form\b/i, 'html', 'No <form>. Use buttons with click handlers.'],
  [/sandbox:\/\//i, 'all', 'No sandbox:// URLs.'],
  [/\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b\s*\(/, 'script', 'No network from a widget: Muse calls tools, the widget does not.'],
  [/\bnew\s+(XMLHttpRequest|WebSocket|EventSource)\b/, 'script', 'No network from a widget.'],
  [/\b(localStorage|sessionStorage|indexedDB)\b|document\.cookie/, 'script', 'No storage. Keep state with ck.state and ck.set.'],
  [/`[^`]*\$\{/, 'script', 'No template literal with ${...}: Muse reads $ as math. Concatenate strings.'],
  [/\$/, 'script', 'No $ in a script: Muse reads $...$ as math. Write \'\\u0024\' in a string.'],
  [/\$/, 'style', 'No $ in a style.'],
  [/<img\b|createElement\(\s*['"]img|new\s+Image\s*\(|\.src\s*=/i, 'script', 'A photo built by the script shows as a broken image in Muse. Write every <img> in the markup with its src.'],
];
const WARNINGS = [
  [/position\s*:\s*fixed/i, 'all', 'position: fixed misbehaves: the iframe grows with its content.'],
  [/\b100d?vh\b/i, 'all', '100vh misbehaves: the iframe grows with its content.'],
  [/(background|color|fill|stroke)(-color)?\s*[:=]\s*["']?(#fff\b|#ffffff\b|#000\b|#000000\b|white\b|black\b)/i, 'all', 'A hard-coded white or black: use the kit variables, such as var(--ck-text).'],
  [/font-size\s*:\s*([0-9]|1[01])(\.\d+)?px/i, 'all', 'A font under 12 px is unreadable on the Charm.'],
  [/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u, 'html', 'An emoji used as an icon: draw it with SVG or CSS.'],
  [/\b(alert|confirm|prompt)\s*\(/, 'script', 'alert, confirm and prompt do nothing useful in a widget.'],
  [/['"][^'"]*\bck-['"]\s*\+/, 'script', 'A kit class glued together at runtime (\'ck-\' + x) gets dropped from the build. Write each class name out in full, for example in a lookup object.'],
];

function lineOf(src, needle) {
  const i = src.indexOf(needle);
  return i < 0 ? 0 : src.slice(0, i).split('\n').length;
}

// Build a widget and check it. Returns { html, errors, warnings, bytes }.
export function build(src, { withKit = true } = {}) {
  const errors = [], warnings = [];
  const usesKit = MARKER.test(src);
  const own = parts(src.replace(MARKER, ''));
  const full = withKit && usesKit ? src.replace(MARKER, () => leanKit(src.replace(MARKER, ''))) : src;
  const say = (list, msg, at) => { if (!list.some((x) => x.msg === msg)) list.push({ msg, line: at }); };

  for (const p of own) {
    for (const [re, where, msg] of ERRORS) {
      if (where !== 'all' && where !== p.kind) continue;
      const m = p.text.match(re);
      if (m) say(errors, msg, lineOf(src, p.text) + p.text.slice(0, m.index).split('\n').length - 1);
    }
    for (const [re, where, msg] of WARNINGS) {
      if (where !== 'all' && where !== p.kind) continue;
      const m = p.text.match(re);
      if (m) say(warnings, msg, lineOf(src, p.text) + p.text.slice(0, m.index).split('\n').length - 1);
    }
    if (p.kind === 'html') {
      for (const m of p.text.matchAll(/<img\b[^>]*\bsrc\s*=\s*["']?([^"'\s>]+)/gi)) {
        if (!/^(https:|data:)/i.test(m[1])) say(errors, 'Images need an https or data: URL: ' + m[1].slice(0, 60), lineOf(src, m[0]));
        else if (/^data:/i.test(m[1]) && m[1].length > 4096) say(warnings, 'An inline image over 4 KB: use an https URL for photos.', lineOf(src, m[0]));
      }
    }
  }
  // Every Charm widget wears one of the kit's looks, ink or a color field, and keeps the kit's frame, so each one fills the screen the way the timer does.
  if (usesKit) {
    const root = src.match(/<[a-z]+\b[^>]*\bclass\s*=\s*["']ck(?:\s[^"']*)?["'][^>]*>/i);
    if (root && !/\bck-field\b/.test(root[0]) && !/<img\b/i.test(src) && !/<!--\s*ck-no-field:/.test(src)) {
      say(errors, 'On the Charm a widget wears one of the kit\'s looks: put ck-field and ink or a color on the .ck root, such as class="ck ck-field ck-ink" or class="ck ck-field ck-night" (AGENTS.md rule 8). A list of products with photos is the exception, and a widget that is not one, such as a measuring tool, says why in a <!-- ck-no-field: reason --> comment.', lineOf(src, root[0]));
    }
    const id = root && (root[0].match(/\bid\s*=\s*["']([^"']+)/) || [])[1];
    for (const p of /<!--\s*ck-no-field:/.test(src) ? [] : own.filter((q) => q.kind === 'style')) {
      for (const m of p.text.matchAll(/(^|})\s*([^{}]+)\{([^}]*)\}/g)) {
        const sel = m[2].split(',').map((x) => x.trim());
        const isRoot = sel.some((x) => /^\.ck(\.ck-[a-z-]+)*$/.test(x) || (id && x === '#' + id));
        if (isRoot && /(^|;)\s*(height|min-height|max-height|padding[a-z-]*|margin[a-z-]*|border-radius|max-width|width)\s*:/.test(m[3])) {
          say(errors, 'The widget\'s frame belongs to the kit: no height, width, padding, margin or border-radius on the .ck root (' + m[2].trim() + '). Style what is inside it.', lineOf(src, m[0].replace(/^}/, '')));
        }
      }
    }
  }
  if (/<button\b|onclick|addEventListener\(\s*['"]click/i.test(src) && !/ck\.state\(|hatchWidget/.test(src)) {
    say(warnings, 'Buttons but no ck.state: what a tap changes is lost on reload.', 0);
  }

  const html = parts(full).map((p) => {
    if (p.kind === 'script') {
      const js = minifyJs(p.text);
      try { new Script(js); } catch (e) {
        try { new Script(p.text); say(errors, 'The script breaks once joined into one line. Add semicolons, and use /* */ for comments at the end of a line. (' + e.message + ')', lineOf(src, p.text)); }
        catch (e2) { say(errors, 'The script does not parse: ' + e2.message, lineOf(src, p.text)); }
      }
      return '<script' + p.attrs + '>' + escape('script', js) + '</script>';
    }
    if (p.kind === 'style') return '<style' + p.attrs + '>' + escape('style', minifyCss(p.text)) + '</style>';
    return escape('html', minifyHtml(p.text));
  }).join('').trim();

  const bytes = Buffer.byteLength(html);
  if (bytes > 1024 * 1024) say(errors, 'The built widget is over Muse\'s 1 MB limit.', 0);
  else if (bytes > 60 * 1024) say(warnings, 'The built widget is ' + Math.round(bytes / 1024) + ' KB. Aim for tens of KB.', 0);
  if (/[^\x20-\x7e]|\$/.test(html)) say(errors, 'The built widget still holds a $ or a non-ASCII character.', 0);
  return { html, errors, warnings, bytes };
}

// What the agent copies: styles on one line, the markup as written with slots in CAPITALS, scripts on
// one line at the end (kit first). Markup stays readable because that's the part the agent edits.
export function template(src) {
  const withKit = MARKER.test(src) ? src.replace(MARKER, () => leanKit(src.replace(MARKER, ''))) : src;
  const ps = parts(placeholders(withKit));
  const css = ps.filter((p) => p.kind === 'style').map((p) => minifyCss(p.text)).join('');
  const js = ps.filter((p) => p.kind === 'script').map((p) => minifyJs(p.text)).join('');
  const markup = ps.filter((p) => p.kind === 'html').map((p) => p.text).join('')
    .replace(/<!--(?!!)[\s\S]*?-->/g, '').replace(/<!--!/g, '<!--')
    .split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
  return (css ? '<style>' + escape('style', css) + '</style>\n' : '') + markup.split('\n').map((l) => escape('html', l)).join('\n') + (js ? '\n<script>' + escape('script', js) + '</script>' : '') + '\n';
}

// A widget built for a server to fill: the same one line as build(), with its slots still in it, so
// render() can drop live data in. The slot comments would be stripped as comments, so they ride
// through the build as plain markers and come back afterwards.
const SLOT = /<!--\s*(\/?)ck-(each|if)\b\s*([\w.]*)[\s\S]*?-->/g;
export function bundle(src) {
  // Each slot comment rides through the build as a tag, so the build folds the space around it exactly
  // as it folds the space around the comment it stands for, and comes back as the comment afterwards.
  const marked = src.replace(SLOT, (_, end, kind, name) => '<ck-slot m="' + (end ? 'end' : '') + kind + (name ? ':' + name : '') + '">');
  const b = build(marked);
  const html = b.html.replace(/<ck-slot m="(end)?(each|if)(?::([\w.]+))?">/g, (_, end, kind, name) =>
    end ? '<!-- /ck-' + kind + ' -->' : '<!-- ck-' + kind + ' ' + name + ' -->');
  // A slot in an image's src is checked once it's filled: the sample build and render's data.
  const errors = b.errors.filter((e) => !/\{\{/.test(e.msg));
  return Object.assign(b, { html, errors });
}

// The module charm-kit bundle writes: render() from lib/render.mjs, the widget, and fill(data).
export function bundleModule(src, name) {
  const render = readFileSync(new URL('./render.mjs', import.meta.url), 'utf8');
  const { html, errors } = bundle(src);
  const body = '// Made by charm-kit bundle from ' + name + '. Change the widget and run charm-kit bundle again; never edit this file.\n' +
    render + '\nexport const source = ' + JSON.stringify(html) + ';\n\n' +
    '/** The widget filled with `data`, one line of ASCII ready for Muse. */\nexport function fill(data) { return render(source, data); }\n';
  return { body, errors };
}
