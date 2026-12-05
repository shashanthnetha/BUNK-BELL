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
