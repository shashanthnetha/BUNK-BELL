# Known issues and remaining acceptance gates

## RC1 — current

- Existing rigs are still reused: limited distinct silhouettes, no dedicated airborne/landing or seated set, and no terrain foot IK. Environment and character changes are a dressing/variant pass, not final art or campus recognition approval.
- Some low-roof angles and tight corners after a confrontation can obscure the view. The verified east-ramp route and automated ceiling contact do not cover extreme pitch, every corner, or repeated high-Heat recovery.
- Alternate live strategies, audio listening/accessibility review, physical touch/controller, cold startup, thermals and an uninterrupted Standard shift are outstanding. See [measured evidence and P0 handoff](docs/RC1.md).

## PX-01

- Matched flat gait and traversal review is closed, but render-only correction is not a terrain foot-placement system. Sharp reversals, stairs and crouch can still slide or clip; the correction does not control leg joints or support every classic outfit.
- The Block 2 corridor and west ramp passed the continuous production route; the opposite shoulder, extreme pitch and all gallery corners were not swept. The normal checks observed separate stages of DC attention, not a complete clean search/escape trace.
- The checked-through desktop browser HUD and narrow screenshot are not an independent accessibility review or physical touch/controller evidence. Long-run QA belongs to RELEASE-06.

## World Systems acceptance gaps

- The world follows user-confirmed landmark relationships, not a survey. Independent recognition and full physical device/touch and controller checks remain open. The deterministic navigation surface is working; Recast is not installed.
- The varied NPC roster still uses adapted casual models and fabric tints, not a custom campus wardrobe. Dedicated sit/crouch sets and verified foot locking remain open. The live Express run exposed temporary body overlap in a small classroom; the subsequent separation pass addresses proximate characters but does not model solid NPCs or guarantee zero overlap at bottlenecks.
- Fresh real-time Express now verifies late Volunteer expiry and reload. Repeated classroom recovery at high Heat and the full 30-minute run still need review. The early 30-minute run was interrupted by preview HMR; [current evidence](docs/LIVING_CAMPUS.md) does not count it as completion.
- Commons results obstruction at approximately (−13.32, 51.37), facing −Z/right shoulder, has matched before/after coverage and a browser regression. Sweep nearby corners and verify this framing at last bell through normal play.
- The teaching and lunch routine reduces close passes in stepped QA, but seven hard-stall samples remained at lunch and three on return. Dedicated seated/crouched NPC sets, movement transition/sole slip review, foot placement on ramps and dense player/NPC collision remain open.
- The opening is now below 250 submissions at 1080p Medium on the measured Apple M3. Cold/mobile startup, thermal behavior and process/GPU memory are not verified. The layout/cue/player-flow proof is not final world art approval.

## Visual foundation open gates

- The working library benchmark is not an all-campus art pass. The existing façade massing, legacy tables, foreground tree silhouettes and repeated NPC outfits remain simple. The new hero is a licensed generic stand-in, not a bespoke campus-specific student. Horizontal stride sliding, spatial foot IK and independent character review remain open.
- The library meets the sampled Medium draw/triangle budgets; the opening courtyard remains over the draw budget (294 vs ≤250). About 8 MB of showcase art is shipped; cold request/decode time, continuous play, thermals and physical mobile/controllers were not measured. The large Vite chunk warning persists.
- The campus footprint was not expanded. Verify the [actual overhead and atlas](docs/PRODUCTION_VISUALS.md) before approving rear adjacencies or planning more construction.

## Phase 1 baseline (historical)

| Stage | Remaining work |
| --- | --- |
| Campus evidence | Obtain authorized dimensions, matched viewpoint photos and placement/orientation checks. The façade and entrance are visual estimates. The canteen, court, interiors and adjacent routes use fictional gameplay placement. CMRCET student recognition is untested. |
| Physics and navigation | The slice uses deterministic swept-in-small-steps floor-height and blocker collision, camera segment tests and grid A* over shared geometry. The report's Havok controller and Recast polygon navmesh remain to be integrated for ramps, multilevel traversal and streaming sectors. The upper galleries are scenic. |
| Art | The academic/character kits are authored procedural meshes. The Pulse pedestal ships as a GLB. Blender was unavailable during the session. Architectural comparison coverage, wardrobe variety, rigged motion and period-specific scene dressing have further room for development. |
| Content | Three jobs and four boosts form the current slice. The full quest catalog, four additional boosts, long-term unlocks and richer campus archetypes are future work. |
| Presentation | Important cues have captions and synthesized effects. Listening tests, ambient recordings, spoken dialogue, music and individual speech/music mixes remain open. Keyboard remapping is implemented. Complete gamepad remapping and physical controller QA remain open. |
| Behavior | Four fictional DC profiles are present, with three initially active and the Floater enabled at high Heat. Expanded coordination, crowd avoidance and richer ambient behavior remain later work. |
| QA | Chrome desktop and narrow touch layout tested. Hardware targets outside the M3, physical mobile/controller testing, full art approval and an independent 15–20 minute enjoyment test remain open. Save version 1 validates current data. A prior version does not exist, so forward migration is untested. |
| Build | Vite reports a large primary JavaScript chunk of about 1.46 MB minified and 365 KB gzipped. Babylon imports are scoped and WebGPU is lazy-loaded. More aggressive splitting can wait for a measured loading bottleneck. |

See [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) for milestone order and [PLAYTEST_LOG.md](docs/PLAYTEST_LOG.md) for actual observed results.

## Phase 2 open gates

- The connected plan is a compressed, original interpretation. The OSM data confirms the frontage axis and other massing, but surveyed dimensions and interior connections remain open. The previous visual estimates in this file refer to Phase 1.
- Characters now use weighted skinning and animation clips. Limited facial topology, repeated student silhouettes and simple hands remain visible in close shots. Ambient conversations use body gestures and synthesized ambience.
- The ground-floor controller keeps deterministic blockers and a floor-height function. Upper floors and rooftops are scenery. Jumping, Havok and Recast are deferred with the current traversal scope.
- The skill floor for discovery, long-run difficulty, repeat play and campus recognition still need independent CMRCET student sessions. Data from the animated crowd and profile capture covers the seeded QA route only. Physical touch and controller testing remain open.
- Music, recorded canteen ambience and human listening QA remain open. The current ambience, footsteps and bells are synthesized.
- The Phase 2 build reports a 1.74 MB minified primary JavaScript chunk (460 KB gzipped). Cold startup, additional hardware presets and peak load along the full route still need profiling.

## Commons checkpoint

- Relatively placed rear wings and the fictional commons are not a CMRCET survey. Await annotated layout approval and authorized measurements before extending the ground footprint. Atlas is a shared-footprint schematic, not a generated geometry raster.
- Player and crowd are skinned but still lack sufficient wardrobe silhouettes, planted-foot IK, varied idle activities and conversation behavior. The existing clips and contacts are not a finished movement benchmark.
- Class/lunch opening views are still over geometry and draw-call budgets. Device, full-length balance, accessibility and independent student QA remain open. The Vite large-chunk warning remains.
