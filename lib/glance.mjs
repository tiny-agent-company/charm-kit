// ck.glance/1: the one shape every store answers in, so a glance never cares where its data lives.
//
//   { schema: 'ck.glance/1', version, asOf, ttl, data }
//
// version rises with every change. asOf is when the data was read, as an ISO time. ttl is how many seconds the
// data stays fresh, or null when it never goes stale. data is what the glance draws.
export const SCHEMA = 'ck.glance/1';

const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Check a state a store returned and give it back whole, or throw a sentence saying what is wrong.
export function glanceState(s) {
  if (!plain(s)) throw new Error('A glance state is an object: { version, asOf, ttl, data }.');
  if (s.schema !== undefined && s.schema !== SCHEMA) throw new Error('This glance state is ' + s.schema + '; the kit reads ' + SCHEMA + '.');
  if (!Number.isInteger(s.version) || s.version < 0) throw new Error('version is a whole number, 0 or more, that rises with every change.');
  const at = Date.parse(s.asOf);
  if (typeof s.asOf !== 'string' || Number.isNaN(at)) throw new Error('asOf is when the data was read, as an ISO time such as 2026-12-15T10:02:00Z.');
  const ttl = s.ttl === undefined ? null : s.ttl;
  if (ttl !== null && (!Number.isInteger(ttl) || ttl <= 0)) throw new Error('ttl is how many seconds the data stays fresh, more than 0, or null when it never goes stale.');
  if (!plain(s.data)) throw new Error('data is an object: what the glance draws.');
  return { schema: SCHEMA, version: s.version, asOf: new Date(at).toISOString(), ttl, data: s.data };
}

// A new state from the last one: data changed, version one higher, read now.
export function nextState(s, data, now = new Date()) {
  const last = s ? glanceState(s) : { version: 0, ttl: null };
  return glanceState({ version: last.version + 1, asOf: now.toISOString(), ttl: last.ttl, data });
}

// The seed a glance starts from: its data, with the state's version and times under ckGlance, where ck.asOf reads them.
export function seedOf(s) {
  const g = glanceState(s);
  return { ...g.data, ckGlance: { version: g.version, asOf: g.asOf, ttl: g.ttl } };
}

export function isFresh(s, now = Date.now()) {
  const g = glanceState(s);
  return g.ttl === null || Date.parse(g.asOf) + g.ttl * 1000 > now;
}
