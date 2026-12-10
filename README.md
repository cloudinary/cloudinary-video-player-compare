# Cloudinary Video Player: v4 / v5 compare

A one-page lab that runs the Cloudinary Video Player v4 and the v5 rewrite on the same scenario
and shows how they differ.

- **Scenarios**: a side bar of curated setups, grouped by feature (basics, look and controls,
  streaming, text tracks, transformations, playlist, ads, analytics). Each one is a JSON
  configuration: cloud name, player options, source, source options.
- **Stage**: both players, each in its own sandboxed frame, side by side, stacked, or in a wipe
  view with a divider. One transport (play, seek, speed, mute) drives both; sync keeps them
  together when one player is used directly.
- **Inspector**: Events (both sides on one time line, with the differences marked), Metrics (load
  times, file count and size, errors, v4 against v5), Config (edit the JSON and run it again;
  the edit goes into the address, so a link can be shared), Console (errors and warnings).
- **Keyboard**: press `?` in the lab for the shortcuts.

Input is JSON only and is never evaluated. The lab shows the v4 version, the v5 commit and the
build date.

This repo is temporary: it exists until v5 ships.

## How it builds

The workflow `.github/workflows/pages.yml` runs nightly, on demand, and on each push to `main`. It:

1. checks out `cloudinary/cloudinary-video-player` at the v5 ref (default
   `VIDEO-21423-v5-features`) and builds it (`npm ci --ignore-scripts && npm run build`);
2. runs `scripts/build.mjs`, which assembles `_site/`:
   - `site/` (the lab),
   - `v5/` (the v5 `dist/` folder, unchanged),
   - `build-info.json` (v4 versions from the npm registry, the v5 commit and date, and the
     size of each v5 file);
3. deploys `_site/` to GitHub Pages.

v4 loads from the npm CDN (jsDelivr).

Nothing built is committed.

To build another v5 ref, run the workflow by hand and set `v5_ref`.

## Run it locally

Needs Node 24 and a checkout of the player repo at the v5 ref, built with
`npm ci && npm run build`.

```bash
node scripts/build.mjs \
  --v5-dist <v5 checkout>/dist --v5-repo <v5 checkout> --v5-ref VIDEO-21423-v5-features
node scripts/serve.mjs --port 8765
```

Then open `http://localhost:8765/`. Add `--v4 <version>` to the build to skip the npm registry
lookup. Run both commands from the repo root.

The lab runs each player in a sandboxed iframe without `allow-same-origin`. Some embedded
browsers refuse such frames; use a regular desktop browser. When the Google IMA SDK does not load
(an ad blocker can stop it), the ads scenario shows a warning and plays no ads.

## Layout

```text
site/                  the lab: page, styles, scripts, scenarios
scripts/build.mjs      assembles _site/
scripts/serve.mjs      local static server
specs/                 spec, plan and decision log
.github/workflows/     build and deploy
```

## Retire

When v5 ships: disable the workflow, turn off Pages, and archive or delete this repo. The player
repo does not depend on it.
