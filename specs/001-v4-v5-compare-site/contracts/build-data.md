# Contract: Build data files

Written by `scripts/build.mjs` into the site root. Field rules: [data-model.md](../data-model.md).

## `build-info.json`

```json
{
  "builtAt": "2026-12-09T03:30:00.000Z",
  "v4": { "default": "4.1.7", "versions": ["4.1.7", "4.1.6", "4.1.5"] },
  "v5": {
    "repo": "cloudinary/cloudinary-video-player",
    "ref": "VIDEO-21423-v5-features",
    "commit": "<40-char SHA>",
    "commitDate": "2026-12-08T12:00:00+00:00",
    "version": "5.0.0-alpha.0"
  },
  "examples": { "ref": "master", "commit": "<40-char SHA>" }
}
```

## `examples.json`

```json
{
  "examples": [
    { "file": "fluid.html", "title": "Fluid Layouts", "full": false },
    { "file": "embedded-iframe.html", "title": "Embedded (iframe) player", "full": false,
      "note": "This page uses the hosted embed service, so the v5 pane does not show the v5 build." }
  ],
  "external": [
    { "title": "ESM Imports", "href": "https://cld-vp-esm-pages.netlify.app/" }
  ]
}
```

## Build failure rules

The script exits non-zero, and writes nothing usable, when: an input folder is missing; the v5
output lacks `player.min.js`, `player-full.min.js`, `player.min.css` or `esm/player.js`; the
official index yields no examples; or the registry lookup fails without `--v4`.
