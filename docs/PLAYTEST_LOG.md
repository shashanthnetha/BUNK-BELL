# Playtest log

## 2026-12-05

- Read the full 55-page report and inspected all four visible p. 1 campus photos at native resolution. Reviewed additional entrance, canopy, dining room, corridor, façade and video-thumbnail references. See the [campus evidence ledger](CAMPUS_EVIDENCE.md).
- Comparison of the first WebGL2 capture with the report showed clipping of the tower crown, shadow breakup, stray wall geometry in a planted bed, overdraw across the glazing and poor paving. Corrected the camera, mesh slice, façade joins, shadow settings, tile wrapping and material detail. Inspected the revised [façade](screenshots/main-facade.png), [canteen](screenshots/canteen.png), [lunch](screenshots/lunch-shift.png), [recovery](screenshots/confrontation-recovery.png), [gate](screenshots/entry-gate.png), [court](screenshots/sports-court.png) and [touch](screenshots/touch-layout.png) screenshots.
- A browser run initially triggered repeated catches at the recovery point. The follow-up moved recovery inside the fictional classroom and treated ordinary classroom movement as plausible. The seeded browser check observed one catch, retained the run and subsequently reached the end of the day. The same check counted zero canteen students during class and six after the lunch transition.
- `npm test` passed 11 unit and simulation checks. Verified opaque-wall line of sight, remembered stimuli, decay and sound expiry, camera obstruction, stairs and perimeter, navigable quest/patrol routes, schedule, role modifiers, event rewards, timed boosts, save validation, Pulse cooldown and confrontation recovery.
- `npm run build` and `npm run validate:release` passed. The package resolves relative paths, includes a valid Pulse GLB and ships Babylon notices. Vite emitted one large-chunk warning.
- `npm run test:e2e` passed four tests using the OhMyGame dev preview and installed Chrome. Real Playwright keyboard, pointer and UI actions covered movement, a Pulse, all three stages of Poster Run, checkout and use of Chai Rush, reload, class-to-lunch crowd change, confrontation and continued play, last bell, narrow layout, remapping and production loading. Clock acceleration used the development-only deterministic bridge. The gameplay and mobile baselines were inspected in Chrome on macOS.
- OhMyGame real input separately booted the WebGPU path, started an Express shift and moved the student roughly three metres in 0.8 seconds of forward input. No game errors appeared in that interaction. The preview recorded request aborts during Vite hot reloads.
- Physical gamepad behavior, sound quality by human listening, exact campus dimensions, broader device compatibility and independent enjoyment are unverified.

Final profile on Chrome WebGL2 at 1920×1080 ran at 60.0 FPS in class and lunch across 180 frames per sample, with 186 and 184 draw submissions and 585,590 and 578,520 active triangles, respectively. The final browser suite was rerun with baseline updating disabled and passed all four tests.

## Phase 2 continuation and release check

- Recovered the interrupted workspace and preserved `df82022` on `phase1-recovery`. Opened and moved around Escape DC, including its map. Reviewed the supplied attachments, CMRCET ground imagery and a bounded OSM vector extract. Reference capture and usage boundaries are in [REFERENCE_INDEX.md](REFERENCE_INDEX.md).
- Captured and inspected twelve gameplay/comparison views in Chrome, including the stricter missing-overhead and title checks, the in-motion player and lunch activity. During iteration the overhead camera aimed past the campus, the title clipped, and cloned rigs initially selected no clips. Corrected those issues and inspected the regenerated views. The captures include a separate [kiosk game state](screenshots/phase-2/chai-kiosk.png) and [rear cafeteria](screenshots/phase-2/canteen.png).
- `npm test` passed all 15 tests. The additional checks exercise rear ramp clearance and reachability, camera-relative diagonal movement, stable fixed-step acceleration, smooth braking and collision-aware shoulder offset.
- `npm run build` and `npm run validate:release` passed, including both skinned GLBs, key locomotion and interaction clips, daylight and masonry maps, and package notices. Vite still warns about a large primary JavaScript chunk.
- `npm run test:e2e` passed all five browser tests with snapshot rewriting disabled. Verified the restored quest and shop loop, lunch crowd behavior, confrontation recovery, touch viewport, production load, persisted settings, jog-to-idle state, minimap toggle and shoulder switch. The Playwright lunch run counted zero students in the canteen during class and seven at lunch, with one recovered confrontation.
- The separate OhMyGame input smoke test moved the student from Z −14 to −11.36 and switched the camera shoulder. The preview reported no errors or failed requests in that interaction.
- `npm run profile` recorded 60.0 FPS for class and lunch on the M3 at 1920×1080, Medium WebGL2, 180 intervals per sample, with a 16.7 ms class p95 and 16.8 ms lunch p95. See [PERFORMANCE_BUDGET.md](PERFORMANCE_BUDGET.md) for renderer counters and [PHASE_2_REVIEW.md](PHASE_2_REVIEW.md) for the category-by-category review.

The final asset pass added visible support posts and foot plates under cafeteria stools. I refreshed and inspected the cafeteria capture and reran release validation, all five browser checks and the 1080p profile with the supported furniture in place.

## Preview repair

- Reproduced the embedded canvas input exception and the dark WebGPU frame before the fix. Viewed the matched after frame in OhMyGame and inspected the saved capture. Movement, crouch, shoulder switch, map toggle, pause and resume worked after the fix.
- `npm test` passed 15 checks; `npm run build` and `npm run validate:release` passed. `npm run test:e2e` passed seven browser tests, including forced `InvalidStateError` to verify drag fallback and release, and pixel sampling of the default-renderer paving and glazing. The full-shift browser exercise used accelerated time, not an uninterrupted human run.
- On Apple M3, 1080p Medium recorded 60 FPS on both backends, 16.7 ms class p95 and 16.8 ms lunch p95, 260/258 draws and 748,298/738,960 active triangles respectively. Both scenes remain over the geometry budget. [Ranked review and captures](PREVIEW_AUDIT.md).
