<!--
Sync Impact Report
- Version change: 1.0.0 → 2.0.0 (MAJOR: principle II redefined)
- Modified principles: II. Fidelity → II. Fair Comparison (the v4 example pages are no longer
  wrapped; feature 002 replaces them with curated scenarios); III and IV reworded for the lab
- Modified sections: Constraints (sources: no v4 example pages)
- Added sections: none
- Removed sections: none
- Deferred TODOs: none
- Approval: the maintainer asked on 2026-12-10 not to re-create the example pages
-->
# Cloudinary Video Player v4/v5 Compare Constitution

## Core Principles

### I. Simplicity

- The site MUST be plain static HTML, CSS and vanilla JavaScript: no framework and no bundler
  for site code.
- The only build step is the player's own build, run in CI from source.
- A feature that needs a new dependency MUST justify it in its plan.

Rationale: the site is a short-lived tool; anyone must be able to read and change it in minutes.

### II. Fair Comparison

- Each player (v4 and v5) MUST run in its own iframe, so the two builds never share globals.
- Both sides of one comparison MUST load the same configuration; the site MUST NOT change a
  configuration for one side only.

Rationale: a comparison is only useful when the only difference is the player build.

### III. Safe by Default

- The site MUST NOT run user-supplied code. Configuration input is JSON only, never evaluated.
- No secret MAY be stored in the repo or in the workflow; CI uses only public sources.
- No committed or published file MAY contain local paths, personal names, email addresses,
  tool names or AI attribution.

Rationale: the site is public, on the organization's `github.io` origin; a shared link must
never run someone else's code.

### IV. Traceable Builds

- The site MUST always show the v4 version and the v5 commit and build date it runs.
- Built player files MUST NOT be committed; CI rebuilds them from source.

Rationale: a reported difference is useless if nobody can tell which builds produced it.

### V. Accessible and Responsive

- Semantic HTML, keyboard access to every control, visible focus, WCAG AA contrast, and a
  label on every interactive element are required.
- Layouts MUST work from phone to wide desktop; side-by-side panes stack on narrow screens.

Rationale: accessibility is a requirement for every interface the team builds.

### VI. Temporary by Design

- The repo exists until v5 ships, then it is archived or deleted.
- The site MUST NOT require changes to the player repo or to its live Pages site.

Rationale: a temporary tool must cost nothing to remove.

## Constraints

- Host: GitHub Pages of this repo, deployed by a GitHub Actions workflow.
- Sources: the player repo (public) for the v5 source (a named branch); v4 player files from the
  public npm CDN; media from Cloudinary's public demo cloud.
- Browsers: the evergreen browsers that v5 supports.

## Development Workflow

- Work follows spec, plan and tasks under `specs/<feature>/`, with a decision log.
- Every push, repo setting, Pages publish or external post needs the maintainer's explicit yes.
- Commit messages follow Conventional Commits.

## Governance

- This constitution overrides other practices in this repo.
- Amendments need the maintainer's yes, a version bump and an updated Sync Impact Report.
- Versioning: MAJOR for removed or redefined principles, MINOR for new principles or sections,
  PATCH for wording.
- Each plan MUST pass a Constitution Check against these principles.

**Version**: 2.0.0 | **Ratified**: 2026-12-09 | **Last Amended**: 2026-12-10
