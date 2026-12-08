import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The release workflow publishes package.json's version with its CHANGELOG section, so the two must agree.
test('the version in package.json has its own section in the changelog', () => {
  const v = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  const log = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
  const heads = log.split('\n').filter((l) => /^## \d/.test(l));
  assert.equal(heads[0], '## ' + v, 'the newest version section in CHANGELOG.md is ' + heads[0] + ', package.json says ' + v);
});
