// list_widgets and show_widget: the tools that put your own widgets on the Charm. Muse calls
// show_widget and passes what it returns straight to widget.create_html_widget.
//
// A widget is NAME.html, beside its optional NAME.sample.json (data for its {{slots}}) and
// NAME.states.json (named starting states). Its <title> is the card's name in Muse, and its
// <meta name="description"> is what Muse says where it can't draw the widget.
import { build } from './build.mjs';
import { fill, hasSlots } from './slots.mjs';

const NAME = /^[\w-]+$/;

const attr = (src, re) => (src.match(re)?.[1] || '').replace(/\s+/g, ' ').trim();
const TITLE = /<title[^>]*>([\s\S]*?)<\/title>\s*/i;
const DESCRIPTION = /<meta\s+name=["']description["']\s+content=["']([^"']*)["'][^>]*>\s*/i;
const unlabelled = (src) => src.replace(TITLE, '').replace(DESCRIPTION, '');
const spoken = (name) => name.replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());

// The seed rides in as a script before the widget, where ck.state() reads it.
const seedTag = (seed) => '<script>var CK_SEED=' + JSON.stringify(seed).replace(/</g, '\\u003c') + ';</script>';

export function widgetTools(source) {
  const json = async (path, ref) => { const t = await source.read(path, ref); return t == null ? null : JSON.parse(t); };

  async function show({ name, ref, state, data }) {
    if (typeof name !== 'string' || !NAME.test(name)) throw new Error('Name a widget, such as "focus-timer". list_widgets has the names.');
    if (ref && !source.refs) throw new Error('This server reads a folder, which has no branches. Leave out ref.');
    const src = await source.read(name + '.html', ref);
    if (src == null) throw new Error('No widget named ' + name + '. list_widgets has the names.');

    let seed = state && typeof state === 'object' ? state : null;
    if (typeof state === 'string') {
      const states = await json(name + '.states.json', ref);
      seed = states?.[state];
      if (!seed) throw new Error(name + ' has no state named ' + state + '.' + (states ? ' It has: ' + Object.keys(states).join(', ') + '.' : ''));
    }
    const body = unlabelled(src);
    const filled = hasSlots(body) ? fill(body, data || (await json(name + '.sample.json', ref)) || {}) : body;
    const b = build(seed ? seedTag(seed) + filled : filled);
    if (b.errors.length) throw new Error(name + ' does not pass the kit\'s checks:\n' + b.errors.map((e) => '- ' + e.msg).join('\n'));

    const display = attr(src, TITLE) || spoken(name);
    return { html: b.html, display_text: display, fallback_text: attr(src, DESCRIPTION) || display };
  }

  return [
    {
      name: 'list_widgets',
      description: 'The widgets this server can show on the Charm, by name.',
      inputSchema: { type: 'object', properties: { ref: { type: 'string', description: 'A branch, tag or commit, when the widgets come from a git repository' } } },
      run: async ({ ref }) => ({ widgets: await source.names(ref) }),
    },
    {
      name: 'show_widget',
      description: 'Build a widget for the Charm. Pass html, display_text and fallback_text to widget.create_html_widget exactly as they come back.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'The widget, as list_widgets names it' },
          ref: { type: 'string', description: 'A branch, tag or commit, when the widgets come from a git repository' },
          state: { description: 'Where the widget starts: a state named in its NAME.states.json, or an object of state', anyOf: [{ type: 'string' }, { type: 'object' }] },
          data: { type: 'object', description: 'Values for its {{slots}}; its NAME.sample.json if left out' },
        },
        required: ['name'],
      },
      outputSchema: {
        type: 'object',
        properties: { html: { type: 'string' }, display_text: { type: 'string' }, fallback_text: { type: 'string' } },
        required: ['html', 'display_text', 'fallback_text'],
      },
      run: show,
    },
  ];
}
