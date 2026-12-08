import { test } from 'node:test';
import assert from 'node:assert/strict';
import { museSetup } from '../lib/connect.mjs';

test('the Muse message adds the server at its /mcp address with the token, and keeps the rule for showing widgets', () => {
  const msg = museSetup('https://widgets.example.com', { token: 'abc', name: 'focus' });
  assert.match(msg, /https:\/\/widgets\.example\.com\/mcp\?key=abc as a connector named focus/);
  assert.match(msg, /widget\.create_html_widget with the html, display_text and fallback_text/);
});

test('an address Muse cannot reach over HTTPS is refused', () => {
  assert.throws(() => museSetup('http://127.0.0.1:8787/mcp'), /https/);
});
