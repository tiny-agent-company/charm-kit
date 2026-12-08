import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { build } from '../lib/build.mjs';
import { browsers } from '../lib/preview.mjs';

const noChrome = !browsers().length && 'no Chrome on this machine';

/* Shows the widget in a frame as wide as a screen, as Muse does, with the frame's height fit to its content, and reads
   the widget's box, how far it scrolls, and the fade its own scroll drives. */
function measure(widget, width) {
  const dir = mkdtempSync(join(tmpdir(), 'ck-square-'));
  writeFileSync(join(dir, 'w.html'), '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#000">' + build(widget).html + '</body></html>');
  const page = join(dir, 'p.html');
  writeFileSync(page, '<!doctype html><html><body style="margin:0"><iframe id="f" src="w.html" style="border:0;display:block;width:' + width + 'px;height:40px"></iframe>' +
    '<script>var f=document.getElementById("f");f.onload=function(){var d=f.contentDocument;f.style.height=d.documentElement.scrollHeight+"px";' +
    'setTimeout(function(){var c=d.querySelector(".ck"),r=c.getBoundingClientRect(),w=f.contentWindow;' +
    'var a=c.getAnimations()[0],t=a&&a.timeline,fade=function(){return t&&t.constructor.name==="ScrollTimeline"&&t.source===c?a.animationName:"";};c.scrollTop=c.scrollHeight;' +
    'setTimeout(function(){document.body.setAttribute("data-m",JSON.stringify({w:r.width,h:r.height,frame:f.offsetHeight,scroll:c.scrollHeight-c.clientHeight,fade:fade()}));},300);},300);};</script></body></html>');
  for (const chrome of browsers()) {
    const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--window-size=900,900', '--virtual-time-budget=4000', '--dump-dom', 'file://' + page], { encoding: 'utf8', timeout: 60000 });
    const m = /data-m="([^"]+)"/.exec(r.stdout || '');
    if (m) return JSON.parse(m[1].replace(/&quot;/g, '"'));
  }
  throw new Error('Chrome could not lay out the page');
}

const rows = Array.from({ length: 14 }, (_, i) => '<div class="ck-row"><span>Station ' + (i + 1) + '</span></div>').join('');
const TALL = '<!-- charm-kit --><div class="ck"><p class="ck-title">Radio</p><div class="ck-rows">' + rows + '</div></div>';
const SHORT = '<!-- charm-kit --><div class="ck"><p class="ck-title">Done</p></div>';

for (const [name, width] of [['the Charm', 225], ['the phone', 349], ['a computer', 640]]) {
  test('a tall widget stays in the square on ' + name + ' and scrolls inside it', { skip: noChrome }, () => {
    const m = measure(TALL, width);
    assert.ok(m.h <= 225.5, 'the widget is ' + m.h + ' px tall');
    assert.ok(m.frame <= 226, 'the frame grew to ' + m.frame + ' px');
    assert.ok(m.scroll > 20, 'the widget scrolls ' + m.scroll + ' px');
  });
}

test('a tall widget fades its bottom edge as its own scroll moves', { skip: noChrome }, () => {
  assert.equal(measure(TALL, 349).fade, 'ck-below');
});

test('a short widget keeps its own height off the Charm', { skip: noChrome }, () => {
  const m = measure(SHORT, 349);
  assert.ok(m.h < 100, 'the widget is ' + m.h + ' px tall');
  assert.equal(m.scroll, 0);
});

test('a short widget fills the Charm square', { skip: noChrome }, () => {
  const m = measure(SHORT, 225);
  assert.ok(Math.abs(m.h - 225) < 1, 'the widget is ' + m.h + ' px tall');
});

test('a tall field stays in the square on the phone and scrolls under its colour', { skip: noChrome }, () => {
  const m = measure(TALL.replace('class="ck"', 'class="ck ck-field ck-night"'), 349);
  assert.ok(m.h <= 225.5 && m.frame <= 226, 'the field is ' + m.h + ' px in a ' + m.frame + ' px frame');
  assert.ok(m.scroll > 20, 'the field scrolls ' + m.scroll + ' px');
});
