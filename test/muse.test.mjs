import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { museMessage, KIT_REPO } from '../lib/muse.mjs';

const cli = (...args) => execFileSync('node', ['bin/charm-kit.mjs', ...args], { encoding: 'utf8' });

test('muse prints a message that clones the kit and saves the widget rule', () => {
  const out = cli('muse');
  assert.ok(out.includes('git clone --depth 1 --filter=blob:none --sparse ' + KIT_REPO));
  assert.ok(out.includes('bin/charm-kit.mjs build ~/workspace/widgets/NAME.html'));
  assert.ok(out.includes('build ~/workspace/widgets/NAME.html -o ~/workspace/widgets/NAME.built.html'));
  assert.ok(out.includes('widget.create_html_file_widget with ~/workspace/widgets/NAME.built.html as path'));
  assert.ok(out.includes('present_now true'));
});

test('muse never asks Muse to copy a built widget into the call, which garbles it', () => {
  const out = cli('muse');
  assert.doesNotMatch(out, /line it prints|exactly as printed/);
  assert.match(out, /Never copy the built code into a message or a tool call/);
});

test('the README shows the same message muse prints', () => {
  const readme = execFileSync('cat', ['README.md'], { encoding: 'utf8' });
  assert.ok(readme.includes(cli('muse').trim()));
});

test('muse clones a fork when given one', () => {
  const fork = 'https://example.com/me/charm-kit.git';
  assert.ok(cli('muse', '--repo', fork).includes(' ' + fork + ' '));
  assert.ok(!museMessage({ repo: fork }).includes(KIT_REPO));
});
