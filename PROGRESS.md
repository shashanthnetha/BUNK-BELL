# Progress

## RC1 — playable candidate (PARTIAL)

Keyboard-remappable jump, three new campus favors, persistent contacts, local audio mixing and optional tips are playable from the PX-01 base. The packaged build reached Inner Court via the front stairs, gallery and east ramp and restored the same save. Read-only live observation verified the DC search and a received landing sound. Original environment dressing and roster variants leave campus geography unchanged. See [RC1 evidence and Prompt 2 handoff](docs/RC1.md); full visual, alternate-route and physical device acceptance stay open.

## PX-01 — Player Feel & Game Readability (closed)

The main gameplay view now prioritizes the bell, Heat, and tracked job instead of repeating task and threat labels. The hero has bounded walk/jog stance correction and a new shoulder boom; the west ramp's wayfinder no longer covers the hero on the verified route. A fresh Cricket Rescue run and unchanged 216-draw opening are documented in [PX-01](docs/PX_01.md). [Closeout](docs/PX_01_CLOSEOUT.md) records matched normal-input gait review across turns, stairs and both ramps, and one uninterrupted DC escape with zero catches. WORLD-02 is authorized for approval-only proposal work; detailed reconstruction and long-session/device QA stay deferred.

## CAMPUS-LIFE-02 — Living campus and results framing

Bell-driven students now arrive, settle into lectures, reserve lunch queue slots, and return to class. Calibrated hero/roster clip cadence without changing controls. The Commons results camera has matched before/after captures, and late Tech Fest expiry survived a fresh real-time Express reload. Warm WebGPU opening: 216 draws (target ≤250); canteen queue: 135. Full 30-minute acceptance and remaining content are open. See [living-campus evidence](docs/LIVING_CAMPUS.md).

## CAMPUS-LIFE-02 — Tech Fest recovery and shadow-pass batching

The first milestone is playable on the requested `dc06f2e` base. Tech Fest now shows and saves route-specific deadlines; all three routes completed from fresh Express runs using normal input; volunteer and fast recovered from confrontations. Static opaque shadow batching cut opening draws from 290 to 208 at M3/1080p Medium, with the same camera-pass triangles and 60 FPS warmed samples. See [evidence and exact next task](docs/CAMPUS_LIFE_02.md) and [open gates](PRODUCTION_LEDGER.md).

## WORLD-SYSTEMS-01 — connected campus and playable Tech Fest

- The [world reconstruction](WORLD_RECONSTRUCTION.md) and both maps now distinguish the two academic blocks, lawns, library, canteen, field and sports side. `world-systems-recovery` preserves `24d2bc4`; `fcca3cd` is the dedicated macro-layout checkpoint. Campus topology is approximate; no proprietary map art or surveyed positions ship.
- Replaced the repeating NPCs with the [licensed roster](NPC_ROSTER.md), added spatial, line-of-sight-aware attention and tracked-quest cues, and integrated the three-route [Tech Fest mission](GAMEPLAY_SYSTEMS.md) with in-world cargo, Heat, time, context and reputation. Improved camera trailing and dressed the gallery/outdoor transition without a new venue.
- See the [production ledger](PRODUCTION_LEDGER.md), [playtest log](docs/PLAYTEST_LOG.md) and [M3 performance](docs/PERFORMANCE_BUDGET.md). The live Express Shift reached last bell without clock stepping. The fast mission fully completed in a separate browser run; the live volunteer attempt expired. This is a runnable milestone, not acceptance of the remaining crowd-animation, draw-budget, physical-device and campus-recognition gates.

## Professional visual foundation — playable library benchmark

- Implemented a retargeted CC0 hoodie hero, Blender-authored library façade and shelves, mapped paving/plaster, plant LODs, baked environment lighting and a WebGPU shadow fallback. Kept the Commons, routes, timetable, save schema and legacy outfit indices. The hero is a stand-in; a bespoke campus-specific design is not cleared or acquired.
- See the [milestone](docs/PRODUCTION_VISUALS.md), [reusable pipeline](docs/ASSET_PIPELINE.md) and [matched gameplay](docs/screenshots/production/matched.jpg). **Awaiting layout review:** [in-engine overhead](docs/screenshots/production/after/overview.png) and [atlas](docs/screenshots/production/after/campus-map.png). No terrain expansion.
- 18 unit/simulation and 9 browser tests passed; build, release/payload checks and canvas checks passed. WebGPU/WebGL gameplay captures were inspected. Apple M3/1080p Medium samples reached 60 FPS; library went below the budget, opening draw submissions did not. No whole-shift, mobile or campus-recognition sign-off.

## 2026-12-05 — playable first slice

Foundation through the core loop are playable and browser-tested. The reconstruction, presentation and release passes produced a working build and reference-reviewed captures. The final polish and acceptance gates in [KNOWN_ISSUES.md](KNOWN_ISSUES.md) remain open.

- Available now: third-person student movement, camera collision, stairs, layered suspicion, hearing and search, recoverable confrontation, timetable-driven crowds, Bunk Score, Heat and Cred, two Pulse Nodes, three campus jobs, four temporary powerups, two shift lengths, settings, wardrobe and local run restore.
- Main implementation: [src](src/main.ts), [tests](tests/e2e/shift.spec.ts), [scripts](scripts/profile-campus.mjs), [design canvas](canvas/documents/campus-shift.md), [provenance](docs/ASSET_LICENSES.md) and [evidence](docs/CAMPUS_EVIDENCE.md).
- Checks: 11 unit/simulation checks passed, four Playwright tests passed, production build and release validation passed. Six class windows and the 16:00 end were observed through accelerated browser play. The separate WebGPU preview booted and responded to player input.
- Captures: [façade](docs/screenshots/main-facade.png), [canteen at lunch](docs/screenshots/lunch-shift.png), [sports court](docs/screenshots/sports-court.png), [entry gate](docs/screenshots/entry-gate.png), [recovery](docs/screenshots/confrontation-recovery.png), and [touch layout](docs/screenshots/touch-layout.png).
- Performance: WebGL2 on Apple M3 at 1080p delivered 60 FPS in sampled class and lunch scenes. See the [measurement details](docs/PERFORMANCE_BUDGET.md).
- Next: use a full uninterrupted player session to assess route choice and difficulty. Refine campus measurements and character motion before extending the campus footprint.

The workspace now has a local Git checkpoint for the playable slice. The report attachment and original app-local reference entries remain in the workspace.

## Phase 2 — connected campus and presentation overhaul

- Built a walkable inner court, two rear passages, rear academic wings, a library and a cafeteria. The plan and minimap share coordinates. OpenStreetMap establishes the approximate frontage axis. The rebuilt campus is a compressed visual estimate with fictional room and route design.
- Replaced segmented figures with two original skinned GLBs, nine keyed clips and eight runtime color palettes. Added area-sensitive ambience, material-map detail, cascaded shadows and a smaller HUD.
- Reworked camera-relative movement and braking, collision-aware camera recovery, shoulder switching, field-of-view adjustment and pointer capture behavior. The playable floor remains ground-level with ramps and stairs.
- Added [campus plan](docs/campus-plan.svg), [reference findings](docs/REFERENCE_INDEX.md), [screenshot comparisons](docs/screenshots/phase-2/README.md) and [quality review](docs/PHASE_2_REVIEW.md). Phase 1 remains recoverable from the local branch `phase1-recovery` at `df82022`.

Final verification passed 15 unit and simulation tests, five browser tests, production build and release asset validation. In a separate preview smoke test the player traveled forward 2.64 m and switched shoulder without reported console errors. The M3 delivered 60.0 FPS in class and lunch in the sampled Medium 1080p WebGL2 scenes. The renderer was above the draw and active triangle budgets by a small margin. Continue with student recognition and enjoyment testing, measured reference intake and another pass on rear façade rhythm, wardrobe silhouettes and distant dressing.

## Preview repair and quality audit

- Fixed canvas/touch pointer handling and bypassed the broken WebGPU HDR environment path without changing the runtime, package manager, or gameplay features. Tuned daylight, paver relief, and existing hedges.
- Changed input/rendering, the profiling script, regression tests, and the evidence board. See the [ranked findings](docs/PREVIEW_AUDIT.md) and matched WebGPU façade captures [before](docs/screenshots/preview-audit/before-webgpu-facade.jpg) and [after](docs/screenshots/preview-audit/after-webgpu-facade.jpg).
- Verified 15 unit/simulation tests, seven browser tests, build, and release validation. The live WebGPU preview was exercised with movement, crouch, shoulder switch, map, and pause. On the M3, Medium at 1080p sampled 60 FPS in class and lunch on both backends; the geometry budget is still exceeded.
- Next: verify foot planting and near-wall camera feel in uninterrupted play, and refine the forecourt and façade from measured campus evidence.

## Campus map readability pass

- Reworked the existing map control into a full-size campus plan. Kept the minimap as a shortcut. The larger map uses the playable geometry and current run state, with a scrollable player-centered view on narrow screens. Added two matching 3D/collision/map planting beds to break up the approach. Campus boundary, mechanics, saves and runtime are unchanged.
- Revisited Escape DC, CMRCET report photography and the campus diagram. [Ranked audit and capture pairs](docs/MAP_QUALITY_AUDIT.md) distinguish readability improvements from unresolved architectural, character and gameplay issues.
- Verified 15 unit/simulation checks, all seven browser cases, build and packaging. The M3 WebGPU profile sampled 60 FPS at 1080p Medium; the active geometry budget is still exceeded.

## Commons showcase

- Added a fictional Student Commons connected to both rear ramps, the reading room and the cafeteria. Completed jobs now unlock a bell-limited social way to lower Heat, and the existing crowds include a scheduled Commons group. Saves and timetable remain compatible; improved follow camera and speed-to-gait playback use the existing skinned rigs.
- The [layout and engine review](docs/COMMONS_MILESTONE.md) pairs evidence, authored geometry and real captures. The build stays in Babylon; the existing walkable boundary is unchanged. `rebirth-recovery` retains `49d699d`.
- Passed 18 unit/simulation cases, eight browser cases, build and release validation. M3 WebGPU sampled 60 FPS at 1080p Medium; the desk view is below the geometry budget but courtyard class/lunch are not. Next: approve the relative plan before expansion, then prioritize hero movement/wardrobe and draw/triangle reduction.

## Graphics pass — boot path recovery (Dec 12)

- Root cause of the flat, stripped look on the MacBook: the boot asked for WebGPU first on the same canvas. A canvas is locked to its first context type, so a WebGPU start that failed after `getContext("webgpu")` left the canvas permanently unable to return WebGL. Every WebGL attempt then failed, the brand-new-canvas fallback finally succeeded, and the code marked the whole session SOFTWARE (no post, no shadows, 1.6 render scale).
- Boot now tries WebGL2 on a clean canvas first. WebGPU is opt-in (`?renderer=webgpu`) and runs on a throwaway probe canvas that is adopted only after a complete init. Every retry gets a brand-new canvas. A recovered retry keeps the desktop pipeline and lowers the quality ceiling instead of dropping to software. The chosen path is exposed as `__OHMYGAME_RENDER__`, printed by `?debug`, and listed in Settings.
- Art on the desktop tier: 2048 shadow map with three cascades and high-quality PCF, longer shadow range, stronger SSAO (0.6 ratio, 16-32 samples, wider radius), 2x/4x MSAA on the post pipeline, richer environment reflections and a harder filmic grade (exposure 1.12, contrast 1.3, saturation 30, cool shadows).
- Evidence: `docs/screenshots/gfx/` software path (what the Mac showed), desktop path before the art pass, and desktop path after. Captured on SwiftShader, so frame rate is not representative; Apple M3 performance was not re-measured.
