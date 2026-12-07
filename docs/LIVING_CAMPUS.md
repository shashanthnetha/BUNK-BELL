# CAMPUS-LIFE-02 · Lecture–lunch–lecture checkpoint

## Player-visible changes

Students now walk between their own waiting and lecture positions in staggered bell-relative waves. At lunch the same students leave for canteen service, the Commons, lawn, library or kiosk. Canteen diners reserve separate queue slots, dwell at service, then head to distinct dining positions. An existing support character now works as a fictional academic aide, shifting between the entry, lecture room and library. The canteen has a snack gesture; this is standing animation, not a seated meal system. Repositioned a waiting anchor and two diner destinations away from conflicting paths. No new geography, rig, texture, controls, timetable, or save schema. Existing roster provenance is in [ASSET_LICENSES.md](ASSET_LICENSES.md).

The earlier camera checkpoint `cb3bbf6` puts the Commons results camera in front of the suspended displays when its wide shot is blocked. [Before](screenshots/living-campus/commons-before.png) and [after](screenshots/living-campus/commons-after.png) are matched staged results shots, not separate completions. A browser regression checks the results panel and camera clearance.

## Normal-input evidence

- **Late failure and reload passed.** Fresh Express, production build, Chrome WebGPU, Apple M3, 1440×900. A repeatable [real-time input script](../scripts/play-live-late-failure.mjs) used keyboard movement, interaction and the Jobs sheet; no seeded save, dev bridge, state injection, or clock stepping. Cricket Rescue gave +26 coins/+10 Cred. Volunteer accepted at **13:11**, due **15:20**, no deliveries. At **15:21** Jobs showed *Setup window closed*. Continue after reload restored the result, **46 coins / 10 Cred**, with no page errors (433.24 wall seconds including reload and idle waiting). This checks outright expiry, not partial delivery or repeated high-Heat recovery. [Accepted offer](screenshots/living-campus/late-offer-live.png) · [Failure](screenshots/living-campus/late-failure-live.png).
- **30-minute mode did not reach last bell in this cycle.** A preview reload interrupted the first normal-input run after Cricket Rescue. A separate fresh preview run also completed Cricket Rescue via normal movement and recovered from a confrontation in Seminar 01; neither run is a 16:00 acceptance result. Keep production files fixed and isolate the Vite preview client before the next attempt.

## Staged crowd and animation evidence

[Arrivals](screenshots/living-campus/lecture-arrivals.png) · [Quiet lecture](screenshots/living-campus/lecture-quiet.png) · [Lunch release](screenshots/living-campus/lunch-release.png) · [Canteen service](screenshots/living-campus/lunch-service.png) · [Afternoon return](screenshots/living-campus/afternoon-return.png). These are actual WebGPU frames from fixed views and stepped clocks. Use the RAF measurements below, not the overlay in a stepped capture, for performance.

The [stepped crowd audit](../scripts/audit-campus-crowd.mjs) observed minimum actor separation **0.346 → 0.629 m** and close-pair samples **4 → 0**. The lunch queue had four settled slots at peak. High-turn samples while moving were **77/3,343 → 14/988**; this changes the mix of movement as well as the turn rate, so it is not a matched-per-route reduction. Remaining hard stalls included 7 lunch samples and 3 return samples. The sampler is not a solid-body collision guarantee or a solve for player/NPC blocking.

The [ankle-travel audit](../scripts/production-assets/audit-gait.mjs) estimated roster walk clip speeds of 1.63–1.82 m/s (previous denominator 1.30) and run speeds of 4.34–4.83 m/s (previous 3.10). Playback now uses per-body rates and a separate bounded rate for each blending clip. Hero jog uses 4.42 instead of 3.20 m/s. Hero walk/crouch rate increases are capped to avoid visibly frantic cadence; long steps, slopes, turns, transitions and actual sole slip still need review. Low-ankle travel is a cadence proxy, not a measured runtime foot lock.

## Current warm performance

Apple M3 / 16 GB, Chrome WebGPU, 1920×1080 Medium, 180 RAF intervals per sample. All samples ran at 60 FPS (16.7–16.8 ms p95, 16.8 ms max), with 21 simulated NPCs. Opening and lunch courtyard views show different active actors after the schedules changed. The old lunch profile sampled the courtyard, not the canteen queue.

| View | Prior draws | Current draws | Current camera triangles |
|---|---:|---:|---:|
| Opening, 09:14 | 208 | 216 | 670,482 |
| Courtyard, 13:17 | 196 | 208 | 631,277 |
| Fixed façade | 206 | 208 | 631,277 |
| Library entry | 137 | 137 | 634,509 |
| Reading room | 105 | 105 | 611,813 |
| Block 1 gallery | 90 | 90 | 545,593 |
| Populated canteen, 13:35 | — | 135 | 644,688 |

Canteen sample: six diners physically in the space, including students using the queue. RAF measures display cadence, not GPU time. JS heap is GC-sensitive; no process/GPU memory or sustained thermal result is claimed. 34 unit/simulation and 14 browser tests passed; existing visual baselines remained unchanged. Build retains the primary-chunk warning.

## Resume here

1. Finish an uninterrupted normal-input 30-minute production shift, logging both rear connectors during travel waves and high-Heat classroom recovery. Do not substitute a stepped 16:00 result. Record last-bell results framing in normal play.
2. Review remaining convergence stalls, classroom door/start overlap, reflected sign lettering seen through the hall, and actual sole travel while walking, crouching and turning. Verify camera clipping along the full gallery and narrow corners. Current cadence tuning is not the broader character overhaul.
3. Continue evidence-led campus art, controls/HUD and fictional DC behavior, then reusable missions and persistent progression. The requested five new scenarios and wider art/presentation are not implemented. Physical devices, independent recognition and final connected art still need review. See [Gates A–I](../PRODUCTION_LEDGER.md).
