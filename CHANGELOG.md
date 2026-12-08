# Changelog

Charm Kit stays below 1.0.0 while it learns the Charm, so a minor version can change how a widget looks or builds. Each version is a tag and a GitHub release.

## 0.3.0

- Widgets act by voice: numbered rows, one line saying what to say, and a `fallback_text` that reads the rows aloud with prices in words. The contract says Muse's options row is drawn in Muse's own style and takes the Charm's screen, so a widget's actions are spoken.
- The product list example has two layouts chosen by its width: photo cards in a row that scrolls sideways on the phone, and numbered rows with the price under the name on the Charm.
- On the Charm the screen is the card: an edge to edge box draws no square frame, and its row lines stop where the corners curve.
- `shot` warns when the Charm's rounded edge or camera notch hides text, a line or a fill in what shows. A row a list scrolls half off the screen, or into the bottom corners, is read once it scrolls in.
- Every widget sets a `system-ui` font, so Muse on the Mac no longer draws it in a serif.
- Two buttons in a bar share a row when both fit, and stack when they don't, so the second no longer runs into the corner.
- The contract lists the four fields `widget.create_html_widget` takes, `display_text` and `present_now` among them.

## 0.2.0

- The kit draws the Charm at its measured size: a 233 by 233 CSS px screen and a 225 px widget box that scrolls inside, read on the device with `examples/probe.html`. It drew 300 px before.
- The Charm spacing keys on the widget's own width, so it switches on by itself on the device. It used to run only in the preview.
- On the Charm a button bar stays pinned at the bottom while the rest scrolls, and an edge to edge box starts its first line below the camera notch.
- The preview, `shot` and the gallery scroll a Charm widget inside its 225 px box, as the device does.
- The build keeps a rule whose selector names a class inside `:not()`.
- The README shows the screen's numbers as a table and one large diagram, and the gallery boards use larger type.

## 0.1.0

The first tagged version: components, the codebook, the rules and skills for coding agents, the `charm-kit` command, and the probe.
