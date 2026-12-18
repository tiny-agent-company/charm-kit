// Play a flow: the widgets a person sees over several turns, what they tap on each, and what each one should save.
// It stands in for Muse and your agent, so you can test the whole conversation on your own computer.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve, join, basename } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { build } from './build.mjs';
import { readWidget } from './slots.mjs';
import { chromePictures } from './preview.mjs';

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// at is where the pictures are taken, from look.mjs; Chrome when none is given.
export function playFlow(file, { out = null, phone = false, at = null } = {}) {
  const flow = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(flow.steps) || !flow.steps.length) throw new Error(file + ' needs a "steps" list. See skills/build-widget, "Test a whole flow".');
  const here = dirname(resolve(file));
  const dir = out || join(here, basename(file).replace(/\.flow\.json$|\.json$/, '') + '-flow');
  mkdirSync(dir, { recursive: true });
  at = at || chromePictures(phone ? 'phone' : 'charm', phone ? [400, 680] : [340, 340]);
  const steps = [];
  let carried = {};

  flow.steps.forEach((step, i) => {
    const name = String(i + 1).padStart(2, '0') + '-' + slug(step.name || basename(step.widget || 'step', '.html'));
    const problems = [];
    if (!step.widget) throw new Error('Step ' + (i + 1) + ' names no widget.');
    const data = typeof step.data === 'string' ? JSON.parse(readFileSync(resolve(here, step.data), 'utf8')) : step.data || null;
    const b = build(readWidget(resolve(here, step.widget), data));
    b.errors.forEach((e) => problems.push('check: ' + e.msg));

    // A new widget starts from the state the step gives it, plus anything it carries over from the last widget's state,
    // the way your agent reads one widget's state and seeds the next.
    const seed = Object.assign({}, step.state || {});
    for (const [to, from] of Object.entries(step.carry || {})) seed[to] = carried[from];
    const start = Object.keys(seed).length ? seed : null;
    const pictures = [join(dir, name + '.png')];
    const read = at.look(b.html, { seed: start, scroll: 'top', taps: step.tap || [], out: pictures[0] });
    read.missing.forEach((sel) => problems.push('nothing to tap at ' + sel));
    read.errors.forEach((e) => problems.push('the widget ' + e));
    for (const [key, want] of Object.entries(step.expect || {})) {
      const got = read.state ? read.state[key] : undefined;
      if (!isDeepStrictEqual(got, want)) problems.push('state.' + key + ' is ' + JSON.stringify(got) + ', expected ' + JSON.stringify(want));
    }
    carried = read.state || {};
    if (read.tall) {
      pictures.push(join(dir, name + '-bottom.png'));
      at.look(b.html, { seed: start, scroll: 'bottom', taps: step.tap || [], out: pictures[1] });
    }
    steps.push({ name, say: step.say || null, state: read.state, pictures, problems, warnings: (read.warnings || []).map((w) => 'the widget ' + w) });
  });
  const ok = steps.every((s) => !s.problems.length);
  const review = join(dir, 'review.html');
  writeFileSync(review, reviewPage(basename(file), steps, ok, dir, at.where));
  return { dir, steps, ok, review, where: at.where };
}

// One page a person reads top to bottom: what was said, what each widget looked like, what it saved, and what failed.
function reviewPage(title, steps, ok, dir, where = 'in Chrome') {
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const step = (s) => '<section class="' + (s.problems.length ? 'fail' : 'ok') + '">' +
    (s.say ? '<p class="say">' + esc(s.say) + '</p>' : '') +
    '<h2>' + (s.problems.length ? 'Failed: ' : '') + esc(s.name) + '</h2>' +
    '<div class="shots">' + s.pictures.map((p) => '<img src="' + esc(basename(p)) + '" alt="' + esc(basename(p)) + '">').join('') + '</div>' +
    (s.problems.length ? '<ul>' + s.problems.map((p) => '<li>' + esc(p) + '</li>').join('') + '</ul>' : '') +
    (s.warnings.length ? '<ul class="warn">' + s.warnings.map((p) => '<li>warning: ' + esc(p) + '</li>').join('') + '</ul>' : '') +
    '<details><summary>Saved state</summary><pre>' + esc(JSON.stringify(s.state, null, 2)) + '</pre></details></section>';
  return '<!doctype html><meta charset="utf-8"><title>' + esc(title) + '</title><style>' +
    'body{margin:0;background:#111;color:#eee;font:15px/1.4 -apple-system,system-ui,Roboto,sans-serif;padding:28px;max-width:860px}' +
    'h1{font-size:20px;margin:0 0 4px}.sum{color:#9a9a9a;margin:0 0 24px}section{border-top:1px solid #2a2a2a;padding:20px 0}' +
    'h2{font-size:14px;font-weight:600;margin:0 0 12px;color:#ccc}.fail h2,.fail li{color:#ff8080}.warn li{color:#e0b050}' +
    '.say{display:inline-block;background:#0a4fae;color:#fff;border-radius:16px 16px 4px 16px;padding:8px 12px;margin:0 0 12px}' +
    '.shots{display:flex;gap:12px;flex-wrap:wrap}.shots img{width:233px;height:auto}pre{font-size:12px;color:#bbb}summary{color:#9a9a9a;cursor:pointer;margin-top:10px}' +
    '</style><h1>' + esc(title) + '</h1><p class="sum">' + (ok ? 'Every step passed.' : 'Some steps failed.') + ' ' + steps.length + ' steps, played ' + esc(where) + ' by charm-kit flow standing in for Muse and your agent. Read each picture against the list in AGENTS.md, "What to look for in the picture".</p>' +
    steps.map(step).join('');
}
