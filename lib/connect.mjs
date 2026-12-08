// charm-kit connect: the message you paste into Muse to add your widget server, so you never fill in
// a connector form. Muse reads it, adds the server, and keeps the rule for showing widgets.

// The token rides in the address as ?key=, since Muse adds a connector from a URL alone.
export function museSetup(url, { token, name = 'my-widgets' } = {}) {
  const address = new URL(url);
  if (address.protocol !== 'https:') throw new Error('Muse reaches your server over the internet, so give its https address.');
  if (!address.pathname.endsWith('/mcp')) address.pathname = address.pathname.replace(/\/?$/, '/mcp');
  if (token) address.searchParams.set('key', token);

  return `Add the remote MCP server ${address} as a connector named ${name}. It needs no sign-in. Then list its tools and check that list_widgets and show_widget are there.

From now on, when I ask to see one of my widgets, call show_widget with its name, then call widget.create_html_widget with the html, display_text and fallback_text it returns, exactly as they come back, and present_now true. When you don't know the name, call list_widgets first. Save this as a lasting rule in your brain.

Do this quietly, then tell me in one line that my widgets are ready.`;
}
