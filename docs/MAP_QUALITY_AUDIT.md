# Campus map and quality audit

## Reference comparison and scope

I opened and played Escape DC at `escapedc.sriram4n.com`, moved in the campus, and opened its map. Its full-screen view shows outer grounds, enclosed spaces, landmarks and connectors together. Its use of a clear player marker and labeled destinations is useful; some names overlap. Neither its schematic nor the user’s screenshot is survey evidence. No Escape DC geometry, art, or code is used here.

I compared the opening BUNK//BELL view to the report’s CMRCET façade photograph and the [original plan](campus-plan.svg). The pictured façade is cream and yellow, with blue vertical glass, dark recesses, and layered, red-edged landscaping that channels foot traffic. The current building captures those broad cues, but has repeated bays and a much more open approach. The plan puts the library and cafeteria behind the academic bar with two rear passages and a lateral route, all in a compressed playable slice. The full-size **screen map** represents that existing slice; this pass did not enlarge the campus boundary or invent street businesses, block names or entrances.

## Findings by player impact

| Rank | Finding | Change or remaining work |
| --- | --- | --- |
| 1 | The original 171 px minimap was too small to plan a route, labels overlapped, and M hid it instead of helping. | M or the map header opens a roughly 1,020 px-wide atlas at 1440×900. Clearly separates buildings, court, paths, passages and landmarks. Shows heading, job positions and charged Pulse Nodes. DC markers still require the existing boost. Map pauses the shift and restores keyboard focus when closed. Narrow screens scroll around the player. |
| 2 | The big paved foreground had little definition; the photograph’s eye-level landscaping helped explain where to walk. | Two collidable red-edged beds now frame the inner approach; the same coordinates drive rendering, collision and map marks. Existing clear lanes, quest positions and patrol schedules remain in place. |
| 3 | Character silhouettes still repeat, with plain garment surfaces. Turning and stride transitions select distinct clips, but the motion can still feel mechanical. | No rig or animation replacement in this pass. Prioritize weight transfer and foot planting, then wardrobe and posture variation. |
| 4 | The academic façade has a recognizable glass tower, but the bay rhythm and rails are repetitive. Paving has visible seams but repeats; foliage reads as clusters of rounded shapes. | The new planting changes composition, not asset fidelity. Use measured photo evidence for varied structural bays, and tune materials/foliage with close-up shots. |
| 5 | Daylight is readable on WebGPU and cast shadows remain visible, but shade has little variation. Opening camera gives the paving a lot of frame area. HUD clock and score read clearly; tiny minimap labels are now backed by the large map. | Preserve the previous lighting fix and collision-aware camera. Test closer framing and local shade without obscuring stealth cues. |
| 6 | Interactions, confrontation recovery, lunch changeover, shopping and the end-of-shift loop work on the tested route; stealth difficulty and exploration remain unproven in a human-length session. | No scoring or NPC changes. Need uninterrupted play with the other jobs and powerups, including device and listening tests. |

## Actual captures and checks

- [Before: opening courtyard and minimap](screenshots/map-audit/before.png) · [After: same opening framing and new planted edges](screenshots/map-audit/main-facade.png).
- [Desktop campus map](screenshots/map-audit/campus-map.png) · [390 px map with scroll and focus](screenshots/map-audit/campus-map-narrow.png). On a live WebGPU session, I walked to the crew, accepted Projector Panic, and opened the map. Its job marker moved into the academic block for the pickup.
- `npm test` passed 15 cases; `npm run build` and `npm run validate:release` passed. Final `npm run test:e2e -- --timeout=160000` passed all seven cases in 19.2 seconds, after earlier screenshot/host timing failures. Automated checks cover movement, stairs, navigation and sight blocking; shoulder switching and drag fallback; map pause/resume, keyboard focus, close button and narrow scrolling; one full Poster Run, Pulse reward, shop/boost, save restore, lunch, confrontation recovery and 16:00 wrap-up. This is not a real-time clear of every quest.
- Apple M3, 1080p Medium, WebGPU: 60 FPS in both short profile samples; 16.7/16.8 ms p95, 260/258 submissions and 762,338/753,000 active triangles in class/lunch. Scene complexity exceeds the existing draw and triangle budgets. The baseline editor session logged an intermittent Chromium/Metal destroyed-swap-chain-texture warning; it was not reported during the separate final interaction smoke test. No renderer change was made for that warning.
