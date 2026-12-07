# Performance budget

Low 720p–900p at 30+ FPS. Medium 1080p at 45–60 FPS, approximately ≤700k visible triangles, ≤250 draw submissions and 1K ordinary / 2K hero textures. High 1080p+ at 60 FPS. Measure class and lunch with 14 students and at least three DC agents. Record browser, backend, resolution, samples and frame timings. Distinguish renderer-local measurements from browser visual verification.

## 2026-12-05 measurement

Apple M3 MacBook Air, 16 GB, macOS 27.2.1. Installed Chrome, Medium at 1920×1080, WebGL2. Each sample covered 180 consecutive animation-frame intervals after warm-up. Timing describes steady-state frame delivery in this browser. Babylon's counters report renderer submissions and active indices at the end of each sampled interval.

| Scene | FPS | 95th percentile | Maximum | Draw submissions | Active triangles | Students in canteen |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Opening class from courtyard | 60.0 | 16.8 ms | 16.8 ms | 186 | 585,590 | 0 |
| Lunch from courtyard | 60.0 | 16.7 ms | 16.8 ms | 184 | 578,520 | 10 |

The lunch profile uses deterministic clock stepping to enter lunch, then takes its sample during the live render loop. A separate OhMyGame 1080p WebGPU session initialized and delivered an observed 60 FPS during the opening movement smoke check. Startup shader compilation produced a long frame in preview, so steady-state samples should not be generalized to first load. Low-end integrated GPUs and other browsers are unverified.

Scoped engine imports reduced the primary bundle from about 7.6 MB to 1.46 MB minified. Static batching, vertex-colored actor parts and a merged distant pose reduced the opening WebGPU submissions observed during development from 477 to about 184. The debug overlay is available with `?perf` in development.

## Phase 2 follow-up

Apple M3 MacBook Air, Chrome WebGL2, 1920×1080 viewport, Medium preset. Each row samples 180 animation-frame intervals in the live renderer after warm-up. The seeded clock advanced to lunch using the development bridge. Draw and face counts are Babylon's active renderer counters at the end of each interval.

| Scene | FPS | 95th percentile | Maximum | Draw submissions | Active triangles | Students in canteen |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Opening class | 60.0 | 16.7 ms | 16.8 ms | 260 | 748,298 | 0 |
| Lunch | 60.0 | 16.8 ms | 16.8 ms | 258 | 738,960 | 9 |

The frame-rate target passed in both scenarios. Submissions exceeded the Medium budget by 8–10 and active triangles exceeded it by 38,960–48,298. These are opening courtyard samples with the 3D scene and running simulation active. They do not measure peak load along every route, high/low settings, or cold shader setup. Low disables dynamic shadows and renders at a reduced internal resolution. High uses the denser display scaling and higher-quality shadow filtering. The debug overlay in development is available with `?perf`.

## Campus Life — static shadow batching

The current [CAMPUS-LIFE-02 benchmark](CAMPUS_LIFE_02.md#rendering-and-performance) supersedes the draw checkpoint below. On M3 WebGPU at 1080p Medium: 208 opening draws vs. 290, 60 FPS, 16.8 ms p95, same 631,277 active camera-pass triangles. Cold boot, thermal headroom and total GPU memory remain unchecked.

## World Systems — expanded playable macro-layout

Apple M3 / 16 GB, Chrome on macOS, WebGPU, 1920×1080 CSS pixels, Medium, 180 warmed display frames per sample. Class/lunch sample the opening camera; routes are fixed 3D views. `performance.memory` is Chromium's JavaScript heap estimate, not total process/GPU memory. Active roster counts include simulated agents culled from rendering.

| View | FPS | p95 | Draws | Active triangles | Simulated NPCs | JS heap MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Opening class | 60.0 | 16.7 ms | 290 | 631,277 | 21 | 189.7 |
| Lunch from opening view | 60.0 | 16.7 ms | 278 | 572,468 | 21 | 281.6 |
| Academic façade | 60.0 | 16.7 ms | 288 | 621,476 | 21 | 166.9 |
| Library entry | 60.0 | 16.7 ms | 219 | 634,509 | 21 | 278.1 |
| Reading room | 60.0 | 16.7 ms | 187 | 611,813 | 21 | 457.5 |
| Block 1 transition | 60.0 | 16.8 ms | 172 | 545,593 | 21 | 151.8 |

The same script sampled opening class at 316 draws before the wayfinding atlas and foliage clearance edits. The post-pass opening has 26 fewer submissions vs that intermediate build and 4 fewer than base `24d2bc4`. Do not infer faster GPU execution from the 60 Hz-capped sample; the opening still misses 250 draws. The library and Block 1 sample meet the draw/triangle targets. Class LOD counts were 7 full, 2 reduced, 5 culled among the 14 moving students. The ten one-primitive rigs total 5.61 MB on disk. Meshopt (geometry) and KTX2/Basis (textures and texture memory) are candidates after cold startup profiling; no decoder added and no compression gain claimed. Existing shelf instancing, distance LOD and static mergers remain. Cold, thermal, mobile and GPU memory measurements remain open.

## Visual foundation — library benchmark

Apple M3, 16 GB, macOS, Chrome 158.0.8127.108, WebGPU, 1920×1080 CSS px, Medium render quality. [Profile script](../scripts/profile-campus.mjs): 180 warmed-up requestAnimationFrame intervals per sample, then read draw/active-face counters. Class and lunch sample the starting route view; façade/library positions are fixed composition checks, not a route-wide performance trace. The 60 Hz ceiling does not establish spare GPU capacity.

| Sample | FPS | p95 | Max | Draws | Active triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Opening class | 60.0 | 16.7 ms | 16.8 ms | 294 | 675,431 |
| Lunch, opening camera | 60.0 | 16.7 ms | 16.8 ms | 292 | 666,093 |
| Academic façade | 60.0 | 16.8 ms | 16.8 ms | 294 | 675,431 |
| Library entrance | 60.0 | 16.8 ms | 16.8 ms | 200 | 637,295 |
| Inside reading room | 60.0 | 16.7 ms | 16.8 ms | 175 | 615,397 |

The library meets 250 draws/700k triangles. Versus the prior Commons checkpoint, opening class is down ~88k active triangles but up 23 draws, using the same Medium target and different warmed samples. Treat this as a directional comparison. The opening view still needs draw reduction. The art bundle is 8,017,681 bytes on disk; it is not a cold download/decode measurement. No hot/thermal, physical mobile, comprehensive route or cold-start benchmark yet.

## Student Commons checkpoint

Apple M3 MacBook Air (16 GB), installed Chrome WebGPU, Medium, 1920×1080. 180 live animation-frame intervals after warm-up per sample. Seeded time advance for lunch, seed-save position for the desk sample. Draw/triangle counts are single end-of-sample renderer counters, not route peaks.

| Scene | FPS | p95 | Max | Draws | Active triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Opening class | 60.0 | 16.8 ms | 16.8 ms | 271 | 763,644 |
| Opening view at lunch | 60.0 | 16.7 ms | 16.8 ms | 269 | 754,306 |
| Commons check-in desk during class | 60.0 | 16.7 ms | 16.8 ms | 140 | 574,568 |

Desk sample is below Medium draw/triangle targets; opening views are 19–21 draws and 54–64k triangles over. The pavilion uses existing campus batching but increases the opening submission count relative to the previous WebGPU audit. Profile distance-based character detail, shadow-caster cost and static sector visibility before adding a sector. This does not establish mobile, worst-route, thermal or cold-start performance.
