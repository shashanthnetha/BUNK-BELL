# PX-01 closeout — CLOSED

## A1 · Default hero, normal-input comparison

**NORMAL_PLAY + VISUAL_REVIEW.** Fresh Express runs, Chrome on Apple M3 / WebGPU, 1440×900, default outfit, ordinary keyboard input at real speed. The development-only reference restores the `9f9f382` gait settings (no render contact pass, previous cadence/height response and independent clip phases); it is a locomotion A/B, not a recreation of the older camera or HUD. No pose, save or clock injection. In each sheet the reference is above and current below:

- [Sustained walk](screenshots/px-closeout/gait-walk.jpg) and [sustained jog](screenshots/px-closeout/gait-jog.jpg): five successive moving samples per run. Shoes hold nearer the paving joints in the current pass; the difference is clearest during sustained walking. In the instrumented current lap, accumulated low-ankle travel across these two windows changed from 0.482 to 0.317 m over 27 walk samples, and 0.046 to 0.019 m over 10 jog samples. These are same-run raw/corrected ankle proxies, not precise sole drift or population estimates.
- [Transitions](screenshots/px-closeout/gait-transitions.jpg), left to right: idle, idle to walk, walk to jog, jog to walk (inside the blend), 180° reversal, sustained reverse input, 90° turn, stop, crouch. Reverse input turns the student rather than playing a backpedal. Current clip changes carry relative leg phase instead of always restarting independently; sharp pivots still leave some slip.
- [Moving front stairs, west ramp and east ramp](screenshots/px-closeout/gait-terrain.jpg): both laps completed all three without a catch. The uphill pelvis height catches up sooner. Shoes still show intermittent hover/clip on step edges; there is no terrain-aware IK, toe locking or full planted-foot solution. The contact pass applies to the default hero's walk/jog, not crouch, sprint or every classic outfit. [Reference inputs/poses](screenshots/px-closeout/reference-gait.json) · [current inputs/poses](screenshots/px-closeout/current-gait.json).

## A2 · One uninterrupted fictional DC escape

**NORMAL_PLAY + VISUAL_REVIEW.** Fresh Express run drove only the normal movement controls; read-only observation was enabled and no debug UI was visible. [Notice / Checking / Approaching / Last seen / retreat / clear](screenshots/px-closeout/escape.jpg) · [elapsed-time trace (gzip JSON)](screenshots/px-closeout/escape-trace.json.gz). The Patroller began Routine, reached Notice at 20.80 s, Verify at 23.03 s and Approach at 25.33 s. Sight broke behind the kiosk; at 33.65 s Search was at the stored point around (−20.44, 13.26) while the player was beyond it. The Patroller legitimately reacquired in the open, then lost sight again at 43.75 s on the Block 2 route and searched at 45.07 s using the frozen point (13.51, 26.35), not the moving player's position. The Patroller cooled down at 51.90 s and returned to Routine at 53.90 s. All three were Routine by 55.83 s; by 65.38 s the player was still in Inner Court with no cue, catch or Heat. This run demonstrates a viable escape, not that every hiding place works. Earlier attempts ended in catches or were inconclusive.

The visible cue changed from live bearing to `Last seen` and disappeared. **AUTOMATED** sight/opaque-wall and memory/fade checks complement the trace; the trace does not assert every intervening frame was behind a wall.

## Guardrails

- **AUTOMATED:** unit/simulation, browser, build and release validation passed. No snapshot updates. Existing large-chunk warning remains.
- **NORMAL_PLAY:** production Block 2 camera route through stairs, hall, west rear ramp and into Inner Court (−20.86, 38.61), zero catches, endpoint checkpoint read after reload. Fresh Cricket Rescue discovered without the map, tracked in world/atlas, completed, and confirmed in atlas (wallet 46 coins / 10 Cred). Browser save/restore tests also passed.
- **PERFORMANCE_SAMPLE:** Apple M3, Chrome WebGPU, 1920×1080 Medium, eight warm 180-frame RAF samples at 60 FPS and 16.7–16.8 ms p95. Opening 216 draws / 670,482 active triangles; populated canteen 134 draws (six), constrained gallery 90, active two-cue view 196. Same opening count, within ≤250. Not a GPU-time, cold-load or device benchmark.

No new external art, animation assets or changes to fictional DC behavior, campus geometry, progression or saves. Long-session and physical-device checks remain separate.
