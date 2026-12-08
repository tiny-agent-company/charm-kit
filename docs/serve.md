# charm-kit serve

A ready-made MCP server that answers with widgets from a folder or a git repository. Use it to try the pattern before you add it to your own server.

## Show your widgets on the Charm

`charm-kit serve` with a folder or a git repository starts an MCP server that Muse connects to. Say "Show my focus timer" on the Charm, and Muse asks the server for the widget and draws it. Nothing goes through a phone or a cable.

Day one takes three steps. Open a tunnel to get an https address for your computer, then serve your widgets with that address:

```console
$ cloudflared tunnel --url http://localhost:8787
...  https://quiet-river-1234.trycloudflare.com
$ charm-kit serve ./widgets --public-url https://quiet-river-1234.trycloudflare.com
Serving the widgets in /home/you/widgets at http://127.0.0.1:8787/mcp, token required

Paste this into Muse:

Add the remote MCP server https://quiet-river-1234.trycloudflare.com/mcp?key=... as a connector named my-widgets. ...
```

Paste the message into Muse. Muse adds the connector and keeps a rule to call `show_widget` whenever you ask for a widget, so you never fill in a connector form. After that, change a widget and ask for it again: the server reads the file on every call, so there is nothing to rebuild or reconnect.

The token locks the server. The kit makes one the first time and keeps it in `~/.config/charm-kit/token`, readable only by you, so a restart keeps the connector working. Set `CHARM_KIT_TOKEN` to use your own. `charm-kit connect URL` prints the message again for a new address.

The server has two tools. `list_widgets` names the widgets: `focus-timer.html` is `focus-timer`. `show_widget` builds one and returns the three things `widget.create_html_widget` takes: `html`, `display_text` and `fallback_text`. It can start the widget in a state from `focus-timer.states.json`, fill its slots from `data` or `focus-timer.sample.json`, and read any branch, tag or commit when the widgets live in git. The widget's `<title>` names the card, and `<meta name="description">` is what Muse says when it can't draw it. Every widget is checked as it is built, so one that fails `check` never reaches the Charm.

Point it at a repository and a push is live on the next call:

```console
$ charm-kit serve https://github.com/you/widgets.git --ref main
```

### Host your own

Muse reaches the server over HTTPS from the internet, and the server won't send anything in the clear over a network. Run it one of three ways:

- **From your own computer, while you build.** Leave the server on `127.0.0.1` and open a tunnel that gives it an https address. `cloudflared tunnel --url http://localhost:8787` needs no account, and `ngrok http 8787` and `tailscale funnel 8787` work too. Stop the tunnel, and the server is private again.
- **With your own certificate**, on any machine you can reach: `charm-kit serve ./widgets --host 0.0.0.0 --cert cert.pem --key key.pem`. `tailscale cert` or Let's Encrypt gives you one.
- **Behind a host that serves HTTPS**, such as Fly.io, Render or Railway: `charm-kit serve ./widgets --host 0.0.0.0 --behind-https`. The port comes from `$PORT`. With your widgets in a repository, the host needs only this repository, Node 18 and git, and this start command: `node bin/charm-kit.mjs serve https://github.com/you/widgets.git --host 0.0.0.0 --behind-https`.

The server takes the token as a bearer token, or in the address as `?key=TOKEN`, which is how the Muse message carries it. It keeps no state and no logs, and serves with no token only when you pass `--no-token`. On your own computer, with no token, it refuses any request from a web page, so a site you visit can't reach it.
