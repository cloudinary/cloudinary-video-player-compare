# Research: v4/v5 Compare Site

## R-01 How a pane selects the player build

- Decision: reuse the examples' own loader, `docs/scripts.js`, through its `ver` and `min` query
  parameters. Left pane: `ver=<4.x.y>`; right pane: `ver=<absolute URL of v5/>`.
- Rationale: `scripts.js` already accepts a URL `ver` ("preview build") and loads
  `<ver>/player[.min].js` and `.css`. The v5 loader imports `esm/player.js` and its chunks
  relative to its own script URL. An earlier check ran the unchanged `fluid.html` on a v5 build
  this way. No example page needs a change.
- Alternatives: rewrite script tags while copying (breaks fidelity); a service worker that swaps
  files (complex, hard to debug).

## R-02 Non-minified names

- Decision: always pass `min=true`, on both panes.
- Rationale: the v5 build emits only `player.min.js`, `player-full.min.js` and `player.min.css`.
  Same flag on v4 keeps the panes equal.

## R-03 Full build pages

- Decision: no special handling; record the flag in `examples.json` for display only.
- Rationale: pages that load `scripts.js?full` ask for `player-full.min.js`; v5 ships that name
  as a copy of its loader. Eight pages use it: 360, adaptive-streaming, breakpoints,
  codec-formats, components, custom-cld-errors, playlist-by-tag-captions, vast-vpaid.

## R-04 Default v4 version and the version list

- Decision: at build time, read released versions from the public npm registry; keep stable 4.x
  versions (no prerelease); default = highest; the selector lists the newest 8.
- Rationale: a pinned, exact version makes provenance exact. `latest`/`edge` tags move and would
  make two reports of "the same" page differ.
- Alternatives: `ver=latest` (moves; becomes v5 one day); a hard-coded version (goes stale).
- Fallback: `--v4 <version>` flag skips the lookup (offline local builds).

## R-05 Examples list

- Decision: parse `docs/index.html` for `<li><a href="...">Title</a></li>` entries, in order. A
  local `./*.html` link becomes a comparison; an absolute URL becomes an external link.
- Rationale: same titles and order as the official index (FR-001); new examples appear
  automatically. `_template.html` and `es-modules/` are not linked, so they are left out.

## R-06 Examples that do not suit a split view

- Decision: a short note per example in `site/example-notes.json`; the page still opens.
  - `embedded-iframe`: uses the hosted embed service with `vpv=<ver>`, not the local build; the
    v5 pane does not show the v5 build.
  - `floating-player`, `autoplay-on-scroll`, `lazy-player`: depend on page scroll; scroll inside
    the pane, or open it in a new tab.
- Rationale: notes are data, easy to edit; no logic per example.

## R-07 The version selector inside example pages

- Decision: leave it. `scripts.js` adds a fixed version selector to every example page; it shows
  in both panes.
- Rationale: fidelity. It only affects the pane it is in, and "open in new tab" keeps the build.

## R-08 Playground isolation and safety

- Decision: the frame page runs in an iframe with `sandbox="allow-scripts allow-popups
  allow-presentation"` (no `allow-same-origin`), and the configuration is parsed with
  `JSON.parse` only, then passed as data to `cloudinary.videoPlayer(...)` and `.source(...)`.
- Rationale: JSON cannot carry functions, but options can point at third-party URLs (ads, for
  example). The site is on a shared organization origin; an opaque origin keeps a crafted link
  away from it. The v5 chunks are then fetched with CORS; Pages and the local server allow it.
- Validation: both players must create and play a source in the sandboxed frame. If one fails,
  relax the sandbox to the smallest working set and log the reason.
- Result: both players read `localStorage`, which throws in an opaque origin (v4 stalled, v5
  analytics threw). The sandbox stays as decided; the frame page puts an in-memory stand-in for
  `localStorage` and `sessionStorage` in place before it loads a player. Nothing persists between
  runs, the same for both sides. `allow-same-origin` was rejected: on a same-origin frame with
  `allow-scripts` it would cancel the isolation.
- Alternatives: no sandbox (simpler, weaker); a JS snippet field (rejected in the decisions).

## R-09 Pane status in the compare view

- Decision: best-effort status per pane: after the iframe loads (same origin), watch its first
  media element: `loadedmetadata` → "Ready", `error` → "Error: <message>", nothing after 20 s →
  "No media yet". Labelled as a hint, not a verdict.
- Rationale: a quick scan across 41 examples without editing them. The players still show their
  own errors inside the pane.

## R-10 Player API used by the playground

- Decision: `cloudinary.videoPlayer(element, options, ready)`, `player.source(source, options)`,
  `player.on('error', handler)`. Error text: v5 `event.eventData.message`; v4
  `player.videojs.error().message`.
- Rationale: both builds expose these (v5 keeps the v4 public API, including `on`, `one`, `off`
  and the `ready` callback).

## R-11 CI build of v5

- Decision: check out the v5 ref, `setup-node` with the ref's `.nvmrc`, `npm ci --ignore-scripts`,
  `npm run build`. Check out `master` with a sparse `docs/` for the examples.
- Rationale: matches the v5 repo's own CI; `--ignore-scripts` skips git hooks setup, which CI
  does not need. Both repos are public: no token.
- Deploy: `upload-pages-artifact` + `deploy-pages`, with `pages: write` and `id-token: write`.
  The deploy job runs only when the build job succeeds.

## R-12 Local development

- Decision: the same build script with local paths, and a dependency-free static server
  (`node:http`) with correct MIME types, `Access-Control-Allow-Origin: *` and no caching.
- Rationale: no install step; identical output to CI.
