import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browsers } from '../lib/preview.mjs';
import { existsSync } from 'node:fs';
import { galleryProblems } from '../lib/gallery.mjs';

const chrome = browsers().find((b) => b && (b.includes('/') ? existsSync(b) : true));

test('every Charm picture in the gallery fits the screen, and the edge and notch hide nothing', { skip: !chrome && 'no Chrome' }, () => {
  assert.deepEqual(galleryProblems(), []);
});
