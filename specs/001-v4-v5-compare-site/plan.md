# Implementation Plan: v4/v5 Compare Site

**Branch**: `001-v4-v5-compare-site` | **Date**: 2026-12-09 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-v4-v5-compare-site/spec.md`

## Summary

A static site with three pages (index, compare, playground) plus a small frame page for the
playground. A dependency-free Node build script assembles `_site/` from three inputs: the site
source, the player repo's `master` `docs/` (copied unchanged to `examples/`), and a v5 `dist/`
built from source (copied to `v5/`). It also writes `examples.json` (parsed from the official
`docs/index.html`) and `build-info.json` (v4 versions, v5 commit and dates).

The compare page loads the same example page into two iframes. Both use the examples' own loader
(`scripts.js`): the left pane passes `ver=<v4 version>`, the right pane `ver=<absolute URL of
v5/>`, and both pass `min=true`. The playground frame reads a JSON configuration from its address
hash, loads one player build, and calls the public factory with data only; it runs in a sandboxed
iframe with an opaque origin.

A GitHub Actions workflow runs the build nightly, on demand and on push to `main`, then deploys
the artifact to Pages. A failed build never deploys, so the last good site stays live.

## Technical Context

**Language/Version**: HTML, CSS, JavaScript (ES2022, no build step for site code); Node 24 for the
build script (same major as the v5 build).

**Primary Dependencies**: none for the site. CI uses the official checkout, setup-node,
configure-pages, upload-pages-artifact and deploy-pages actions.

**Storage**: none. State lives in the address (query and hash).

**Testing**: manual validation from [quickstart.md](./quickstart.md) in a local browser, plus a
QA pass on the running site. No unit test harness (no logic worth one beyond URL building and
JSON validation).

**Target Platform**: evergreen browsers that v5 supports (Chrome/Edge 111+, Firefox 121+,
Safari 16.4+); GitHub Pages.

**Project Type**: static web site with a build script.

**Performance Goals**: index and compare shell interactive in under 1 s on a normal connection;
player load time is the players' own.

**Constraints**: no secrets; public sources only; no edits to example pages; no user code runs;
no local paths, personal names or tool names in committed files.

**Scale/Scope**: 41 examples, 4 pages, a handful of users.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|-----------|-------|--------|
| I. Simplicity | Static HTML/CSS/vanilla JS; one dependency-free build script; one dependency-free local server | Pass |
| II. Fidelity | `examples/` is a byte copy of `master` `docs/`; each player in its own iframe; both panes load the same page with the same query except `ver` | Pass |
| III. Safe by Default | Example names come from an allowlist (`examples.json`); v4 versions from a list; playground accepts JSON only, never evaluates it, and runs in a sandbox with an opaque origin; no secrets in CI | Pass |
| IV. Traceable Builds | Every page shows v4 version, v5 commit (linked) and build date from `build-info.json`; `_site/` is ignored by git | Pass |
| V. Accessible and Responsive | Semantic landmarks, labelled controls, visible focus, AA colors, iframe titles; panes stack below 900 px | Pass (verified at implement) |
| VI. Temporary by Design | Separate repo; no change to the player repo or its Pages | Pass |

Post-design re-check: Pass. No violations, so no complexity tracking.

## Project Structure

### Documentation (this feature)

```text
specs/001-v4-v5-compare-site/
├── spec.md
├── plan.md              # this file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   ├── site-urls.md     # page URLs and parameters
│   └── build-data.md    # build-info.json and examples.json
├── checklists/requirements.md
├── log.md
└── tasks.md             # next step
```

### Source Code (repository root)

```text
site/                          # static source, copied as is into _site/
├── index.html                 # example list + provenance
├── compare.html               # two panes for one example
├── playground.html            # JSON editor + two panes
├── playground-frame.html      # one player from a JSON configuration (sandboxed)
├── presets.json               # playground presets taken from v4 examples
├── example-notes.json         # notes for examples that do not suit a split view
└── assets/
    ├── site.css               # tokens, layout, components
    ├── site.js                # shared: build info, provenance bar, URL helpers
    ├── compare.js
    ├── playground.js
    └── frame.js
scripts/
├── build.mjs                  # assembles _site/ (no dependencies)
└── serve.mjs                  # local static server for _site/ (no dependencies)
.github/workflows/pages.yml    # nightly, on demand, on push to main; deploys to Pages
README.md
.gitignore                     # _site/, node_modules/, .DS_Store
```

**Structure Decision**: one static site source folder, one build script, one workflow. `_site/`
is the only output and is never committed.

### Build script contract (`scripts/build.mjs`)

Inputs (flags): `--docs <dir>` (player `docs/`), `--docs-repo <dir>` (git info for the examples),
`--v5-dist <dir>`, `--v5-repo <dir>` (git info for v5), `--v5-ref <name>`, `--out <dir>`
(default `_site`), `--v4 <version>` (optional: skip the registry lookup).

Steps: clean `out`; copy `site/` → `out/`; copy `docs` → `out/examples/` unchanged; copy
`v5-dist` → `out/v5/`; check that `out/v5/` has `player.min.js`, `player-full.min.js`,
`player.min.css`, `esm/player.js`; parse `docs/index.html` → `out/examples.json`, merged with
`site/example-notes.json` and the full-build flag (`scripts.js?full` in each page); read the npm
registry for released 4.x versions → `out/build-info.json`; fail on any missing input.

### Key runtime rules

- v5 `ver` is `new URL('v5', location.href).href` (absolute, no trailing slash), URL-encoded.
  `scripts.js` loads `<ver>/player.min.js`; the v5 loader then imports its chunks relative to
  its own URL.
- Every pane passes `ver` explicitly; on a local host, `scripts.js` without `ver` loads from the
  site root.
- `min=true` on both panes: v5 ships only `.min` names; using it on v4 too keeps parity.
- `compare.html` accepts only `example` values listed in `examples.json` and `v4` values listed
  in `build-info.json`; anything else shows a "not found" state.
- The playground frame: `sandbox="allow-scripts allow-popups allow-presentation"`,
  `allow="autoplay; fullscreen; encrypted-media; picture-in-picture"`. Without
  `allow-same-origin` its origin is opaque, so a crafted link cannot reach the site's origin.
  The v5 chunks are fetched with CORS; Pages sends `Access-Control-Allow-Origin: *`, and the
  local server does the same.

### Risks and rollback

| Risk | Mitigation |
|------|-----------|
| A player fails in the sandboxed frame (storage or fullscreen limits) | Validate at implement; if a player breaks, log it and relax the sandbox to the smallest working set |
| v5 build fails in CI | No deploy; last good site stays live; GitHub emails the failure |
| The v5 ref is deleted after the stack merges | Workflow input and default point to the new ref (`v5`); one-line change |
| Example pages change on `master` | Nightly copy picks them up; `examples.json` is regenerated from the index each build |
| `embedded-iframe` uses the hosted embed service, not the local build | Note on its comparison: the v5 pane does not show the v5 build |

Rollback: the site is separate. Disable the workflow or Pages, or delete the repo. Nothing in the
player repo changes.
