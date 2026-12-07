import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync, copyFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { browsers } from '../lib/preview.mjs';
import { playFlow } from '../lib/flow.mjs';

const noChrome = !browsers().length && 'no Chrome on this machine';

function flowWith(steps) {
  const dir = mkdtempSync(join(tmpdir(), 'ck-flow-'));
  copyFileSync(fileURLToPath(new URL('../examples/shop.html', import.meta.url)), join(dir, 'shop.html'));
  writeFileSync(join(dir, 't.flow.json'), JSON.stringify({ steps }));
  return join(dir, 't.flow.json');
}

test('a flow taps a widget, checks what it saved, and carries it to the next widget', { skip: noChrome }, () => {
  const r = playFlow(flowWith([
    { widget: 'shop.html', state: { i: 2 }, tap: ['.ck-bar .ck-btn'], expect: { added: ['mug'] } },
    { widget: 'shop.html', state: { step: 'checkout' }, carry: { added: 'added' }, expect: { step: 'checkout', added: ['mug'] } },
  ]));
  assert.equal(r.ok, true, JSON.stringify(r.steps.map((s) => s.problems)));
  assert.equal(r.steps[0].pictures.length >= 1, true);
  const page = readFileSync(r.review, 'utf8');
  assert.match(page, /Every step passed/);
  assert.match(page, /<img src="01-shop\.png"/);
});

test('a flow fails on a wrong state and on a tap with nothing to press', { skip: noChrome }, () => {
  const r = playFlow(flowWith([{ widget: 'shop.html', tap: ['#no-such-button'], expect: { added: ['kettle'] } }]));
  assert.equal(r.ok, false);
  assert.match(r.steps[0].problems.join('\n'), /nothing to tap at #no-such-button/);
  assert.match(r.steps[0].problems.join('\n'), /state\.added is \[\], expected \["kettle"\]/);
});
