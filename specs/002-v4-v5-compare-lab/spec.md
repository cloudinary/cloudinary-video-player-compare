# Feature Specification: v4/v5 Compare Lab

**Feature Branch**: `002-v4-v5-compare-lab`

**Created**: 2026-12-10

**Status**: Draft

**Replaces**: `001-v4-v5-compare-site` (wrapped the v4 example pages; the copied pages, the
example index and the page-in-frame compare view are dropped)

**Input**: User description: "v4/v5 Compare Lab for the Cloudinary Video Player. A single-page
lab for the player team and QA (not production) to compare the current player (v4) with the v5
rewrite on one scenario at a time: scenario library, shared stage with linked transport and view
modes, inspector panels (events, metrics, config, console), a flat dark workbench look after the
maintainer's editor theme, delivered on GitHub Pages with v5 built from source."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Compare one scenario on a shared stage (Priority: P1)

A team member picks a scenario (for example "HLS streaming" or "Chapters") from a library. Both
players load the same configuration on one stage. One set of transport controls plays, pauses
and seeks both players together, so the member can watch them side by side, with a wipe divider
over each other, or stacked.

**Why this priority**: seeing both players do the same thing at the same moment is the core
value; everything else explains what the eye sees.

**Independent Test**: open the lab, pick three scenarios from different groups, play, seek to the
middle, switch through the three view modes; both players follow and stay in sync.

**Acceptance Scenarios**:

1. **Given** the lab is open, **When** the member picks a scenario, **Then** both players load
   that scenario's configuration and each shows a ready or error state within 15 seconds.
2. **Given** both players are ready and sync is on, **When** the member presses play, seeks or
   changes speed or mute on the shared controls, **Then** both players do the same, and their
   positions stay within half a second of each other.
3. **Given** sync is off, **When** the member uses one player's own controls, **Then** the other
   player does not follow.
4. **Given** a scenario is loaded, **When** the member switches between side by side, wipe and
   stacked, **Then** the players keep playing at their position and the layout changes.
5. **Given** wipe mode, **When** the member drags the divider (or moves it with arrow keys),
   **Then** the v4 player shows on one side of the divider and v5 on the other.

---

### User Story 2 - See why they differ (Priority: P1)

Under the stage, panels show what each player did: the events each fired on two aligned lanes
over time, key timings and loaded script sizes for each side with the difference, and errors and
warnings per side.

**Why this priority**: a visual difference is only actionable with evidence of where the two
players diverge.

**Independent Test**: load a scenario, play to the end; the events panel shows both lanes,
metrics show values for both sides, and an error scenario lists its error on the failing side.

**Acceptance Scenarios**:

1. **Given** a scenario plays, **When** the member opens Events, **Then** each side's events
   appear on its own lane in time order, and an event type that only one side fired is marked.
2. **Given** both players are ready, **When** the member opens Metrics, **Then** time to ready,
   time to first frame, script bytes loaded and error count show for v4 and v5, with the
   difference.
3. **Given** a player reports an error or a script error happens in its frame, **When** the
   member opens Console, **Then** the message shows under that side with its time.
4. **Given** a panel has nothing to show yet, **When** it is opened, **Then** it says so instead
   of showing an empty area.

---

### User Story 3 - Edit, rerun and share a configuration (Priority: P2)

The member edits the scenario's configuration as JSON (cloud name, player options, source,
source options), reruns both players, chooses the v4 version, and copies the address to share
the exact setup.

**Why this priority**: scenarios cover the common cases; reproducing a bug needs a custom setup.

**Independent Test**: change an option in the configuration, rerun, copy the address, open it in
a new window; the same configuration, v4 version and view mode load.

**Acceptance Scenarios**:

1. **Given** the Config panel, **When** the member edits valid JSON and reruns, **Then** both
   players reload with the new configuration and the address changes.
2. **Given** invalid JSON or a missing required field, **When** the member reruns, **Then**
   nothing reloads and the panel shows the problem and where it is.
3. **Given** a shared address, **When** it opens, **Then** the same scenario or configuration,
   v4 version and view mode load.
4. **Given** an address that cannot be read, **When** it opens, **Then** the first scenario
   loads and a notice says why.

---

### User Story 4 - Always-fresh builds (Priority: P2)

The lab runs the latest build of the v5 branch without anyone committing built files, and shows
which builds it runs.

**Why this priority**: v5 changes daily; a stale build hides fixes and regressions.

**Independent Test**: run the build workflow by hand; the deployed lab shows the new v5 commit.

**Acceptance Scenarios**:

1. **Given** a new commit on the v5 branch, **When** the nightly or a manual build runs, **Then**
   the deployed lab runs and shows that commit.
2. **Given** the lab is open, **Then** the v4 version and the v5 commit and build date are always
   visible.

---

### Edge Cases

- A scenario that one build does not support: that side shows its error; the other side plays.
- One side never becomes ready: after 20 seconds that side says so; the shared controls still
  drive the other side.
- Different durations or start delays: sync aligns positions on seek and play; it does not
  stretch time.
- Scenarios that need a full build (ads, shoppable, interactive areas): the lab loads the full
  build for both sides.
- Autoplay with sound blocked by the browser: the press happens in the lab, not in the player
  frames, so players start muted; unmuted play works only where the browser allows it, and a
  refused play shows as that side's state.
- Narrow window: the scenario list and the panels collapse; side by side becomes stacked.
- Very many events (time updates): repeated frequent events are counted, not listed one by one.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The lab MUST offer a library of at least 15 curated scenarios, grouped by feature
  area, each defined as a configuration (cloud name, player options, source, source options and
  whether it needs the full build), based on what the v4 examples demonstrate.
- **FR-002**: The member MUST be able to filter the library by name and move through it with the
  keyboard.
- **FR-003**: Each player MUST run in its own isolated frame, with the same configuration on
  both sides; configuration input MUST be JSON only and never run as code.
- **FR-004**: The stage MUST offer shared play/pause, seek, playback speed and mute controls
  that drive both players, and a sync switch.
- **FR-005**: The stage MUST offer three view modes: side by side, wipe (draggable and keyboard
  movable divider), stacked.
- **FR-006**: The lab MUST show each side's state: loading, ready, playing, error, or no media.
- **FR-007**: The Events panel MUST show each side's media and player events on two aligned
  lanes over time, mark event types that only one side fired, and allow clearing.
- **FR-008**: The Metrics panel MUST show, per side, time to ready, time to first frame, script
  bytes loaded and error count, with the difference between the sides.
- **FR-009**: The Console panel MUST list errors and warnings from each frame, per side, with
  time.
- **FR-010**: The Config panel MUST let the member edit the configuration as JSON, validate it
  with field-level messages, and rerun both players.
- **FR-011**: The v4 version MUST be selectable from recent stable 4.x versions; the default is
  the newest stable.
- **FR-012**: The scenario or edited configuration, v4 version and view mode MUST live in the
  address so a link reproduces the setup.
- **FR-013**: The v4 version and the v5 commit, branch and build date MUST stay visible.
- **FR-014**: The look MUST follow the maintainer's editor theme: flat, dark, thin borders,
  title bar, side bar, tabbed panels and status bar, one type family for interface text and
  one for code.
- **FR-015**: Every control MUST be reachable and usable with the keyboard, have a label and a
  visible focus state, and meet WCAG AA contrast.
- **FR-016**: The lab MUST stay usable on narrow screens (panels collapse; views stack).
- **FR-017**: CI MUST build v5 from the named branch from source, nightly and on demand, and
  deploy the lab; built files MUST NOT be committed.

### Key Entities

- **Scenario**: id, title, group, short description, configuration, needs-full-build flag.
- **Configuration**: cloud name, player options, source (public ID or URL, or source object),
  source options.
- **Lab state**: scenario id or edited configuration, v4 version, view mode, sync on or off.
- **Side report**: a stream of events, metrics and console entries from one player frame. Event
  times use one clock for both sides, so the two lanes line up; metrics are durations from that
  frame's start.
- **Build info**: v4 versions and default; v5 repo, branch, commit, commit date, version; build
  date.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For every scenario in the library, each side reaches ready or shows a clear error
  within 15 seconds on a normal connection.
- **SC-002**: With sync on, after play or seek the two players stay within half a second of
  each other.
- **SC-003**: A member can go from opening the lab to comparing a chosen scenario in three
  actions or fewer.
- **SC-004**: A shared link reproduces the same setup in 100% of tries.
- **SC-005**: A new commit on the v5 branch is live in the lab within 24 hours, or within 15
  minutes of a manual run.

## Assumptions

- Users are the player team and QA on desktop browsers; phones only need to work, not shine.
- Scenarios use public demo media (the `demo` cloud) only.
- Not production: no analytics of the lab itself, no uptime target.
- The visual design follows a screenshot of the maintainer's editor theme (flat dark workbench);
  colors are approximated from it and contrast is computed from the chosen values.
- Hosting, repo, CI and the v5 branch are as decided for 001; the v4 example pages are no longer
  copied.
- Each player's isolation means settings do not persist between runs; this applies equally to
  both sides.
