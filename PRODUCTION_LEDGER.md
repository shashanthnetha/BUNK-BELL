# Production ledger

| Package | Status | Primary lane / outcome |
| --- | --- | --- |
| RC1 — Playable release candidate | ACTIVE (PARTIAL) | PLAYER-FACING; secondary: scoped acceptance QA. [RC1 report](docs/RC1.md) |
| PX-01 — Player Feel & Game Readability | VERIFIED (CLOSED) | PLAYER-FACING; secondary: only PX-01 regressions |
| WORLD-02 — CMRCET Recognition | DEFERRED | CONTENT; authorized references, shared model and user-approved blockout before dressing |
| GAMEPLAY-03 — Systemic Mission Slice | DEFERRED | CONTENT; three deep missions with at least two distinct strategies each |
| SOCIAL-04 — Campus Life & Progression | DEFERRED | PLAYER-FACING; relationships, reputation and persistent progression |
| ART-05 — Character & Environment | DEFERRED | CONTENT; original/licensed rigs, animation and environment art |
| RELEASE-06 — Long-run QA & Devices | DEFERRED | QA; full 30-minute shift, touch, controller, accessibility, thermals and memory |

## RC1 acceptance — `release/rc1`, base `854532d`

| Criterion | Status | Evidence |
| --- | --- | --- |
| Jump, remapped keyboard prompts, existing controller/save safety | VERIFIED | NORMAL_PLAY production east ramp and Inner Court restore; AUTOMATED jump, ceiling and input regressions. |
| Fictional DC live detection, broken sight, search and escape, landing sound receipt | VERIFIED | NORMAL_PLAY [trace and checkpoints](docs/RC1.md#evidence); visual contact still led the landing response. |
| Three missions, restored completions, contacts and shared route markers | VERIFIED | NORMAL_PLAY one route each and reward restore; AUTOMATED one-time payout. Alternate paths have limited or simulation-only evidence. |
| Asset-safe dressing and recognizable fictional roster overhaul | ACTIVE | STAGED / VISUAL_REVIEW dressing and palette pass only. Dedicated motion, distinct silhouettes and visual acceptance remain open. |
| Audio settings, optional tips and narrow layout | VERIFIED | AUTOMATED runtime audio fallback, accessible labels, narrow touch layout; physical and independent checks not implied. |
| Representative warmed M3 draw and frame pacing budget | VERIFIED | PERFORMANCE_SAMPLE opening 230 draws, 13 views, 16.7–16.8 ms p95. |
| Physical-device controls, long-run/thermal/cold tests, independent acceptance | DEFERRED | Prompt 2 QA; no device or uninterrupted Standard claim. |
| Proposed WORLD-02 geography in production | BLOCKED | User approval absent; proposal untouched and unmerged. |

## PX-01 acceptance — base `9f9f382`, branch `campus-life-02`

| Criterion | Status | Evidence type and path |
| --- | --- | --- |
| Locomotion transitions and sustained foot contact in core gaits | VERIFIED | NORMAL_PLAY + VISUAL_REVIEW: [matched gait reference and current](docs/PX_01_CLOSEOUT.md#a1--default-hero-normal-input-comparison); residual pivot and slope slip recorded. |
| Continuous exterior / approach / corridor / stairs and ramp / exterior camera run | VERIFIED | NORMAL_PLAY + VISUAL_REVIEW: [hall](docs/screenshots/px-01/after-hall.png), [ramp](docs/screenshots/px-01/after-ramp.png), [exit before](docs/screenshots/px-01/before-rear.png) → [after](docs/screenshots/px-01/after-rear.png). Block 2 route, not every corner of campus. |
| Notice, verify, approach, information-safe direction | VERIFIED | NORMAL_PLAY: [notice](docs/screenshots/px-01/after-hall.png), [verify](docs/screenshots/px-01/after-verify.png), [approach](docs/screenshots/px-01/after-rear.png); STAGED + VISUAL_REVIEW: [front and rear](docs/screenshots/px-01/after-threat-staged.png); AUTOMATED: [fade and occlusion](tests/unit/awareness.test.ts). |
| One full normal-play detect → lost sight → search → escape sequence | VERIFIED | NORMAL_PLAY + VISUAL_REVIEW: [one uninterrupted escape](docs/PX_01_CLOSEOUT.md#a2--one-uninterrupted-fictional-dc-escape), no Heat or catches; regression covers opaque wall and cue expiry. |
| Side task discoverable, accepted, tracked across world/minimap/atlas, completed | VERIFIED | NORMAL_PLAY + VISUAL_REVIEW: [discover](docs/screenshots/px-01/after-discovery.png), [track](docs/screenshots/px-01/after-tracked.png), [complete](docs/screenshots/px-01/after-complete.png), [atlas](docs/screenshots/px-01/after-atlas.png). |
| Clearer HUD hierarchy and accessible cues | VERIFIED | VISUAL_REVIEW: [before](docs/screenshots/px-01/before-courtyard.png) → [after](docs/screenshots/px-01/after-courtyard.png); AUTOMATED: layout and occlusion. Independent accessibility sign-off deferred. |
| Existing saves and essential behavior | VERIFIED | AUTOMATED: 34 unit/simulation, 14 browser; production build/release. [Checks](docs/PX_01.md#guardrails). |
| ≤250 opening draws and representative M3 samples | VERIFIED | PERFORMANCE_SAMPLE: 216 opening, 134 populated canteen, 90 gallery, 196 two-threat; [methods and results](docs/PX_01.md#guardrails). |
| Runtime media captured, reviewed and typed; ledger current | VERIFIED | NORMAL_PLAY / STAGED / VISUAL_REVIEW linked in [package report](docs/PX_01.md). |

Evidence types: NORMAL_PLAY (no seed, warp or clock mutation); AUTOMATED (asserted regression); STAGED (authored state, pose or clock); VISUAL_REVIEW (images actually inspected); PERFORMANCE_SAMPLE (hardware and settings named); USER_REVIEW (independent acceptance). Criteria use NOT_STARTED / ACTIVE / BLOCKED / VERIFIED / DEFERRED; report any incomplete package as partial without marking it VERIFIED. Verification gets one bounded pass on existing regressions, affected browser routes, screenshot review and representative performance; log unrelated failures and return to PLAYER-FACING rather than spending the package on QA.

## Historical checkpoint — CAMPUS-LIFE-02

Base: `dc06f2e` · Checkpoint: `9f9f382`. Stable intermediate checkpoint, not final acceptance.

- [x] Restore the requested code checkpoint while preserving unrelated workspace evidence/editor edits.
- [x] Diagnose the late Express Tech Fest squeeze; disclose and persist route deadlines, retain save compatibility, and finish all three routes via normal input. Volunteer and fast recovered from confrontations; social completed with the late deadline displayed (`67713f0`).
- [x] Bring the opening down to ≤250 draws in the M3 1080p Medium WebGPU benchmark without reducing camera-pass geometry (`e61f6d9`).
- [x] Normal-input late failure and reload in a fresh production Express shift (accepted 13:11, expired 15:20, restored at 15:21).
- [x] Fix the Commons results backdrop at the blocked heading; matched captures and browser regression (`cb3bbf6`).
- [x] Implement and verify one staggered lecture–lunch–lecture slice with unique anchors and queue reservations. [Living-campus evidence](docs/LIVING_CAMPUS.md).
- [ ] Finish an uninterrupted normal-input 30-minute shift; review repeated high-Heat recovery and movement at both rear connectors.
- [ ] Verify foot planting and finish crowded corridor and movement polish. Cadence is calibrated, not foot-locked.
- [ ] Historical scope superseded by the package table. No five-scenario commitment: GAMEPLAY-03 targets three systemic missions.

WORLD-SYSTEMS-01 gates retained below · Original base: `24d2bc4` · Recovery: `world-systems-recovery`

## Gate A — World topology
- [x] Confirmed broad topology encoded with confidence, distinct Block 1/2, north/south lawns, detached library, rear canteen, large ground and basketball
- [x] Connected collision, stairs/ramps, fictional interiors, reachable existing jobs and compatible saves (simulation/browser)
- [x] Regenerated deterministic navigation surface/portals and tested both directions; no Recast dependency is installed or claimed
- [x] Captured and inspected fixed actual overhead; walked part of the field route live
- [ ] Full manual traversal and independent campus recognition review — pending external verification; continue to B/C

## Gate B — World-derived map
- [x] Main viewport and both maps share geometry/zone data for macro landmarks; small décor is not represented
- [x] Pan, zoom, keyboard, discovery, heading, legend and filtering; narrow browser layout checked
- [x] Available/tracked/completed quests, Pulse, shops and minimap tracking; optional player-rotating minimap
- [ ] Physical touch/rotate usability check outside desktop preview

## Gate C — NPC roster
- [x] Six skinned student silhouettes, hairstyles/accessories, three selectable fabric treatments per base and 14 body/wardrobe assignments across the live population; crowd/lunch evidence
- [x] Four fictional DC silhouettes, four supporting NPC placements and schedule/locomotion profile differences
- [x] Shared rig contract, idle/walk/run and upper-body talk/phone/carry/look/question variants; near/mid/far LOD measured
- [ ] Distinct modeled wardrobe pieces beyond fabric variants, sit/crouch motion, full pose/foot-plant acceptance and dense crowd collision review

## Gate D — Awareness feedback
- [x] On-screen arc, off-screen/behind-camera direction, capped/sorted signals and overflow; separate live front/back indicators captured
- [x] LOS, 3.5 s concern fade, hearing distinction, AI ownership; unit and browser coverage
- [x] Motion, size and contrast controls implemented; cues have glyph and text as well as color
- [ ] Independent accessibility review under simultaneous high-urgency cues

## Gate E — Quest presentation
- [x] Shared available/tracked/near/completed marker states, distance and map/minimap sync
- [x] Local mesh feedback, direction-only fallback, completion notification; browser checks verify blocked tracked object isn't highlighted

## Gate F — Systemic mission
- [x] Tech Fest notice at 11:30, volunteer/fast/social choices, lunch crowd cover and congestion
- [x] Cargo state and visible props, timing, reputation/rewards, Heat/context/crowd/AI and marker integration
- [x] Full fast playthrough and restored rewards in browser; simulation covers partial/abandoned/optional/social and catch continuation; live volunteer cargo survived confrontation
- [x] Normal-input volunteer, fast and social full deliveries from fresh Express runs with no step, seed override, loaded save, or warp. Volunteer and fast retained progress after confrontations; social finished with the physical helper after earning 10 Cred in play.
- [x] Late Express deadline shown on offer and active objective; restored after reload in browser. Simulation verifies cargo retention and expiry from a confrontation crossing the deadline.
- [x] Late-start outright expiry and reload without a seeded save; original wallet and expired result preserved.
- [ ] Independent balance review of repeat high-Heat recovery.

## Gate G — Camera and game feel
- [x] Relative controls, shoulder/sprint, restrained trailing bias, wall retraction and reduced-motion path tested; actual rear ramp traversed
- [x] Commons results backdrop fixes the reproduced obstructed heading; matched captures and browser regression.
- [ ] Broad clipping sweep in the new gallery and narrow corners; physical controller and sensitivity review

## Gate H — Connected visual route
- [x] Dressed rear circulation/library-canteen approach and Block 1–outdoor gallery with wayfinding, window returns, railing, display, fixtures and material transitions; removed overhanging tree clipping from the gallery sample
- [x] Evaluated Meshopt/KTX2 (not adopted), atlas batching and existing instancing/LOD with measured draw results
- [x] Opening courtyard ≤250 draws on Apple M3 WebGPU, 1080p Medium (208, down from 290); all six warmed sample views at 60 FPS with the same camera-pass triangles.
- [ ] Final environmental art acceptance across the connected route.

## Gate I — Final evidence and quality
- [x] Unit/simulation/browser/build/asset/license checks passed at the implementation checkpoint
- [x] One uninterrupted live Express Shift reached 16:00 using normal input and no clock stepping; completed a legacy job, recovered from confrontations, Tech Fest expired after a volunteer attempt. Successful Tech Fest and save/reload verified separately in browser.
- [x] Captures 01–15 plus Block 1 transition; short staged 26 s OhMyGame recording saved in project media
- [x] Apple M3 1080p Medium FPS, frame time, draws, triangles, simulated NPC count and Chromium JS heap reported
- [ ] Full 30-minute mode uninterrupted; independent player balance and recognition; physical input checks
- [ ] Final batch sign-off after remaining gates. The working implementation checkpoint is not a final acceptance.
