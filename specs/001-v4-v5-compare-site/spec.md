# Feature Specification: v4/v5 Compare Site

**Feature Branch**: `001-v4-v5-compare-site`

**Created**: 2026-12-09

**Status**: Replaced by `002-v4-v5-compare-lab` (2026-12-10)

**Ticket**: none (decision logged; a ticket is offered before the first push)

**Input**: A public site that lets the player team and QA compare the current Cloudinary Video
Player (v4) with the v5 rewrite: an index of the v4 example pages, a side-by-side view of each
example, and a JSON-only playground. Built nightly and on demand from source.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Compare one example side by side (Priority: P1)

A team member opens a v4 example and sees it twice: on the left with the v4 player, on the right
with the v5 build. Both panes run the same page with the same options, so any visible or
behavioral difference comes from the player build alone.

**Why this priority**: This is the core value. v5 aims to run v4 pages unchanged; the team needs
a fast way to see where it does not.

**Independent Test**: Open the comparison view for "Fluid Layouts". Both panes show a player that
becomes ready, or a clear error on the failing side.

**Acceptance Scenarios**:

1. **Given** the comparison view for an example, **When** it loads, **Then** the left pane runs
   the unchanged example page with the selected v4 version and the right pane runs the same page
   with the v5 build.
2. **Given** the comparison view, **When** the user selects another v4 version, **Then** only the
   left pane reloads with that version, and the address shows the choice.
3. **Given** the comparison view, **When** the user activates "open in new tab" on a pane,
   **Then** that pane's page opens alone, with the same player build.
4. **Given** the comparison view, **When** the user activates "next" or "previous", **Then** the
   view moves to the next or previous example in index order.
5. **Given** a narrow screen, **When** the comparison view loads, **Then** the panes stack
   vertically, v4 first.

---

### User Story 2 - Find an example from the index (Priority: P1)

A team member opens the site and sees every v4 example in the same order and with the same
titles as the official examples index. The page states which v4 version and which v5 commit and
build date the site runs.

**Why this priority**: Without the index, nobody can reach the comparisons; the provenance line
makes every finding traceable.

**Independent Test**: Open the index. Count the entries against the official examples index;
select one and land in its comparison view.

**Acceptance Scenarios**:

1. **Given** the index, **When** it loads, **Then** it lists each local example link of the
   official examples index, with the same title and order.
2. **Given** the index, **When** the user selects an entry, **Then** its comparison view opens.
3. **Given** any page of the site, **When** it loads, **Then** it shows the v4 version in use,
   the v5 commit (short form, linked to the source) and the v5 build date.

---

### User Story 3 - Try a configuration in the playground (Priority: P2)

A team member edits a player configuration as JSON (cloud name, player options, source, source
options), runs it, and sees v4 and v5 render it side by side. They copy the address and send it
to a colleague, who sees the same configuration.

**Why this priority**: The examples cover known cases; the playground covers the rest, such as a
reported bug's exact options.

**Independent Test**: Load a preset, change one option, run it, copy the address into a new tab,
and see the same configuration and both players.

**Acceptance Scenarios**:

1. **Given** the playground, **When** the user chooses a preset, **Then** the fields fill with
   that preset's configuration.
2. **Given** valid JSON in every field, **When** the user runs it, **Then** both panes create a
   player with that configuration and the address holds the configuration.
3. **Given** a field with invalid JSON, **When** the user runs it, **Then** neither pane reloads
   and the field shows which field is wrong and why.
4. **Given** a configuration that the player rejects, **When** it runs, **Then** the affected
   pane shows the player's error message.
5. **Given** an address with a configuration, **When** a user opens it, **Then** the fields and
   both panes show that configuration, and no code from the address is run.

---

### User Story 4 - Fresh builds without manual work (Priority: P2)

The site rebuilds itself every night and on demand, from the newest v4 examples and the newest
commit of the chosen v5 branch. Nobody commits built files.

**Why this priority**: v5 changes daily; a stale site gives wrong answers.

**Independent Test**: Trigger a rebuild on demand; the provenance line shows the newest v5 commit.

**Acceptance Scenarios**:

1. **Given** a new commit on the v5 branch, **When** the nightly or on-demand rebuild finishes,
   **Then** the site shows that commit and its build date.
2. **Given** a rebuild that fails, **When** it fails, **Then** the site keeps the last good
   version.

---

### Edge Cases

- An example does not suit a split view (it embeds its own player iframe, depends on page scroll,
  or floats the player): it still opens, with a short note and the "open in new tab" links.
- An example loads the full player build: the v5 pane gets the v5 full build too.
- An example links to another example: the link stays inside the same pane and keeps that pane's
  player build.
- The official index links to an external page (for example the ESM imports site): the site
  lists it as an external link, not as a comparison.
- The requested example does not exist: the comparison view says so and links back to the index.
- The v4 version text is not a valid version: the selector offers only known versions.
- The playground address holds malformed data: the playground opens with defaults and says the
  shared configuration could not be read.
- Autoplay is blocked in a pane: the player still becomes ready; this is not reported as a
  difference.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The site MUST list the local example links of the official v4 examples index, with
  the same titles and order, each linking to its comparison view.
- **FR-002**: The comparison view MUST show one example in two isolated panes: the unchanged
  example page with the selected v4 version, and the same page with the v5 build.
- **FR-003**: Both panes MUST load the same example page with the same page options; only the
  player build differs. When an example asks for the full player build, both panes MUST use
  their full build.
- **FR-004**: The user MUST be able to choose the v4 version for the v4 pane, in the comparison
  view and in the playground; the default is the latest stable v4 release; the choice MUST be
  kept in the address.
- **FR-005**: Each pane MUST offer an "open in new tab" link to its page with its build.
- **FR-006**: The comparison view MUST offer previous, next and back-to-index navigation.
- **FR-007**: Examples flagged as unsuited to a split view MUST show a short note in their
  comparison view.
- **FR-008**: Every page MUST show the v4 version, the v5 commit (linked to its source) and the
  v5 build date.
- **FR-009**: The playground MUST accept four JSON fields: cloud name, player options, source
  (public ID or URL, with optional source fields), and source options.
- **FR-010**: The playground MUST offer at least four presets taken from v4 examples.
- **FR-011**: The playground MUST keep its configuration in the address so that a copied link
  restores it.
- **FR-012**: The playground MUST validate each field before a run and show field-level errors.
- **FR-013**: Each playground pane MUST show player errors that occur while it creates or plays
  the configured source.
- **FR-014**: The site MUST NOT execute code taken from user input or from the address.
- **FR-015**: The site MUST rebuild nightly and on demand from the official v4 examples and the
  newest commit of the configured v5 branch, without committing built files; a failed rebuild
  MUST leave the last good site live.
- **FR-016**: Panes MUST sit side by side on wide screens and stack on narrow screens.
- **FR-017**: All controls MUST be reachable and usable by keyboard, with visible focus and a
  label.

### Key Entities

- **Example**: a v4 example page: file name, title, index order, whether it uses the full build,
  whether it suits a split view.
- **Build provenance**: v4 version; v5 branch, commit, commit date and build date.
- **Playground configuration**: cloud name, player options, source, source options; encoded in
  the address.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the local examples in the official index open in the comparison view, and
  each pane ends either with a ready player or with a visible error.
- **SC-002**: A team member reaches any example's comparison from the index in at most 2 actions.
- **SC-003**: A copied playground link restores the same configuration and both panes for another
  person in 100% of tries.
- **SC-004**: After a new v5 commit, the site shows it within 24 hours with no manual step, or
  within 15 minutes after an on-demand rebuild.
- **SC-005**: Every page states the v4 version and v5 commit it runs, so 100% of reported
  differences can name both builds.

## Assumptions

- Users are the player team and QA; no sign-in is needed. The site is public, like the player
  repo and its examples.
- v4 player files come from the public npm CDN; v5 is built from the public player repo.
- The v5 branch is `VIDEO-21423-v5-features` (top of the v5 stack); it changes to `v5` after
  the stack merges.
- The examples use the shared demo cloud; the site adds no media of its own.
- The site supports the browsers that v5 supports.
- This first delivery ends with a local prototype served on a local address and checked; the
  repo, the push and the Pages publish come later, each with the maintainer's yes.

## Out of Scope

- Changes to the player repo or to its live examples site.
- Publishing v5 to npm.
- Automatic visual diffing or screenshots.
- A selector for more than one v5 branch.
- Running user-supplied code in the playground.
