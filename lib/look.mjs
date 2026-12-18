// Where charm-kit shot and flow take their pictures: on the Charm's emulator, in Android's own WebView inside the page Muse
// builds round a widget, or in headless Chrome inside the kit's drawing of the Charm. The emulator is the default when it
// can start, and Chrome takes over when it cannot. The phone's frame is drawn in Chrome alone.
import { chromePictures } from './preview.mjs';

const ON = ['auto', 'emulator', 'chrome'];

const chrome = (frame, size) => chromePictures(frame, size);

// The emulator, started from its snapshot when no device runs. Throws with the reason when it cannot start.
export async function emulator(emu = null) {
  emu = emu || { ...await import('./emulator.mjs'), appFile: (await import('./emulator-setup.mjs')).appFile };
  const tools = emu.sdk();
  emu.makeDevice(tools);
  const { id, from, ms } = emu.start(tools);
  const apk = await (emu.appFile ? emu.appFile() : Promise.resolve(emu.APK)).catch(() => null);
  if (!emu.appReady(tools, id, apk)) throw new Error('the device has no emulator app and none could be found or downloaded; run charm-kit emulator setup');
  return {
    name: 'emulator',
    where: 'on the emulator',
    started: from === 'running' ? null : 'Started the Charm device ' + (from === 'snapshot' ? 'from its snapshot' : 'and saved its snapshot') + ' in ' + (ms / 1000).toFixed(1) + ' s.',
    look(html, opts) { return emu.look(html, opts, { tools, id, apk }); },
  };
}

// Pick where to take pictures. on is 'auto', 'emulator' or 'chrome'. With 'auto' the emulator is used when it can
// start, and note() hears why Chrome took over when it cannot.
// size is Chrome's window, which a flow sets wider than a shot.
export async function looker({ on = 'auto', phone = false, size = null, note = () => {}, emu = null } = {}) {
  if (!ON.includes(on)) throw new Error('Pictures are taken on the emulator or in Chrome, not ' + on + '.');
  if (phone) {
    if (on === 'emulator') throw new Error('The emulator is the Charm alone. Leave out --emulator to take the phone\'s pictures in Chrome.');
    return chrome('phone', size);
  }
  if (on === 'chrome') return chrome('charm', size);
  try {
    return await emulator(emu);
  } catch (e) {
    if (on === 'emulator') throw new Error('The Charm\'s emulator could not start: ' + e.message);
    note('Taking pictures in Chrome, since the Charm\'s emulator could not start: ' + e.message);
    return chrome('charm', size);
  }
}
