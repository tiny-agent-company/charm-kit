// A store kept in one JSON file, for local work and tests. A real glance reads an MCP server or an API.
//
//   fileStore(path, { data, ttl, actions })
//
// data is where a new file starts. actions maps a change's name to (data, args) => the next data; with none
// given, the one action is "set", which merges args into the data.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { glanceState, nextState } from '../glance.mjs';

export function fileStore(path, { data = {}, ttl = null, actions } = {}) {
  const changes = actions || { set: (d, args) => ({ ...d, ...args }) };
  const load = () => existsSync(path)
    ? glanceState(JSON.parse(readFileSync(path, 'utf8')))
    : glanceState({ version: 0, asOf: new Date().toISOString(), ttl, data });
  return {
    read: async () => load(),
    act: async (action, args) => {
      const change = changes[action];
      if (typeof change !== 'function') throw new Error('No change named ' + action + '. This store takes: ' + Object.keys(changes).join(', ') + '.');
      const now = load();
      const next = nextState(now, change(now.data, args));
      writeFileSync(path + '.tmp', JSON.stringify(next));
      renameSync(path + '.tmp', path);
      return next;
    },
  };
}
