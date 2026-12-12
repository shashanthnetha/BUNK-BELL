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
