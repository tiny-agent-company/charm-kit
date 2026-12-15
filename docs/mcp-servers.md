# Widgets from an MCP server

How a server fills a widget with its own data, and how to test a whole conversation.

## Widgets your agent fills in

Most widgets are built once. Some need new data every turn — search results, a list of orders, and so on. For those, you write the widget with slots, and your agent fills them in each turn:

```html
<div class="h">{{title}}</div>
<!-- ck-each products: One row per product. Copy the whole row for each product. -->
<div class="w" data-id="{{product_id}}">{{name}} <!-- ck-if was_price_text --><s>{{was_price_text}}</s><!-- /ck-if --></div>
<!-- /ck-each End of the row. -->
```

To try it, put sample data next to the widget (`product-list.sample.json`). `preview`, `shot`, and `build` will use it, so you can see the widget with real-looking data.

A widget can be in more than one state: browsing, at checkout, done. List them in a states file next to it, and `shot` takes a picture of each one, so you see every screen and not just the first:

```json
{ "browse": { "step": "browse", "added": [] }, "checkout": { "step": "checkout", "added": ["cone", "mug"] } }
```

`charm-kit shot shop.html` then writes `shop-charm-browse.png` and `shop-charm-checkout.png`. `--state` still takes one picture of the state you give it.

When it looks right, `charm-kit template product-list.html` prints what your MCP server hands its agent: the slots in capitals, one row to copy, and the rest on one line. `--into SKILL.md --name product-list` puts it into your skill between two marker lines and adds a hash, so a test on your side can tell if someone edits the copy by hand. `--check` tells you when the copy is out of date.

## Serve your widget from your server

A template in your skill reaches Muse only as fast as Muse refreshes its copy of the skill, and the agent still copies it by hand. If your MCP server already has the data, let the server fill the widget instead. Every result then carries the finished widget, and a change to it is live the moment you deploy.

```console
$ charm-kit bundle product-list.html --out server/product-list.widget.mjs
Wrote server/product-list.widget.mjs, 5.4 KB.
```

The module has no imports, so your server doesn't need the kit installed:

```js
import { fill } from './product-list.widget.mjs';

return { products, widget: { html: fill({ title: 'Pour-over coffee', products }) } };
```

`fill` escapes every value and turns it into the plain ASCII Muse accepts, so the result is the same as `build` makes from that data. Your skill then says one thing: pass `widget.html` to `widget.create_html_widget` as it is. Commit the module and add `charm-kit bundle product-list.html --out server/product-list.widget.mjs --check` to your tests, so a stale copy fails them.

## Glances with a store behind them

A glance whose data lives somewhere else, such as a cart, an order or a balance, gets three tools from `glanceTools`:

```js
import { folder } from 'charm-kit/lib/widgets.mjs';
import { glanceTools } from 'charm-kit/lib/glance-tools.mjs';
import { fileStore } from 'charm-kit/lib/stores/file.mjs';

const tools = glanceTools(folder('widgets'), {
  cart: { widget: 'cart', description: 'The cart', store: fileStore('cart.json', { ttl: 300, actions: { add: (d, a) => ({ items: [...d.items, a.item] }) } }) },
});
```

- `show_glance` reads the store and returns the glance for `widget.create_html_widget`.
- `glance_read` returns the data alone.
- `glance_act` applies a change, such as when the person says "add the filters", and returns the changed glance.

A store is anything with `read(args)`, and `act(action, args)` when the glance takes changes. Each returns `{ version, asOf, ttl, data }`, the `ck.glance/1` shape in `lib/glance.mjs`, and a store that returns anything else never reaches the Charm. `fileStore` is for local work and tests. A real glance reads your own API or another MCP server, such as one in front of Claude, Codex or Gemini:

```js
import { apiStore } from 'charm-kit/lib/stores/api.mjs';
import { mcpStore } from 'charm-kit/lib/stores/mcp.mjs';

apiStore({ url: 'https://api.example.com/cart', headers: { authorization: 'Bearer ' + process.env.CART_KEY } });
mcpStore({ url: 'https://agent.example.com/mcp', read: 'get_cart', act: { add: 'add_item' } });
```

`apiStore` reads with GET and the args in the query, and sends a change as one POST of `{ action, args }`. `mcpStore` calls the tool `read` names, and the tool `act` names for each change. Either takes `toState(answer, args)` when the answer is not already `ck.glance/1`. Both need an https address, except on this computer. Stores speak an API or MCP only: a database sits behind your own API. The glance shows when its data was read with `ck.asOf`. See [the glance servers plan](glance-servers-plan.md).

### An agent as the store

The kit has no store for Claude, Codex or Gemini on its own. An agent keeps a glance's data the way any service does, behind an MCP server or an HTTP API that you run, and `mcpStore` or `apiStore` reads it there:

```js
// An agent that keeps a reading list behind its own MCP server, with get_list and update_list tools.
mcpStore({
  url: 'https://reading-agent.example.com/mcp',
  headers: { authorization: 'Bearer ' + process.env.READING_AGENT_KEY },
  read: 'get_list',
  act: 'update_list',
  toState: (list) => ({ version: list.revision, asOf: list.updated_at, ttl: 600, data: { books: list.books } }),
});
```

- The agent owns the data, and the glance shows what it last wrote. `asOf` is when the agent read or wrote it, never when the glance was drawn.
- A change the person says goes to the agent's own tool, and the agent decides what it means. The glance draws what comes back.
- Keys come from the environment through `headers`. The kit stores none, and no key reaches the Charm.
- Muse waits on the glance tools. A model call that takes many seconds belongs in the agent's own time, so read tools answer from what the agent already keeps.

### A glance server you can run

`examples/glances/server.mjs` serves an errands list kept in a file. Run it with `node examples/glances/server.mjs`, put it behind HTTPS, and run `charm-kit connect` with its address. Muse then shows the list on the Charm, and "add stamps" or "2 is done" reaches `glance_act` and comes back as the next glance:

| Fresh | Past its ttl |
|---|---|
| ![The errands glance, as of 2:42 PM](../gallery/glance-errands.png) | ![The same glance dimmed, old: as of 2:42 PM](../gallery/glance-errands-old.png) |

Its changes are plain functions of the list, so swapping `fileStore` for `apiStore` or `mcpStore` keeps the widget and the tools as they are. When a store keeps a change but the glance then fails to draw, `glance_act` says the change was kept and gives its version, so Muse doesn't make it twice.

## Test a whole conversation

A real conversation is more than one widget. The person taps a few things, says something to Muse, and your agent shows the next widget, seeded from what the last one saved. A flow file plays that out on your computer, with no phone and no agent:

```json
{
  "steps": [
    { "widget": "product-list.html" },
    { "say": "Add the paper filters", "widget": "cart.html", "data": "cart.sample.json", "tap": [".ck-x"], "expect": { "removed": ["l1"] } }
  ]
}
```

```console
$ charm-kit flow shopping.flow.json
ok   01-product-list  shopping-flow/01-product-list.png
  You say: "Add the paper filters"
ok   02-cart  shopping-flow/02-cart.png
Every step passed. Open shopping-flow/review.html to review it.
```

Each step names a widget, the data your agent would fill it with, the state it starts from, the controls to tap (CSS selectors, in order), and the state it should have saved. `carry` copies keys from the last widget's state into the next one, the way your agent seeds a new turn. A step fails on a wrong state, on a tap that finds nothing to press, or on an error in the widget, and `flow` exits with 1, so it runs in CI. `review.html` puts it all on one page for a person to read: what was said, each widget's pictures, what it saved, and what failed. Read the pictures too: a passing state doesn't prove the screen fits. You don't need a phone for any of it.
