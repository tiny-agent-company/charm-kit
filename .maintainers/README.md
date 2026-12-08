# For maintainers

You don't need anything in here to use Charm Kit.

- `DECISIONS.md`: every design choice, what we turned down, and why. Add a row in the same change that makes the call.
- `sources/`: the quotes behind the design bar, and the photo of a real Charm we measured the screen from.

- [design-any-builder.md](design-any-builder.md): where the kit is going. Any agent builds, Muse shows, the kit is a set of tools that stores nothing.

## Releasing

A release is a version bump. The pull request moves the `Unreleased` lines in `CHANGELOG.md` under `## X.Y.Z` and sets `X.Y.Z` in `package.json`; `test/release.test.mjs` fails when the two disagree. When it merges, `.github/workflows/release.yml` tags the commit `vX.Y.Z` and publishes the release with that section as its notes. Cut one whenever `Unreleased` holds something a widget builder would notice, and before any demo or handoff.
