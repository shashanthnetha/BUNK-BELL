# Blender → Babylon: campus art pipeline

This is an offline workflow. Play and publish still use Node 24, npm, Vite and Babylon 9.38.1. The browser loads only relative runtime assets; it does not contact asset providers. No source archives or accounts are needed to build the game. See [provenance](ASSET_LICENSES.md) before acquiring or replacing an asset.

## 1. Intake and authoring

- Keep a source URL, creator, license notice, source hash, modification log, and any AI/likeness disclosures. Stage source archives outside `public/`. Prefer original, CC0, or assets with explicit rights to edit and redistribute via browser delivery. Save the source license as well as checking the listing. Do not use a photographed student's likeness or restricted map imagery.
- Work in metric units, use applied scale and consistent axes, and put a character origin at the soles. Blender exports to glTF Y-up; check the Babylon import facing (including backpack side), floor contact, normals/tangents and bounds. Set prop origins at a repeatable floor/assembly datum. Use the library script as a template for material batching, bevel sizes and parametric retakes.
- Collision and camera proxies are authored in [site.ts](../src/site.ts); [navigation.ts](../src/navigation.ts) reads them. Compare the model with the proxy at door openings, table edges, ramp landings and occluders. Preserve entrances and old save positions. Do not generate collision from decorative triangles or change atlas coordinates to fit a prop. The library's render replacements align to the existing doorway, shelf and paving areas; small decorative pots use no new blockers.

## 2. Bake and inspect

Blender 4.5.3 LTS was run headless via the pinned `bpy` wheel and Python 3.11. The original mesh/animation packs need to be obtained separately. Use the [asset source inventory](ASSET_LICENSES.md#visual-foundation) for names and rights.

```sh
out=public/assets/production
stage=/tmp/bunk-production  # source files prepared here as below
uv run --no-project --python 3.11 --with 'bpy==4.5.3' \
  python scripts/production-assets/library.py -- "$out"
uv run --no-project --python 3.11 --with 'bpy==4.5.3' \
  python scripts/production-assets/prepare.py -- "$stage/hoodie.glb" "$stage/hero-baked.glb" \
  --motion "$stage/ual/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb" \
  --triangles 26000 --texture 1024
node scripts/production-assets/ground-clips.mjs "$stage/hero-baked.glb" "$out/student-hero.glb"
uv run --no-project --python 3.11 --with 'bpy==4.5.3' \
  python scripts/production-assets/prepare.py -- "$stage/potted_plant_02/potted_plant_02.gltf" "$out/terracotta.glb" \
  --triangles 6800 --texture 1024 --lod "$out/terracotta-lod.glb" --lod-triangles 2900 --preserve-cards
# Set BUNK_TEST_URL to the managed preview origin for this offline conversion.
node scripts/production-assets/bake-environment.mjs
```

- `prepare.py` expects the named Grab3D skin and Quaternius humanoid hierarchy for retargeting. For another rig, update the bone map and rest-pose offsets. It transfers bind-relative motion (including the T-to-A arm alignment), bakes 30 fps in-place NLA tracks, and exports a single GLB. Turn is a derived walk/idle blend, not a mocap pivot. Remove old tracks; keep all nine runtime names. The glTF exporter trims to four weights per vertex and renormalizes. Inspect elbows, knees, shoulders, cuffs and backpack during starts/stops, fast gait, crouch and interaction.
- `ground-clips.mjs` measures the actual inverse-bind/skinned soles after export and corrects vertical root offsets, without deleting sprint/jog aerial phases. This is **not** horizontal foot locking, terrain IK or a stride calibration pass. Babylon uses clip blending and cadence tuned to controller speed; no animation drives collision.
- For paving/plaster, use Poly Haven's 1K `Diffuse`, `nor_gl` and `arm` maps. Encode as WebP at original resolution (lossless for data maps, visually inspect diffuse compression). Runtime map names are `paving-{Diffuse,nor_gl,arm}.webp` and `plaster-{Diffuse,nor_gl,arm}.webp`. Base color is sRGB; normal and packed ARM are linear, R=AO/G=roughness/B=metallic, GL normal convention. Use metres for continuous ground UVs. The `.env` stores prefiltered RGBD and diffuse irradiance so WebGPU does not perform RGBE HDR conversion at boot.
- Decimate to budgets and preserve leaf-cutout cards. The 6,797/2,899-triangle plant pair shares anchors and uses hysteresis at 7/14/21 m depending on quality; past 53 m the pots are skipped. Check LOD silhouettes and cutout shadows, and avoid duplicate all-world foliage batches. The 11,136-triangle bookcase uses two vertex-tinted materials and four shared instances, disabled outside the rear zone. One 25,993-triangle, single-material hero is shipped; no hero LOD or high-detail crowd conversion was done. Do not duplicate the hero across the NPC population.

## 3. Runtime and release gates

1. `node scripts/production-assets/validate.mjs` checks the GLB structure, embedded resources, budgets, rig, animation contract and total installed payload. Run the Khronos validator and inspect deformation whenever accepting a new source; the local script is a project-specific check, not a substitute for the spec validator. Khronos `gltf-validator` 2.0.0-dev.3.10 returned zero errors for the five shipped GLBs after repairing three degenerate Blender tangents. The hero retains one `NODE_SKINNED_MESH_NON_ROOT` warning for the authored armature hierarchy; confirm the rig in-engine rather than baking in a second parent transform.
2. Run `npm test`, `npm run build`, `node scripts/validate-release.mjs`, `node scripts/production-assets/validate.mjs dist/assets/production`, and `npm run test:e2e` against the managed preview. Verify the actual game with normal inputs on WebGPU and with `renderer=webgl` on WebGL. Check the original-model fallback by switching to a classic outfit, and confirm visual replacement leaves collision, restore, class/lunch timing and the Commons unchanged.
3. Use [capture-campus.mjs](../scripts/capture-campus.mjs) (`BUNK_PRODUCTION=1`, `BUNK_SCREENSHOTS=...`, optional `BUNK_RENDERER=auto`) and [profile-campus.mjs](../scripts/profile-campus.mjs) for comparable captures and frame sampling. Inspect frames, counters and GPU logs. Report renderer, preset, viewport and hardware. Avoid measuring a debug shot as if it were the worst playable route.
