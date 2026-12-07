---
name: state
description: How a widget keeps its state through taps, reloads and Muse turns, and how an older widget knows it is stale. Load before keeping anything a person did.
---

# state

A widget keeps everything it needs in one plain JSON object. Muse stores it with the chat, so the widget looks the same when the user scrolls back or opens the chat on another device.

## The kit's helper

```js
var S = ck.state({ i: 0, added: [] });   // read the saved state, or start from these defaults
ck.on(function (S) { draw(S); });        // runs after every change, from a tap or from Muse
ck.set({ i: S.i + 1 });                  // merge a change, save it, redraw
```

`ck.state` reads `hatchWidget.getState(defaults)`. `ck.set` merges the change and calls `hatchWidget.setState`. `ck.on` also hears the `hatch-widget-state` event, which Muse fires when the saved state arrives late.

## Rules

- **Draw from state, always.** Every screen is a function of the state object. Never keep something that matters only in the page, a variable or the DOM.
- **Small and plain.** Numbers, strings, arrays and objects. No functions, no dates as objects, no images.
- **Save on every tap that matters.** A selection, a removal, a step change. Not on every animation frame.

## Turns

Muse cannot change a widget that is already in the chat. When the user says "next" or "check out", Muse reads the current widget's state, works out the next state, and renders a new widget seeded with it. The chat then holds both, the newest at the bottom.

So:

- Put a `turn` number in the state and let Muse raise it each time.
- Call `ck.turns(listId)` once. Widgets of the same list find each other through a `BroadcastChannel`. An older one marks itself stale: it dims and ignores taps, so the user can't act on an old screen.
- Each widget must stand alone. Seeded with any state, it draws the right screen with no animation.

```js
var S = ck.state({ turn: 1, listId: 'shop-1', step: 'browse' });
ck.turns(S.listId);
```

## Seeding a widget

To start a widget at a given state, put the state in the source:

```html
<script>var CK_SEED = { turn: 3, step: 'checkout', added: [0, 2] };</script>
```

`ck.state(defaults)` uses `CK_SEED` before `defaults` when Muse has saved nothing yet. Muse does this when it renders the next turn. `charm-kit shot --state '{...}'` and the preview do the same for you. Put every state the widget can be in into `widget.states.json`, `{ "name": { ...state } }`, and `charm-kit shot widget.html` takes one picture per state. Names go into file names: lowercase, digits and dashes. A test fails when a state sets a key the widget's `ck.state` defaults never name.
