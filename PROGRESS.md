# Progress

## 2026-12-05 — playable first slice

Foundation through the core loop are playable and browser-tested. The reconstruction, presentation and release passes produced a working build and reference-reviewed captures. The final polish and acceptance gates in [KNOWN_ISSUES.md](KNOWN_ISSUES.md) remain open.

- Available now: third-person student movement, camera collision, stairs, layered suspicion, hearing and search, recoverable confrontation, timetable-driven crowds, Bunk Score, Heat and Cred, two Pulse Nodes, three campus jobs, four temporary powerups, two shift lengths, settings, wardrobe and local run restore.
- Main implementation: [src](src/main.ts), [tests](tests/e2e/shift.spec.ts), [scripts](scripts/profile-campus.mjs), [design canvas](canvas/documents/campus-shift.md), [provenance](docs/ASSET_LICENSES.md) and [evidence](docs/CAMPUS_EVIDENCE.md).
- Checks: 11 unit/simulation checks passed, four Playwright tests passed, production build and release validation passed. Six class windows and the 16:00 end were observed through accelerated browser play. The separate WebGPU preview booted and responded to player input.
- Captures: [façade](docs/screenshots/main-facade.png), [canteen at lunch](docs/screenshots/lunch-shift.png), [sports court](docs/screenshots/sports-court.png), [entry gate](docs/screenshots/entry-gate.png), [recovery](docs/screenshots/confrontation-recovery.png), and [touch layout](docs/screenshots/touch-layout.png).
- Performance: WebGL2 on Apple M3 at 1080p delivered 60 FPS in sampled class and lunch scenes. See the [measurement details](docs/PERFORMANCE_BUDGET.md).
- Next: use a full uninterrupted player session to assess route choice and difficulty. Refine campus measurements and character motion before extending the campus footprint.

The workspace now has a local Git checkpoint for the playable slice. The report attachment and original app-local reference entries remain in the workspace.
