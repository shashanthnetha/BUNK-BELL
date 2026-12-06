# Campus layout

The detailed playing area has two connected sides. The façade and landscaped entrance face the outer grounds. The ground-floor hall links to an inner garden, library and cafeteria through two rear openings. A side approach links the entrance and inner court around the academic bar. The campus has fictional interiors and public gameplay paths.

| Place | Playable size in metres | Confidence |
| --- | --- | --- |
| Front academic bar | 55.7 × 11.4, about 16 high | OSM way 378628217 confirms the named 85 m long feature and its NNW axis. Mesh width is compressed and the blue-glass elevation is estimated from report photos. |
| Inner court and academic return | 39 × 20 lawn; 6.5 × 24 side gallery; 22 × 8 rear wing | OSM separately maps long western structures. The campus court's geometry, routes and internal block IDs are original gameplay approximations. |
| Library | 17 × 9 | Facility verified by CMRCET. Room, rear position and entrance are approximate. |
| Cafeteria | 14 × 12 plus a separate forecourt chai kiosk | Facility and canopy cues are verified visually. Footprint, room and position are estimated. |
| Volleyball court | 14 × 19 | Court alongside the front façade corroborated by ground photos. Game dimensions and precise sidedness are estimates. |
| Public gate | Forecourt connector at south edge of the compressed slice | Visual estimate from front-gate image. Exact in-world road and gate position are fictional. |

## Planning diagram

```mermaid
flowchart LR
  O["Outer grounds / court"] --- P["Entrance and planted forecourt"]
  P --- A["Front academic bar / blue glass"]
  A --- W["West passage"]
  A --- E["East passage"]
  W --- G["Inner garden"]
  E --- G
  G --- L["Library"]
  G --- C["Cafeteria"]
  G --- R["Academic return wing"]
  G --- S["Student Commons (fictional)"]
  P --- K["Forecourt chai kiosk"]
```

Axes are tied to the open vector's orientation. Local +X runs roughly NNW, local +Z follows campus inward about WSW. The map's north arrow is rotated, and the 3D orthographic survey view preserves local axes so screenshots can be compared over time. This phase fixes the first build's isolated front slab and generic empty rear edge. The surveyed footprint depth, building names, rear corridors, final positions of sports courts, and exact relationship between library and cafeteria are still open.

See the [original footprint diagram](campus-plan.svg), [real orthographic capture](screenshots/phase-2/overview.png) and [derived open vector extract](../reference/campus/phase-2-osm.json). The diagram, minimap, and expanded M-key map read the runtime plan. The expanded map distinguishes the public entry, front steps and two rear passages, and uses the same local coordinates as the two added forecourt planters, their colliders, and the live markers. It does not include off-campus locations beyond the playable plan. The diagram places approximate north upward and the runtime overhead camera preserves local axes. The open-map features are attributed to © OpenStreetMap contributors under ODbL.

For the current proposed layout, compare the [live overhead](screenshots/commons/overhead.png) and [atlas](screenshots/commons/campus-map.png). The fictional Commons fits on the garden cross lane and does not extend the footprint. The [reference-to-geometry comparison](COMMONS_MILESTONE.md) identifies the decisions awaiting approval; the SVG remains the historical Phase 2 diagram.
