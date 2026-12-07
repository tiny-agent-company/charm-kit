import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { statesFor } from '../lib/slots.mjs';
import { shotPlan } from '../lib/preview.mjs';

const examples = fileURLToPath(new URL('../examples/', import.meta.url));

test('shot takes one picture per state, named after the state', () => {
  const plan = shotPlan('w/cart.html', { states: { empty: { added: [] }, 'one-added': { added: ['a'] } } });
  assert.deepEqual(plan.map((p) => p.out), ['w/cart-charm-empty.png', 'w/cart-charm-one-added.png']);
  assert.deepEqual(plan[1].seed, { added: ['a'] });
  assert.deepEqual(shotPlan('w/cart.html', { states: { empty: {} }, phone: true }).map((p) => p.out), ['w/cart-phone-empty.png']);
});

test('a state given on the command line wins over the states file', () => {
  const plan = shotPlan('cart.html', { state: { added: ['b'] }, states: { empty: {} }, out: 'x.png' });
  assert.deepEqual(plan, [{ name: null, seed: { added: ['b'] }, out: 'x.png' }]);
  assert.deepEqual(shotPlan('cart.html').map((p) => p.out), ['cart-charm.png']);
});

test('a state name that cannot be a file name is refused', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ck-states-'));
  writeFileSync(join(dir, 'w.states.json'), JSON.stringify({ 'Added One': { added: [] } }));
  assert.throws(() => statesFor(join(dir, 'w.html')), /lowercase letters, digits and dashes/);
});

test('every example state only sets keys its widget keeps', () => {
  for (const f of readdirSync(examples).filter((n) => n.endsWith('.states.json'))) {
    const src = readFileSync(join(examples, f.replace('.states.json', '.html')), 'utf8');
    const defaults = src.match(/ck\.state\(\{([^)]*)\}\)/)[1];
    for (const [name, seed] of Object.entries(statesFor(join(examples, f.replace('.states.json', '.html'))))) {
      for (const key of Object.keys(seed)) assert.match(defaults, new RegExp('\\b' + key + ':'), f + ' ' + name + ' sets "' + key + '", which the widget never reads');
    }
  }
});
