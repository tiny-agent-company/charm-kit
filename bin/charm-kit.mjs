#!/usr/bin/env node
// charm-kit: build, check, preview and screenshot widgets for the Muse Charm. Node 18 or later, no dependencies.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { build } from '../lib/build.mjs';
import { preview, shot } from '../lib/preview.mjs';

const HELP = `charm-kit: build widgets for the Meta Muse Charm

  charm-kit check FILE               check a widget against Muse's rules
  charm-kit build FILE [-o OUT]      build the one-line widget Muse renders (stdout by default)
  charm-kit preview FILE [--port N]  open a live preview that reloads when you save
  charm-kit shot FILE [-o OUT.png]   screenshot the widget on the Charm's screen
        [--state JSON] [--phone]   start from a state, or use the phone's width
  charm-kit gallery [-o DIR]         render the component gallery as PNGs (default: gallery/)
  charm-kit phone show FILE          optional: share a built widget into Muse on an Android phone (adb)
  charm-kit phone say|read|shot|doctor

Agents: read AGENTS.md first.`;

function flags(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-o' || a === '--out') out.out = argv[++i];
    else if (a === '--port') out.port = Number(argv[++i]);
    else if (a === '--state') out.state = argv[++i];
    else if (a === '--phone') out.phone = true;
    else if (a === '-m' || a === '--message') out.message = argv[++i];
    else if (a === '--wait') out.wait = Number(argv[++i]);
    else if (a === '-h' || a === '--help') out.help = true;
    else out._.push(a);
  }
  return out;
}

function load(file) {
  if (!file) throw new Error('Name a widget file, such as widget.html.');
  if (!existsSync(file)) throw new Error('No such file: ' + file);
  return readFileSync(file, 'utf8');
}

function print(list, kind) {
  for (const e of list) console.error((kind === 'error' ? 'error' : 'warning') + (e.line ? ' (line ' + e.line + ')' : '') + ': ' + e.msg);
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const f = flags(rest);
  if (!cmd || f.help || cmd === 'help') return console.log(HELP);
  const file = f._[0];

  if (cmd === 'check') {
    const b = build(load(file));
    print(b.errors, 'error');
    print(b.warnings, 'warning');
    console.error(b.errors.length ? 'Fix the errors above.' : 'Passes. ' + (b.bytes / 1024).toFixed(1) + ' KB built.');
    process.exitCode = b.errors.length ? 1 : 0;
  } else if (cmd === 'build') {
    const b = build(load(file));
    print(b.errors, 'error');
    print(b.warnings, 'warning');
    if (b.errors.length) { process.exitCode = 1; return; }
    if (f.out) { writeFileSync(f.out, b.html); console.error('Wrote ' + f.out + ', ' + (b.bytes / 1024).toFixed(1) + ' KB.'); }
    else process.stdout.write(b.html);
  } else if (cmd === 'preview') {
    load(file);
    preview(file, { port: f.port || 4567, seed: f.state ? JSON.parse(f.state) : null });
  } else if (cmd === 'shot') {
    const b = build(load(file));
    print(b.errors, 'error');
    const out = f.out || file.replace(/\.[^.]+$/, '') + (f.phone ? '-phone' : '-charm') + '.png';
    console.log(shot(b.html, out, { seed: f.state ? JSON.parse(f.state) : null, frame: f.phone ? 'phone' : 'charm' }));
  } else if (cmd === 'gallery') {
    const { gallery } = await import('../lib/gallery.mjs');
    for (const p of gallery(f.out || 'gallery')) console.log(p);
  } else if (cmd === 'phone') {
    const { phone } = await import('../lib/phone.mjs');
    await phone(f._[0], f._.slice(1), f);
  } else {
    console.error(HELP);
    process.exitCode = 2;
  }
}

main().catch((e) => { console.error('charm-kit: ' + e.message); process.exitCode = 1; });
