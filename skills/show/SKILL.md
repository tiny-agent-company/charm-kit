---
name: show
description: Charm Kit's codebook. Picks how each kind of information is said or drawn on the Charm, and which component draws it. Load before deciding what any screen shows. Never draw from memory.
---

# show: the codebook

The code every widget shares, written down so no agent draws from memory and a person learns it once. It follows Bruno Munari's *Design and Visual Communication*: information and its support are two things, and each kind of information has one ideal support. Adapted from openagent's `show` skill for the Charm's 233 px screen.

## 1. Name the information, not the picture

Before you write markup, say what kind of information the screen carries. The table below picks the support. An agent that wants a particular picture has the wrong question.

## 2. Each kind has one support

| Kind | The information | Voice, no screen | Charm | Muse phone app |
|---|---|---|---|---|
| `answer` | a reply in words | say it | draw nothing | draw nothing |
| `value` | one number, now | say it, with its direction | `ck-amount` with a word-sized line of context | the same |
| `values` | two or three numbers read together | most important first | `ck-values`, three at most | `ck-values`, four at most |
| `thing` | one item to look at | its name and price | `ck-card` | `ck-card` |
| `which` | a set of things to choose from | how many, then the first three | `ck-carousel` of cards, seven at most | the same |
| `browse` | a set to look through one at a time, such as devices, messages or flights | how many, then the first | `ck-deck`: one card on top, the next one's edge behind; swipe to move, tap to unfold details; seven at most | the same |
| `list` | a set to review, such as a cart | how many and the total | `ck-rows`, three rows at most | five rows at most |
| `change` | one measure over time | the direction and the latest | `ck-spark` beside its last value | the same |
| `status` | where a task stands | its state and the one action | `ck-mark` and one line | the same |
| `approve` | one exact action waiting for a yes | the amount and what it covers | `ck-amount`, the `ck-rows` it covers, one `ck-btn` | the same |
| `done` | a finished action | what happened | `ck-done` | the same |

When a support's limit is reached, the rest is one line, "and 4 more", and the person asks for them. Nothing is squeezed in.

**When to show at all.** Voice is a support too, and the first one. Say it when the information is an `answer` or a `value`. Say the headline and show it when it is any other kind. Never print the sentence Muse is saying.

## 3. Status marks

An a priori code, the same in every widget, read by shape first. `ck.mark(status)` returns it.

| Status | Shape | Color |
|---|---|---|
| `waiting` | hairline ring | muted |
| `ready` | outline ring | text |
| `running` | solid dot with a slow pulse, the only motion that runs by itself | text |
| `held` | solid dot in a ring | amber |
| `done` | solid dot with a check | accent |
| `failed` | hatched dot | red |

Amber and red are the only colors beyond the accent, and they stay rare. `held` always comes with the one action it waits on.

## 4. What is always removed

- Legends, borders heavier than a hairline, shadows, icons that repeat a word.
- Units repeated on every value. A number rounded to what changes a decision.
- A second kind of information on the same screen. That is a second widget, or a spoken line.
- Color used for emphasis. A mark never means two things.

Simple never means hiding something. A widget never hides a failure or replaces a number with an adjective.

## 5. Play

- A widget answers the hand at once: a swipe moves, a tap acts, and both give a visible change within 100 ms.
- Everything is safe to try. Every tap that changes the state has an opposite: added is removed by the same tap, a list moves back with a swipe.
- A deck (`ck.deck`) moves with the finger: a swipe left sends the top card off, right brings it back, a tap unfolds its details and a second tap folds them. Each move buzzes once.
- Motion that runs by itself is rare: a carousel may advance on its own, and it stops for good once the person touches it, and at the last item.
- Delight is in behavior, never decoration. No confetti, mascots or sounds.

## 6. Show the data

- A number is never shown alone. A `value` carries a word-sized line beside it: "up from 3 this morning", or a `ck-spark`.
- Things to compare sit side by side, never one after another.
- Every pixel is data, a label of data, or the ground.

## 7. Faces: one kind, several designs

Some asks have several finished designs, called faces. The faces of one kind read one data shape, so Muse fills any of them from the same read. Pick the face by the ask's words; when the words pick none, use the face the person said they like, saved in Muse's memory, else the default.

| Ask | Shape | Faces, picked by the words | Default |
|---|---|---|---|
| The weather | `ck.weather` | "will it rain", "rain": `weather-rain.html`. "wind": `weather-wind.html`. "this week", "the forecast": `weather-week.html`. A yes-or-no question, such as "do I need an umbrella": `weather-answer.html`. "the sky", "outside": `weather-sky.html` | `weather-now.html` |
| The time, a clock | `ck.clockTime`, and a city and its time zone in the seed for another place | "how much of the day is left": `clock-blocks.html`. "the day", "how far through the day": `clock-ring.html`. "a dial", "hands", "analog": `clock-dial.html` | `clock-digits.html` |

When the person says they like a face ("use the sky one for weather"), save it in Muse's memory as their default for that kind.

## Adding a kind

A new kind of information is a new row in section 2 and, if it needs one, a new component in `kit/` with its rules in [design](../design/SKILL.md). Add the row first, then the component, then use it.
