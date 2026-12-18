// Getting the Charm's emulator ready on a computer: the emulator app, built by CI and published once for each version
// of it, and `charm-kit emulator setup`, which installs on a Mac everything the emulator needs and starts it once.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { APK, APP_VERSION, sdk, sdkRoots, makeDevice, start, stop, readyApp, installedVersion, forgetSnapshots } from './emulator.mjs';

const REPO = 'https://github.com/tiny-agent-company/charm-kit';
// Each version of the app is published once, as the release emulator-app-N, when the change that raised it lands.
export const appUrl = (n = APP_VERSION) => REPO + '/releases/download/emulator-app-' + n + '/charm-kit-emulator.apk';
export const cacheDir = () => process.env.CHARM_KIT_CACHE ||
  (process.platform === 'darwin' ? join(homedir(), 'Library/Caches/charm-kit') : join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'charm-kit'));

// The versionCode of the app built in this checkout, from the file Gradle writes beside it, or 0.
export function builtVersion(apk = APK) {
  try { return JSON.parse(readFileSync(join(dirname(apk), 'output-metadata.json'), 'utf8')).elements[0].versionCode || 0; } catch { return 0; }
}

// An app file this kit can install: one built here, if it is the version the kit needs, else the published one,
// downloaded once into the cache.
export async function appFile({ get = fetch, built = APK } = {}) {
  if (existsSync(built) && builtVersion(built) >= APP_VERSION) return built;
  const cached = join(cacheDir(), 'emulator-app-' + APP_VERSION + '.apk');
  if (existsSync(cached)) return cached;
  let r;
  try { r = await get(appUrl()); } catch (e) { throw new Error('could not download the emulator app from ' + appUrl() + ': ' + e.message); }
  if (!r.ok) throw new Error('could not download the emulator app from ' + appUrl() + ' (' + r.status + ')' +
    (r.status === 404 ? '. This version is not published yet; build it from the kit: cd emulator/android && ./gradlew assembleDebug' : ''));
  const bytes = Buffer.from(await r.arrayBuffer());
  if (bytes.length < 4 || bytes.readUInt32BE(0) !== 0x504b0304) throw new Error('the file at ' + appUrl() + ' is not an app');
  mkdirSync(cacheDir(), { recursive: true });
  writeFileSync(cached + '.part', bytes);
  renameSync(cached + '.part', cached);
  return cached;
}

const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', ...opts });
const has = (cmd) => run('which', [cmd]).status === 0;

// The Android image for this computer's processor.
export const systemImage = (arch = process.arch) => 'system-images;android-36;google_apis;' + (arch === 'arm64' ? 'arm64-v8a' : 'x86_64');
// What the emulator needs from the Android SDK, each with the folder that shows it is there.
export const PACKAGES = (arch) => [['platform-tools', 'platform-tools'], ['emulator', 'emulator'],
  [systemImage(arch), systemImage(arch).split(';').join('/')]];

// The SDK's root and its command-line tools: ANDROID_HOME when set, else the first usual place that has them.
function sdkTools() {
  const root = sdkRoots().find((r) => existsSync(join(r, 'cmdline-tools'))) || process.env.ANDROID_HOME || null;
  if (!root) return null;
  const bin = (name) => [join(root, 'cmdline-tools/latest/bin', name)].find(existsSync) || (has(name) ? name : null);
  return { root, sdkmanager: bin('sdkmanager'), avdmanager: bin('avdmanager') };
}

// A JDK that runs Android's command-line tools, as JAVA_HOME, or null.
function javaHome() {
  if (process.env.JAVA_HOME && existsSync(join(process.env.JAVA_HOME, 'bin/java'))) return process.env.JAVA_HOME;
  const r = run('/usr/libexec/java_home', ['-v', '17+']);
  if (r.status === 0 && r.stdout.trim()) return r.stdout.trim();
  const brewed = (run('brew', ['--prefix', 'openjdk@21']).stdout || '').trim();
  const home = brewed && join(brewed, 'libexec/openjdk.jdk/Contents/Home');
  return home && existsSync(join(home, 'bin/java')) ? home : null;
}

// Install on a Mac what the Charm's emulator needs, skipping what is there: a JDK for Android's tools, the tools, the
// emulator, the platform tools and the Android 16 image, scrcpy for the window, and the emulator app. Then make the
// device and start it once, which saves the snapshot every later start begins from. say() hears each step.
export async function setup({ say = (m) => console.error(m) } = {}) {
  if (process.platform !== 'darwin') {
    throw new Error('charm-kit emulator setup installs on a Mac. Elsewhere, install the Android SDK command-line tools and run: sdkmanager ' +
      PACKAGES().map(([p]) => '"' + p + '"').join(' '));
  }
  if (!has('brew')) throw new Error('setup installs with Homebrew. Install it from https://brew.sh, then run charm-kit emulator setup again.');
  const brew = (...args) => {
    say('  brew ' + args.join(' '));
    if (run('brew', args, { stdio: 'inherit' }).status !== 0) throw new Error('brew ' + args.join(' ') + ' did not finish.');
  };

  let java = javaHome();
  if (java) say('Java: ready.'); else { say('Java: installing, for Android\'s tools.'); brew('install', 'openjdk@21'); java = javaHome(); }
  if (!java) throw new Error('Java did not install. Install a JDK 17 or later and run setup again.');
  const env = { ...process.env, JAVA_HOME: java };

  let tools = sdkTools();
  if (tools && tools.sdkmanager) say('Android command-line tools: ready, in ' + tools.root + '.');
  else { say('Android command-line tools: installing.'); brew('install', '--cask', 'android-commandlinetools'); tools = sdkTools(); }
  if (!tools || !tools.sdkmanager) throw new Error('Android\'s command-line tools did not install.');

  const missing = PACKAGES().filter(([, dir]) => !existsSync(join(tools.root, dir))).map(([p]) => p);
  if (!missing.length) say('The emulator and the Android 16 image: ready.');
  else {
    say('The emulator and the Android 16 image: installing ' + missing.join(', ') + '. The image is about 1.5 GB.');
    run(tools.sdkmanager, ['--sdk_root=' + tools.root, '--licenses'], { env, input: 'y\n'.repeat(30) });
    const r = run(tools.sdkmanager, ['--sdk_root=' + tools.root, ...missing], { env, stdio: ['ignore', 'inherit', 'inherit'] });
    if (r.status !== 0) throw new Error('sdkmanager could not install ' + missing.join(', ') + '.');
  }

  if (has('scrcpy')) say('scrcpy, for the window: ready.');
  else { say('scrcpy, for the window: installing.'); try { brew('install', 'scrcpy'); } catch { say('  scrcpy did not install: pictures still work, without a window.'); } }

  say('The emulator app: getting version ' + APP_VERSION + '.');
  const apk = await appFile();
  say('  ' + apk);

  process.env.ANDROID_HOME = process.env.ANDROID_HOME || tools.root;
  const android = sdk();
  android.avdmanager = existsSync(android.avdmanager) ? android.avdmanager : tools.avdmanager;
  if (makeDevice(android, env)) say('The Charm device: made.'); else say('The Charm device: ready.');
  // The snapshot holds the app, so every start has it at once, with no install and no download. A snapshot saved
  // without it, or with an older one, is made again.
  if (stop(android)) say('Stopped the running device, to check its snapshot.');
  const prepare = (adb) => readyApp(adb, apk);
  let { id, ms, from } = start(android, { prepare });
  const version = () => installedVersion((...a) => spawnSync(android.adb, ['-s', id, ...a], { encoding: 'utf8' }));
  if (from === 'snapshot' && version() < APP_VERSION) {
    say('Its snapshot has no emulator app, or an older one. Saving it again with the app: Android boots once, about 20 s.');
    stop(android);
    forgetSnapshots();
    ({ id, ms, from } = start(android, { prepare }));
  }
  say('Started ' + id + ' in ' + (ms / 1000).toFixed(1) + ' s' + (from === 'snapshot' ? ' from its snapshot' : ', and saved the snapshot every later start begins from') + ', with the app in it.');
  return { apk, id };
}
