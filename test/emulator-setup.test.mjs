import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appFile, appUrl, builtVersion, systemImage } from '../lib/emulator-setup.mjs';
import { APP_VERSION } from '../lib/emulator.mjs';

const zip = Buffer.from([0x50, 0x4b, 0x03, 0x04, 1, 2, 3]);
const temp = () => mkdtempSync(join(tmpdir(), 'ck-setup-'));
const built = (versionCode) => {
  const d = temp(), apk = join(d, 'app-debug.apk');
  writeFileSync(apk, zip);
  writeFileSync(join(d, 'output-metadata.json'), JSON.stringify({ elements: [{ versionCode }] }));
  return apk;
};
const answer = (status, body = zip) => async () => ({ ok: status === 200, status, arrayBuffer: async () => body });
const fresh = () => { process.env.CHARM_KIT_CACHE = temp(); };

test('the kit asks for the version of the app its build file names, so CI publishes the one the kit downloads', () => {
  const gradle = readFileSync(new URL('../emulator/android/app/build.gradle.kts', import.meta.url), 'utf8');
  assert.equal(Number(/versionCode = (\d+)/.exec(gradle)[1]), APP_VERSION);
  assert.equal(appUrl(2), 'https://github.com/tiny-agent-company/charm-kit/releases/download/emulator-app-2/charm-kit-emulator.apk');
});

test('an app built in this checkout at the version the kit needs is used as it is, with nothing downloaded', async () => {
  fresh();
  const apk = built(APP_VERSION);
  assert.equal(builtVersion(apk), APP_VERSION);
  assert.equal(await appFile({ built: apk, get: () => assert.fail('downloaded') }), apk);
});

test('with no app built, or an older one, the published app is downloaded once and kept', async () => {
  fresh();
  let asked = 0;
  const get = async (url) => { asked++; assert.equal(url, appUrl()); return answer(200)(); };
  const first = await appFile({ built: built(APP_VERSION - 1), get });
  assert.deepEqual(readFileSync(first), zip);
  assert.equal(await appFile({ built: '/nowhere/app.apk', get }), first);
  assert.equal(asked, 1);
});

test('a download that fails, or is not an app, says so and keeps nothing', async () => {
  fresh();
  await assert.rejects(appFile({ built: '/nowhere/app.apk', get: answer(404) }), /could not download the emulator app .* \(404\)/);
  await assert.rejects(appFile({ built: '/nowhere/app.apk', get: answer(200, Buffer.from('<html>')) }), /is not an app/);
  assert.equal(existsSync(join(process.env.CHARM_KIT_CACHE, 'emulator-app-' + APP_VERSION + '.apk')), false);
});

test('setup installs the Android image for the computer\'s processor', () => {
  assert.equal(systemImage('arm64'), 'system-images;android-36;google_apis;arm64-v8a');
  assert.equal(systemImage('x64'), 'system-images;android-36;google_apis;x86_64');
});
