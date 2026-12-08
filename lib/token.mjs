// The token that locks your widget server. CHARM_KIT_TOKEN wins; otherwise the kit makes one the first
// time and keeps it, readable only by you, so a restart doesn't break the connector Muse already has.
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export function tokenPath() {
  return join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'charm-kit', 'token');
}

export function serverToken() {
  if (process.env.CHARM_KIT_TOKEN) return process.env.CHARM_KIT_TOKEN;
  const path = tokenPath();
  if (!existsSync(path)) {
    mkdirSync(join(path, '..'), { recursive: true, mode: 0o700 });
    writeFileSync(path, randomBytes(24).toString('hex') + '\n', { mode: 0o600 });
  }
  return readFileSync(path, 'utf8').trim();
}
