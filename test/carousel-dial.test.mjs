import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { build } from '../lib/build.mjs';
import { readWidget } from '../lib/slots.mjs';
import { browsers } from '../lib/preview.mjs';

const noChrome = !browsers().length && 'no Chrome on this machine';

// Open the records example in Chrome, turn a finger round the middle at radius r, and read where the cards came to rest.
function turnAt(r) {
  const html = build(readWidget(fileURLToPath(new URL('../examples/carousel-dial.html', import.meta.url)))).html;
  const drive = `<script>setTimeout(function(){
    var app=document.getElementById('app'),b=app.getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.height/2,felt=[];
    navigator.vibrate=function(p){felt.push(JSON.stringify(p));return true;};
    function ev(t,a){var k=a*Math.PI/180;app.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:1,clientX:cx+${r}*Math.sin(k),clientY:cy-${r}*Math.cos(k)}));}
    ev('pointerdown',10);for(var a=10;a<=150;a+=2)ev('pointermove',a);ev('pointerup',150);
    setTimeout(function(){var tr=document.querySelector('.ck-track'),c=tr.children;document.body.setAttribute('data-out',JSON.stringify({count:document.querySelector('.ck-count').textContent,
      onCard:tr.scrollLeft===c[3].offsetLeft-c[0].offsetLeft,felt:felt}));},2500);},300)</script>`;
  const page = join(mkdtempSync(join(tmpdir(), 'ck-cd-')), 'p.html');
  writeFileSync(page, '<!doctype html><body style="margin:0;width:233px;height:233px">' + html + drive);
  const out = spawnSync(browsers()[0], ['--headless=new', '--disable-gpu', '--window-size=233,233', '--virtual-time-budget=6000', '--dump-dom', 'file://' + page], { encoding: 'utf8', timeout: 90000 }).stdout;
  return JSON.parse((out.match(/data-out="([^"]*)"/) || [, '{}'])[1].replace(/&quot;/g, '"'));
}

test('a finger turned round the edge steps through the cards and settles square on one', { skip: noChrome }, () => {
  const got = turnAt(100);
  assert.equal(got.count, '4 / 6');
  assert.equal(got.onCard, true);
  assert.equal(got.felt.at(-1), '5');
});

test('the same turn across the middle of the cards moves nothing, so a swipe there stays a swipe', { skip: noChrome }, () => {
  assert.equal(turnAt(40).count, '1 / 6');
});
