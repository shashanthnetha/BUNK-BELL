# Known issues and remaining acceptance gates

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
