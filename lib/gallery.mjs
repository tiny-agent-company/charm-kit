// Render the gallery: boards of real widgets, laid out like a design file, exported as PNGs.
// Every frame is a built example running in Muse's theme, so the pictures can't drift from the code.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from './build.mjs';
import { widgetDoc } from './theme.mjs';
import { capture } from './preview.mjs';

const EXAMPLES = new URL('../examples/', import.meta.url);
const KIT_CSS = new URL('../kit/kit.css', import.meta.url);
const built = {};
const widget = (file) => (built[file] = built[file] || build(readFileSync(new URL(file, EXAMPLES), 'utf8')).html);

const CELL = { charm: [300, 300], phone: [360, 420] };
const GAP = 56, PAD = 64, HEAD = 120, LABEL = 34, NOTE = 64;

const kind = (show, note) => ({ file: 'components.html', seed: { show, bare: true }, label: show, note });
const shop = (label, seed, note) => ({ file: 'shop.html', seed: Object.assign({ listId: 'g-' + label }, seed), label, note });

const BOARDS = [
  {
    name: 'codebook', title: 'The codebook', sub: 'Name the kind of information. The codebook picks its component on the Charm.', cols: 3,
    frames: [
      kind('value', 'ck-amount. One number, with a line of context.'),
      kind('values', 'ck-values. Two or three numbers read together.'),
      kind('thing', 'ck-card. One item to look at.'),
      Object.assign(kind('which', 'ck-carousel. Swipe; moves by itself until touched. Seven at most.'), {}),
      kind('list', 'ck-rows. Three rows on the Charm, then "and N more".'),
      kind('change', 'ck-spark. One measure over time, word-sized.'),
      kind('status', 'ck-mark. Read by shape first, color second.'),
      kind('approve', 'ck-amount, ck-rows, ck-key. A spoken yes for one exact total.'),
      kind('done', 'ck-done. What happened, and nothing else.')
    ]
  },
  {
    name: 'flow', title: 'A flow: the shop example', sub: 'Each step is a new widget Muse seeds with the last one\'s state.', cols: 4, arrows: true,
    frames: [
      shop('browse', {}, 'Moves every 5 s until touched. Add toggles.'),
      shop('added', { i: 1, added: ['cone', 'towel'] }, 'Added shows a check. Check out appears.'),
      shop('check out', { step: 'checkout', added: ['cone', 'towel', 'kettle'] }, 'The key word is bound to the total.'),
      shop('done', { step: 'done', added: ['cone'] }, 'Preview only. Nothing was ordered.')
    ]
  },
  {
    name: 'states', title: 'States', sub: 'Every component draws from state, so every state is a picture.', cols: 4,
    frames: [
      kind('loading', 'ck-skel. While Muse is still finding it.'),
      shop('empty', { step: 'checkout', added: [] }, 'ck-empty. Says what to do next.'),
      Object.assign(shop('older turn', { listId: 'g-pair', turn: 1, i: 2 }, 'A newer turn of the same list is on screen: dims, ignores taps.'), {}),
      Object.assign(shop('newer turn', { listId: 'g-pair', turn: 2, step: 'checkout', added: ['mug'] }, 'The newest widget is the live one.'), {})
    ]
  },
  {
    name: 'widths', title: 'One widget, two screens', sub: 'The same fragment on the Charm and in the Muse phone app.', cols: 4,
    frames: [
      Object.assign(shop('Charm', { step: 'checkout', added: ['cone', 'towel'] }, '300 px, squircle.'), {}),
      Object.assign(shop('phone', { step: 'checkout', added: ['cone', 'towel'] }, 'About 350 px wide in the chat.'), { device: 'phone' }),
      Object.assign({ file: 'hello.html', seed: { added: true }, label: 'Charm ', note: '' }, {}),
      Object.assign({ file: 'hello.html', seed: { added: true }, label: 'phone ', note: '' }, { device: 'phone' })
    ]
  }
];

const CSS = `
  :root{color-scheme:dark}
  body{margin:0;background:#1e1e1e;color:#e6e6e6;font:14px/1.4 Inter,-apple-system,system-ui,sans-serif}
  .board{padding:${PAD}px}
  header{height:${HEAD}px}
  h1{margin:0;font-size:28px;font-weight:600;letter-spacing:-.01em}
  header p{margin:6px 0 0;color:#9b9b9b;font-size:15px}
  .kit{color:#7a7a7a;font-size:12px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:10px}
  .grid{display:grid;gap:${GAP}px;align-items:start}
  .cell{position:relative}
  .label{height:${LABEL}px;color:#a8a8a8;font-size:12px;display:flex;align-items:flex-end;padding-bottom:8px;box-sizing:border-box}
  .label b{color:#e6e6e6;font-weight:600;margin-right:8px}
  .note{height:${NOTE}px;color:#8a8a8a;font-size:13px;padding-top:12px;box-sizing:border-box;max-width:300px}
  .device{background:#000;overflow:hidden;position:relative}
  .device.charm{width:300px;height:300px;border-radius:12%;box-shadow:0 0 0 8px #2b2b2b,0 0 0 9px #474747}
  @supports (corner-shape:squircle){.device.charm{border-radius:24%;corner-shape:squircle}}
  .device.phone{width:360px;height:420px;border-radius:24px;box-shadow:0 0 0 8px #2b2b2b,0 0 0 9px #474747}
  .chat{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:12px 0}
  .device.phone .chat{justify-content:flex-start}
  iframe{display:block;width:100%;border:0;background:transparent;height:40px}
  .arrow{position:absolute;right:-${GAP - 10}px;top:${LABEL + 140}px;color:#5a5a5a;font-size:22px}
`;

function frameHtml(f, i, arrow) {
  const device = f.device || 'charm';
  const doc = widgetDoc(widget(f.file), f.seed).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return '<div class="cell"><div class="label"><b>' + f.label.trim() + '</b>' + (f.file === 'components.html' ? '' : 'examples/' + f.file) + '</div>' +
    '<div class="device ' + device + '"><div class="chat"><iframe srcdoc="' + doc + '"></iframe></div></div>' +
    '<div class="note">' + (f.note || '') + '</div>' + (arrow ? '<span class="arrow">&rarr;</span>' : '') + '</div>';
}

function boardHtml(b) {
  const cols = b.frames.map((f) => (f.device === 'phone' ? CELL.phone[0] : CELL.charm[0]) + 'px');
  const colTemplate = Array.from({ length: b.cols }, (_, c) => cols[c] || '300px').join(' ');
  return '<!doctype html><meta charset="utf-8"><style>' + CSS + '</style><div class="board"><header><div class="kit">Charm Kit</div><h1>' + b.title + '</h1><p>' + b.sub + '</p></header>' +
    '<div class="grid" style="grid-template-columns:' + colTemplate + '">' +
    b.frames.map((f, i) => frameHtml(f, i, b.arrows && i < b.frames.length - 1)).join('') + '</div></div>' +
    '<script>document.querySelectorAll("iframe").forEach(function(f){f.onload=function(){var fit=function(){f.style.height=f.contentDocument.documentElement.scrollHeight+"px";};fit();new ResizeObserver(fit).observe(f.contentDocument.body);};});</script>';
}

function boardSize(b) {
  const widths = Array.from({ length: b.cols }, (_, c) => (b.frames[c] && b.frames[c].device === 'phone' ? CELL.phone[0] : CELL.charm[0]));
  const rows = Math.ceil(b.frames.length / b.cols);
  const rowH = Math.max(...b.frames.map((f) => CELL[f.device || 'charm'][1])) + LABEL + NOTE;
  return [PAD * 2 + widths.reduce((a, w) => a + w, 0) + GAP * (b.cols - 1), PAD * 2 + HEAD + rows * rowH + GAP * (rows - 1)];
}

// The spec board: the screen, color, type, touch and marks, drawn with the kit's own CSS.
function specHtml() {
  const kit = readFileSync(KIT_CSS, 'utf8');
  const sw = (v, name, val) => '<div class="sw"><i style="background:var(' + v + ')"></i><b>' + name + '</b><span>' + v + '</span><span>' + val + '</span></div>';
  const marks = ['waiting', 'ready', 'running', 'held', 'done', 'failed'];
  const kitJs = readFileSync(new URL('../kit/kit.js', import.meta.url), 'utf8');
  return '<!doctype html><meta charset="utf-8"><style>' + CSS + kit + `
    :root{--hatch-widget-surface:#1f1f1f;--hatch-widget-surface-muted:#050505;--hatch-widget-text:#f5f5f5;--hatch-widget-muted:rgba(242,247,255,.6);--hatch-widget-accent:#0074e8;--hatch-widget-on-accent:#fff}
    .spec{display:grid;grid-template-columns:360px 380px 380px;gap:64px}
    h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#7a7a7a;margin:0 0 16px;font-weight:600}
    .red{color:#ff4d6d;font-size:11px;font-variant-numeric:tabular-nums}
    .screen{position:relative;margin:18px 0 0 18px;width:300px}
    .guide{position:absolute;top:0;bottom:0;border-left:1px dashed #ff4d6d;opacity:.8}
    .dim{position:absolute;display:flex;align-items:center;justify-content:center}
    .dim.h{left:0;right:0;top:-18px;border-bottom:1px solid #ff4d6d;height:10px}
    .dim.v{top:0;bottom:0;left:-18px;border-right:1px solid #ff4d6d;width:10px}
    .dim span{background:#1e1e1e;padding:0 4px}
    .dim.h span{transform:translateY(-6px)} .dim.v span{transform:rotate(-90deg) translateY(-8px)}
    .sw{display:grid;grid-template-columns:36px 1fr;grid-template-rows:auto auto auto;column-gap:12px;margin-bottom:14px}
    .sw i{grid-row:1/4;width:36px;height:36px;border-radius:8px;box-shadow:inset 0 0 0 1px #3a3a3a}
    .sw b{font-weight:600;font-size:14px}.sw span{color:#8a8a8a;font-size:12px;font-family:ui-monospace,Menlo,monospace}
    .type>div{display:flex;align-items:baseline;justify-content:space-between;border-bottom:1px solid #2e2e2e;padding:10px 0}
    .type .red{flex:none;margin-left:12px}
    .target{position:relative;margin-top:8px}
    .target .dim.v{left:-18px}
    .marks{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 8px;margin-top:4px}
    .marks div{display:flex;align-items:center;gap:8px;color:#cfcfcf}
    .marks .ck-mark{width:22px;height:22px}
  </style><div class="board"><header><div class="kit">Charm Kit</div><h1>Spec</h1><p>The screen, the tokens and the marks. Every value comes from kit/kit.css.</p></header>
  <div class="spec">
    <section><h2>Screen</h2>
      <div class="screen"><div class="device charm"></div>
        <div class="guide" style="left:14px"></div><div class="guide" style="left:286px"></div>
        <div class="dim h"><span class="red">300</span></div><div class="dim v"><span class="red">300</span></div>
      </div>
      <p class="note" style="height:auto;max-width:330px">A rounded square with squircle corners, about 300 CSS px. Keep content 14 px in from each side, under the dashed lines. The height follows the content: aim for one screen.</p>
      <h2 style="margin-top:28px">Touch</h2>
      <div class="ck" style="padding:0"><div class="target"><button class="ck-btn ck-wide">Check out</button><div class="dim v"><span class="red">44</span></div></div></div>
      <p class="note" style="height:auto">Every target is at least 44 px tall. One main action per screen, at the bottom.</p>
    </section>
    <section class="ck" style="padding:0;gap:0"><h2>Color</h2>
      ${sw('--ck-text', 'Text', '#f5f5f5')}${sw('--ck-muted', 'Muted', 'white 60%')}${sw('--ck-surface', 'Surface', '#1f1f1f')}${sw('--ck-tile', 'Tile', '#050505')}${sw('--ck-line', 'Line', 'text 15%')}${sw('--ck-accent', 'Accent', '#0074e8')}
      <p class="note" style="height:auto">Each reads Muse's theme first and falls back to the dark values measured in Muse. Amber and red are for held and failed marks only.</p>
    </section>
    <section class="ck" style="padding:0;gap:0"><h2>Type</h2>
      <div class="type">
        <div><span class="ck-amount">&#36;99.00</span><span class="red">ck-amount 30 / 700</span></div>
        <div><span class="ck-title">Ceramic pour-over cone</span><span class="red">ck-title 18 / 600</span></div>
        <div><span>Example Store</span><span class="red">body 15</span></div>
        <div><span class="ck-cue">and 2 more</span><span class="red">ck-cue 13</span></div>
      </div>
      <p class="note" style="height:auto">The chat's own font, in these four sizes and nothing else.</p>
      <h2 style="margin-top:20px">Marks</h2>
      <div class="marks" id="marks"></div>
      <p class="note" style="height:auto">Each status reads by its shape alone. Color repeats it.</p>
    </section>
  </div></div>
  <script>` + kitJs + `document.getElementById('marks').innerHTML=${JSON.stringify(marks)}.map(function(m){return '<div>'+ck.mark(m)+m+'</div>';}).join('');</script>`;
}

export function gallery(outDir) {
  mkdirSync(outDir, { recursive: true });
  const tmp = mkdtempSync(join(tmpdir(), 'charm-kit-gallery-'));
  const made = [];
  for (const b of BOARDS) {
    const page = join(tmp, b.name + '.html');
    writeFileSync(page, boardHtml(b));
    const [w, h] = boardSize(b);
    made.push(capture(page, join(outDir, b.name + '.png'), w, h));
  }
  const spec = join(tmp, 'spec.html');
  writeFileSync(spec, specHtml());
  made.push(capture(spec, join(outDir, 'spec.png'), PAD * 2 + 360 + 380 + 380 + 128, 940));
  return made;
}
