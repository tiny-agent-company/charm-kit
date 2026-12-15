// A store behind your own HTTP API. A read is GET url?args; a change is POST url with { action, args }.
//
//   apiStore({ url, headers, toState })
//
// The API answers with ck.glance/1 ({ version, asOf, ttl, data }), or toState(json, args) turns its answer into one.
// headers carries your API's key; the kit never stores it.
const query = (args) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(args || {})) if (v != null) q.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
  const s = q.toString();
  return s ? '?' + s : '';
};

export function apiStore({ url, headers = {}, toState = (j) => j }) {
  if (!/^https:\/\/|^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url || '')) throw new Error('Give the API\'s https address. Plain http works only on this computer.');
  async function call(target, init, args) {
    const res = await fetch(target, { ...init, headers: { accept: 'application/json', ...headers, ...(init.headers || {}) } });
    const body = await res.text();
    if (!res.ok) throw new Error('The API answered ' + res.status + (body ? ': ' + body.slice(0, 200) : '') + '.');
    let json;
    try { json = JSON.parse(body); } catch { throw new Error('The API did not answer with JSON.'); }
    return toState(json, args);
  }
  return {
    read: (args) => call(url + query(args), { method: 'GET' }, args),
    act: (action, args) => call(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, args }) }, args),
  };
}
