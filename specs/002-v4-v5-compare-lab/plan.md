# Implementation Plan: v4/v5 Compare Lab

**Branch**: `002-v4-v5-compare-lab` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

## Summary

One static page, `index.html`, laid out as a dark editor workbench: a title bar (with the side
bar toggle), a scenario side bar, a stage with both players, a shared transport, an inspector panel with four tabs, and a
status bar. Each player runs in its own sandboxed frame (`frame.html`) that reports what happens
through `postMessage` and accepts a fixed list of commands. The 001 pages (index of examples,
compare, playground) and the copy of the v4 `docs/` folder are deleted.

## Technical Context

- **Language**: HTML, CSS, JavaScript (ES modules, evergreen browsers). No framework, no bundler.
- **Build**: `scripts/build.mjs` (Node, no dependencies) copies `site/` and the v5 `dist/` to
  `_site/` and writes `build-info.json`, now with a size map of the v5 files.
- **Local server**: `scripts/serve.mjs` (unchanged).
- **CI**: `.github/workflows/pages.yml`, without the `master` `docs/` checkout.
- **Testing**: manual and scripted checks in Chrome (quickstart in this file). No unit harness.
- **Constraints**: the sandboxed frames have an opaque origin (research 001 R-08: storage
  stand-in, CORS on player files). GitHub Pages sends no `Timing-Allow-Origin`, so the frame
  cannot read v5 file sizes; jsDelivr sends it for v4.

## Constitution Check (v2.0.0)

| Principle | Status |
|-----------|--------|
| I. Simplicity | Pass: static files, vanilla JS, no dependency. |
| II. Fair Comparison | Pass: one configuration, sent unchanged to both frames; one frame per build. |
| III. Safe by Default | Pass: JSON only; the frame accepts data commands from a fixed list. |
| IV. Traceable Builds | Pass: title bar and status bar show the v4 version and v5 commit and date. |
| V. Accessible and Responsive | Pass by design: native controls, ARIA tabs, focus ring, AA tokens. |
| VI. Temporary by Design | Pass: no change to the player repo. |

## Project Structure

```text
site/
├── index.html            # the lab
├── frame.html            # one player, edge to edge, no visible text
├── scenarios.json        # curated scenarios (data)
└── assets/
    ├── lab.css           # tokens and layout
    ├── lab.js            # state, address, side bar, title and status bars
    ├── stage.js          # frames, view modes, transport, sync
    ├── inspector.js      # Events, Metrics, Config, Console panels
    ├── config.js         # encode, decode, validate (from 001, plus `playlist`)
    ├── frame.js          # runner inside the frame (from 001, plus the bridge)
    └── icons.js          # inline SVG icons
scripts/build.mjs         # no docs; v5 size map in build-info.json
```

Deleted: `site/compare.html`, `site/playground.html`, `site/playground-frame.html`,
`site/example-notes.json`, `site/presets.json`, `site/assets/{compare,index,playground,site}.js`,
`site/assets/site.css`.

## Frame message contract

All messages carry `lab: 1`. The parent accepts a message only when `event.source` is the
`contentWindow` of that side's current frame and `run` matches the current run (`event.origin`
is `"null"` for both frames, so it cannot tell them apart).

**Frame URL**: `frame.html?ver=<4.x.y | v5>&run=<n>#c=<base64url config>`. The configuration's `fullBuild` selects `player-full.min.js`.

**Parent → frame** (`{ lab: 1, cmd, value }`); any other `cmd` is ignored:

| cmd | value | Effect on the frame's `<video>` |
|-----|-------|---------------------------------|
| `play` | — | `play()`; a refusal becomes a `log` warning |
| `pause` | — | `pause()` |
| `seek` | seconds | `currentTime = value` when it differs by more than 0.25 s |
| `rate` | number | `playbackRate = value` |
| `mute` | boolean | `muted = value` |

**Frame → parent** (`{ lab: 1, run, kind, ... }`):

| kind | Fields | When |
|------|--------|------|
| `state` | `state`: `loading`, `ready`, `playing`, `paused`, `ended`, `error`, `stalled`; `text` | on change |
| `event` | `name`, `group` (`media`, `player` or `gtag`), `at` | each event; `timeupdate` and `progress` are counted by the parent, not drawn |
| `time` | `currentTime`, `duration`, `paused`, `ended`, `rate`, `muted` | before each media event; for `timeupdate`, at most 4 per second |
| `metric` | `name` (`script`, `created`, `metadata`, `firstFrame`, `playStart`), `ms` | once each; `ms` from the frame start, except `playStart`: from the first `play` to the first `playing` |
| `log` | `level` (`error`, `warn`), `message`, `at` | player errors, window errors, rejections, `console.error` and `console.warn` |
| `files` | `files`: `[{ url, bytes }]` (`bytes` null when unknown) | when the list of player files grows, once per burst |

`at` is `performance.timeOrigin + performance.now()`: one clock for both frames.

The `<video>` element the frame creates is the common interface: v5 has no rate setter and the
two public APIs differ. If a player replaces it, the frame falls back to the first `<video>` in
its document.

**File sizes**: a file's size is `decodedBodySize` (uncompressed) when the host allows timing
(jsDelivr), otherwise the size from `build-info.json` `v5.files` (uncompressed, by path under
`v5/`). Unknown sizes show as "—", never as 0.

## Design

- **Look**: flat dark workbench after the maintainer's editor screenshot: black window, panels
  `#111214` with 1px `#2a2d33` borders and 8px radius, text `#e8e8e8` and `#9b9ea4`.
  Colors are approximated from the screenshot; contrast is computed from the tokens.
- **One accent**: `#3794ff` for focus, selection and links; buttons fill `#0e639c` with white text.
- **Series colors** (data, always with a "v4" or "v5" label): v4 `#f0c674`, v5 `#6fd3e8`.
- **Type**: system UI family 11–16px for the interface, system monospace for code and numbers;
  weights 400 and 600.
- **View modes**: CSS only (`data-view` on the stage), so frames never reload. Wipe stacks both
  frames in one grid cell and clips v5 with `clip-path`; a native range input under the stage
  moves the divider.
- **Transport**: native button, range and select elements. Players start muted, so shared play
  works without user activation in the frames. Frames get `allow="autoplay; fullscreen;
  picture-in-picture"`.
- **Sync**: when on, a play, pause, seek or rate change in one frame is sent to the other when its
  state differs; while both play, v5 is moved to v4's time when they drift more than 0.5 s for
  1 s. When off, the shared transport still drives both.
- **Narrow screens** (< 900px): the side bar overlays the stage; side by side shows stacked.

## Scenario configuration

`{ cloudName, publicId, ...player options, playlist?, playlistOptions?, fullBuild? }`, flat: every
field except the three lab fields goes to `cloudinary.videoPlayer()` as is, and the player loads
`publicId` itself. `playlist` (array of sources) replaces `publicId`: the frame then calls
`player.playlist(playlist, playlistOptions)`. No other call is expressible, by design: links are
shared. Old links with `playerOptions`, `source` and `sourceOptions` are converted when read.

## Quickstart (checks)

1. Build and serve: `node scripts/build.mjs --v5-dist <v5 dist> ... && node scripts/serve.mjs`.
2. In Chrome: every scenario reaches `ready` or `error` on both sides within 15 s (a script
   reads each side's state from the stage header).
3. Shared play, pause, seek, rate and mute drive both; with sync on, positions stay within
   0.5 s; with sync off, the inside controls of one player do not move the other.
4. Switching views does not reload the frames (run id and position unchanged).
5. Events, Metrics and Console show both sides; the missing-asset scenario logs its error.
6. Config: invalid JSON shows the problem; a valid edit reruns and changes the address; the
   address reopens the same setup.
7. Keyboard only: reach every control; visible focus. 390px width: usable.
