import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { PBRMetallicRoughnessMaterial } from "@babylonjs/core/Materials/PBR/pbrMetallicRoughnessMaterial.js";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder.js";
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import type { Scene } from "@babylonjs/core/scene.js";
import { footprints } from './data/world.ts';
import { distance, point, type Point } from './site.ts';

// Lost Pages: five yearbook pages blown across the campus. Unlike every other
// interaction they auto-collect on contact (no interact key), and gathering
// the full set pays a completion bonus. Session-scoped: a fresh shift deals
// a fresh set.
const at = (key: keyof typeof footprints, x = 0, z = 0) => point(footprints[key].x + x, footprints[key].z + z);
export const lostPages = [
  { p: at('library', 3.2, 1.6), label: 'Library steps' },
  { p: at('dining', -3.4, -1.8), label: 'Canteen tables' },
  { p: at('basketball', -2.2, -4.4), label: 'Sports court' },
  { p: at('crossPath', 2.1, -1.1), label: 'West cross path' },
  { p: at('commons', -4.2, 2.1), label: 'Student Commons' },
] as const;
export type Pages = { taken: boolean }[];
export const createPages = (): Pages => lostPages.map(() => ({ taken: false }));
export const pagesLeft = (pages: Pages) => pages.reduce((n, p) => n + (p.taken ? 0 : 1), 0);
export const PAGE_COINS = 4, SET_COINS = 15, PAGE_RADIUS = 1.35;

// Returns the indexes grabbed this step (and marks them taken).
export function grabPages(pages: Pages, player: Point, radius = PAGE_RADIUS): number[] {
  const grabbed: number[] = [];
  lostPages.forEach((page, index) => {
    if (!pages[index].taken && distance(player, page.p) <= radius) { pages[index].taken = true; grabbed.push(index); }
  });
  return grabbed;
}

// Floating, gently spinning page props with a warm emissive glow.
export function pageProps(scene: Scene) {
  const material = new PBRMetallicRoughnessMaterial("lost page", scene);
  material.baseColor = Color3.FromHexString("#f5ead0");
  material.emissiveColor = Color3.FromHexString("#f4c761").scale(0.55);
  material.roughness = 0.5;
  material.metallic = 0;
  const meshes: Mesh[] = lostPages.map((page, index) => {
    const mesh = CreateBox(`lost page ${index + 1}`, { width: 0.34, height: 0.44, depth: 0.03 }, scene);
    mesh.material = material;
    mesh.isPickable = false;
    mesh.position = new Vector3(page.p.x, 1.05, page.p.z);
    return mesh;
  });
  return {
    meshes,
    sync(pages: Pages, time: number) {
      meshes.forEach((mesh, index) => {
        const taken = pages[index].taken;
        if (taken && mesh.isEnabled()) mesh.setEnabled(false);
        if (!taken) {
          mesh.rotation.y = time * 1.4 + index;
          mesh.position.y = 1.05 + Math.sin(time * 2.1 + index * 1.7) * 0.09;
        }
      });
    },
    reset(pages: Pages) { meshes.forEach((mesh, index) => mesh.setEnabled(!pages[index].taken)); },
  };
}

