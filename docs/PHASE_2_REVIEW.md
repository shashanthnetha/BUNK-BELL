# Phase 2 quality review

Scores use a 1–10 scale, with 10 representing a polished release in this scope. This is a critical review of the delivered build using source comparison, rendered captures, repeatable browser input and measured frame timing. Independent CMRCET student feedback and listening QA are still open.

| Category | Score | Evidence and highest remaining gap |
| --- | ---: | --- |
| Campus layout accuracy | 5 | The OSM frontage axis and public photos support the outer campus direction. The orthographic view shows the new depth and two passages. Exact assignments and sizes of the rear blocks remain estimates. [Plan](campus-plan.svg) · [Overview](screenshots/phase-2/overview.png) |
| Architectural authenticity | 6 | The mustard tower, uninterrupted blue glazing, recessed cream gallery wings, canopy and red-edged approach read at game distance. Exact bay spacing, asymmetry and detailed public entrances remain open. [Façade](screenshots/phase-2/facade.png) |
| Environment modelling | 5 | Academic wings, inner garden, shelves, counter, path and court have real depth. Long plain walls, copied bay proportions and a shallow horizon show the build is still early art. [Inner court](screenshots/phase-2/courtyard.png) · [Library](screenshots/phase-2/library.png) |
| Materials | 6 | Pavers, concrete grain, glass response, diffuse foliage and the chair and table materials separate surfaces visually. Large interior planes need more deliberate finish and trim variation. [Kiosk](screenshots/phase-2/chai-kiosk.png) |
| Lighting | 6 | HDR fill, sun shadows and local lighting keep the outdoor and under-canopy zones legible. The clear sky and sunny schedule have limited variation, and the library needs finer indirect lighting. [Façade](screenshots/phase-2/facade.png) · [Lunch](screenshots/phase-2/lunch-crowd.png) |
| Character modelling | 5 | Two coherent skinned silhouettes replace separate body pieces. Faces, hands and wardrobe silhouettes are still simplified. [Character](screenshots/phase-2/character.png) |
| Animation | 6 | Browser input activates jog, sprint and idle clips. The sprint frame and kiosk screenshot show joint deformation. Turning, interaction and blending are keyed. Fine foot placement, facial motion and an independent gait review remain open. [Movement](screenshots/phase-2/movement.png) |
| Movement | 7 | Camera-relative travel, acceleration, braking, diagonal speed and both rear ramps have automated coverage. Walking on a single floor remains the focus. |
| Camera | 7 | Shoulder switching moved the camera in the live preview. Blocked camera rays retract before walls. FOV changes are available. Extended motion-comfort and controller play remain untested. |
| Controls | 7 | Real inputs exercised keyboard travel, interactions, map and shoulder switch. The compact touch layout and remapping were verified in Chrome. Physical gamepad and touch hardware remain open. |
| HUD | 7 | Compact time and Heat cards occupy less of the frame. The map follows the current footprint and narrow layout keeps controls in view. Map text density still needs broader device checks. [HUD](screenshots/phase-2/facade.png) · [Touch](screenshots/phase-2/touch-layout.png) |
| NPC behavior | 6 | Crowd destinations respond to lunch and nearby idle students turn to one another. Crowd staging and poses can still become repetitive. [Lunch crowd](screenshots/phase-2/lunch-crowd.png) |
| Stealth gameplay | 6 | Verified wall occlusion, timed suspicion, item use and a recoverable confrontation. Campus cover and alternate routes support choices. An independent session is needed to study route balance and whether pursuers become predictable. |
| Audio | 4 | Bell, footstep, ambient zones and captions are implemented. Recorded soundscape, music, and human listening tests remain open. |
| Performance | 8 | Medium reached 60.0 FPS in both sampled 1080p scenes on the M3. Renderer submissions and active triangles were slightly above target. [Measurements](PERFORMANCE_BUDGET.md) |
| Replayability | 5 | Express and full shifts, three jobs, choices between cover and detours, daylight-to-lunch transitions and four boosts offer variety. The job pool is small. No repeat-play session has been measured. |

The highest-impact corrections in this pass were the replacement of segmented characters, the two rear connections, a real orthographic comparison, controlled camera braking and collision recovery, and a smaller HUD linked to the new plan. The largest remaining visual tells are repeated windows and student silhouettes, broad unbroken walls and a sparse distant boundary. Improving those will do more for recognition than adding another campus sector.
