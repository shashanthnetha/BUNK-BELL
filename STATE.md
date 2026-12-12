# BUNK-BELL — AAA upgrade snapshot (phases 1-8b)

Working tree committed to release/rc1 and deployed to GitHub Pages (gh-pages branch).

- Base: shashanthnetha/BUNK-BELL @ f316380 (2026-12-08)
- Phase 1: cinematic post stack (ACES grade, bloom, SSAO2, vignette, FXAA), warmer sun, frosted-glass UI
- Phase 2: particle feel layer (footstep/sprint dust, takeoff/landing bursts, reward sparkles), sprint FOV kick, landing camera dip, "Lost Pages" collectibles (5 pages, 4 coins each, +15 set bonus)
- Phase 3: Lost Pages wayfinding (HUD "Pages n/5" chip, atlas map layer + legend toggle, minimap dots), larger sparkle burst
- Phase 4: dynamic time-of-day lighting (sun/sky/fog/ambient follow the game clock), living sky (drifting cloud banks, kite flocks, waving campus flags), throwable paper-ball decoy (F key, wall-clamped arc, guards investigate)
- Phase 5: soft billboarded cloud banks tinted by the daylight palette, adaptive quality guard (steps down below 42 FPS, back up above 58 FPS, never past the player's preset)
- Phase 6: guard sight cones drawn on the ground and clipped against walls, positional (stereo, distance-weighted) guard audio with boot steps and escalation cues, detection that falls off with distance inside the cone
- Phase 7: phone build (Jobs/Bag/Decoy added to the touch pad, thumb grid, portrait and landscape HUD, 1.85x touch look, phone render scale, safe-area edges, haptics), day summary that reports what the shift was worth, and five between-shift unlocks saved in `bunk-bell.progress.v1`
- Phase 8: seeded event days (rain day: shorter sight, masked footsteps, faster crowd, overcast sky and travelling rain; inspection day: stricter DC, fourth guard, corridor Heat creep, clean-sheet bonus), two more odd jobs (AV Cart Haul carries slow and loud, Keys and Gate is a 70s window), and rebuilt crowd movement (rate-limited speed and turning, wider avoidance, head-turn when you brush past)
- Phase 8b: boot never dead-ends (WebGPU -> WebGL high/default/low -> fresh canvas), three named render paths (desktop / mobile / software) shown in the debug overlay, SSAO only built when attached, and the loading sheet clears on the first scene or after 12 s
- Verified at snapshot time: `npm run build` green, `npm test` 116/116 passing.
- Not verified: real-device performance and feel (all captures were software-rendered), rain cost on real hardware, the inspection balance at real speed, the positional audio mix (no audio device in the build sandbox; unit-tested only), Playwright e2e suite (its touch snapshot is stale after the phase 7 pad change).
- Run it: `npm ci && npm run dev` (or `npm run build` for dist/).
- Full changelog: AAA_UPGRADE.md

## What is in this zip
Included: src/, tests/, scripts/, public/ assets, index.html, package.json + package-lock.json,
tsconfig/vite config, AGENTS.md, KNOWN_ISSUES.md, PRODUCTION_LEDGER.md, canvas/, AAA_UPGRADE.md, STATE.md.
Excluded to keep it emailable: node_modules/ (run `npm ci`), .git/ (base is the public repo at commit f316380),
dist/ (run `npm run build`), docs/ and reference/ (93 MB + 2.7 MB of upstream documentation and concept art,
unchanged by this work).
