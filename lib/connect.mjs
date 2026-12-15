// charm-kit connect: the message you paste into Muse to add your widget or glance server, so you never fill in
// a connector form by hand. Muse reads it, adds the server, and keeps the rules for showing what it serves.

// The token rides in the address as ?key=, since Muse adds a connector from a URL. Muse may still ask for it in its
// own key form (seen 2026-12-15): the message names that, and the command prints the key for the person.
export function museSetup(url, { token, name = 'my-widgets' } = {}) {
  const address = new URL(url);
  if (address.protocol !== 'https:') throw new Error('Muse reaches your server over the internet, so give its https address.');
  if (!address.pathname.endsWith('/mcp')) address.pathname = address.pathname.replace(/\/?$/, '/mcp');
  if (token) address.searchParams.set('key', token);
  const show = 'call widget.create_html_widget with the html, display_text and fallback_text it returns, exactly as they come back, and present_now true';

  return `Add the remote MCP server ${address} as a connector named ${name}. It needs no sign-in.${token ? ' If you ask me for its key in your own form, I will paste it there.' : ''} Then list its tools.

From now on, follow these rules for ${name}, and save them as lasting rules in your brain:
- When I ask to see one of my widgets, call show_widget with its name, then ${show}. When you don't know the name, call list_widgets first.
- When it has show_glance: when I ask to see one of its glances, call show_glance with the glance's name, then ${show}. When I change what a glance shows, such as "add stamps" or "2 is done", call glance_act with the glance's name, the change and its details, and show what it returns the same way. If glance_act says the change was kept, don't make it again.

Do this quietly, then tell me in one line that ${name} is ready and what it serves.`;
}
