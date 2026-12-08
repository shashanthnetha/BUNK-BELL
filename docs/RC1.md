# RC1 · playable candidate (PARTIAL)

`release/rc1` builds from accepted PX-01 `854532d`, also preserved as `pre-rc1-safety`. WORLD-02 (`8514b13`) is not merged; none of proposal relationships #1–#10 is adopted. This is a recoverable playable candidate, not a feature-complete sign-off or a 1.0 release.

## Player-facing delivery

- Jump with Space, gamepad south, or the touch button. Keyboard remapping persists and updates prompts. The existing deterministic controller still owns displacement, stairs, ramps and horizontal blockers. The vertical layer handles takeoff buffering, ceilings, landing, hearing and supported save positions; the hero/camera respond without handing control to animation root motion. The existing CC0 hero rig blends clips for airborne poses, not an authored jump/land set.
- **Library Relay:** quiet rear stacks or academic annex, Commons check-in, then a court handoff. **Canteen Rush:** crowd-cover queue (advance orders before lunch) or louder side counter; the sports delivery has a freshness timer. **Attendance Rescue:** classroom slip or a referral through Student Network, with a clean-handoff bonus. The missions reuse existing spaces and track across world markers, minimap and atlas. Deadlines and abandonment fail forward. Campus contact stamps persist locally across shifts and unlock or improve routes; this is not a relationship or semester campaign.
- Existing saves, both shift lengths, classic wardrobe indices, Tech Fest, Commons and the economy remain. Optional, skippable/replayable tips follow input bindings. Original synthesized audio adds a music bed and event sounds, with separate mix controls. Jump/landing stimuli integrate with the fictional DC's existing vision, occlusion, hearing, last-seen markers and search.
- Original asset-safe dressing changes tree crowns, turf/paving, façade detail, corridors and canteen. Fictional character palettes/accessories are more differentiated on the existing rigs. Footprints, entrances, blockers, nav routes and landmark relationships are unchanged. This is a dressing pass, not a bespoke character/animation overhaul or verified CMRCET reconstruction.

## Evidence

- **NORMAL_PLAY — packaged build:** [production traversal](../scripts/play-rc-jump.mjs) used keyboard controls and the in-game atlas for course corrections. Began in the courtyard, walked/jogged, jumped into the [front stairs](screenshots/rc1/jump-stairs.jpg), attempted a [jump beneath the gallery](screenshots/rc1/jump-low-ceiling.jpg), switched shoulders, sprinted across the gallery, [jumped at the east ramp](screenshots/rc1/jump-ramp.jpg), then crouched, saved, and resumed in [Inner Court](screenshots/rc1/jump-inner-court.jpg) at 09:35, x −8.99/z 38.99, zero catches and no page errors. Narrow-ceiling contact itself is asserted in the browser regression, not inferred from the image. Earlier failed timing-only attempts were not counted. Extreme pitch and every corner/shoulder combination were not swept.
- **NORMAL_PLAY — fictional DC:** one fresh unseeded preview run with read-only observation (no warp or clock changes). Patroller NOTICE at 20.78 s, VERIFY 23.05 s, APPROACH 25.32 s. At 26.22 s the Patroller recorded hard-landing sound ID 15 at the landing position while visual contact still led its response. Sight then broke, last seen stayed at the kiosk (~−20.44, 13.26), and SEARCH began 33.68 s. All three agents returned to ROUTINE by 55.92 s; clear by 65.53 s with no catches, Heat or remaining cues. This proves sound receipt, not a hearing-only acquisition in that particular encounter. [Notice](screenshots/rc1/rc1-notice.jpg) · [search area](screenshots/rc1/rc1-hidden.jpg) · [clear](screenshots/rc1/rc1-clear.jpg) · [trace](screenshots/rc1/escape-trace.json.gz).
- **NORMAL_PLAY — missions:** one fresh Express run completed the rear-stack Relay, advance-order Rush and Relay-unlocked Attendance referral, zero catches. Reload restored all three completions, contact stamps, **133 coins / 30 Cred** and no page errors. [Relay](screenshots/rc1/live-relay-complete.jpg) · [Rush route on atlas](screenshots/rc1/live-rush-atlas.jpg) · [Attendance](screenshots/rc1/live-attendance-complete.jpg). Other strategies exist; the live run did not prove all six. Lunch pickup, expiry, and preventing in-shift duplicate payouts have simulation evidence.
- **STAGED / VISUAL_REVIEW:** matched [lawns before](screenshots/rc1/before-world-lawns.jpg) and [after](screenshots/rc1/after-world-lawns.jpg), [façade](screenshots/rc1/after-facade.jpg) and [lunch queue](screenshots/rc1/after-lunch-queue.jpg). The touch and façade baselines were updated only after inspecting actual render differences; touch Pause is now above the action grid. These views do not establish independent recognition, animation acceptance, or touch hardware behavior.
- **AUTOMATED:** 44 unit/simulation tests, 16 browser tests, production build, release validation, production-asset validation, and roster validation passed. Vite still warns about a large chunk. Browser tests exercise legacy wardrobe, remapped jump/ceiling/extra-air-input, failed audio resume, touch layout, save compatibility, mission/Tech Fest tracking and legacy systems, not physical hardware.

## PERFORMANCE_SAMPLE · Apple M3 / macOS / Chrome WebGPU / 1920×1080 Medium

Warmed 180 RAF intervals per view in the instrumented preview. Opening 230 draws, +14 vs PX-01's 216, below the ≤250 target. These are RAF intervals, not GPU times or cold/device guarantees. Some inputs/world states used staging deliberately. Jump-heavy used repeated real jump input; the draw and triangle counters are end-of-window readings, not peaks. All samples rounded to 60.0 FPS with 16.7–16.8 ms p95 on this run.

| Sample | Draws | Active triangles | RAF p95 ms |
| --- | ---: | ---: | ---: |
| Class opening | 230 | 812,298 | 16.8 |
| Lunch from opening viewpoint | 219 | 773,037 | 16.8 |
| Façade | 222 | 773,093 | 16.8 |
| Library entry | 138 | 728,961 | 16.7 |
| Library reading room | 104 | 647,061 | 16.8 |
| Academic gallery | 84 | 544,853 | 16.8 |
| Inner Court | 122 | 711,373 | 16.8 |
| Basketball | 187 | 719,677 | 16.7 |
| Large Ground | 63 | 452,587 | 16.7 |
| Populated lunch queue (six students) | 137 | 680,964 | 16.8 |
| Two visible threat cues | 211 | 778,853 | 16.8 |
| Active Canteen Rush at lunch | 138 | 680,976 | 16.7 |
| Repeated jumps | 203 | 775,194 | 16.8 |

[Raw samples](screenshots/rc1/performance.jsonl) · [Script](../scripts/profile-campus.mjs). JS heap entries are spot readings across repeated scene loads, not memory acceptance. No physical touch/controller, process/GPU memory, thermals, cold-load/decode, or 30-minute uninterrupted results were established here.

## Remaining gates

1. **Prompt 2 P0:** Start a fresh **packaged production Standard shift** on a physical touch device and play uninterrupted through 16:00. Reproduce the east-ramp jump/shoulder and lunch Canteen Rush in the same run. Record device, renderer, viewport, any input loss and results-screen/restore behavior; fix any save or progression stopper before touching art. Then repeat controls on a physical controller.
2. Run alternate routes and a save-and-continue while carrying against a live deadline; run independent readability, accessibility and listening QA. Expanded roster silhouettes, dedicated animation (jump, landing, seated, carry and search), terrain foot placement, and full environmental visual acceptance are open. The low roof is still visually prominent at one sampled angle, and tight corners after a confrontation can occlude the view briefly; a broader camera sweep is still needed.
3. WORLD-02 needs explicit user geography approval. It is not a prerequisite for playing this branch's fictional campus, and is excluded from the RC1 changes.
