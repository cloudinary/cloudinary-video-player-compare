# Decision log: v4/v5 Compare Lab

## Why 002 replaces 001 (2026-12-10)

- The maintainer asked for a comparison app instead of the copied v4 example pages: one lab,
  one scenario at a time, with events, metrics, config and console panels.
- Look: the maintainer's dark editor theme (flat, thin borders, one accent), from a screenshot.
- Delivery from 001 stays: static Pages site in its own org repo, CI builds v5 from source,
  nothing built is committed, the page shows the v4 version and the v5 commit.
- Deleted from 001: the example index, the compare page, the playground and the copy of the
  player repo's `docs/`. Kept: `config.js` (encode, decode, validate) and the frame runner,
  now with a message bridge.

## Decisions while building

- **Title bar, no activity bar.** The lab has one view, so an activity bar would hold one icon.
  The side bar toggle sits in the title bar. Spec FR-014 and the plan summary are updated.
- **The `<video>` element is the shared interface.** Commands (play, pause, seek, rate, mute)
  go to the frame's video element, because the v4 and v5 APIs differ and v5 has no rate setter.
- **A new frame element per run.** Setting `src` again added a history entry per run, so Back
  stepped through frame loads. Loading with `location.replace` fixed that, but Back then made
  the browser restore each frame's old address (run 1), and the lab dropped its messages.
- **Mute goes through the player API** (`mute()`, `unmute()`; both builds have them). v4 keeps
  its own muted state: when only the `<video>` element was unmuted, v4 kept its muted button and
  sent a `mute` event. Play, pause, seek and rate still go to the element.
- **v5 file sizes come from `build-info.json`.** Pages sends no `Timing-Allow-Origin`, so the
  frame cannot read them; jsDelivr sends it for v4.
- **The frame loads the Google IMA SDK when a scenario has `ads`,** as the v4 ads example page
  does. When the SDK does not load, the frame logs a warning and the player still loads. In the
  test browser the SDK address is blocked even from the top page, so ads with the SDK loaded
  are not verified.
- **Sync.** The lab's own commands open a 600 ms quiet window; play, pause, seek and rate from
  one player go to the other; while both play, v5 moves to v4's position when they drift more
  than 0.5 s for 1 s. The leader is v4 unless it failed.

## Verification (local, Chrome, 2026-12-10)

- All 27 scenarios reach a final state on both sides in 2.4 s or less (SC-001), on the final
  build. `missing-asset` ends in `error` on both sides with messages; all others reach `ready`.
- Shared play, pause, seek, mute and the views (side by side, wipe, stacked) work; views do
  not reload the frames. Drift during play stays under 0.1 s.
- Play and pause from inside the v4 player move v5 too (sync on); with sync off, v4 plays alone.
- Shared play, then unmute: both play with sound; both send `unmute`.
- v4 version select: 4.1.5 loads on the v4 side; the address gets `v4=`.
- Metrics show load times, file counts and sizes, errors, warnings and events per side.
- Config: invalid JSON and an unknown field are reported and nothing runs; Format, Run and
  Reset work; a run sets the "Edited" tag and puts the configuration in the address; a link with
  a broken configuration shows a note and uses the scenario.
- Back and Forward step through version, scenario and config changes, one step each, and both
  sides reach `ready` each time.
- Keyboard: `/` filter, Enter to open, Escape to clear, arrows in the list, `?` dialog with
  focus return, `1`–`3` views, `k` play. Focus stays visible. Keys pressed inside a player stay
  with that player.
- Not checked: fullscreen inside the frames, the wipe divider with a touch screen.
- 390px width: side bar overlays and closes on Escape; players stack; no sideways scroll.
- Expected, not bugs: the Google Analytics scenario reports a missing `gtag` (v4 error, v5
  warning), because the page loads no analytics tag.

## Open

- Run the workflow once in the new repo (needs the repo and Pages; each step needs the
  maintainer's yes).
- Offer a Jira ticket draft before the first push.

## 2026-12-13: flat configuration

- The lab configuration is flat: player options, `cloudName` and `publicId` at the top level, as
  both players accept them in the constructor (v4 splits them itself; v5 reads them as is). Lab
  fields: `playlist` (instead of `publicId`), `playlistOptions`, `fullBuild`.
- `publicId`, not `source`: v5's top-level `source` is an options object, and v5 loads only
  `publicId`; v4 takes either.
- Old links with `playerOptions`, `source` and `sourceOptions` are converted when read.
- Unknown fields are no longer refused: they go to both players, which report them.
- Checked: all 27 scenarios settle on both sides; the top-level transformation applies in both.

## 2026-12-23: QA blitz findings (VIDEO-21618)

- **v4 played no ads: a race in v4, not the lab's sandbox.** v4 loads its ads plugin on demand. When the source
  starts to load first, the plugin misses its `loadstart`, logs "initialized too late" and plays no ad. It also
  happens on a plain page, but not each time: one run each, 4.1.8 failed with `.source()` and played with `publicId`
  in the constructor; 4.1.7 failed with both. The v4 frame now loads the source again when the plugin is ready.
  Side effect: v4 counts `loadstart` and `loadedmetadata` twice in the ads scenario, so these rows can say
  "Count differs"; that is the lab, not the player.
- **Google Analytics:** the frame defines `gtag` and lists the hits in the Events tab (group `gtag`). Nothing goes
  to Google. This replaces the "Expected, not bugs" note of 2026-12-10.
- **Sync** shows its tolerance (±0.5 s) beside the switch, from the constant that the sync uses.
- The captions label is "English", as in the v4 examples; Shoppable is marked as v4 only.
- Checked in Chrome and Firefox (one run in Firefox): ads start on both sides in 3 of 3 runs with shared play, and on v4 with a click on its own big
  play button (Chrome); hits on both sides; 390 px width with no sideways scroll (Chrome). Not checked: Safari.
- Found, not changed: v5 sends the hit `Player Load`; v4.1.8 does not send it in the lab.
