import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Script } from 'node:vm';
import { build, minifyJs } from '../lib/build.mjs';
import { readWidget } from '../lib/slots.mjs';
import { fileURLToPath } from 'node:url';

const ok = (src) => build('<!-- charm-kit -->' + src);
const msgs = (list) => list.map((e) => e.msg).join('\n');

test('every example builds into one line of ASCII with no dollar sign', () => {
  for (const f of readdirSync(new URL('../examples/', import.meta.url)).filter((n) => n.endsWith('.html'))) {
    const b = build(readWidget(fileURLToPath(new URL('../examples/' + f, import.meta.url))));
    assert.deepEqual(b.errors, [], f);
    assert.doesNotMatch(b.html, /[\n\r$]|[^\x20-\x7e]/, f);
  }
});

test('a script still runs once joined into one line', () => {
  const js = "// a comment\nvar a = 'x // not a comment';\nvar re = /a\\/b/g; /* gone */\nvar b = a\n  + 'y';\nvar c = 1 + +2;";
  const one = minifyJs(js);
  assert.doesNotMatch(one, /\n/);
  const ctx = {};
  new Script(one + ';this.out=[a,b,c,re.source];').runInNewContext(ctx);
  assert.equal(JSON.stringify(ctx.out), JSON.stringify(['x // not a comment', 'x // not a commenty', 3, 'a\\/b']));
});

test('a script that leans on line breaks is refused, not broken', () => {
  const b = ok('<script>var a = 1\nvar b = 2\n</script>');
  assert.match(msgs(b.errors), /breaks once joined/);
});

test('network, storage, forms and full documents are refused', () => {
  assert.match(msgs(ok('<script>fetch("/x");</script>').errors), /No network/);
  assert.match(msgs(ok('<script>localStorage.x = 1;</script>').errors), /No storage/);
  assert.match(msgs(ok('<form></form>').errors), /No <form>/);
  assert.match(msgs(ok('<html><body></body></html>').errors), /fragment/);
  assert.match(msgs(ok('<img src="/local.png">').errors), /https/);
});

test('a dollar sign in a script is refused, and in text it is escaped', () => {
  assert.match(msgs(ok('<script>var p = "$5";</script>').errors), /No \$/);
  const b = ok('<p>Costs $5</p>');
  assert.deepEqual(b.errors, []);
  assert.match(b.html, /Costs &#36;5/);
});

test('text outside ASCII is escaped in the way each part reads it', () => {
  const b = ok('<p>caf\u00e9 \u2192</p><script>var s = "\u00e9";</script>');
  assert.match(b.html, /caf&#xe9; &#x2192;/);
  assert.match(b.html, /"\\u00e9"/);
});

test('hard-coded white and tiny type are warned about', () => {
  const w = msgs(ok('<div style="background:#fff;font-size:10px"></div>').warnings);
  assert.match(w, /white or black/);
  assert.match(w, /under 12 px/);
});

test('a seed with "at" freezes the clock, and the ring draws the part left', () => {
  const kit = readFileSync(new URL('../kit/kit.js', import.meta.url), 'utf8');
  const window = { CK_SEED: { at: '2026-12-07T18:10:32Z' }, addEventListener() {} };
  const ck = new Function('window', 'document', kit + ';return ck;')(window, { addEventListener() {}, removeEventListener() {}, hidden: false });
  assert.equal(ck.now().toISOString(), '2026-12-07T18:10:32.000Z');
  const seen = [];
  ck.tick((d) => seen.push(d.getTime()));
  assert.equal(seen.length, 1);
  const half = ck.ring(0.5, 100, 10);
  const c = 2 * Math.PI * 45;
  assert.ok(half.includes('stroke-dashoffset="' + (c / 2).toFixed(2) + '"'));
});

test('a built widget declares its own dark look, so the WebView keeps a light field light', () => {
  const b = build(readFileSync(new URL('../examples/glance.html', import.meta.url), 'utf8'));
  assert.match(b.html, /:root\{color-scheme:dark\}/);
});

test('a Charm widget off a field, or one that sets its own frame, does not build', async () => {
  const { build } = await import('../lib/build.mjs');
  assert.match(build('<!-- charm-kit --><div class="ck"><p>Hi</p></div>').errors.map((e) => e.msg).join(' '), /one of the kit's looks/);
  assert.match(build('<!-- charm-kit --><style>.ck{padding:4px}</style><div class="ck ck-field ck-sea"><p>Hi</p></div>').errors.map((e) => e.msg).join(' '), /frame belongs to the kit/);
  assert.equal(build('<!-- charm-kit --><div class="ck ck-field ck-sea"><p>Hi</p></div>').errors.length, 0);
  assert.equal(build('<!-- charm-kit --><div class="ck ck-field ck-ink"><p>Hi</p></div>').errors.length, 0);
});

test('an ink widget carries ink and its pieces, and none of the color fields', () => {
  const b = build('<!-- charm-kit --><div class="ck ck-field ck-ink" id="a"><p class="ck-display">14°</p><p class="ck-sticker ck-pop" id="s">Feels like 12°</p></div><script>document.getElementById("s").onclick = function () { ck.pop(this); };</script>');
  assert.equal(b.errors.length, 0, b.errors.map((e) => e.msg).join(' '));
  assert.match(b.html, /\.ck-ink\{/);
  assert.match(b.html, /\.ck-sticker\{/);
  assert.match(b.html, /ck-popped/);
  assert.doesNotMatch(b.html, /\.ck-sea\{/);
});
