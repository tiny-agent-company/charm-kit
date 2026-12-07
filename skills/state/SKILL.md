---
name: state
description: How a widget keeps its state through taps, reloads and Muse turns, and how an older widget knows it is stale. Load before keeping anything a person did.
---

# state

A widget keeps everything it needs in one plain JSON object. In the phone app Muse stores it with the chat, so the widget looks the same when the user scrolls back. On the Charm it lasts only while the widget is open (see "On the Charm" below).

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

## On the Charm

On the Charm a tap redraws the widget, but what it saves is gone once the widget closes: open it again and it starts from the state the phone or Muse last saved. Measured with `examples/probe.html`: 10 of 10 taps counted on a Charm and none saved, 10 of 10 saved on a Pixel 9 (2026-12-07, one run each).

So:

- A tap that only changes what is on screen right now is fine: scrolling a list, flipping a card, starting a timer that shows its own end time.
- A tap that has to last, such as adding to a cart, picking a size or marking something done, goes through Muse, in the person's words. Number the rows they act on, end the widget with one line saying what to say ("Say “add” and a number."), and hand the agent each number's id, so "add 2" or "the second one" picks the right row. Muse remembers the choice and draws the next widget with it. `examples/product-list.html` works this way: it has no Add button, and its header comment says why. Muse's options row also sends a choice, but in Muse's style and, on the Charm, in type large enough to push the widget off the screen ([contract](../build-widget/references/contract.md), "Taps and Muse").
- Never ask the person to tap in the widget and then tell Muse what they tapped.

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
