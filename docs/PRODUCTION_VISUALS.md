# Professional visual foundation — library benchmark

**Layout review required; no expansion.** Compare the [actual overhead](screenshots/production/after/overview.png) and [actual in-game atlas](screenshots/production/after/campus-map.png). The overhead has the entry at the bottom; in the atlas it is on the right. Please confirm or correct the relative position of the court, library and cafeteria behind the academic block, and the two rear passage connections. The atlas is a schematic drawn from shared footprints, not a render-derived or surveyed map. No coordinates, access routes, timetable, Commons rules or run-save schema were replaced. Report photographs and open geodata support frontage cues but do not settle the rear layout.

## What was holding the visuals back

| Root cause | Intervention and observed result |
| --- | --- |
| Blocky character silhouettes and painted-on clothing | One retargeted 24-joint hero has modeled clothes, sneakers and backpack. The side-by-side shows more recognizable body and cloth folds in the shoulder camera. Existing outfit IDs and crowds remain unchanged; choose **Campus hoodie / backpack** in Settings to use the new rig on devices with a saved classic outfit. |
| Library elevation read as opaque bars and wall slabs | Blender-authored sill, depth returns, mullions and glass admit a view of individual books and joinery. The library remains a fictional reading room. The existing wayfinding sign remains visible through the doorway framing. Legacy tables and much of the rest of the campus are not rebuilt. |
| Flat primitive paving and roughly uniform surface response | Real diffuse, GL normals, and packed AO/roughness/metallic on local paving and plaster, with shared UV scale. The comparison shows narrower joints and more believable aggregate near the library; the academic forecourt still uses the old paving kit. |
| Black WebGPU image-based lighting and fragile shader variants | Replaced the runtime HDR conversion with a baked environment for both backends. Sun and cast shadow remain. Affected WebGPU adapters use one shadow map: cascades plus the mapped PBR variants exceeded the M3's 16 fragment-input limit during testing. Removed out-of-frame rendering from the test bridge after it invalidated WebGPU swap-chain textures. |
| Costly foliage batches and repeated props | Simplified and sector-batched perimeter trees with shared tint material, preserved the playable trees, added two imported pot LODs, and instanced two-material bookcases. Active triangles dropped in opening samples relative to the Commons checkpoint, but draw submissions rose; this is not an all-campus optimization pass. |

## Evidence

[Matched WebGL comparison sheet](screenshots/production/matched.jpg) (before left / after right), in order: character, movement, main façade, reading room, Commons/garden, and lunch crowd. Fixed shots use the same camera and seed; sprint is an equivalent real input, not a matched animation frame. Also see [WebGPU library entrance](screenshots/production/library-webgpu.png), [WebGL library entrance](screenshots/production/after/library-entry.png), and [full-size after character](screenshots/production/after/character.png). At close range the hero still has a neutral, generic face and a wide idle stance; cafeteria figures remain noticeably simpler. The new plant leaves and library materials show the desired direction on a local route, not final grounded realism across campus.

## Character acquisition gate

The CC0 hoodie character is a rigged **stand-in**, not a bespoke Hyderabad engineering student or an approved likeness. No source reviewed supplied all of: campus-appropriate original design, no real-person likeness, browser redistribution rights for mesh/rig/materials, editable topology and skin, and planted locomotion within the hero budget. The gap is the character source/specification, not Blender installation or a glTF loader. To close it, obtain or commission a rights-cleared fictional design with editable source, casual wardrobe, shoes and backpack, then accept it against close and shoulder views, 24-joint retarget compatibility, stride/foot contact and the current single-hero budget. A paid generator or a marketplace login alone would not satisfy those checks.

## Acceptance and scope

[Pipeline and reproducible commands](ASSET_PIPELINE.md) · [Provenance](ASSET_LICENSES.md) · [Performance](PERFORMANCE_BUDGET.md) · [Playtest](PLAYTEST_LOG.md). Babylon stays in place: this pass verified assets and lighting in both existing renderers without a conversion or save migration. Layout approval, horizontal foot locking, custom hero art, crowd variety, the opening-view draw budget, cold/mobile profiling and physical device testing remain open. Do not add another sector on the strength of this art benchmark.
