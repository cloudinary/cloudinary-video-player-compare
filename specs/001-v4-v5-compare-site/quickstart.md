# Quickstart: build, serve and validate locally

## Prerequisites

- Node 24.
- A checkout of the player repo at `master` (for `docs/`).
- A checkout of the player repo at the v5 ref, built with `npm ci --ignore-scripts && npm run build`.

## Build and serve

```bash
node scripts/build.mjs \
  --docs <master checkout>/docs --docs-repo <master checkout> \
  --v5-dist <v5 checkout>/dist --v5-repo <v5 checkout> --v5-ref VIDEO-21423-v5-features
node scripts/serve.mjs --port 8765
```

Open `http://localhost:8765/`.

## Validation scenarios

| # | Scenario | Expected |
|---|----------|----------|
| V1 | Open the index | 41 examples, same titles and order as the official index; 1 external link; provenance line with v4 version, v5 short commit (linked) and build date |
| V2 | Open "Fluid Layouts" | Two panes; both players ready; pane labels show v4 version and v5 commit |
| V3 | Open a full-build example ("Adaptive Streaming") | Both panes load; the v5 pane requests `v5/player-full.min.js` with no 404 under `v5/` |
| V4 | Change the v4 version | Only the v4 pane reloads; the address shows `v4=` |
| V5 | Next / previous / back to index | Moves in index order; wraps are not required |
| V6 | "Open in new tab" on each pane | The page opens alone with the same build |
| V7 | `compare.html?example=nope.html` | "Not found" state with a link to the index |
| V8 | Open "Embedded (iframe) player" | Note about the hosted embed service is shown |
| V9 | Playground: choose a preset, run | Both panes create a player and play the source; the address has `#c=` |
| V10 | Playground: break one field's JSON, run | That field shows its error; panes do not reload |
| V11 | Playground: a source that does not exist | Each pane shows the player's error message |
| V12 | Copy the playground address into a new tab | Same fields, both panes run |
| V13 | Narrow window (under 900 px) | Panes stack, v4 first; no horizontal scroll on site chrome |
| V14 | Keyboard only | Every control reachable with Tab, visible focus, Enter/Space activate |
