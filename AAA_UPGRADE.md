# AAA visual upgrade (local only, not pushed)

Built on top of the cloned repo at commit state of 2026-12-08. All changes are local.

## What changed

1. **Cinematic post-processing stack** (new file `src/cinema.ts`)
   - Filmic color grade: ACES tone mapping, exposure 1.16, contrast 1.18, ColorCurves saturation (+22 global), dithering. Replaces the flat default look.
   - Bloom (threshold 0.84, weight 0.22) so the sun, emissive signs and quest markers glow.
   - Vignette (weight 1.25) for a framed, filmic feel.
   - FXAA anti-aliasing inside the pipeline; 4x MSAA on the High quality preset.
   - Quality presets wire into the existing Settings quality option: Low = grade + FXAA only, Medium = + bloom + SSAO, High = + stronger bloom, 16-sample SSAO, 4x MSAA.
   - Debug query flags for testing: `?nopost`, `?nossao`, `?nobloom`, `?ldr`.

2. **Screen-space ambient occlusion (SSAO2)**: soft contact shadows under rooflines, trees, benches and characters. Half-resolution, 8 samples (16 on High). Biggest single win for depth.

3. **Lighting**: sun intensity 2.32 -> 2.55 with a warmer tone (#ffeccb), slightly higher-contrast fog tuning, richer clear-sky color.

4. **Shadow quality per preset**: High = QUALITY_HIGH, Medium = QUALITY_MEDIUM, Low = QUALITY_LOW (was capped at MEDIUM/LOW).

5. **UI polish** (`src/style.css`): frosted-glass settings/menu panels (backdrop blur), stronger menu gradient, hover lift and glow on buttons, gradient primary button, title text shadow.

## Evaluated and rejected (with evidence)
- **Procedural SkyMaterial sky dome**: rendered well without post effects but crushed to black / showed edge artifacts through the filmic grade after several parameter tunes. Removed; kept the tuned flat sky. Revisit with a dedicated HDR sky bake.
- **Sharpen post-process**: renders a black frame on strict/software WebGL drivers (SwiftShader). Removed entirely.
- **Chromatic aberration + film grain**: not worth the cost/risk on this palette; disabled.

## Verified
- `npm run build` (tsc --noEmit + vite) passes.
- `npm test`: 44/44 unit + simulation tests pass.
- Before/after captures at matched camera poses in `/downloads/aaa-shots/{before,after}` (WebGL, 1440x900).

## Not yet verified
- Real-GPU performance impact of SSAO + bloom at 1080p (target was 60 FPS on Apple M3). SSAO is off on Low if a device struggles.
- High quality preset visuals (MSAA 4x, 16-sample SSAO) captured only at Medium.
- Playwright e2e suite not rerun.

## Phase 2 — gameplay feel and new mechanic (2026-12-08, local only)

1. **Particle feel layer** (`src/effects.ts`): footstep and sprint dust, takeoff and landing dust bursts, gold sparkle burst on Pulse Node collect, job completion and page pickups. Burst-driven off the fixed-step sim, so emission matches game time.
2. **Sprint FOV kick**: camera widens ~5.5% at full sprint, eased in and out. Disabled with reduced motion.
3. **Landing camera dip**: small drop on landing, deeper on hard landings. Disabled with reduced motion.
4. **New mechanic — Lost Pages** (`src/collectibles.ts`): five yearbook pages float across the campus (library, canteen, sports court, west cross path, Student Commons). They auto-collect on contact — no interact key, unlike every existing interaction — each pays 4 coins, and the full set pays a 15-coin "Yearbook restored" bonus with a celebration burst. Pages respin every shift (session-scoped by design). Dev-only inspection view: `?playtest&manual&shot=lost-page`.
5. Test coverage: `tests/unit/collectibles.test.ts` (contact grab, once-only, set tracking). Suite is now 45/45.

### Verified
- Build (tsc + vite) and 45/45 tests pass.
- Live browser proof: sprint run with dust and no console errors (`after/sprint-dust.png`); page auto-collect on contact (Coins 20 -> 24 with no key press, `after/lost-page.png`); graded canteen and library views (`after/canteen.png`, `after/library-entry.png`).

### Not yet verified / known limits
- Sparkle burst enlarged in Phase 3; a sound pairing is still a possible next step.
- Lost Pages now have a HUD counter plus atlas-map and minimap markers (Phase 3); they still do not survive a mid-run page reload (run save schema untouched on purpose).
- Real-GPU performance with particles + SSAO + bloom unmeasured.
- Playwright e2e suite not rerun after Phase 2.
## Phase 3 — Lost Pages wayfinding (Dec 8, late)
- **HUD pages counter**: new "Pages n/5" chip in the top-right score paper, appears after the first pickup and updates live (src/ui.ts).
- **Campus map layer**: remaining Lost Pages render as cream page icons on the atlas map with a "Pages" legend toggle; collected pages disappear (src/campus-map.ts `mapScreen`).
- **Minimap markers**: uncollected pages show as gold dots on the corner minimap (src/campus-map.ts `drawMinimap`).
- **Reward readability**: pickup sparkle burst enlarged (~60% bigger, slightly longer-lived, more particles) and dust opacity raised so rewards read in daylight (src/effects.ts).
- State threading: pages state passed from main.ts into ui.update (3 call sites) and mapScreen. Build green, 45/45 unit tests pass.

## Phase 4 — Living sky, time-of-day, throwable decoy (Dec 8, night)
- **Dynamic time-of-day lighting** (src/daylight.ts): keyframed sun direction/color/intensity, sky, fog and ambient across the 09:10-16:00 game day, driven by run.minute. Morning gold, bright midday, warm late-afternoon. Pure function, unit-tested; applied each frame in main.ts.
- **Living sky** (src/campus.ts): six merged cloud banks drifting and wrapping across the sky, two kite flocks (4 birds each) sweeping the campus with flapping wings, two waving campus flags (saffron near the entry, green by the canteen) with vertex-wave cloth. All motion freezes under reduced-motion.
- **Throwable paper-ball decoy** (src/decoy.ts): the F key now tosses a paper ball toward your aim anywhere on campus (wall-clamped via segment raycast, 24s cooldown shared with the tin). On landing it emits a hearing stimulus guards investigate. Arc/flight/cooldown math unit-tested; landing dust puff reuses the effects layer.
- Dev tooling: playtest `&clock=<minute>` art-view param for time-of-day captures; scripts/phase4-capture.mjs.
- Build green, 51/51 unit tests pass (added daylight + decoy suites).
## Phase 5 — Sky, atmosphere and smooth play (Dec 12)
- **Soft cloud banks** (src/atmosphere.ts + campus.ts): the merged-sphere puffs are gone. Each bank is a cluster of billboarded planes using a procedural canvas puff sprite (overlapping radial gradients), scaled into a mound so it reads as one cumulus body instead of separate balls. Banks drift and wrap across the sky, and their colour follows the daylight sun/sky tint, so morning is cooler and late afternoon warms. Reduced motion still freezes the drift.
- **Adaptive quality** (src/perf-guard.ts + main.ts): the render loop samples frame rate every two seconds. Below 42 FPS the preset steps down one notch (high -> medium -> low), above 58 FPS it steps back up, never above the preset the player chose. A short toast says what happened. Automatic changes are session-only and never overwrite the saved setting.
- Test coverage: new `tests/unit/atmosphere.test.ts` (cloud layout determinism, drift wrap, sky gradient warmth, colour stops) and `tests/unit/perf-guard.test.ts` (step down/up, ceiling, short samples, hidden tab). Suite is now 63/63.
- **Evaluated and rejected**: a gradient sky dome mesh. It rendered as a black upper hemisphere through the SSAO2 pre-pass and slowed the software-rendered captures; removed and kept the graded clear colour, with the cloud banks carrying the daylight tint instead.

### Verified
- `npm run build` green, `npm test` 63/63.
- WebGL capture at 09:12 (`/downloads/shots/phase5-sky-morning.png`): soft cloud bank, clean sky, no console errors.

### Not yet verified
- Adaptive quality on a real device under load (the capture harness runs software WebGL, so its FPS is not representative).
- Real-GPU cost of 8 cloud banks (about 50 billboard planes) and the high preset.

## Phase 6 — Sight cones, positional audio, perception depth (Dec 12)
Correction to the phase 6 pitch: audio and guard vision were already in the game. The bell, footsteps, area crowd bed and caught sting existed as procedural audio, and guards already ran 85 deg / 140 deg cones with line-of-sight raycasts, hearing stimuli and crouch-reduced detection. Phase 6 made them readable and positional rather than adding them.

1. **Visible sight cones** (`src/vision-cones.ts`, `src/vision-geometry.ts`): every active guard projects a ground wedge that matches the range and angles the detection code uses, clipped slice by slice against walls so it bends around cover instead of shining through it. Colour follows guard state (steel blue patrol, amber noticed, orange checking, red approaching/confronted) and pulses as suspicion climbs. Fades out at 34 m and fades to nothing under the camera.
2. **Positional audio** (`src/audio-spatial.ts`, `src/guard-audio.ts`, `src/alert-audio.ts`): the mix was mono, so a guard behind sounded identical to one in front. Sounds now pass through a stereo panner with distance gain. New audible guard boot steps (heavy scuff, low body, occasional keys), a suspicion tick on first notice, a rising two-note sting on lock-on, a soft release when sight breaks, a low pulse layer that speeds up with the highest suspicion and ducks the music, and crowd murmur scaled to the students actually near the player.
3. **Perception depth**: detection now falls off with distance across the cone, so a guard at the far rim takes about 40% longer to register the player than one standing over them. The drawn cone is the range actually used, indoor and outdoor.

### Verified
- `npm run build` green, `npm test` 83/83 (20 new unit tests over cone geometry and the colour ramp, stereo placement, escalation cues, footstep cadence).
- WebGL captures at 09:12 with no console errors: `cones-alerted.png`, `cones-courtyard.png`.

### Not yet verified
- The new mix has not been heard: the build sandbox has no audio device, so the sounds are unit-tested and code-reviewed only.
- Cone readability was tuned from stills, not from play. It reads subtle and may need turning up.

## Phase 7 — Phone controls, day summary, between-shift unlocks (Dec 12)
Touch controls and an end-of-day sheet already existed in skeleton form: the HUD had a four-button pad and the last bell showed score, jobs and confrontations. Phase 7 made both actually work on a phone, and added progression between shifts.

### 1. Phone build (`src/touch-controls.ts`, `style.css`, `main.ts`, `ui.ts`)
- **The pad was missing half the game.** It now carries Jobs, Bag (use item) and Decoy alongside Sneak, Run, Use and Jump, in a three-column thumb grid with Jump full width. Targets are 48 px at default UI scale, with `touch-action:manipulation` (no double-tap zoom), no text selection and no tap highlight. The old four-button row overflowed the right edge of a 390 px screen; the grid does not.
- **Look.** A thumb drag now turns 1.85x further per pixel than a mouse drag (`TOUCH_LOOK_GAIN`), because a drag across a phone is far shorter than a drag across a desk. Without it the camera felt stuck.
- **Layout.** `layoutFor()` splits the HUD into desktop, portrait and landscape via `body[data-layout]`. Portrait moves the minimap and the pause chip up the right edge, the tracked-job card under the timetable, and the interaction prompt above the thumb instead of across it. Landscape tightens the pads, drops the tall cards and shrinks the map. Every edge respects safe-area insets, so the home bar and notch do not sit on a button.
- **Render scale.** `renderScale()` keeps a phone below native device pixels: a 3x screen at medium quality renders at 1.5x CSS pixels instead of 3x, about a quarter of the fragments. Desktop resolution rules are unchanged.
- Haptics on a DC notice and on a confrontation; a Touch controls setting (Auto / Always on / Off); touch copy on the title screen; portrait title framing so the façade fills the screen instead of the sky.

### 2. Day summary and unlocks (`src/progress.ts`, `ui.doneScreen`)
- The last bell now reports what the shift was worth: classes bunked, coins in pocket, jobs finished, lost pages, Campus Cred, places found, confrontations, peak heat, a one-line verdict, and lifetime totals.
- Five unlocks persist in `bunk-bell.progress.v1`: **Canteen tab** (start with 30 coins), **Extra pocket** (bag of five), **Quiet soles** (footsteps carry 12% less), **Chai credit** (start with a Chai Rush), **Shift veteran** (start with 10 Cred). Each has a rule over the finished shift, is announced when earned, and the next one is named on the summary so a second run has a target.
- Unlocks apply to new shifts through `applyProgress()`; a resumed save keeps the coins, bag and items it already had. Run saves stay disposable: progress is a separate storage key.
- Dev hook `jumpTo(minute)` on the playtest object, so a capture can inspect the end of a shift without simulating eight real minutes.

### Verified
- `npm run build` green, `npm test` 99/99 (16 new tests: touch mode/layout/render scale/look gain, unlock rules, progress validation, applyProgress over a fresh and a resumed run).
- WebGL captures at 390x760 dpr 2 and 844x390 dpr 2, no console errors. Measured boxes at both sizes show no overlap between the pads, the minimap and the interaction prompt; `scrollWidth` equals the viewport.
- Day summary reached by `jumpTo`: panel opens, Canteen tab announced, `bunk-bell.progress.v1` written with shifts 1 and the unlock, summary sheet fits a 760 px screen.

### Not yet verified
- Real-device feel and frame rate: captures are software WebGL, so the adaptive quality guard and the phone render scale are untested on actual hardware.
- The Playwright e2e suite was not rerun, and its touch layout snapshot is now stale (the pad changed shape).

## Phase 8 — Replayable days, wider jobs, a crowd that walks like people (Dec 12)

A shift used to be the same shift every time: same light, same jobs, same crowd walking the same lines. Phase 8 changes what a run *is* before the player takes a step, then fills the campus out.

### 1. Seeded event days (`src/event-day.ts`, `src/rain.ts`)
- Every shift rolls a day from its seed: **ordinary**, **rain**, or **inspection** (roughly a third each, deterministic, so a reload plays the same day and an old save keeps its weather).
- **Rain**: guard sight is 14% shorter, footsteps carry 40% less, the crowd moves 14% faster, and the sky goes overcast — the sun drops to a third of its intensity, the ambient light flattens and the haze thickens. A single 3000-particle streak system travels with the player, so it rains everywhere on campus without adding geometry. The HUD carries a `RAIN` chip and the shift opens with a line explaining what changed.
- **Inspection**: the DC inspects corridors 12:10-12:50. Suspicion builds 26% faster, a fourth guard comes on duty for the window, standing outside a classroom/library/canteen adds Heat at 0.14/s, and finishing the window under 25 Heat pays **+25 coins and +10 Cred** once. The HUD chip counts down (`INSPECTION · 9m`), then reads `NOW`, then `DONE`.
- The day is part of the save (`eventDay`, `eventStage`), validated on load and repaired from the seed if a save is tampered with. The summary sheet and the jobs board name the day.

### 2. Two more odd jobs (`src/campus-jobs.ts`)
- **AV Cart Haul** (Facilities, 36 coins): hitch the canteen terrace cart and wheel it to the sports hall. While you push it you move 18% slower, your footsteps carry 45% further, and the direct promenade route is 14% more conspicuous. The service cut is longer but quiet.
- **Keys and Gate** (Grounds Crew, 40 coins): a 70-second window, the shortest contract on the board, with a covered route that is 12% less conspicuous than the open spine.
- Contract windows are now per job (`windowFor`) instead of one shared number, pickup lines are per job, and delivery wording lives in one `deliveryLabel()` so the HUD and the world marker cannot drift. The noticeboard lists five favours, and the summary counts jobs out of the real total instead of a hardcoded six.

### 3. Crowd movement (`src/steering.ts`, `src/actors.ts`)
- Speed and turning are now rate limited: students accelerate at 7 m/s², brake at 14, turn at 3.1 rad/s and ease into their destination (`approachSpeed`) instead of snapping from still to full pace and pivoting on the spot. Measured over 20 sampled steps the largest per-step speed change is 1.05 m/s, which is exactly the acceleration cap.
- Avoidance moved into a pure `crowdAvoidance()` with a wider scan (1.45 m ahead, 0.72 m to the side): walkers bend around people ahead, keep a gap behind slow ones, hold their line in a queue, and give the player more room than they give each other, sooner.
- A student you brush past turns their head toward you (rate-limited, 0.9 rad/s) and then returns to their own route.

### Verified
- `npm run build` green; `npm test` 116/116 (17 new: event-day selection/validation/modifiers/overcast/inspection script, steering ramps/turns/avoidance).
- WebGL captures on the dev build, no console errors: rain day renders with the `RAIN` chip and ~1,800 live rain particles; inspection day announces itself, the fourth guard joins (4 active), Heat creeps outdoors, and the window settles `Clean inspection · +25 coins · +10 Cred` with coins 20 -> 45.
- Noticeboard read from the running game lists all five favours including AV Cart Haul and Keys and Gate, plus the day line.

### Not yet verified
- Real-device frame rate with rain on screen (captures are software WebGL; the rain system is one particle draw call but has not been profiled on hardware).
- The inspection Heat creep and the clean-sheet bonus have not been played through by a human at real speed; the balance (0.14/s creep, 25 Heat line) is a first pass.
- The Playwright e2e suite was not rerun (its touch snapshot was already stale after phase 7).

## Phase 8b — Boot resilience and three named render paths (Dec 12)

His MacBook M3 got "Couldn't open the campus" and his Android phone sat on "Loading the courtyard…". Both were boot failures, not gameplay ones.

### What was wrong
- A single 3D context request was treated as final. Babylon asks for WebGL2 first; when a browser refuses that one request (power-saving GPU switching, a driver caveat, a stale adapter) the old code went straight to the dead-end screen.
- Chrome marks a canvas unusable after a failed context request, so retrying on the same element cannot work: the retry has to happen on a fresh canvas.
- The loading sheet waited for `scene.isReady()` with no ceiling. When a post-process shader fails to compile on a driver, readiness can never arrive, so the loader never cleared. The SSAO2 pipeline was also constructed (and its shaders compiled) even on the reduced path where it is never attached.

### What it does now
- **Retries, then a fresh canvas, then degrades.** WebGPU is tried, then WebGL with `failIfMajorPerformanceCaveat:false` at high performance, then at default, then at low power with WebGL1 only, and finally once on a brand new canvas. Only if every one fails does the player see a message, and that message now offers "Try again" and "Retry with reduced graphics" instead of a dead end.
- **Three named paths**, chosen from the context actually returned plus the device class (never the user agent): `desktop` (full post stack, SSAO, bloom, shadows), `mobile` (grade and FXAA, no SSAO, no bloom, shadows at the phone quality tier), `software` (no post at all, no shadows, 1.6 render scale, low ceiling). A context that only worked on a retry is treated as `software`. The path is exposed on the playtest snapshot and printed at the front of the debug overlay, so a device's path is readable in one glance.
- **The loader always clears**: on the first finished scene, or after 12 s, whichever comes first.
- SSAO2 is only constructed when it will be attached, so a driver that rejects those shaders no longer stalls boot on the reduced paths.

### Verified
- `npm run build` green, `npm test` 116/116.
- Local software-WebGL session (ANGLE SwiftShader): boots to the title screen in about 13 s with renderPath "software", shadows off, hardware scaling 1.6, zero console errors.
- Forced context failure: a page that makes the first two getContext("webgl*") calls return null still reaches the title screen (about 11 s) on the fresh-canvas retry, same path, zero errors.
- Before this change the same forced-failure run hung on "Loading the courtyard…" with SSAO shader compile errors: that is the hang he reported.

### Not verified
- A real GPU desktop session from the sandbox (the sandbox is software-only); the desktop path was checked through the live site in a normal GPU browser, which loads the title screen.
