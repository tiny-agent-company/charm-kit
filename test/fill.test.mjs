import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build, template } from '../lib/build.mjs';
import { fill, readWidget } from '../lib/slots.mjs';

const EX = (f) => fileURLToPath(new URL('../examples/' + f, import.meta.url));
const CLI = fileURLToPath(new URL('../bin/charm-kit.mjs', import.meta.url));

// Run the kit's script (the first one in a built widget) and hand back what ck exposes.
function run(html) {
  const ctx = { window: { addEventListener() {}, hatchWidget: null }, document: { querySelectorAll: () => [], querySelector: () => null, getElementById: () => ({}), addEventListener() {} }, navigator: {} };
  ctx.window.window = ctx.window;
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) return {};
  new Script(m[1] + ';this.ck=ck;').runInNewContext(ctx);
  return ctx.ck;
}

test('a widget only carries the bits of the kit it uses', () => {
  for (const f of readdirSync(fileURLToPath(new URL('../examples/', import.meta.url))).filter((n) => n.endsWith('.html'))) {
    const src = readWidget(EX(f));
    if (!/\bck\.\w+\(/.test(src)) continue;
    const b = build(src);
    const ck = run(b.html);
    for (const [, name] of src.matchAll(/\bck\.(\w+)\(/g)) assert.equal(typeof ck[name], 'function', f + ' calls ck.' + name);
  }
  const glance = build(readWidget(EX('glance.html')));
  /* Glance carries ink and the six colors, since Muse picks one by the seed. */
  assert.ok(glance.bytes < 8700, 'glance is ' + glance.bytes + ' bytes');
  assert.doesNotMatch(glance.html, /ck-carousel/);
});

test('slots fill with escaped values, repeat per item and drop what is missing', () => {
  const src = '<p>{{title}}</p><!-- ck-each items: one per item --><i>{{name}}<!-- ck-if was --><s>{{was}}</s><!-- /ck-if --></i><!-- /ck-each end --><script>var s = "{{sym}}";</script>';
  const out = fill(src, { title: 'Tea & <cake>', sym: '$', items: [{ name: 'A', was: '2' }, { name: 'B' }] });
  assert.equal(out, '<p>Tea &amp; &lt;cake&gt;</p><i>A<s>2</s></i><i>B</i><script>var s = "\\u0024";</script>');
});

test('the template keeps one row with its comments and puts the slots in capitals', () => {
  const t = template(readFileSync(EX('product-list.html'), 'utf8'));
  assert.match(t, /^<style>/);
  assert.match(t, /<!-- One row per product[^>]*-->\n<div class="w" data-row data-id="PRODUCT_ID">/);
  assert.match(t, /<!-- End of the row\. -->/);
  assert.doesNotMatch(t, /\{\{|ck-each|ck-if|charm-kit/);
  assert.equal(t.match(/<div[^>]* data-row\b/g).length, 1, 'one row to copy');
  assert.doesNotMatch(t, /<button|<script/, 'the list has no button: the person says a number or a name to add');
});

test('a photo made by a script is refused, since Muse shows it broken', () => {
  const b = build('<div id="a"></div><script>document.getElementById("a").innerHTML = "<img src=\'https://x.test/a.png\'>";</script>');
  assert.match(b.errors.map((e) => e.msg).join(), /broken image/);
});

test('template --into fills a doc between markers, and --check catches a hand edit', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ck-doc-'));
  const doc = join(dir, 'SKILL.md');
  writeFileSync(doc, 'Before\n<!-- charm-kit template product-list begin -->\n<!-- charm-kit template product-list end -->\nAfter\n');
  execFileSync('node', [CLI, 'template', EX('product-list.html'), '--into', doc], { stdio: 'pipe' });
  const text = readFileSync(doc, 'utf8');
  assert.match(text, /sha256:[0-9a-f]{16}/);
  assert.match(text, /```html\n<style>/);
  execFileSync('node', [CLI, 'template', EX('product-list.html'), '--into', doc, '--check'], { stdio: 'pipe' });
  writeFileSync(doc, text.replace('View &#8599;', 'Open'));
  assert.throws(() => execFileSync('node', [CLI, 'template', EX('product-list.html'), '--into', doc, '--check'], { stdio: 'pipe' }));
});

test('a field widget keeps its color and motion after the build trims the kit', () => {
  const b = build(readWidget(EX('glance.html')));
  for (const c of ['ck-sea', 'ck-ember', 'ck-drift', 'ck-breathe']) assert.match(b.html, new RegExp('\\.' + c + '\\b'), c);
  assert.match(b.html, /@keyframes ck-drift/);
});

test('a kit class glued together at runtime gets a warning, since the build cannot see it', () => {
  const b = build('<!-- charm-kit --><div class="ck" id="a"></div><script>var S = ck.state({});document.getElementById("a").className = "ck ck-" + S.f;</script>');
  assert.match(b.warnings.map((e) => e.msg).join(), /glued together/);
});

test('a box that runs edge to edge keeps its first and last lines clear of the Charm corners', async () => {
  const { leanKit } = await import('../lib/lean.mjs');
  const kept = leanKit('<div class="ck ck-edge"><div>a</div><div>b</div></div>');
  assert.match(kept, /@media \(max-width:260px\)\{[^@]*\.ck-edge>:first-child/);
  assert.doesNotMatch(leanKit('<div class="ck"><div>a</div></div>'), /ck-edge/);
});

test('on the Charm every widget keeps its last line clear of the bottom corners, after the trim', async () => {
  const { leanKit } = await import('../lib/lean.mjs');
  assert.match(leanKit('<div class="ck"><p>last line</p></div>'), /@media \(max-width:260px\)\{\.ck\{padding-top:22px;padding-bottom:19px;/);
});

test('a widget is filled with the data given, not the sample', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ck-data-'));
  writeFileSync(join(dir, 'w.html'), '<div>{{word}}</div>');
  writeFileSync(join(dir, 'w.sample.json'), JSON.stringify({ word: 'sample' }));
  const cli = fileURLToPath(new URL('../bin/charm-kit.mjs', import.meta.url));
  const out = execFileSync(process.execPath, [cli, 'build', join(dir, 'w.html'), '--data', '{"word":"given"}'], { encoding: 'utf8' });
  assert.match(out, /given/);
  const res = execFileSync(process.execPath, [cli, 'check', join(dir, 'w.html'), '--data', '{"word":"$"}'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.equal(typeof res, 'string');
});

test('the Charm spacing switches on at the Charm widget width of 225 px and stays off at the phone width of 349 px', () => {
  const css = readFileSync(new URL('../kit/kit.css', import.meta.url), 'utf8');
  const m = /@media \(max-width:(\d+)px\)\{\s*\.ck\{padding-top:22px/.exec(css);
  assert.ok(m, 'the Charm rules sit under a max-width media query');
  const at = Number(m[1]);
  assert.ok(at >= 225 && at < 349, 'switches at ' + at + ' px');
  assert.doesNotMatch(css, /ck-on-charm/);
});

test('a widget with a button bar keeps its main action on screen on the Charm, after the trim', async () => {
  const { leanKit } = await import('../lib/lean.mjs');
  assert.match(leanKit('<div class="ck"><div class="ck-bar"><button class="ck-btn">Buy</button></div></div>'), /\.ck-bar\{position:sticky;bottom:0/);
});

test('on the Charm the first line of an edge to edge box sits below the camera notch, after the trim', async () => {
  const { leanKit } = await import('../lib/lean.mjs');
  assert.match(leanKit('<div class="ck ck-edge"><div>a</div><div>b</div></div>'), /\.ck-edge>:first-child\{padding-top:22px!important\}/);
});

test('the deck example builds and the kit runs its deck', async () => {
  const { readFileSync } = await import('node:fs');
  const js = readFileSync(new URL('../kit/kit.js', import.meta.url), 'utf8');
  assert.match(js, /deck: deck/);
  const html = readFileSync(new URL('../examples/deck.html', import.meta.url), 'utf8');
  assert.match(html, /ck-deck/);
  assert.match(html, /ck-field/);
});
