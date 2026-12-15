import { test } from 'node:test';
import assert from 'node:assert/strict';
import { museSetup } from '../lib/connect.mjs';

test('the Muse message adds the server at its /mcp address with the token, and keeps the rule for showing widgets', () => {
  const msg = museSetup('https://widgets.example.com', { token: 'abc', name: 'focus' });
  assert.match(msg, /https:\/\/widgets\.example\.com\/mcp\?key=abc as a connector named focus/);
  assert.match(msg, /show_widget with its name, then call widget\.create_html_widget with the html, display_text and fallback_text/);
});

test('the Muse message shows a glance with show_glance and sends a spoken change to glance_act, once', () => {
  const msg = museSetup('https://glances.example.com/mcp', { token: 'abc', name: 'errands' });
  assert.match(msg, /call show_glance with the glance's name, then call widget\.create_html_widget/);
  assert.match(msg, /call glance_act with the glance's name, the change and its details/);
  assert.match(msg, /If glance_act says the change was kept, don't make it again/);
});

test('the Muse message says the key goes in Muse\'s own form when Muse asks for it', () => {
  assert.match(museSetup('https://glances.example.com', { token: 'abc' }), /If you ask me for its key in your own form, I will paste it there/);
  assert.doesNotMatch(museSetup('https://glances.example.com'), /its key/);
});

test('an address Muse cannot reach over HTTPS is refused', () => {
  assert.throws(() => museSetup('http://127.0.0.1:8787/mcp'), /https/);
});
