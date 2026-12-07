# Changelog

Charm Kit stays below 1.0.0 while it learns the Charm, so a minor version can change how a widget looks or builds. Each version is a tag and a GitHub release.

## 0.2.0

- The kit draws the Charm at its measured size: a 233 by 233 CSS px screen and a 225 px widget box that scrolls inside, read on the device with `examples/probe.html`. It drew 300 px before.
- The Charm spacing keys on the widget's own width, so it switches on by itself on the device. It used to run only in the preview.
- On the Charm a button bar stays pinned at the bottom while the rest scrolls, and an edge to edge box starts its first line below the camera notch.
- The preview, `shot` and the gallery scroll a Charm widget inside its 225 px box, as the device does.
- The build keeps a rule whose selector names a class inside `:not()`.
- The README shows the screen's numbers as a table and one large diagram, and the gallery boards use larger type.

## 0.1.0

The first tagged version: components, the codebook, the rules and skills for coding agents, the `charm-kit` command, and the probe.
