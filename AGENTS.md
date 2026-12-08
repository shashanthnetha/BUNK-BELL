# BUNK//BELL: Campus Shift

On every production cycle, read [GOALS.md](GOALS.md) and [PRODUCTION_LEDGER.md](PRODUCTION_LEDGER.md). Resume the next unverified criterion in the active package, not the historical backlog. Pick one primary lane (PLAYER-FACING, QA, CONTENT, TECH-DEBT) and at most one secondary lane. Fix blockers in scope; log unrelated regressions and do not use them to replace the package. Preserve working checkpoints. Classify evidence as NORMAL_PLAY, AUTOMATED, STAGED, VISUAL_REVIEW, PERFORMANCE_SAMPLE or USER_REVIEW; never check off unsupported evidence. See [world reconstruction](WORLD_RECONSTRUCTION.md), [NPC roster](NPC_ROSTER.md), [gameplay systems](GAMEPLAY_SYSTEMS.md), and [visual gates](VISUAL_GATES.md).

Also read [PROGRESS.md](PROGRESS.md), [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md), and the [game design](docs/GAME_DESIGN.md). The 55-page workspace report is the primary specification. Keep this a true third-person 3D, nonviolent stealth comedy set at CMRCET Kandlakoya, with fictional people, interiors and enforcement. Keep a working slice until its acceptance gates pass.

Use Node 24, Babylon.js, TypeScript, Vite and relative production asset paths. Keep simulation rules independent of rendering and UI. Edit timetable and gameplay tuning in data. Run `npm test`, `npm run build` and `npm run test:e2e` whenever the affected browser checks apply. Use OhMyGame preview for interactive QA. Inspect actual screenshots and record hardware, viewport and measured results.

Keep estimates and fictional spaces labeled. Record source, permission and asset provenance before adding media. Google Maps links identify the campus. Use licensed open vector data and authorized measurements for geometry. Use original models and generic signage where rights are uncertain. Prefer reusable meshes, separate collision and navigation data, and measured optimization.

Update progress, known issues, playtest results and design decisions after each substantial milestone. A compilation pass alone does not meet the playable or visual gates.
