// show_glance, glance_read and glance_act: the tools a connector serves so Muse shows a glance with data from a store.
//
//   glanceTools(source, glances)
//
// source is where the widgets live (lib/widgets.mjs). glances names each glance this server shows:
//
//   { cart: { widget: 'cart', store, description: 'The shopper cart' } }
//
// A store is anything with read(args), and act(action, args) when the glance takes changes. Each returns a
// ck.glance/1 state (lib/glance.mjs), so a glance draws the same whether the store is a file, an API or an agent.
import { glanceState, seedOf } from './glance.mjs';
import { widgetTools } from './widget-tools.mjs';

export function glanceTools(source, glances) {
  const names = Object.keys(glances || {});
  if (!names.length) throw new Error('Name at least one glance: { NAME: { widget, store } }.');
  for (const n of names) {
    const g = glances[n];
    if (!g || typeof g.widget !== 'string' || !g.store || typeof g.store.read !== 'function') throw new Error('Glance ' + n + ' needs a widget name and a store with read(args).');
  }
  const show = widgetTools(source).find((t) => t.name === 'show_widget').run;

  const glance = (name) => {
    const g = glances[name];
    if (!g) throw new Error('No glance named ' + name + '. This server shows: ' + names.join(', ') + '.');
    return g;
  };
  const drawn = async (g, state) => ({ ...(await show({ name: g.widget, state: seedOf(state), data: state.data })), version: state.version, asOf: state.asOf });
  const name = { type: 'string', enum: names, description: names.map((n) => n + (glances[n].description ? ': ' + glances[n].description : '')).join('; ') };
  const args = { type: 'object', description: 'What the store needs to find the data, such as an id' };
  const shown = 'Pass html, display_text and fallback_text to widget.create_html_widget exactly as they come back.';

  return [
    {
      name: 'show_glance',
      description: 'Read a glance\'s data from its store and build the glance for the Charm. ' + shown,
      inputSchema: { type: 'object', properties: { name, args }, required: ['name'] },
      run: async ({ name, args }) => { const g = glance(name); return drawn(g, glanceState(await g.store.read(args || {}))); },
    },
    {
      name: 'glance_read',
      description: 'Read a glance\'s data alone, as { version, asOf, ttl, data }, without building it.',
      inputSchema: { type: 'object', properties: { name, args }, required: ['name'] },
      run: async ({ name, args }) => glanceState(await glance(name).store.read(args || {})),
    },
    {
      name: 'glance_act',
      description: 'Change a glance\'s data, such as when the person says "remove the mug", and build the changed glance. ' + shown,
      inputSchema: { type: 'object', properties: { name, action: { type: 'string', description: 'The change, as the glance names it' }, args }, required: ['name', 'action'] },
      run: async ({ name, action, args }) => {
        const g = glance(name);
        if (typeof g.store.act !== 'function') throw new Error('Glance ' + name + ' only shows its data; it takes no changes.');
        const next = glanceState(await g.store.act(action, args || {}));
        // The change is in the store now, so a glance that fails to draw must not read as a change that failed.
        try { return await drawn(g, next); }
        catch (e) { throw new Error('The change was kept (version ' + next.version + '), but the glance could not be drawn, so do not make it again. ' + e.message); }
      },
    },
  ];
}
