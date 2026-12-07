# CAMPUS-LIFE-02 · Route recovery and draw-budget checkpoint

Base `dc06f2e`; branch `campus-life-02`. The first milestone closes two measured problems before adding a new gameplay system. The map, library, Commons, movement bindings, legacy jobs and class/lunch timetable are unchanged. No new third-party assets ship.

## Tech Fest

At 13:30 the old fixed 14:00 deadline left ~35 real seconds in Express. That must cover blocked/indirect paths, transfers at Block 1, the second pickup, crowd slowdown and any confrontation. The prior volunteer run also lost time in classroom recovery; the late-offer budget was a distinct, reproducible risk, not proof of the sole cause of that earlier failure.

New applications close at 13:30. Deadlines are visible before commitment and in the active objective. Jobs get at least 150/110/120 real-time seconds (volunteer/fast/social), converted using the selected pace and rounded up to five campus minutes, or the old 14:00 deadline if later. Early bonus remains 13:00. A deadline cap reserves the closing stretch of the shift. Existing in-progress v1 saves without a stored deadline still expire at 14:00. Confrontation still advances the clock, delays the player, reduces the payout and retains cargo until actual expiry. The jobs sheet now refreshes score/Cred and objective text on opening, even if opened immediately after an interaction.

### Live evidence — OhMyGame, Apple M3, WebGPU, 1440×900

- **Volunteer:** Fresh Express at 09:10; accepted 11:38; adapter at Block 1 12:19; caught on the return; poster picked up at 12:42; completed at 12:51. +38 coins, +16 Cred, Tech Club rep 2. No bridge action, save injection, clearance or debug warp. The earlier incomplete volunteer run remains recorded in the [playtest log](PLAYTEST_LOG.md).
- **Fast:** Fresh Express; accepted 11:43 with 95 Heat; confrontation after adapter pickup left it in hand. Used the west rear ramp and avoided the noisy shortcut; adapter at 13:04, poster at 13:23 with 10 students in the canteen, completed at 13:40. +29 coins, +12 Cred, rep 2. Read-only runtime observation; no debug state changes. The early clean shortcut bonus was not earned. A separate scripted browser case still checks the shortcut and restored outcome with clearly seeded clearance.
- **Social:** Fresh Express; completed Cricket Rescue at 09:23 to earn 10 Cred. Accepted at 12:57 at the Commons, with its new 14:45 deadline. Asked the friend to carry the adapter, collected posters at the canteen, and finished at 13:28 after the helper arrived at Block 1. +34 coins, +12 Cred, rep 2; no confrontation after acceptance. Returned to the Commons, checked in for −8 Heat, and reached 16:00 without reload or clock shortcuts (470.65 active seconds; includes idle periods). Results: 446 score, 80 coins, 22 Cred, one legacy job, six scoring windows and two confrontations. Read-only observation, no time or state mutations. The results were readable but the background view was occluded at this camera position; log as camera QA, not a composition pass.
- Automated late-start checks cover deadline persistence in the browser after accepting from a seeded 13:29 save, cargo retention, expiry caused by the confrontation clock advance, and legacy expiry. A fresh late social start was verified live; live expiry and reload of that particular run were not verified.

## Rendering and performance

Original static meshes, color materials, culling groups, shadow resolution/presets, skinned actors and dynamic props are retained. Large numbers of opaque static casters previously submitted a separate draw per visible material in the shadow pass. The renderer merges static opaque position/normal/index data into two dedicated shadow meshes, separated by face-culling mode. Other materials and dynamic/imported casters retain their existing render-list entries. The merged geometry is an intentional memory/CPU-at-boot tradeoff. No statement of GPU memory or cold load improvement is supported.

Apple M3 / 16 GB; Chrome WebGPU, 1920×1080 Medium, 180 warmed RAF intervals per view. Before is a remeasurement of the checkpoint runtime; after is the new renderer. All samples: 60 FPS; 16.7–16.8 ms p95; 16.8 ms max. The triangle numbers measure camera-pass active geometry, not shadow submissions.

| View | Draws before → after | Camera-pass triangles (unchanged) |
| --- | ---: | ---: |
| Opening class | 290 → 208 | 631,277 |
| Opening lunch | 278 → 196 | 572,468 |
| Façade | 288 → 206 | 621,476 |
| Library entry | 219 → 137 | 634,509 |
| Reading room | 187 → 105 | 611,813 |
| Block 1 gallery | 172 → 90 | 545,593 |

21 simulated NPCs in each fixed sample; opening Chromium heap 184.8 → 198.1 MiB, a non-isolated sample subject to GC; the camera-visible count and geometry were unchanged. This is not a worst-case trace, mobile/thermal validation, or an estimate of GPU time.

- Current WebGPU frames: [façade](screenshots/campus-life-02/facade.png), [lunch and blending](screenshots/campus-life-02/lunch-crowd.png), [field map](screenshots/campus-life-02/campus-map.png). They are controlled in-engine captures; the map is refreshed evidence, not a layout revision.
- 30 unit/simulation, 13 browser tests, production build, release and roster validation passed. Standalone capture reported no page errors. Existing façade and narrow-touch visual baselines passed without replacement. Vite still reports a large chunk.

## Resume here

Use a fresh normal-input 30-minute run with no clock mutation. Keep a timed route log, play through a late failure and reload without seeded state, and measure high-Heat recovery at the two rear connectors. Then address the crowded classroom and lunch approach: stagger destinations from explicit bell-relative activity windows, choose distinct waiting anchors, and measure overlap, animation drift and route travel before broadening the system. No new mission framework, five scenarios, progression, campus-grade geography, or animation acceptance is claimed. Independent recognition, physical controls and final world art remain open in the [ledger](../PRODUCTION_LEDGER.md).
