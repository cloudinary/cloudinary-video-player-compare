# Tasks: v4/v5 Compare Lab

**Input**: [spec.md](spec.md), [plan.md](plan.md) | **Tests**: manual and scripted checks in
Chrome (plan "Quickstart"); no unit harness.

## Phase 1: Setup

- [X] T001 Delete the 001 pages and assets listed in plan.md "Project Structure" from `site/`
- [X] T002 Remove the docs and examples steps from `scripts/build.mjs`; add the v5 size map (`v5.files`) to `build-info.json`
- [X] T003 Remove the `master` `docs/` checkout and the `--docs` flags from `.github/workflows/pages.yml`

## Phase 2: Foundational

- [X] T004 Extend `site/assets/config.js`: optional `playlist` and `playlistOptions`; drop playground wording
- [X] T005 Write the frame bridge in `site/assets/frame.js` and `site/frame.html` per plan.md "Frame message contract"
- [X] T006 Prove the bridge in Chrome with two bare frames: messages, muted and unmuted play, seek, rate, CSS view switch without reload

## Phase 3: User Story 1 - Shared stage (P1)

- [X] T007 [P] [US1] Write `site/scenarios.json`: at least 15 scenarios in feature groups, demo cloud only
- [X] T008 [P] [US1] Write tokens and workbench layout in `site/assets/lab.css`
- [X] T009 [P] [US1] Write inline icons in `site/assets/icons.js`
- [X] T010 [US1] Write `site/index.html` and `site/assets/lab.js`: side bar with filter and groups, title bar with v4 select, status bar, address state, shortcuts dialog
- [X] T011 [US1] Write `site/assets/stage.js`: frames, side states, view modes with wipe slider, shared transport, sync

## Phase 4: User Story 2 - Inspector (P1)

- [X] T012 [US2] Write Events (lanes and diff table), Metrics and Console panels in `site/assets/inspector.js`

## Phase 5: User Story 3 - Config and share (P2)

- [X] T013 [US3] Add the Config panel to `site/assets/inspector.js`: edit, validate, run, reset, copy link

## Phase 6: User Story 4 - Fresh builds (P2)

- [X] T014 [US4] Check `pages.yml` parses and builds the lab with the v5 size map; update `README.md`

## Phase 7: Polish

- [X] T015 Run quickstart checks 1–7 in Chrome; sweep all scenarios for SC-001
- [X] T016 Run the design review; fix what fails
- [X] T017 Update `specs/002-v4-v5-compare-lab/log.md` and the hand-over note; commit

## Dependencies

T001–T003 → T004–T006 → US1 (T007–T011) → US2 (T012) → US3 (T013) → T014 → T015–T017.
T007, T008, T009 can run in parallel.
