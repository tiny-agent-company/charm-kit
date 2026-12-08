import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// serve and connect are held back from the CLI until they are documented again.
process.env.CHARM_KIT_SERVE = '1';

// Talk to `charm-kit serve` the way an agent does: one JSON-RPC message per line over stdio.
function session(messages) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [fileURLToPath(new URL('../bin/charm-kit.mjs', import.meta.url)), 'serve']);
    let out = '';
    const want = messages.filter((m) => m.id !== undefined).length;
    p.stdout.on('data', (d) => {
      out += d;
      // Only whole lines: a long reply can arrive in several chunks, and its last line is not done until its newline.
      const lines = out.split('\n').slice(0, -1).filter(Boolean);
      if (lines.length >= want) { p.kill(); resolve(lines.map((l) => JSON.parse(l))); }
    });
    p.on('error', reject);
    for (const m of messages) p.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n');
  });
}

test('an agent lists the four tools and builds a widget through them', async () => {
  const [init, list, guide, bad, good] = await session([
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '0' } } },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' },
    { id: 3, method: 'tools/call', params: { name: 'guide', arguments: {} } },
    { id: 4, method: 'tools/call', params: { name: 'check', arguments: { html: '<!-- charm-kit --><div class="ck" id="a"></div><script>var i = new Image();</script>' } } },
    { id: 5, method: 'tools/call', params: { name: 'build', arguments: { html: '<!-- charm-kit --><div class="ck ck-field ck-sea"><p>Hello</p></div>' } } },
  ]);
  assert.equal(init.result.serverInfo.name, 'charm-kit');
  assert.deepEqual(list.result.tools.map((t) => t.name), ['guide', 'codebook', 'check', 'build']);
  assert.match(guide.result.content[0].text, /The first time, ask the person which connected agent to use/);
  assert.equal(bad.result.isError, true);
  assert.match(bad.result.content[0].text, /broken image/);
  assert.doesNotMatch(good.result.content[0].text, /\n/);
  assert.match(good.result.content[0].text, /Hello/);
});
