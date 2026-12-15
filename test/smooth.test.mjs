import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../lib/build.mjs';
import { readWidget } from '../lib/slots.mjs';
import { browsers } from '../lib/preview.mjs';
import { smoothness, BUDGET } from '../lib/smooth.mjs';

const states = JSON.parse(readFileSync(new URL('../examples/weather-sky.states.json', import.meta.url), 'utf8'));
const sky = build(readWidget(new URL('../examples/weather-sky.html', import.meta.url).pathname)).html;

test('the sky in fog and in a storm stays within the drawing budget at rest', { skip: (!browsers()[0] && 'no Chrome') || (typeof WebSocket === 'undefined' && 'this Node has no WebSocket to talk to Chrome') }, async () => {
  for (const st of ['fog', 'storm']) {
    const { rest } = await smoothness(sky, { seed: states[st], seconds: 2 });
    assert.ok(rest.busy <= BUDGET.rest, st + ' costs ' + rest.busy + ' ms a second at rest, over ' + BUDGET.rest);
  }
});
