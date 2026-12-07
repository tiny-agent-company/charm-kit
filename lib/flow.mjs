// Play a flow: the widgets a person sees over several turns, what they tap on each, and what each one should save.
// It stands in for Muse and your agent, so you can test the whole conversation on your own computer.
import { readFileSync, mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { dirname, resolve, join, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { isDeepStrictEqual } from 'node:util';
import { build } from './build.mjs';
import { readWidget } from './slots.mjs';
import { staticPage, capture, readPage } from './preview.mjs';

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function playFlow(file, { out = null, phone = false } = {}) {
  const flow = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(flow.steps) || !flow.steps.length) throw new Error(file + ' needs a "steps" list. See skills/build-widget, "Test a whole flow".');
  const here = dirname(resolve(file));
  const dir = out || join(here, basename(file).replace(/\.flow\.json$|\.json$/, '') + '-flow');
  mkdirSync(dir, { recursive: true });
  const tmp = mkdtempSync(join(tmpdir(), 'charm-kit-flow-'));
  const frame = phone ? 'phone' : 'charm';
  const [w, h] = phone ? [400, 680] : [340, 340];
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
    const page = join(tmp, name + '.html');
    writeFileSync(page, staticPage(b.html, { seed: Object.keys(seed).length ? seed : null, frame, scroll: 'top', taps: step.tap || [] }));
    const read = readPage(page, w, h);
    read.missing.forEach((sel) => problems.push('nothing to tap at ' + sel));
    read.errors.forEach((e) => problems.push('the widget threw: ' + e));
    for (const [key, want] of Object.entries(step.expect || {})) {
      const got = read.state ? read.state[key] : undefined;
      if (!isDeepStrictEqual(got, want)) problems.push('state.' + key + ' is ' + JSON.stringify(got) + ', expected ' + JSON.stringify(want));
    }
    carried = read.state || {};
    const pictures = [capture(page, join(dir, name + '.png'), w, h)];
    if (read.tall) {
      const bottom = join(tmp, name + '-bottom.html');
      writeFileSync(bottom, staticPage(b.html, { seed: Object.keys(seed).length ? seed : null, frame, scroll: 'bottom', taps: step.tap || [] }));
      pictures.push(capture(bottom, join(dir, name + '-bottom.png'), w, h));
    }
    steps.push({ name, say: step.say || null, state: read.state, pictures, problems });
  });
  return { dir, steps, ok: steps.every((s) => !s.problems.length) };
}
