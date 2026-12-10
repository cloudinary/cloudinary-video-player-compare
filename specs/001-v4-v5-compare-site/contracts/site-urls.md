# Contract: Site URLs

Paths are relative to the site root (on Pages: `https://<org>.github.io/<repo>/`).

| URL | Parameters | Behavior |
|-----|-----------|----------|
| `index.html` | none | Lists examples and external links; shows provenance |
| `compare.html` | `example` (required, a `file` from `examples.json`); `v4` (optional, one of `build-info.json` `v4.versions`; default `v4.default`) | Two panes for one example. Unknown `example`: "not found" state with a link to the index. Unknown `v4`: falls back to the default and says so |
| `playground.html` | hash `#c=<base64url JSON>` (optional; holds `v4` and the configuration) | Fields filled from the hash, or from the first preset; runs at once when the hash is valid |
| `playground-frame.html` | query `ver` (a `v4.versions` value, or `v5`); hash `#c=...` | One player from the configuration. `ver=v5` resolves to the site's own `v5/` build |
| `examples/<file>` | `ver`, `min` (as `scripts.js` defines them) | Unchanged v4 example page |
| `v5/` | none | The v5 build output, unchanged |
| `build-info.json`, `examples.json` | none | See [build-data.md](./build-data.md) |

## Pane URLs built by `compare.html`

- v4: `examples/<file>?ver=<v4>&min=true`
- v5: `examples/<file>?ver=<encodeURIComponent(absolute URL of v5, no trailing slash)>&min=true`

"Open in new tab" uses the same URLs.

## Address stability

`compare.html?example=...&v4=...` and `playground.html#c=...` are shareable. When the user
changes the v4 version or runs the playground, the address updates in place (no new history
entry for each keystroke; one per run or selection).
