---
description: "Task list for the v4/v5 compare site"
---

# Tasks: v4/v5 Compare Site

**Input**: Design documents from `specs/001-v4-v5-compare-site/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: no automated test tasks (no unit harness by plan). Each story ends with validation
tasks that run the [quickstart](./quickstart.md) scenarios (V1–V14) in a local browser.

**Organization**: grouped by user story. US2 (index) and US1 (compare) are both P1; US2 comes
first because the compare page needs `examples.json` navigation.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story (US1–US4)

---

## Phase 1: Setup

- [X] T001 Create `.gitignore` with `_site/`, `node_modules/`, `.DS_Store` at the repo root
- [X] T002 [P] Create the folder layout from plan.md: `site/`, `site/assets/`, `scripts/`, `.github/workflows/`

---

## Phase 2: Foundational (blocks all stories)

- [X] T003 Write the build script in `scripts/build.mjs`: parse flags (`--docs`, `--docs-repo`, `--v5-dist`, `--v5-repo`, `--v5-ref`, `--out`, `--v4`); clean `out`; copy `site/` to `out/`, `docs` to `out/examples/` unchanged, v5 dist to `out/v5/`; check required v5 files; fail non-zero on any missing input (contracts/build-data.md "Build failure rules")
- [X] T004 Add `examples.json` generation to `scripts/build.mjs`: parse `<li><a href>` entries of `docs/index.html` in order (local `./*.html` → `examples[]`, absolute URL → `external[]`), set `full` from `scripts.js?full` in each page, merge notes from `site/example-notes.json` (research R-03, R-05, R-06)
- [X] T005 Add `build-info.json` generation to `scripts/build.mjs`: stable 4.x versions from the public npm registry (newest 8, default = highest) or `--v4`; v5 repo, ref, commit, commit date (`git log -1`), version from its `package.json`; examples ref and commit; `builtAt` (data-model.md "Build info")
- [X] T006 [P] Write the local server in `scripts/serve.mjs`: `node:http`, serves `_site/`, MIME types for html/js/mjs/css/json/svg/png/jpg/vtt/woff2, `index.html` for directories, `Access-Control-Allow-Origin: *`, `Cache-Control: no-store`, `--port` flag (default 8765), path traversal blocked
- [X] T007 [P] Write design tokens, base layout, header, provenance bar, buttons, selects, focus ring, pane grid (stacks under 900 px) and status badges in `site/assets/site.css`
- [X] T008 [P] Write shared helpers in `site/assets/site.js`: load `build-info.json` and `examples.json`, render the provenance bar (v4 default, v5 short commit linked to its source, build date), `v5BaseUrl()` (absolute, no trailing slash), `paneUrl(file, ver)`, `escape` text-only rendering
- [X] T009 [P] Write split-view notes in `site/example-notes.json` for `embedded-iframe.html`, `floating-player.html`, `autoplay-on-scroll.html`, `lazy-player.html` (research R-06)

**Checkpoint**: `node scripts/build.mjs ...` produces `_site/` with `examples/`, `v5/`, `examples.json`, `build-info.json`.

---

## Phase 3: User Story 2 - Find an example from the index (P1)

**Goal**: an index with every example, same titles and order, plus provenance.

**Independent test**: quickstart V1.

- [X] T010 [US2] Write `site/index.html`: header, intro line, provenance bar, ordered list of examples (link to `compare.html?example=<file>`, "full build" tag, note marker), external links section, link to the playground; loading and error states when the JSON files fail to load
- [X] T011 [US2] Validate V1 on the local server; record the result in `specs/001-v4-v5-compare-site/log.md`

---

## Phase 4: User Story 1 - Compare one example side by side (P1) - MVP

**Goal**: two isolated panes for one example, v4 and v5, with navigation and version choice.

**Independent test**: quickstart V2–V8, V13, V14.

- [X] T012 [US1] Write `site/compare.html`: header with back-to-index, example title, previous/next links, v4 version select (labelled), provenance bar; two pane sections (label with build, best-effort status, "open in new tab" link, titled iframe); note area; not-found state
- [X] T013 [US1] Write `site/assets/compare.js`: read `example` and `v4` from the query; validate against `examples.json` and `build-info.json`; set pane URLs per contracts/site-urls.md; previous/next in index order; version change reloads only the v4 pane and updates the address with `history.replaceState`; show the example note
- [X] T014 [US1] Add best-effort pane status to `site/assets/compare.js`: on iframe load, watch the first media element in the frame (including open shadow roots): `loadedmetadata` → Ready, `error` → Error with message, 20 s → "No media yet" (research R-09)
- [X] T015 [US1] Validate V2–V8 on the local server (both players ready on Fluid Layouts; full-build page loads `v5/player-full.min.js` with no 404 under `v5/`; a link inside a pane keeps that pane's build); record results in `specs/001-v4-v5-compare-site/log.md`

**Checkpoint**: MVP: index + compare work locally.

---

## Phase 5: User Story 3 - Try a configuration in the playground (P2)

**Goal**: JSON-only editor, presets, shareable address, two sandboxed panes with errors.

**Independent test**: quickstart V9–V12.

- [X] T016 [P] [US3] Write `site/presets.json` with at least four presets from v4 examples (basic source, colors and skin, chapters or text tracks, adaptive streaming, transformations) per data-model.md "Preset"
- [X] T017 [P] [US3] Write `site/playground-frame.html` and `site/assets/frame.js`: read `ver` (a version, or `v5`) and `#c=`; load that build's `player.min.css` and `player.min.js`; create a `<video>`; call `cloudinary.videoPlayer(el, { cloud_name, ...playerOptions }, ready)` and `player.source(source, sourceOptions)`; show status and errors in the frame (creation exceptions, `error` events, window errors, unhandled rejections) (research R-08, R-10)
- [X] T018 [US3] Write `site/playground.html`: v4 version select, labelled fields (cloud name input; player options, source, source options textareas), preset select, Run button, per-field error text, two pane sections with sandboxed iframes, provenance bar, notice area
- [X] T019 [US3] Write `site/assets/playground.js`: load presets; fill fields; validate each field (data-model.md rules) with field-level errors; encode state (including `v4`) as base64url JSON in `#c=`; on Run recreate both iframes (`sandbox="allow-scripts allow-popups allow-presentation"`, `allow` list, `allowfullscreen`); restore from the hash on load, with a notice when it cannot be read; never evaluate input
- [X] T020 [US3] Validate V9–V12 on the local server, including both players working inside the sandbox; if one fails, relax the sandbox minimally and log why in `specs/001-v4-v5-compare-site/log.md`

---

## Phase 6: User Story 4 - Fresh builds without manual work (P2)

**Goal**: nightly and on-demand builds deployed to Pages.

**Independent test**: after the repo exists and Pages is set to "GitHub Actions", a manual run shows the newest v5 commit (not in this session).

- [X] T021 [US4] Write `.github/workflows/pages.yml`: triggers `schedule` (nightly), `workflow_dispatch` (input `v5_ref`, default `VIDEO-21423-v5-features`) and `push` to `main`; permissions `contents: read`, `pages: write`, `id-token: write`; concurrency group `pages`; build job (checkout site; checkout `cloudinary/cloudinary-video-player` at `master` with sparse `docs` into `player-master`; checkout at the v5 ref into `player-v5`; setup-node from `player-v5/.nvmrc` with npm cache; `npm ci --ignore-scripts && npm run build`; `node scripts/build.mjs ...`; configure-pages; upload-pages-artifact `_site`); deploy job needs build and uses deploy-pages (research R-11)
- [X] T022 [US4] Check the workflow file for YAML errors locally (parse it) and note in `specs/001-v4-v5-compare-site/log.md` that it has not run yet

---

## Phase 7: Polish and cross-cutting

- [X] T023 [P] Write `README.md`: what the site is, how it builds (inputs, workflow, schedule), how to run it locally (quickstart), how to change the v5 ref, how to retire the repo; no local paths, names or tool names
- [X] T024 Validate V13 (narrow window) and V14 (keyboard only) on index, compare and playground; fix issues in `site/assets/site.css` or the page files
- [X] T025 Review all committed files for local paths, personal names, email addresses, tool names and AI attribution (constitution III); fix any hit
- [X] T026 Write the implement and test results, deviations and open follow-ups in `specs/001-v4-v5-compare-site/log.md`

---

## Dependencies and execution order

- Phase 1 → Phase 2 → stories. T003 before T004 and T005 (same file).
- US2 (T010–T011) needs T003–T008. US1 (T012–T015) needs T003–T009; it links back to the index
  but does not depend on its code. US3 (T016–T020) needs T003, T006–T008. US4 (T021–T022) needs
  T003 only.
- Polish after the stories it checks.

## Parallel opportunities

- Phase 2: T006, T007, T008, T009 in parallel after T003–T005 are under way (different files).
- US3: T016 and T017 in parallel, then T018 → T019.
- US4 (T021) in parallel with US3.
- T023 in parallel with any story.

## Implementation strategy

1. Setup + Foundational, then US2 + US1 = MVP (index and compare), validated locally.
2. US3 playground, validated locally (including the sandbox check).
3. US4 workflow written and parsed; it first runs after the repo exists (needs the maintainer's
   yes for the repo, the push and the Pages setting).
4. Polish: responsive and keyboard checks, publish-safety review, log.
