# Data Model: v4/v5 Compare Site

All data is produced at build time as static JSON, or lives in the address. No storage.

## Example (`examples.json` → `examples[]`)

| Field | Type | Rule |
|-------|------|------|
| `file` | string | File name in `examples/`, matches `^[a-z0-9-]+\.html$`; unique |
| `title` | string | Link text from the official index |
| `full` | boolean | The page loads the full player build |
| `note` | string? | Present when the example does not suit a split view |

Order: the order of the official index.

## External link (`examples.json` → `external[]`)

| Field | Type | Rule |
|-------|------|------|
| `title` | string | Link text from the official index |
| `href` | string | Absolute `https:` URL |

## Build info (`build-info.json`)

| Field | Type | Rule |
|-------|------|------|
| `builtAt` | ISO date-time | Time the build script ran |
| `v4.default` | string | Highest stable 4.x version |
| `v4.versions` | string[] | Newest first, at most 8, stable 4.x only |
| `v5.repo` | string | `owner/name` |
| `v5.ref` | string | Branch, tag or commit that was built |
| `v5.commit` | string | Full commit SHA |
| `v5.commitDate` | ISO date-time | Commit date of `v5.commit` |
| `v5.version` | string | `version` from the v5 `package.json` |
| `examples.ref` | string | `master` |
| `examples.commit` | string | Full commit SHA of the copied `docs/` |

## Playground configuration (address hash `#c=<base64url JSON>`)

| Field | Type | Rule |
|-------|------|------|
| `v4` | string? | One of `build-info.json` `v4.versions`; default `v4.default` |
| `cloudName` | string | Non-empty; letters, digits, `-`, `_` |
| `playerOptions` | object | JSON object; may be `{}` |
| `source` | string or object | Public ID or URL, or an object with `publicId` |
| `sourceOptions` | object | JSON object; may be `{}` |

Validation: each field is parsed on its own; an invalid field blocks the run and shows its own
error. The decoded hash is validated the same way; if it fails, the playground opens with the
default preset and a notice.

## Preset (`presets.json` → `presets[]`)

| Field | Type | Rule |
|-------|------|------|
| `id` | string | Unique, kebab-case |
| `title` | string | Shown in the preset selector |
| `from` | string | Example file it comes from |
| `config` | Playground configuration | Valid per the rules above |
