import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { museMessage, KIT_REPO } from '../lib/muse.mjs';

const cli = (...args) => execFileSync('node', ['bin/charm-kit.mjs', ...args], { encoding: 'utf8' });

test('muse prints a message that clones the kit and saves the widget rule', () => {
  const out = cli('muse');
  assert.ok(out.includes('git clone --depth 1 --filter=blob:none --sparse ' + KIT_REPO));
  assert.ok(out.includes('bin/charm-kit.mjs build ~/workspace/widgets/NAME.html'));
  assert.ok(out.includes('widget.create_html_widget'));
  assert.ok(out.includes('present_now true'));
});

test('muse clones a fork when given one', () => {
  const fork = 'https://example.com/me/charm-kit.git';
  assert.ok(cli('muse', '--repo', fork).includes(' ' + fork + ' '));
  assert.ok(!museMessage({ repo: fork }).includes(KIT_REPO));
});
