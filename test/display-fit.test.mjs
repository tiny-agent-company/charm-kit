import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { build } from '../lib/build.mjs';
import { browsers } from '../lib/preview.mjs';

const noChrome = !browsers().length && 'no Chrome on this machine';

/* Lays the widget out 225 px wide, as the Charm does, and reads the big number's height and type size. */
function measure(widget) {
  const page = join(mkdtempSync(join(tmpdir(), 'ck-fit-')), 'p.html');
  writeFileSync(page, '<!doctype html><html><head><meta name="viewport" content="width=225"></head><body style="margin:0"><div style="width:225px">' + build(widget).html + '</div>' +
    '<script>setTimeout(function(){var d=document.querySelector(".ck-display");document.body.setAttribute("data-fit",d.getBoundingClientRect().height+" "+getComputedStyle(d).fontSize);document.body.setAttribute("data-dbg",innerWidth+" "+d.clientWidth+" "+d.scrollWidth+" "+(typeof ck))},800)</script></body></html>');
  for (const chrome of browsers()) {
    const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--window-size=225,225', '--virtual-time-budget=3000', '--dump-dom', 'file://' + page], { encoding: 'utf8', timeout: 60000 });
    const m = /data-fit="([\d.]+) ([\d.]+)px"/.exec(r.stdout || '');
    if (m) return { height: +m[1], size: +m[2] };
  }
  throw new Error('Chrome could not lay out the page');
}

test('a time too wide for the Charm in any font stays on one line, in smaller type', { skip: noChrome }, () => {
  const fit = measure('<!-- charm-kit --><div class="ck ck-field ck-night"><div class="ck-fill"><p class="ck-eyebrow">Tokyo</p><p class="ck-display">12:45:30 PM</p></div></div>');
  assert.ok(fit.height <= fit.size * 1.1, 'the time took ' + fit.height + ' px at ' + fit.size + ' px type');
  assert.ok(fit.size < 56 && fit.size >= 24, 'type is ' + fit.size + ' px');
});

test('a short big number keeps its full size', { skip: noChrome }, () => {
  const fit = measure('<!-- charm-kit --><div class="ck ck-field ck-ember"><div class="ck-fill"><p class="ck-display">4:00</p></div></div>');
  assert.equal(fit.size, 56);
});
