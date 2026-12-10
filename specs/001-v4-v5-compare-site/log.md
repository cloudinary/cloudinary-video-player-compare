# Decision log: v4/v5 compare site

## Engagement (2026-12-09)

- Guided flow engaged at the maintainer's request. Default flow (no repo flow file yet).
- Spec, plan and tasks follow a spec-first workflow, set up in this repo on the maintainer's
  request. Its machinery stays local (not committed); only `.specify/memory/` (constitution)
  and `specs/` are committed.
- Specs: committed in this repo (maintainer's choice: the repo is small and temporary, and the
  specs explain why the site exists and how it builds v5).
- Local repo, no remote. Nothing is pushed, no repo is created and nothing is published without
  the maintainer's explicit yes for each action.

## Decisions taken before the spec

- Host: a new public repo in the cloudinary org, with its own Pages.
  - Rejected: the player repo's `gh-pages` branch. The player repo's Pages already serves the live
    v4 examples from `master` `/docs` (the README links to it); a repo has one Pages source, so
    this would move the live site. The existing `gh-pages` branch holds only a 2024 test report.
  - Rejected: a folder under the player repo's `master` `/docs`. It needs a PR to master and puts
    built v5 files on the v4 branch.
  - Precedent: the org already runs a separate repo with Pages for test reports.
- v5 delivery: a CI workflow in this repo builds the tip of `VIDEO-21423-v5-features` (top of the
  v5 PR stack, PR 1131) and copies the player repo's `master` `docs/`; nightly and on demand;
  nothing built is committed; the page shows commit and date.
  - Rejected: a list of branches with a selector (more CI time, no current need).
  - Rejected: committing local builds (manual refresh, stale quickly).
  - `v5` exists on the remote but holds only specs today; switch to it after the stack merges.
- Playground: JSON only (cloud name, player options, source, source options), presets, state in
  the address, error panel per side. No user code runs.
  - Rejected: a JS snippet field. A shared link could run any code on the org's `github.io`
    origin.
  - Rejected for now: plugin toggles (more UI, little gain over presets).

## context

- Ticket: none. Decision: continue without a ticket; offer a Jira ticket draft before the first
  push (maintainer's choice).
- Sources consulted:
  - Player repo `master` `docs/`: 41 example pages, `index.html` (41 local links + 1 external ESM
    link), `scripts.js`.
  - `docs/scripts.js`: reads `?ver=<npm version or URL>&min=true`. A URL `ver` loads
    `<url>/player[.min].js` and `.css`. `scripts.js?full` loads `player-full`. Without `ver`, on a
    local host it loads from the site root, so every pane must pass `ver` explicitly.
  - Pages that load `scripts.js?full`: 360, adaptive-streaming, breakpoints, codec-formats,
    components, custom-cld-errors, playlist-by-tag-captions, vast-vpaid.
  - v5 build (`npm run build` at `cb5b2fcc`, 2026-12-08): `player.min.js` (classic loader that
    imports `esm/player.js` and chunks relative to its own URL), `player-full.min.js` and
    `cld-video-player.min.js` (copies), `player.min.css`, `esm/`, `chunks/` (103 files),
    `fonts/`. No non-minified names, so v5 panes need `min=true`. Node 24.
  - An earlier check proved that the unchanged v4 `fluid.html` runs on a local v5 `dist/`
    passed as `ver=<URL>&min=true`.
  - v5 has its own examples site (Netlify); not reused here (it shows v5 delivery modes, not v4
    pages).
- Readiness: requirements 85%, architecture 85%, existing implementation 90%, UX 70%,
  testing 60%.
  - Gaps: the default v4 version (decided: latest stable, selectable); pages that may not suit a
    split view (embedded-iframe, floating-player, autoplay-on-scroll, lazy-player,
    multiple-players); no test harness (manual checks and a QA pass).
- Recommendation: proceed. Maintainer agreed.

## specify

- Spec written: 4 stories (P1 compare, P1 index, P2 playground, P2 fresh builds), 17 FRs,
  5 success criteria. Quality checklist passes; no open clarification markers.
- Maintainer accepted the spec. Optional stages: clarify skipped (no open markers; decisions
  already made before the spec); plan, tasks, analyze and docs run; monitoring light (a failed
  build does not deploy, GitHub emails the failure); cleanup when v5 ships.

## plan

- Plan written with research (R-01..R-12), data model, two contracts and a quickstart.
- Key choices: reuse `scripts.js` `ver`/`min` for both panes; exact v4 versions from the npm
  registry (default = highest stable 4.x); `example`/`v4` allowlists; sandboxed playground frame
  with an opaque origin (to validate at implement); best-effort pane status.
- v5 public API checked in source: `videoPlayer(target, options, ready)`, `source()`, `on()`,
  `one()`, `off()`, `error` event with `{ code, message }`.
- v4 sets no VPAID mode, so the ads SDK default (sandboxed VPAID) applies.
- Constitution check: pass, before and after design.

## tasks

- 26 tasks: setup 2, foundational 7, US2 2, US1 4, US3 5, US4 2, polish 4. Validation tasks map to
  quickstart V1-V14. MVP = US2 + US1.

## analyze

- No critical finding; 17/17 requirements covered by 26 tasks.
- Fixed with the maintainer's yes: U1 (playground gets the v4 version select, kept in its shared
  state: FR-004, data model, contract, T018/T019); C1 (T015 also checks that a link inside a pane
  keeps its build); I1 (wrong research reference in the plan's testing line).
- Not checkable in this session: SC-004 (rebuild within 24 h / 15 min) needs the repo and a run.

## implement

- Built locally from the player repo's `docs/` at cc905688 (master tip is newer; CI uses the tip)
  and a local build of `VIDEO-21423-v5-features` at cb5b2fc (5.0.0-alpha.0). Output: 41 examples,
  1 external link, v4 default 4.1.7, 120 files under `v5/`.
- Deviation (R-08): the playground frame gets an in-memory `localStorage`/`sessionStorage`
  stand-in. Without it, v4 stalled at "Loading the source" and v5 threw an uncaught
  `SecurityError` from its analytics chunk. The sandbox flags are unchanged.
- Deviation: pane loads use `location.replace` in the frame, so a v4 version change adds no
  history entry (Back leaves the page).
- Additions: frame error text shows the error name and message; a pane that gets no media in
  20 s says so; the compare not-found state hides the version select and pager; each "open in new
  tab" link has its own accessible name; header, toolbar, pane and list links and all form
  controls are at least 44 px high (inline links in text are not).

## test

- V1 index: pass (41 entries in index order, tags, external link, provenance).
- V2-V8 compare: pass. Fluid Layouts ready on both sides; Adaptive Streaming loads
  `v5/player-full.min.js` with no 404 under `v5/`; a link inside a pane keeps that pane's build;
  the version select reloads only the v4 pane and updates the address; an unknown v4 falls back
  with a message; an unknown example shows the not-found state.
- V9-V12 playground (desktop Chrome only, sandboxed frames): pass. All six presets ready on both
  sides; basic, captions and HLS also played on both sides, with captions shown; invalid JSON and a bad cloud name show field errors and keep the address;
  a shared link restores the same configuration; an unreadable hash shows a notice and the first
  preset; a missing public ID shows the player error on each side. Fullscreen inside the
  sandboxed frame was not checked.
- V13 narrow (375 px): pass, no horizontal scroll, panes stack.
- V14 keyboard: pass. Skip link first, visible focus ring, all controls named, Next works with
  Enter.
- Publish-safety scan of committed files and of the built JSON: no local paths, names, emails,
  tool names or attribution.
- Workflow: YAML parses; not run (no repo yet).
- Limit: the storage stand-in was checked in Chrome only.
- Limit: the desktop app's embedded browser blocks opaque-origin sandboxed frames
  (`ERR_BLOCKED_BY_CLIENT`), so the playground panes stay blank there. Use a regular browser.

## Open follow-ups

- v5 (player repo, not this site): the analytics chunk throws an uncaught `SecurityError` when
  storage access is denied (sandboxed frame, some privacy modes). v4 stalled silently in the same
  frame; the stand-in fixed both. Suggest a guarded storage read.
- v5: on Adaptive Streaming, the "MPEG-DASH vp9" player shows "No supported media found"; the same
  v4 player reaches `readyState` 4 in the same browser (VP9 MSE supported). Needs a check in the
  v5 repo.
- First push needs: the org repo, Pages set to "GitHub Actions", and one manual run.
- Optional Jira ticket draft before the first push.
