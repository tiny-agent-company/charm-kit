#!/usr/bin/env node
// charm-kit: build, check, preview and screenshot widgets for the Muse Charm. Node 18 or later, no dependencies.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { build, template, bundleModule } from '../lib/build.mjs';
import { readWidget, fill, sampleFor, hasSlots, statesFor } from '../lib/slots.mjs';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';

const BUNDLE_TYPES = '// Made by charm-kit bundle.\nexport declare const source: string;\nexport declare function render(source: string, data: unknown): string;\nexport declare function fill(data: unknown): string;\n';
import { preview, shot, shotPlan } from '../lib/preview.mjs';

const HELP = `charm-kit: build widgets for the Meta Muse Charm

  charm-kit muse [--repo URL]        print the message that sets Muse up to build widgets itself
  charm-kit update                   move this copy of the kit to the newest release now
                                     (build does it by itself once a day, in the copy Muse sets up)
  charm-kit check FILE               check a widget against Muse's rules
  charm-kit build FILE [-o OUT]      build the one-line widget Muse renders (stdout by default)
        [--data JSON]               fill a widget's {{slots}} (default: FILE.sample.json)
  charm-kit template FILE            print the template an agent fills, slots in CAPITALS
  charm-kit bundle FILE --out F.mjs  write a module your server imports to fill the widget with live data
        [--into DOC.md --name NAME]  write it into a doc between charm-kit markers
        [--check]                    fail if the doc's copy is out of date
  charm-kit preview FILE [--port N]  open a live preview that reloads when you save
  charm-kit emulator FILE            run the widget on the Charm's emulator (Android), and again each save
        [--ask "WORDS"]              first play the ask spoken to the Charm, then the widget
  charm-kit emulator setup           install on a Mac what the Charm's emulator needs, and start it once
  charm-kit emulator stop            stop the Charm's emulator, which keeps running between commands
  charm-kit shot FILE [-o OUT.png]   screenshot the widget on the Charm's screen,
                                     once per state in FILE.states.json if there is one
        [--state JSON] [--phone]   start from a state, or use the phone's width
        [--emulator | --chrome]    take it on the Charm's emulator, the default when it can start, or in Chrome
  charm-kit gallery [-o DIR]         render the component gallery as PNGs (default: gallery/)
        [--only faces|NAME]          only the faces in motion, or one of them: an animated WebP each for the README
  charm-kit phone show FILE          optional: share a built widget into Muse on an Android phone (adb)
  charm-kit flow FILE.flow.json      play a conversation: each widget, its taps and the state
        [-o DIR] [--phone]           it should save, with a picture of every step
        [--emulator | --chrome]    on the Charm's emulator, the default when it can start, or in Chrome
  charm-kit phone say|read|shot|doctor

Agents: read AGENTS.md first.`;

// Where shot and flow take their pictures: the Charm's emulator when it can start, else Chrome; --emulator or --chrome
// insists on one. Says where, so a person or an agent knows what the picture shows.
async function pictures(f, size = null) {
  const { looker } = await import('../lib/look.mjs');
  const at = await looker({ on: f.on || 'auto', phone: f.phone, size, note: (m) => console.error(m) });
  if (at.started) console.error(at.started);
  console.error('Taking pictures ' + at.where + '.');
  return at;
}

function flags(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-o' || a === '--out') out.out = argv[++i];
    else if (a === '--port') out.port = Number(argv[++i]);
    else if (a === '--state') out.state = argv[++i];
    else if (a === '--phone') out.phone = true;
    else if (a === '--emulator') out.on = 'emulator';
    else if (a === '--chrome') out.on = 'chrome';
    else if (a === '-m' || a === '--message') out.message = argv[++i];
    else if (a === '--wait') out.wait = Number(argv[++i]);
    else if (a === '--data') out.data = argv[++i];
    else if (a === '--ask') out.ask = argv[++i];
    else if (a === '--into') out.into = argv[++i];
    else if (a === '--name') out.name = argv[++i];
    else if (a === '--check') out.check = true;
    else if (a === '--only') out.only = argv[++i];
    else if (a === '--host') out.host = argv[++i];
    else if (a === '--ref') out.ref = argv[++i];
    else if (a === '--repo') out.repo = argv[++i];
    else if (a === '--cert') out.cert = argv[++i];
    else if (a === '--key') out.key = argv[++i];
    else if (a === '--behind-https') out.behindHttps = true;
    else if (a === '--no-token') out.noToken = true;
    else if (a === '--public-url') out.publicUrl = argv[++i];
    else if (a === '-h' || a === '--help') out.help = true;
    else out._.push(a);
  }
  return out;
}

function load(file, data) {
  if (!file) throw new Error('Name a widget file, such as widget.html.');
  if (!existsSync(file)) throw new Error('No such file: ' + file);
  if (data && !data.trim().startsWith('{')) data = readFileSync(data, 'utf8');
  return readWidget(file, data ? JSON.parse(data) : null);
}

// Drop the template into a markdown doc between its markers. The marker carries a hash of the block,
// so the doc's repo can test for hand edits.
function intoDoc(doc, name, file, body) {
  const hash = createHash('sha256').update(body).digest('hex').slice(0, 16);
  const begin = '<!-- charm-kit template ' + name + ' begin';
  const end = '<!-- charm-kit template ' + name + ' end -->';
  const text = readFileSync(doc, 'utf8');
  const a = text.indexOf(begin), b = text.indexOf(end);
  if (a < 0 || b < a) throw new Error('No markers for ' + name + ' in ' + doc + '. Add these two lines where the template goes:\n' + begin + ' -->\n' + end);
  const block = begin + ' sha256:' + hash + '. Made by charm-kit template from ' + file.split('/').pop() + '. Change the widget in Charm Kit and run it again, not this copy. -->\n```html\n' + body + '```\n' + end;
  return { text: text.slice(0, a) + block + text.slice(b + end.length), changed: text.slice(a, b + end.length) !== block };
}

function print(list, kind) {
  for (const e of list) console.error((kind === 'error' ? 'error' : 'warning') + (e.line ? ' (line ' + e.line + ')' : '') + ': ' + e.msg);
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const f = flags(rest);
  if (!cmd || f.help || cmd === 'help') return console.log(HELP);
  const file = f._[0];

  if (cmd === 'muse') {
    const { museMessage } = await import('../lib/muse.mjs');
    console.log(museMessage({ repo: f.repo }));
  } else if (cmd === 'check') {
    const b = build(load(file, f.data));
    print(b.errors, 'error');
    print(b.warnings, 'warning');
    console.error(b.errors.length ? 'Fix the errors above.' : 'Passes. ' + (b.bytes / 1024).toFixed(1) + ' KB built.');
    process.exitCode = b.errors.length ? 1 : 0;
  } else if (cmd === 'update') {
    const { update } = await import('../lib/update.mjs');
    const r = update(undefined, { force: true });
    console.error(r.status === 'updated' ? 'Charm Kit updated to ' + r.version + '.' : r.status === 'current' ? 'Charm Kit ' + r.version + ' is the newest release.' : 'Charm Kit did not update: ' + r.reason + '.');
    process.exitCode = r.status === 'failed' ? 1 : 0;
  } else if (cmd === 'build') {
    // Once a day the first build moves Muse's copy of the kit to the newest release, then builds with it.
    const { update } = await import('../lib/update.mjs');
    const u = process.env.CHARM_KIT_UPDATED ? null : update();
    if (u && u.status === 'updated') {
      console.error('Charm Kit updated to ' + u.version + '.');
      const { spawnSync } = await import('node:child_process');
      const again = spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit', env: { ...process.env, CHARM_KIT_UPDATED: '1' } });
      process.exitCode = again.status ?? 1;
      return;
    }
    const b = build(load(file, f.data));
    print(b.errors, 'error');
    print(b.warnings, 'warning');
    if (b.errors.length) { process.exitCode = 1; return; }
    if (f.out) { writeFileSync(f.out, b.html); console.error('Wrote ' + f.out + ', ' + (b.bytes / 1024).toFixed(1) + ' KB.'); }
    else process.stdout.write(b.html);
  } else if (cmd === 'template') {
    const src = readFileSync(file, 'utf8');
    if (!hasSlots(src)) throw new Error(file + ' has no {{slots}}, so there is nothing for an agent to fill. Use build instead.');
    const b = build(fill(src, sampleFor(file) || {}));
    print(b.errors, 'error');
    if (b.errors.length) { process.exitCode = 1; return; }
    const body = template(src);
    if (!f.into) return process.stdout.write(body);
    const { text, changed } = intoDoc(f.into, f.name || file.split('/').pop().replace(/\.html?$/, ''), file, body);
    if (f.check) { console.error(changed ? f.into + ' is out of date. Run this again without --check.' : f.into + ' is up to date.'); process.exitCode = changed ? 1 : 0; return; }
    if (changed) writeFileSync(f.into, text);
    console.error(changed ? 'Updated ' + f.into + ', ' + (Buffer.byteLength(body) / 1024).toFixed(1) + ' KB.' : f.into + ' was already up to date.');
  } else if (cmd === 'bundle') {
    const src = readFileSync(file, 'utf8');
    if (!hasSlots(src)) throw new Error(file + ' has no {{slots}}, so there is nothing for a server to fill. Use build instead.');
    const sample = build(fill(src, sampleFor(file) || {}));
    print(sample.errors, 'error');
    const { body, errors } = bundleModule(src, file.split('/').pop());
    print(errors, 'error');
    if (sample.errors.length || errors.length) { process.exitCode = 1; return; }
    if (!f.out) return process.stdout.write(body);
    const old = existsSync(f.out) ? readFileSync(f.out, 'utf8') : null;
    if (f.check) { console.error(old === body ? f.out + ' is up to date.' : f.out + ' is out of date. Run this again without --check.'); process.exitCode = old === body ? 0 : 1; return; }
    writeFileSync(f.out, body);
    // Types beside it, so a TypeScript server imports it with no allowJs.
    if (/\.mjs$/.test(f.out)) writeFileSync(f.out.replace(/\.mjs$/, '.d.mts'), BUNDLE_TYPES);
    console.error('Wrote ' + f.out + ', ' + (Buffer.byteLength(body) / 1024).toFixed(1) + ' KB.');
  } else if (cmd === 'preview') {
    load(file);
    preview(file, { port: f.port || 4567, seed: f.state ? JSON.parse(f.state) : null });
  } else if (cmd === 'shot') {
    const b = build(load(file, f.data));
    print(b.errors, 'error');
    const plan = shotPlan(file, { state: f.state ? JSON.parse(f.state) : null, states: statesFor(file), out: f.out, phone: f.phone });
    const at = await pictures(f);
    for (const p of plan) {
      const shots = shot(b.html, p.out, { seed: p.seed, frame: f.phone ? 'phone' : 'charm', at });
      console.log((p.name ? p.name + ': ' : '') + shots.join('\n  then the bottom: '));
      for (const c of shots.clipped) console.log('  warning: the Charm\'s rounded edge or camera notch hides ' + c + '. Move it in, or drop the line or fill there.');
      for (const w of shots.warnings) console.log('  warning: the widget ' + w);
      for (const e of shots.errors) console.log('  error: the widget ' + e);
      if (shots.errors.length) process.exitCode = 1;
    }
  } else if ((cmd === 'serve' || cmd === 'connect') && process.env.CHARM_KIT_SERVE !== '1') {
    throw new Error(cmd + ' is not available yet.');
  } else if (cmd === 'serve') {
    const { serve, serveWidgets } = await import('../lib/serve.mjs');
    if (!file) return serve();
    const { serverToken } = await import('../lib/token.mjs');
    const token = f.noToken ? undefined : serverToken();
    const { url, source } = await serveWidgets(file, {
      ref: f.ref, host: f.host || '127.0.0.1', port: f.port ?? (Number(process.env.PORT) || 8787),
      token, cert: f.cert, key: f.key, behindHttps: f.behindHttps, noToken: f.noToken,
    });
    console.error('Serving the widgets in ' + source.describe + ' at ' + url + (token ? ', token required' : ''));
    if (f.publicUrl) {
      const { museSetup } = await import('../lib/connect.mjs');
      console.log('\nPaste this into Muse:\n\n' + museSetup(f.publicUrl, { token, name: f.name }) + '\n');
      if (token) console.error('If Muse asks for the key in its own form, paste: ' + token);
    } else {
      console.error('Give your https address with --public-url, or run charm-kit connect URL, for the message to paste into Muse.');
    }
  } else if (cmd === 'connect') {
    const { museSetup } = await import('../lib/connect.mjs');
    if (!file) throw new Error('Give your server\'s https address, such as charm-kit connect https://widgets.example.com');
    const { serverToken } = await import('../lib/token.mjs');
    const token = serverToken();
    console.log(museSetup(file, { token, name: f.name }));
    if (token) console.error('\nIf Muse asks for the key in its own form, paste: ' + token);
  } else if (cmd === 'flow') {
    const { playFlow } = await import('../lib/flow.mjs');
    const r = playFlow(file, { out: f.out, phone: f.phone, at: await pictures(f, f.phone ? [400, 680] : [340, 340]) });
    for (const st of r.steps) {
      if (st.say) console.log('  You say: "' + st.say + '"');
      console.log((st.problems.length ? 'FAIL ' : 'ok   ') + st.name + '  ' + st.pictures.join('  '));
      for (const p of st.problems) console.log('       ' + p);
      for (const w of st.warnings) console.log('       warning: ' + w);
    }
    console.log((r.ok ? 'Every step passed.' : 'Some steps failed.') + ' Open ' + r.review + ' to review it.');
    process.exitCode = r.ok ? 0 : 1;
  } else if (cmd === 'gallery') {
    const { gallery, faceMotions } = await import('../lib/gallery.mjs');
    const { MOTIONS } = await import('../lib/gallery.mjs');
    const one = MOTIONS.some((x) => x.name === f.only) ? f.only : null;
    const made = f.only === 'faces' || one ? await faceMotions(f.out || 'gallery', one) : gallery(f.out || 'gallery');
    for (const p of made) console.log(p);
  } else if (cmd === 'emulator' && file === 'setup') {
    const { setup } = await import('../lib/emulator-setup.mjs');
    await setup();
    console.error('The Charm\'s emulator is ready. charm-kit shot FILE now takes its pictures there.');
  } else if (cmd === 'emulator' && file === 'stop') {
    const emu = await import('../lib/emulator.mjs');
    console.error(emu.stop() ? 'Stopped the Charm device.' : 'No Charm device is running.');
  } else if (cmd === 'emulator') {
    const emu = await import('../lib/emulator.mjs');
    const { watch } = await import('node:fs');
    const tools = emu.sdk();
    if (emu.makeDevice(tools)) console.error('Made the Charm device, ' + emu.AVD + '.');
    const { id, ms, from } = emu.start(tools);
    console.error(from === 'running' ? 'Using the Charm device that is running.'
      : 'Started the Charm device ' + (from === 'snapshot' ? 'from its snapshot' : 'and saved its snapshot for the next start') +
        ' in ' + (ms / 1000).toFixed(1) + ' s. It keeps running after this command: charm-kit emulator stop stops it.');
    const apk = await (await import('../lib/emulator-setup.mjs')).appFile().catch((e) => { console.error('No emulator app to install: ' + e.message); return null; });
    const send = () => {
      const b = build(load(file, f.data));
      print(b.errors, 'error');
      if (b.errors.length) return;
      emu.show(b.html, { apk, tools, id, ask: f.ask || '', name: basename(file) });
      f.ask = '';
      console.error('Showing ' + file + ' on ' + id + '.');
    };
    send();
    if (!emu.mirror(id, tools)) console.error('Install scrcpy (brew install scrcpy) to see the screen in a window.');
    let timer = null;
    watch(file, () => { clearTimeout(timer); timer = setTimeout(send, 150); });
    console.error('Watching ' + file + ' for changes. Ctrl-C to stop.');
  } else if (cmd === 'phone') {
    const { phone } = await import('../lib/phone.mjs');
    await phone(f._[0], f._.slice(1), f);
  } else {
    console.error(HELP);
    process.exitCode = 2;
  }
}

main().catch((e) => { console.error('charm-kit: ' + e.message); process.exitCode = 1; });
