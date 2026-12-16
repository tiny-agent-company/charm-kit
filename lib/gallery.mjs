// Render the gallery: boards of real widgets, laid out like a design file, exported as PNGs.
// Every frame is a built example running in Muse's theme, so the pictures can't drift from the code.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from './build.mjs';
import { widgetDoc, FRAME_CSS, NOTCH } from './theme.mjs';
import { capture, staticPage, readPage } from './preview.mjs';
import { spawnSync } from 'node:child_process';

const EXAMPLES = new URL('../examples/', import.meta.url);
const KIT_CSS = new URL('../kit/kit.css', import.meta.url);
const built = {};
const widget = (file, extra) => extra ? build(readFileSync(new URL(file, EXAMPLES), 'utf8')).html.replace('</style>', extra + '</style>') : (built[file] = built[file] || build(readFileSync(new URL(file, EXAMPLES), 'utf8')).html);

const CELL = { charm: [233, 233], phone: [360, 420] };
const GAP = 56, PAD = 64, HEAD = 160, LABEL = 76, NOTE = 110, BARE_PAD = 40, BARE_LABEL = 44;

const kind = (show, note) => ({ file: 'components.html', seed: { show, bare: true }, label: show, note });
const shop = (label, seed, note) => ({ file: 'shop.html', seed: Object.assign({ listId: 'g-' + label }, seed), label, note });

const AT = '2026-12-07T18:10:32Z';
const glance = (field, motion, eyebrow, big, cue, trend) => ({ file: 'glance.html', seed: { field, motion, eyebrow, big, cue, trend: trend || [] }, label: 'ck-' + field + (motion ? ' ck-' + motion : ''), note: '' });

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
      kind('approve', 'ck-amount, ck-rows, one ck-btn. A yes for one exact total.'),
      kind('done', 'ck-done. What happened, and nothing else.')
    ]
  },
  {
    name: 'examples', title: 'What you can build', sub: 'Anything an agent or tool wants on the Charm. Time comes from the device, so these run with no network.', cols: 3,
    frames: [
      { file: 'clock.html', seed: { at: AT, city: 'Lisbon', tz: 'Europe/Lisbon' }, label: 'world clock', note: 'ck.tick moves the hands each second. Night field, drifting.' },
      { file: 'timer.html', seed: { at: AT, mode: 'running', endsAt: Date.parse(AT) + 18 * 60000 }, label: 'focus timer', note: 'One wide button starts, pauses and resumes it. The end time is saved, so a new turn keeps counting.' },
      { file: 'breathe.html', seed: { at: AT, on: true, phase: 0 }, label: 'breathe', note: 'The orb swells with CSS; the words follow the clock.' },
      { file: 'agent.html', seed: { listId: 'g-agent' }, label: 'agent asks', note: 'Steps by status mark, then a question. The tap is saved for the agent.' },
      Object.assign(glance('moss', '', 'Steps today', '8,412', 'Up on last week', [5200, 6100, 5800, 7400, 6900, 8412]), { label: 'glance', note: 'One label, one big value, one line, an optional trend.' }),
      shop('cart', { step: 'checkout', added: ['cone', 'towel'] }, 'A shopping flow: a cart and one button. A long cart says "and N more".')
    ]
  },
  {
    name: 'fields', title: 'Looks', sub: 'Ink: true black, pieces edged in ink, one orange signal. Or a color behind the whole widget, where text, rows and buttons turn to glass. Drift and breathe add slow motion.', cols: 4,
    frames: [
      glance('ink', '', 'Here now', '14°', 'Partly cloudy, feels like 12°'),
      glance('sea', 'drift', 'Outside now', '18°', 'Clear, light wind from the west'),
      glance('moss', '', 'Steps today', '8,412', 'Up on last week', [5200, 6100, 5800, 7400, 6900, 8412]),
      glance('ember', 'breathe', 'Focus', '25:00', 'One block, then a break'),
      glance('night', 'drift', 'Slept', '7 h 40', 'In bed by 11:05 pm'),
      glance('dusk', 'drift', 'Next', '9:30', 'Standup, in 20 minutes'),
      glance('sun', '', 'Ready', '4:00', 'Tea')
    ]
  },
  {
    name: 'weather', title: 'Weather faces', sub: 'Six designs that read one shape, ck.weather. Muse picks one by the ask, and each hides what its source did not give.', cols: 3,
    frames: [
      { file: 'weather-now.html', seed: {"place": "San Francisco", "asOf": "5:54 pm", "now": {"temp": 52, "feels": 50, "sky": "Partly cloudy", "wind": {"speed": 3, "from": "NNE"}}, "days": [{"day": "Today", "hi": 58, "lo": 44}]}, label: 'now', note: 'The default. A tap turns the line to the day\'s high and low.' },
      { file: 'weather-rain.html', seed: {"asOf": "1:05 pm", "hours": [{"at": "1 pm", "rain": 10}, {"at": "2 pm", "rain": 15}, {"at": "3 pm", "rain": 30}, {"at": "4 pm", "rain": 60}, {"at": "5 pm", "rain": 80}, {"at": "6 pm", "rain": 55}, {"at": "7 pm", "rain": 30}, {"at": "8 pm", "rain": 15}, {"at": "9 pm", "rain": 10}, {"at": "10 pm", "rain": 5}]}, label: 'rain soon', note: 'A bar for each hour\'s chance. A tap reads "Dry by".' },
      { file: 'weather-week.html', seed: {"asOf": "9:12 am", "days": [{"day": "Today", "lo": 6, "hi": 15, "sky": "Clear"}, {"day": "Wed", "lo": 8, "hi": 16, "sky": "Partly cloudy", "rain": 10}, {"day": "Thu", "lo": 9, "hi": 12, "sky": "Rain", "rain": 80}, {"day": "Fri", "lo": 7, "hi": 11, "sky": "Cloudy", "rain": 30}, {"day": "Sat", "lo": 4, "hi": 13, "sky": "Clear"}], "picked": 2}, label: 'the week', note: 'The days Muse has, on one scale. A tap names a day.' },
      { file: 'weather-answer.html', seed: {"ask": "Do I need an umbrella?", "answer": "Yes.", "why": "Rain from 4 pm, heaviest at 5.", "asOf": "1:05 pm", "now": {"temp": 54, "sky": "Cloudy"}, "hours": [{"at": "4 pm", "rain": 60}, {"at": "5 pm", "rain": 80}, {"at": "6 pm", "rain": 40}]}, label: 'the answer', note: 'One word, why, and a tap for the hours.' },
      { file: 'weather-wind.html', seed: {"asOf": "5:54 pm", "now": {"temp": 52, "wind": {"speed": 3, "from": "NNE"}}, "hard": true}, label: 'wind', note: 'Speed and where it blows. Gusts only with a source that has them.' },
      { file: 'weather-sky.html', seed: {"at": "2026-12-08T17:20:00", "asOf": "5:20 pm", "now": {"temp": 54, "sky": "Partly cloudy"}, "sun": {"rise": "7:13 am", "set": "4:50 pm"}, "hours": [{"at": "6 pm", "temp": 53, "rain": 1}, {"at": "7 pm", "temp": 52, "rain": 2}, {"at": "8 pm", "temp": 51, "rain": 2}]}, label: 'sky', note: 'The sky with its weather. Turn round the face to look ahead; a tap switches F and C.' }
    ]
  },
  {
    name: 'clocks', title: 'Clock faces', sub: 'Four designs that read the time through ck.clockTime. The day runs midnight to midnight.', cols: 4,
    frames: [
      { file: 'clock-digits.html', seed: {"at": "2026-12-08T18:42:07Z", "city": "Tokyo", "tz": "Asia/Tokyo"}, label: 'digits', note: 'The default. A tap swaps which line is solid.' },
      { file: 'clock-blocks.html', seed: {"at": "2026-12-08T18:42:07"}, label: 'the day left', note: 'Gone, now and to come. A tap names an hour.' },
      { file: 'clock-ring.html', seed: {"at": "2026-12-08T18:42:07"}, label: 'the edge is the day', note: 'Turn round the face to move along the day.' },
      { file: 'clock-dial.html', seed: {"at": "2026-12-08T18:42:07"}, label: 'dial', note: 'Marks on the screen\'s outline. Hold for the date.' }
    ]
  },
  {
    name: 'flow', title: 'A flow across turns', sub: 'Each step is a new widget Muse seeds with the last one\'s state.', cols: 4, arrows: true,
    frames: [
      shop('browse', {}, 'Moves every 5 s until touched. Add toggles.'),
      shop('added', { i: 1, added: ['cone', 'towel'] }, 'Added shows a check. Cart appears.'),
      shop('check out', { step: 'checkout', added: ['cone', 'towel', 'kettle'] }, 'The rows that fit, then "and 1 more".'),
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
      Object.assign(shop('Charm', { step: 'checkout', added: ['cone', 'towel'] }, '233 px, squircle.'), {}),
      Object.assign(shop('phone', { step: 'checkout', added: ['cone', 'towel'] }, 'About 350 px wide in the chat.'), { device: 'phone' }),
      Object.assign({ file: 'hello.html', seed: { added: true }, label: 'Charm ', note: '' }, {}),
      Object.assign({ file: 'hello.html', seed: { added: true }, label: 'phone ', note: '' }, { device: 'phone' })
    ]
  }
];

const CSS = FRAME_CSS + `
  :root{color-scheme:dark}
  html,body{background:transparent}
  body{margin:0;color:#8c8c8c;font:14px/1.4 Inter,-apple-system,system-ui,sans-serif}
  .board{padding:${PAD}px}
  header{height:${HEAD}px}
  h1{margin:0;font-size:36px;font-weight:600;letter-spacing:-.01em;color:#8c8c8c}
  header p{margin:8px 0 0;color:#8c8c8c;font-size:20px}
  .kit{color:#7a7a7a;font-size:12px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:10px}
  .grid{display:grid;gap:${GAP}px;align-items:start}
  .cell{position:relative}
  .label{height:${LABEL}px;color:#8c8c8c;font-size:14px;display:flex;flex-direction:column;justify-content:flex-end;gap:2px;padding-bottom:18px;box-sizing:border-box;white-space:nowrap}
  .label b{color:#b0b0b0;font-weight:600;font-size:17px}
  .note{height:${NOTE}px;color:#9a9a9a;font-size:17px;line-height:1.35;padding-top:24px;box-sizing:border-box;max-width:250px}
  .device.phone{height:420px}
  .chat{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:safe center;padding:32px 0 14px}
  .device.phone .chat{justify-content:flex-start;padding-top:12px}
  iframe{display:block;flex:none;width:100%;border:0;background:transparent;height:40px}
  .chat.scroll{justify-content:flex-start}
  /* On the Charm a widget gets a 225 px box 4 px in from each edge and scrolls inside it, as measured with examples/probe.html. */
  .device.charm .chat{padding:4px;justify-content:flex-start}
  .device.charm iframe{height:225px!important}
  .tap{position:absolute;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:rgba(255,255,255,.42);box-shadow:0 0 0 1.5px rgba(255,255,255,.6),0 2px 10px rgba(0,0,0,.35);z-index:4;pointer-events:none}
  /* A bare board is the widgets alone, each with one centred word under it: the README's picture. */
  .bare .board{padding:${BARE_PAD}px}
  .bare .label{height:auto;order:2;justify-content:center;align-items:center;padding:18px 0 0}
  .bare .label b{font-size:18px;font-weight:500;color:#a0a0a0}
  .bare .cell{display:flex;flex-direction:column}
  .arrow{position:absolute;right:-${GAP - 10}px;top:${LABEL + 140}px;color:#5a5a5a;font-size:22px}
`;

function frameHtml(f, i, arrow, bare) {
  const device = f.device || 'charm';
  const html = (f.head || '') + widget(f.file, f.css);
  const doc = widgetDoc(html, f.seed, null, device).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const touch = f.touch ? ' data-touch="' + JSON.stringify(f.touch).replace(/"/g, '&quot;') + '"' : '';
  const path = bare || f.file === 'components.html' ? '' : 'examples/' + f.file;
  return '<div class="cell"' + touch + '><div class="label"><b>' + f.label.trim() + '</b>' + path + '</div>' +
    '<div class="device ' + device + '">' + NOTCH + '<div class="chat' + (f.touch && f.touch.scroll != null ? ' scroll' : '') + '"><iframe srcdoc="' + doc + '"></iframe></div></div>' +
    (bare ? '' : '<div class="note">' + (f.note || '') + '</div>') + (arrow ? '<span class="arrow">&rarr;</span>' : '') + '</div>';
}

function boardHtml(b) {
  const cols = b.frames.map((f) => (f.device === 'phone' ? CELL.phone[0] : CELL.charm[0]) + 'px');
  const colTemplate = Array.from({ length: b.cols }, (_, c) => cols[c] || '233px').join(' ');
  const head = b.bare ? '' : '<header><div class="kit">Charm Kit</div><h1>' + b.title + '</h1><p>' + b.sub + '</p></header>';
  return '<!doctype html><meta charset="utf-8"><style>' + CSS + '</style><div class="' + (b.bare ? 'bare' : '') + '"><div class="board">' + head +
    '<div class="grid" style="grid-template-columns:' + colTemplate + '">' +
    b.frames.map((f, i) => frameHtml(f, i, b.arrows && i < b.frames.length - 1, b.bare)).join('') + '</div></div></div>' +
    '<script>document.querySelectorAll("iframe").forEach(function(f){f.onload=function(){var fit=function(){f.style.height=f.contentDocument.documentElement.scrollHeight+"px";};fit();new ResizeObserver(fit).observe(f.contentDocument.body);};});</script>';
}

function boardSize(b) {
  const widths = Array.from({ length: b.cols }, (_, c) => (b.frames[c] && b.frames[c].device === 'phone' ? CELL.phone[0] : CELL.charm[0]));
  const rows = Math.ceil(b.frames.length / b.cols);
  const pad = b.bare ? BARE_PAD : PAD;
  const rowH = Math.max(...b.frames.map((f) => CELL[f.device || 'charm'][1])) + (b.bare ? BARE_LABEL : LABEL + NOTE);
  return [pad * 2 + widths.reduce((a, w) => a + w, 0) + GAP * (b.cols - 1), pad * 2 + (b.bare ? 0 : HEAD) + rows * rowH + GAP * (rows - 1)];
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
    .screen{position:relative;margin:18px 0 0 18px;width:233px}
    .guide{position:absolute;top:0;bottom:0;border-left:1px dashed #ff4d6d;opacity:.8}
    .hguide{position:absolute;left:0;right:0;border-top:1px dashed #ff4d6d;opacity:.8}
    .dim{position:absolute;display:flex;align-items:center;justify-content:center}
    .dim.h{left:0;right:0;top:-18px;border-bottom:1px solid #ff4d6d;height:10px}
    .dim.v{top:0;bottom:0;left:-18px;border-right:1px solid #ff4d6d;width:10px}
    .dim span{padding:0 4px}
    .dim.h span{transform:translateY(-6px)} .dim.v span{transform:rotate(-90deg) translateY(-8px)}
    .sw{display:grid;grid-template-columns:36px 1fr;grid-template-rows:auto auto auto;column-gap:12px;margin-bottom:14px}
    .sw i{grid-row:1/4;width:36px;height:36px;border-radius:8px;box-shadow:inset 0 0 0 1px #3a3a3a}
    .sw b{font-weight:600;font-size:14px}.sw span{color:#8a8a8a;font-size:12px;font-family:ui-monospace,Menlo,monospace}
    .type>div{display:flex;align-items:baseline;justify-content:space-between;border-bottom:1px solid #2e2e2e;padding:10px 0}
    .type .red{flex:none;margin-left:12px}
    .target{position:relative;margin-top:8px}
    .target .dim.v{left:-18px}
    .marks{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 8px;margin-top:4px}
    .marks div{display:flex;align-items:center;gap:8px;color:#8c8c8c}
    .type,.type *{color:#8c8c8c}.type .red{color:#ff4d6d}
    .sw b{color:#8c8c8c}
    .marks .ck-mark.ready,.marks .ck-mark.running{color:#8c8c8c}
    .marks .ck-mark{width:22px;height:22px}
  </style><div class="board"><header><div class="kit">Charm Kit</div><h1>Spec</h1><p>The screen, the tokens and the marks. Every value comes from kit/kit.css.</p></header>
  <div class="spec">
    <section><h2>Screen</h2>
      <div class="screen"><div class="device charm">${NOTCH}</div>
        <div class="guide" style="left:19px"></div><div class="guide" style="left:214px"></div><div class="hguide" style="top:22px"></div><div class="hguide" style="top:214px"></div>
        <div class="dim h"><span class="red">233</span></div><div class="dim v"><span class="red">233</span></div>
      </div>
      <p class="note" style="height:auto;max-width:330px">233 by 233 CSS px at a pixel ratio of 2, read on the device with examples/probe.html. A widget gets 225 by 225 of it. The camera notch cuts 21 px into the top centre and the corners curve in about 19 px, so the kit keeps content 22 px from the top and 19 px from the sides and bottom. A field fills the whole screen.</p>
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


// The motion board as a GIF, drawn at twice its size so its words stay sharp on a high-density screen: each frame pauses the field animations at a later point, so the loop is exact.
// Drift turns once and breathe swells once per loop, faster than on the Charm. Needs ffmpeg; skipped without it.
const MOTION = {
  name: 'motion', bare: true, cols: 3,
  frames: [
    { file: 'timer.html', seed: { at: AT, mode: 'running', endsAt: Date.parse(AT) + 18 * 60000 }, label: 'Timer' },
    { file: 'weather-sky.html', seed: {"at": "2026-12-17T21:00:00", "asOf": "9:00 pm", "now": {"temp": 48, "sky": "Clear"}, "sun": {"rise": "7:20 am", "set": "4:53 pm"}, "hours": [{"at": "10 pm", "temp": 47, "rain": 1, "sky": "Clear"}, {"at": "11 pm", "temp": 46, "rain": 1, "sky": "Clear"}, {"at": "12 am", "temp": 46, "rain": 2, "sky": "Clear"}]}, label: 'Weather' },
    { file: 'deck.html', seed: {}, label: 'Network' }
  ]
};

function motionGif(outDir, tmp, count = 36) {
  if (spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status !== 0) return null;
  const [w, h] = boardSize(MOTION);
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const css = '.ck::after{animation-play-state:paused!important}.ck-drift::after{animation-delay:-' + (t * 28).toFixed(2) + 's!important}.ck-breathe::after{animation-delay:-' + (t * 8).toFixed(2) + 's!important}';
    const b = Object.assign({}, MOTION, { frames: MOTION.frames.map((f) => Object.assign({}, f, { css })) });
    const page = join(tmp, 'motion-' + i + '.html');
    writeFileSync(page, boardHtml(b));
    capture(page, join(tmp, 'motion-' + String(i).padStart(3, '0') + '.png'), w, h, 2, true);
  }
  const out = join(outDir, 'charm.gif');
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '9', '-i', join(tmp, 'motion-%03d.png'),
    '-vf', 'split[a][b];[a]palettegen=max_colors=256:reserve_transparent=1[p];[b][p]paletteuse=dither=none:alpha_threshold=128', '-loop', '0', out], { stdio: 'ignore' });
  return out;
}

// The touch board as a GIF: a finger scrolls a cart longer than the screen, swipes a carousel and taps,
// drawn as Android's "Show taps" dot. Each frame seeds the widget's state, moves its content and places the dot;
// the dot finds its target by selector, so it lands where the button really is.
const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const out = (x) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3));
const span = (t, a, b) => (t - a) / (b - a);
const press = (sel) => sel + '{filter:brightness(1.3);transform:scale(.96)}';

function cartAt(t) {
  const seed = { listId: 'g-touch-cart', step: 'checkout', added: ['cone', 'towel', 'mug', 'kettle'] };
  if (t >= 0.6) return { seed: Object.assign({}, seed, { step: 'done' }), touch: {} };
  const touch = t >= 0.45 ? { tap: { sel: '#buy' } } : {};
  return { seed, touch, css: t >= 0.45 ? press('#buy') : '' };
}

function browseAt(t) {
  const seed = { listId: 'g-touch-browse', added: ['cone'], i: 0 };
  if (t < 0.42) {
    const pull = ease(span(t, 0.1, 0.3)) * 110, snap = out(span(t, 0.3, 0.42)) * (272 - 110);
    const touch = t >= 0.08 && t < 0.31 ? { tap: { x: 210 - pull, y: 120 } } : {};
    return { seed, touch, css: '.ck-track>*{transform:translateX(-' + (pull + snap).toFixed(1) + 'px)}' };
  }
  const added = t >= 0.8 ? ['cone', 'towel'] : ['cone'];
  const touch = {};
  if (t >= 0.74 && t < 0.8) touch.tap = { sel: '#add' };
  return { seed: Object.assign({}, seed, { i: 1, added }), touch, css: touch.tap && touch.tap.sel ? press('#add') : '' };
}

function agentAt(t) {
  const seed = { listId: 'g-touch-agent' };
  const drift = '.ck::after{animation-play-state:paused!important}.ck-drift::after{animation-delay:-' + (t * 28).toFixed(2) + 's!important}';
  if (t >= 0.42) return { seed: Object.assign({}, seed, { answer: '8 am', steps: [{ t: 'Read the forecast', s: 'done' }, { t: 'Find a short trail', s: 'done' }, { t: 'Pick a start time', s: 'done' }] }), touch: {}, css: drift };
  const tap = t >= 0.34;
  return { seed, touch: tap ? { tap: { sel: '[data-c="8 am"]' } } : {}, css: drift + (tap ? press('[data-c="8 am"]') : '') };
}

const TOUCH = {
  name: 'touch', title: 'Touch', sub: 'A cart longer than the screen says the rest in one line. The dot is a finger, as in Android\'s Show taps.', cols: 3,
  cells: [
    { file: 'shop.html', label: 'and 3 more, then buy', at: cartAt },
    { file: 'shop.html', label: 'swipe, then add', at: browseAt },
    { file: 'agent.html', label: 'answer the agent', at: agentAt }
  ]
};

const TOUCH_JS = `<script>setTimeout(function(){document.querySelectorAll('.cell[data-touch]').forEach(function(c){
  var t=JSON.parse(c.dataset.touch),dev=c.querySelector('.device'),f=c.querySelector('iframe'),dy=0;
  if(t.scroll!=null&&dev.classList.contains('charm')){var d=f.contentDocument,c=d.querySelector('.ck'),de=c&&c.scrollHeight>c.clientHeight+1?c:d.scrollingElement;dy=t.scroll*Math.max(0,de.scrollHeight-de.clientHeight);de.scrollTop=dy;}
  else if(t.scroll!=null){var max=Math.max(0,f.offsetTop+f.offsetHeight+36-dev.clientHeight);dy=t.scroll*max;f.style.transform='translateY(-'+dy+'px)';}
  if(!t.tap)return;var x=t.tap.x,y=t.tap.y;
  if(t.tap.follow)y-=dy;
  if(t.tap.sel){var el=f.contentDocument.querySelector(t.tap.sel);if(!el)return;var r=el.getBoundingClientRect(),fr=f.getBoundingClientRect(),d=dev.getBoundingClientRect();x=fr.left-d.left+r.left+r.width/2;y=fr.top-d.top+r.top+r.height/2;}
  var dot=document.createElement('i');dot.className='tap';dot.style.left=x+'px';dot.style.top=y+'px';dev.appendChild(dot);});},1800);</script>`;

function touchGif(outDir, tmp, count = 54) {
  if (spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status !== 0) return null;
  const shape = { cols: TOUCH.cols, frames: TOUCH.cells.map((c) => ({ file: c.file })) };
  const [w, h] = boardSize(shape);
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const frames = TOUCH.cells.map((c) => { const s = c.at(t); return { file: c.file, label: c.label, note: '', seed: s.seed, css: s.css || ' ', touch: s.touch }; });
    const page = join(tmp, 'touch-' + i + '.html');
    writeFileSync(page, boardHtml(Object.assign({}, TOUCH, { frames })) + TOUCH_JS);
    capture(page, join(tmp, 'touch-' + String(i).padStart(3, '0') + '.png'), w, h, 2, true);
  }
  const gif = join(outDir, 'touch.gif');
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '9', '-i', join(tmp, 'touch-%03d.png'),
    '-vf', 'split[a][b];[a]palettegen=max_colors=256:reserve_transparent=1[p];[b][p]paletteuse=dither=none:alpha_threshold=128', '-loop', '0', gif], { stdio: 'ignore' });
  return gif;
}


// The faces in motion, one animated WebP each, for the README. Each face runs live on a Charm, recorded on a clock
// Chrome holds (lib/record.mjs), so its hands ease, its sky drifts and a tap plays as it does on the device. A face's
// clock starts at a set moment and runs at a set speed; a finger taps or turns the face where the plan says.
const SKY = JSON.parse(readFileSync(new URL('weather-sky.states.json', EXAMPLES), 'utf8'))['a-full-day'];
const RAIN = JSON.parse(readFileSync(new URL('weather-rain.states.json', EXAMPLES), 'utf8'))['rain-at'];
const ANSWER = JSON.parse(readFileSync(new URL('weather-answer.states.json', EXAMPLES), 'utf8')).yes;

/* The widget's clock: Date starts at `start` and runs `speed` times as fast; a fast clock repaints every frame. */
const clockHead = (start, speed) => '<script>(function(){var R=Date,b=R.now(),T0=Date.parse(' + JSON.stringify(start) + '),K=' + speed + ';' +
  'function N(){return T0+(R.now()-b)*K}function D(){if(!(this instanceof D)){return new R(N()).toString()}' +
  'var a=[].slice.call(arguments);return a.length?new(Function.prototype.bind.apply(R,[null].concat(a))):new R(N())}' +
  'D.prototype=R.prototype;D.now=N;D.UTC=R.UTC;D.parse=R.parse;window.Date=D;' +
  (speed > 1 ? 'setInterval(function(){document.dispatchEvent(new Event("visibilitychange"))},33);' : '') + '})();</script>';

/* A finger on the face, drawn as Android's "Show taps" dot. Steps are [ms, action]: tap, or turn from one angle to another. */
const FINGER = `<script>(function(){
  var dev=document.querySelector('.device'),f=document.querySelector('iframe'),dot=document.createElement('i');
  dot.className='tap';dot.style.display='none';dev.appendChild(dot);
  function app(){var d=f.contentDocument;return d.getElementById('app')||d.querySelector('.ck');}
  function spot(x,y){var fr=f.getBoundingClientRect(),d=dev.getBoundingClientRect();dot.style.left=(fr.left-d.left+x)+'px';dot.style.top=(fr.top-d.top+y)+'px';dot.style.display='block';}
  function fire(t,x,y){var W=f.contentWindow;app().dispatchEvent(new W.PointerEvent(t,{bubbles:true,pointerId:1,isPrimary:true,clientX:x,clientY:y}));}
  function round(a){var r=app().getBoundingClientRect(),k=a*Math.PI/180;return[r.left+r.width/2+78*Math.sin(k),r.top+r.height/2-78*Math.cos(k)];}
  function tap(){var r=app().getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2+10;spot(x,y);fire('pointerdown',x,y);
    setTimeout(function(){fire('pointerup',x,y);app().dispatchEvent(new f.contentWindow.MouseEvent('click',{bubbles:true,clientX:x,clientY:y}));},120);
    setTimeout(function(){dot.style.display='none';},320);}
  function turn(a0,a1,ms){var p=round(a0);spot(p[0],p[1]);fire('pointerdown',p[0],p[1]);var t0=performance.now();
    var id=setInterval(function(){var k=Math.min(1,(performance.now()-t0)/ms),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,q=round(a0+(a1-a0)*e);spot(q[0],q[1]);fire('pointermove',q[0],q[1]);
      if(k>=1){clearInterval(id);fire('pointerup',q[0],q[1]);setTimeout(function(){dot.style.display='none';},80);}},16);}
  (window.PLAN||[]).forEach(function(s){setTimeout(function(){s[1]==='tap'?tap():turn(s[2],s[3],s[4]);},s[0]);});
})();</script>`;

export const FACES = [
  // A whole minute on the dial, its second ticking round, then the minute hand steps on, and again.
  { name: 'dial', file: 'clock-dial.html', label: 'Dial', seed: { tz: 'UTC' }, start: '2026-12-08T10:08:59.5Z', speed: 1, seconds: 61 },
  // Two hours of the day in blocks: the hour now drains, then the next one takes the orange.
  { name: 'blocks', file: 'clock-blocks.html', label: 'The day left', seed: { tz: 'UTC' }, start: '2026-12-08T17:40:00Z', speed: 900, seconds: 8 },
  // The line runs round the screen's edge from midnight to midnight.
  { name: 'ring', file: 'clock-ring.html', label: 'The edge is the day', seed: { tz: 'UTC' }, start: '2026-12-08T00:00:00Z', speed: 10800, seconds: 8 },
  // A finger turns the sky through every hour of the forecast, the second turn inside the first; let go and it runs back to
  // now. Recorded live: its second turn holds the paused clock's screenshots.
  { name: 'sky', file: 'weather-sky.html', label: 'Sky', seed: Object.assign({}, SKY, { at: '2026-12-08T19:34:00' }), seconds: 15, live: true,
    plan: [[1200, 'turn', 0, 560, 8000]] },
  // The answer, then a tap shows the hours it rests on, and a tap closes them.
  { name: 'answer', file: 'weather-answer.html', label: 'The answer', seed: ANSWER, seconds: 7.5, plan: [[1800, 'tap'], [5200, 'tap']] },
  // Rain soon, then a tap turns "Rain at" to "Dry by", and a tap turns it back. Each tap is its own recording, joined:
  // headless Chrome holds a screenshot for good after a second tap on this face.
  { name: 'rain', file: 'weather-rain.html', label: 'Rain soon', parts: [
    { seed: RAIN, seconds: 3.4, plan: [[1800, 'tap']] },
    { seed: Object.assign({}, RAIN, { alt: true }), seconds: 3.4, plan: [[1800, 'tap']] }] }
];

// The README's other recordings, made the same way. The dial lab: a turn of the dial, a tap into Tune, the wheel rolled to
// "Let go" and set to back, back to Try, and a turn that now glides home when let go.
export const MOTIONS = FACES.concat([
  { name: 'dial-lab', file: 'dial-lab.html', label: 'Dial lab', seconds: 17, plan: [[1200, 'turn', 0, 200, 1800], [3800, 'tap'],
    [4800, 'turn', 0, 60, 900], [6300, 'tap'], [7100, 'turn', 0, 60, 900], [8600, 'tap'], [9400, 'turn', 60, -60, 1200], [11200, 'tap'],
    [12200, 'turn', 0, 220, 1800]] }
]);

async function recordPart(face, part) {
  const { record } = await import('./record.mjs');
  const tmp = mkdtempSync(join(tmpdir(), 'charm-kit-face-'));
  /* A recorded tap buzzes nothing: headless Chrome's vibrate stalls its virtual clock. Lines drawn in SVG, such as a dial's, fade
     in no time: past half a turn, a fade of such a line holds headless Chrome's screenshots for good. */
  const head = (face.start ? clockHead(face.start, face.speed) : '') +
    (part.plan ? '<script>navigator.vibrate=function(){return true}</script><style>svg *{transition:none!important}</style>' : '');
  const frame = { file: face.file, label: face.label, seed: part.seed, head };
  const page = join(tmp, 'face.html');
  /* The page runs half a second to load and then settles before the first frame, so the finger's times count from that frame. */
  const settle = face.start ? 600 : 1500, plan = (part.plan || []).map((st) => [st[0] + 500 + settle].concat(st.slice(1)));
  writeFileSync(page, boardHtml({ bare: true, cols: 1, frames: [frame] }) + (plan.length ? '<script>window.PLAN=' + JSON.stringify(plan) + '</script>' + FINGER : ''));
  const [w, h] = boardSize({ bare: true, cols: 1, frames: [frame] });
  /* Headless Chrome now and then holds a screenshot for good; a fresh Chrome records the part again. */
  let dir = null;
  for (let left = 3; !dir; left--) {
    try { dir = await record(page, { width: w, height: h, scale: 2, fps: 30, seconds: part.seconds, settle, live: !!face.live }); } catch (e) { if (left <= 1) throw e; }
  }
  /* Each frame with its length in ms: a live recording's own, else a frame of the paused clock's 30 a second. */
  const times = existsSync(join(dir, 'times.json')) ? JSON.parse(readFileSync(join(dir, 'times.json'), 'utf8')) : null;
  return readdirSync(dir).filter((f) => f.endsWith('.png')).sort().map((f, i) => [join(dir, f), times ? times[i] : 33]);
}

export async function faceMotions(outDir, only) {
  if (spawnSync('img2webp', ['-version'], { stdio: 'ignore' }).status !== 0) throw new Error('The faces in motion need img2webp (brew install webp).');
  mkdirSync(outDir, { recursive: true });
  const made = [];
  for (const face of (only ? MOTIONS : FACES).filter((f) => !only || f.name === only)) {
    const frames = [];
    for (const part of face.parts || [face]) frames.push(...(await recordPart(face, part)));
    const out = join(outDir, 'face-' + face.name + '.webp');
    const r = spawnSync('img2webp', ['-loop', '0', '-min_size', '-lossy', '-q', '82', '-m', '4', ...frames.flatMap(([f, d]) => ['-d', String(d), f]), '-o', out], { stdio: 'ignore' });
    if (r.status !== 0) throw new Error('img2webp could not write ' + out);
    made.push(out);
  }
  return made;
}

// One Charm, drawn twice its size with large labels, so the screen's numbers read in a README at any width.
function screenHtml() {
  return '<!doctype html><meta charset="utf-8"><style>' + CSS + `
    body{margin:0;background:#000}
    .wrap{display:flex;gap:64px;align-items:center;padding:56px 56px 56px 64px}
    .big{zoom:2;position:relative;flex:none}
    .box{position:absolute;inset:4px;border:1px solid #4c9bff;border-radius:25%}
    .safe{position:absolute;left:23px;right:23px;top:26px;bottom:23px;border:1px dashed #ff4d6d}
    .key{display:flex;flex-direction:column;gap:26px;color:#d8d8d8;font-size:22px;line-height:1.35;max-width:430px}
    .key b{display:block;color:#fff;font-size:26px;font-weight:600;margin-bottom:2px}
    .key i{display:inline-block;width:30px;height:0;vertical-align:middle;margin-right:12px}
  </style><div class="wrap"><div class="big"><div class="device charm">${NOTCH}<div class="box"></div><div class="safe"></div></div></div>
  <div class="key">
    <div><b>233 × 233 screen</b>CSS px at a pixel ratio of 2. Read on the device with examples/probe.html.</div>
    <div><b><i style="border-top:2px solid #4c9bff"></i>225 × 225 widget</b>Muse's box, 4 px in. Muse draws the ring round it, where no widget paints. A field takes the screen's own outline, a superellipse. The phone app gives 349 px.</div>
    <div><b><i style="border-top:2px dashed #ff4d6d"></i>Keep content inside</b>22 px from the top, under the camera notch, and 19 px from the sides and bottom, where the corners curve. The kit adds this for you.</div>
  </div></div>`;
}

// The gallery is the kit's reference, so every Charm picture in it meets the rules a builder's widget does: it fits
// the 225 px box without scrolling, unless the frame says it shows a scroll, the rounded edge and the camera notch hide
// nothing, and it throws no error. Each frame is read on the same screen `shot` draws. Returns one line per problem.
export function galleryProblems() {
  const tmp = mkdtempSync(join(tmpdir(), 'charm-kit-check-'));
  const out = [];
  for (const b of BOARDS) {
    for (const f of b.frames) {
      if ((f.device || 'charm') !== 'charm') continue;
      const page = join(tmp, b.name + '-' + out.length + '-' + f.label.trim().replace(/\W+/g, '-') + '.html');
      writeFileSync(page, staticPage(widget(f.file, f.css), { seed: f.seed || null }));
      const read = readPage(page, 280, 280);
      const name = b.name + ' / ' + f.label.trim();
      if (read.tall && !f.scrolls) out.push(name + ': ' + read.height + ' px tall, ' + (read.height - 225) + ' more than the Charm\'s 225 px box, so it scrolls');
      for (const c of read.clipped) out.push(name + ': the rounded edge or camera notch hides ' + c);
      for (const e of read.errors) out.push(name + ': ' + e);
    }
  }
  return out;
}

export function gallery(outDir, only) {
  mkdirSync(outDir, { recursive: true });
  const tmp = mkdtempSync(join(tmpdir(), 'charm-kit-gallery-'));
  const made = [];
  if (only === 'touch') { const g = touchGif(outDir, tmp); return g ? [g] : []; }
  const problems = galleryProblems();
  if (problems.length) throw new Error('The gallery does not meet the kit\'s own rules:\n  ' + problems.join('\n  '));
  for (const b of BOARDS) {
    const page = join(tmp, b.name + '.html');
    writeFileSync(page, boardHtml(b));
    const [w, h] = boardSize(b);
    made.push(capture(page, join(outDir, b.name + '.png'), w, h, 2, true));
  }
  const screen = join(tmp, 'screen.html');
  writeFileSync(screen, screenHtml());
  made.push(capture(screen, join(outDir, 'screen.png'), 1100, 600, 2));
  const spec = join(tmp, 'spec.html');
  writeFileSync(spec, specHtml());
  made.push(capture(spec, join(outDir, 'spec.png'), PAD * 2 + 360 + 380 + 380 + 128, 940, 2, true));
  const gif = motionGif(outDir, tmp);
  if (gif) made.push(gif);
  const touch = touchGif(outDir, tmp);
  if (touch) made.push(touch);
  return made;
}
