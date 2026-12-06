# Student Commons — playable showcase and layout review

## What to review

Open the [current overhead render](screenshots/commons/overhead.png) beside the [in-game atlas](screenshots/commons/campus-map.png). The overhead is the actual Babylon scene, with the approach at the bottom; the atlas rotates the same playable coordinates for its wider format. The walkable slice remains about **64 × 93 game metres**, not a survey of the full campus. Approve or correct the **relative arrangement** of the approach, academic block, inner court and amenity wings before more footprint or final-detail work.

| Reference | Authored geometry | What the runtime shows / confidence |
| --- | --- | --- |
| Institution and academic façade: original report photographs, [evidence ledger](CAMPUS_EVIDENCE.md), [OSM way 378628217](https://www.openstreetmap.org/way/378628217) | Compressed four-level academic frontage, recessed galleries, narrow blue tower in mustard surround and red-edged forecourt | [Frontage](screenshots/commons/main-facade.png). Visual traits supported by photos; overall depth, game distances and floor heights are estimates. |
| Rear court: report photographs show a court-side elevation; the yellow courtyard's adjacency has not been established | Twin ramps from academic gallery into an inner court, rear and west wings, cross lane and shade planting | [Overhead](screenshots/commons/overhead.png), [court before](screenshots/commons/before.png), [court after](screenshots/commons/after.png). Proposed topology, not confirmed geography. |
| Library, cafeteria and sports: campus references establish amenities but do not supply a verified walkable plan | Reading room and cafeteria across the court, sports and chai kiosk flanking the main forecourt | [Reading room](screenshots/commons/library.png), [rear cafeteria at lunch](screenshots/commons/rear-lunch.png). Locations, routes and furnishing are fictional for play. |
| Student Commons: no geographic claim | Open-sided 13.4 × 6.4 m game pavilion, shared footprint, columns, seats, desk, roof and participant stops | [Check-in from live third-person camera](screenshots/commons/check-in.png). Fictional student space and social rules. |

**Masterplan rule:** Author topology and test reversible paths first: public approach → academic spine → either rear ramp → common garden lane → Commons, reading room or cafeteria. Preserve two entrances and a readable way back. For the next sector, confirm public adjacency with an authorized annotated plan or orientation photos plus a few permitted measured spans. Then block out a connected loop and time the walk before final art. Do not assign actual security routines. Google Maps is for orientation only; EscapeDC is a readability reference only. Neither supplied runtime geometry or assets. The [Phase 2 schematic](campus-plan.svg) is historical; the current approval pair is the overhead and atlas above.

## Engine and pipeline decision

| Option | Benefit | Cost and decision |
| --- | --- | --- |
| [Babylon.js](https://www.babylonjs.com/specifications/) | Working WebGPU/WebGL, glTF skinning, 3D inspection and existing browser QA | Keep. The present bottlenecks are asset quality, frame budget and evidence, not missing core engine capability. |
| [Godot 4](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html) | Strong editor for scene authoring and native targets | Its documented web export uses WebAssembly/WebGL 2 Compatibility. A port replaces current integration and does not preserve the current WebGPU path. No port. |
| [Unity 6 Web](https://docs.unity.com/en-us/engine/6000.0/manual/platform-specific/webgl/intro/browsercompatibility) | Editor tooling for animation, import and content authoring; newer versions document [optional WebGPU with fallback](https://docs.unity.com/en-us/engine/6000.6/manual/platform-specific/webgl/develop/graphics/web-gpu/enable) | Requires new project, conversion and browser/WebView/save/size retesting. No port. |
| [UE5](https://dev.epicgames.com/documentation/unreal-engine/macos-development-requirements-for-unreal-engine) | Strong native level and animation tools; some advanced Mac render features still have hardware/version caveats | Documented [Pixel Streaming](https://dev.epicgames.com/documentation/en-us/unreal-engine/pixel-streaming-in-unreal-engine) requires a remote running instance and is not equivalent to static, client-side publishing. No platform change. |

Locally confirmed: Node 24.14.0, Babylon 9.38.1, Vite 8.4.1, Chrome, OhMyGame, FFmpeg and Swift. Blender, QGIS and the alternative engine editors were not found in the checked app/CLI locations. The project-owned [generator](../scripts/generate-students.mjs) and validated GLBs are available now. [Quaternius base characters](https://quaternius.com/packs/universalbasecharacters.html) are a useful candidate to evaluate, but a generic uncostumed base or blocky CC0 substitute would not resolve wardrobe/art direction. No external model was imported or retargeted. No install or engine migration was performed.

## What shipped

- The pavilion uses the existing batched architecture kit, with original pale timber, field-green steel, terracotta and student boards. The opening and both wings stay open to walk and see through. The world, map, camera and blockers reference one footprint in [plan.ts](../src/data/plan.ts). Two existing students gather there; a third shifts there at lunch. The overall NPC count did not grow.
- A job gives 10 Cred and opens a Commons check-in. While not under active attention, you can lower Heat by up to 8 during class or 14 at lunch, once per bell window. Heat still drives scoring risk and exposure; the check-in neither erases DC memory nor resets a confrontation. Timetable, quests, boosts and the two shift lengths remain intact. The cooldown persists and a legacy spawn inside new furniture is relocated locally without dropping progress.
- Revised the rigged player's acceleration/reversal, speed-based follow distance (disabled in Reduced Motion), gait filtering and crouch cadence. [Character close-up](screenshots/commons/character.png) and [sprint transition](screenshots/commons/sprint.png) record the current rig. These are existing skinned characters with improved playback, not a new high-fidelity character or foot IK solution.

## Gate for the next milestone

1. **Layout sign-off:** mark any wrong relative position on the overhead/atlas pair. Only then rough in one additional public connective loop; validate navigation and camera with no final dressing.
2. **Character first:** build or bring in one licensed campus-dressed hero with source rig, clean clips and measured triangles. Compare starts, stops, planted feet and profile silhouettes next to the current rig before replacing it or scaling up the crowd.
3. **Performance and play:** lower active geometry/draw costs and run independent CMRCET student recognition/orientation tests, a full uninterrupted day, and physical touch and controller checks. The semester, relationships, activities and additional areas are later milestones, not features in this build.
