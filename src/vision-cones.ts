import { Color3 } from '@babylonjs/core/Maths/math.color.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js';
import type { Scene } from '@babylonjs/core/scene.js';
import { atEye, distance, floor, solids, type Point, type Point3 } from './site.ts';
import { coneAngles, coneProfile, coneStyle, coneTuning, coneVisibility, clippedRadius, type ConeState } from './vision-geometry.ts';
import { tuning } from './data/tuning.ts';

const occluders = solids.filter(block => block.low === 0);
const outerSegments = 18;
const innerSegments = 10;

// Allocation-free slab test. The cone refreshes up to ~110 rays whenever a guard
// moves, and site.ts's segmentHit builds per-axis arrays that would churn the
// garbage collector at that rate.
function rayGap(a: Point3, b: Point3) {
  let closest = 1;
  for (const block of occluders) {
    let start = 0, end = closest;
    let miss = false;
    for (let axis = 0; axis < 3; axis++) {
      const from = axis === 0 ? a.x : axis === 1 ? a.y : a.z;
      const to = axis === 0 ? b.x : axis === 1 ? b.y : b.z;
      const low = axis === 0 ? block.x - block.w / 2 : axis === 1 ? block.low : block.z - block.d / 2;
      const high = axis === 0 ? block.x + block.w / 2 : axis === 1 ? block.high : block.z + block.d / 2;
      const delta = to - from;
      if (Math.abs(delta) < 1e-7) {
        if (from < low || from > high) { miss = true; break; }
        continue;
      }
      const t1 = (low - from) / delta;
      const t2 = (high - from) / delta;
      start = Math.max(start, Math.min(t1, t2));
      end = Math.min(end, Math.max(t1, t2));
      if (start > end) { miss = true; break; }
    }
    if (!miss && start <= end && end >= 0) closest = start;
  }
  return closest;
}

export interface SightCone {
  id: string;
  p: Point;
  heading: number;
  state: ConeState;
  suspicion: number;
  range: number;
  liveSight: boolean;
  active: boolean;
}

export function visionCones(scene: Scene, count: number) {
  const rings = coneProfile.rings;
  const rigs = Array.from({ length: count }, (_, index) => {
    const build = (kind: 'skin' | 'core', degrees: number) => {
      const angles = coneAngles(kind === 'skin' ? outerSegments : innerSegments, degrees);
      const mesh = new Mesh(`sight ${kind} ${index}`, scene);
      const stride = angles.length;
      const positions = new Float32Array(rings.length * stride * 3);
      const colors = new Float32Array(rings.length * stride * 4);
      const indices: number[] = [];
      for (let ring = 0; ring < rings.length; ring++) {
        for (let i = 0; i < stride; i++) {
          const at = ring * stride + i;
          colors[at * 4] = 1; colors[at * 4 + 1] = 1; colors[at * 4 + 2] = 1;
          colors[at * 4 + 3] = coneProfile.alpha[ring];
          if (ring === rings.length - 1 || i === stride - 1) continue;
          indices.push(ring * stride + i, ring * stride + i + 1, (ring + 1) * stride + i);
          indices.push(ring * stride + i + 1, (ring + 1) * stride + i + 1, (ring + 1) * stride + i);
        }
      }
      const data = new VertexData();
      data.positions = Array.from(positions);
      data.indices = indices;
      data.colors = Array.from(colors);
      data.hasVertexAlpha = true;
      data.applyToMesh(mesh, true);
      mesh.isPickable = false;
      mesh.receiveShadows = false;
      // Vertex positions change every refresh, so skip frustum culling rather
      // than maintaining a stale bounding box.
      mesh.alwaysSelectAsActiveMesh = true;
      mesh.doNotSyncBoundingInfo = true;
      mesh.hasVertexAlpha = true;
      mesh.setEnabled(false);
      const material = new StandardMaterial(`sight ${kind} skin ${index}`, scene);
      material.disableLighting = true;
      material.diffuseColor = Color3.Black();
      material.specularColor = Color3.Black();
      material.emissiveColor = Color3.White();
      material.backFaceCulling = false;
      material.fogEnabled = false;
      material.alpha = 0;
      material.zOffset = kind === 'skin' ? -2 : -3;
      mesh.material = material;
      return { mesh, material, angles, positions, colors, stride, sin: angles.map(Math.sin), cos: angles.map(Math.cos) };
    };
    return {
      outer: build('skin', tuning.vision.peripheral),
      inner: build('core', tuning.vision.primary),
      // Infinity, not NaN: every NaN comparison is false, which would leave the
      // unit-radius build geometry unrefreshed and the cone invisible.
      cached: { x: Infinity, z: Infinity, heading: Infinity, range: Infinity },
      camera: { x: Infinity, z: Infinity }
    };
  });

  type Rig = typeof rigs[number];
  function refresh(rig: Rig, cone: SightCone) {
    const eye = atEye(cone.p, 1.55);
    const trace = (part: Rig['outer']) => {
      const reach = new Float32Array(part.angles.length);
      for (let i = 0; i < part.angles.length; i++) {
        const target = { x: cone.p.x + part.sin[i] * cone.range, z: cone.p.z + part.cos[i] * cone.range };
        reach[i] = clippedRadius(cone.range, rayGap(eye, atEye(target, .05)));
      }
      const stride = part.angles.length;
      for (let ring = 0; ring < rings.length; ring++) {
        for (let i = 0; i < stride; i++) {
          const at = (ring * stride + i) * 3;
          part.positions[at] = part.sin[i] * rings[ring] * reach[i];
          part.positions[at + 2] = part.cos[i] * rings[ring] * reach[i];
        }
      }
      part.mesh.updateVerticesData(VertexBuffer.PositionKind, part.positions);
    };
    trace(rig.outer);
    trace(rig.inner);
    rig.cached = { x: cone.p.x, z: cone.p.z, heading: cone.heading, range: cone.range };
  }

  // The part of a cone that lies right under the camera paints the whole
  // foreground, so each vertex fades out as it approaches the viewpoint. The HUD
  // chip still reports that the player is inside the beam.
  const nearFade = { start: 1.1, span: 4.2 } as const;
  function shade(part: Rig['outer'], cone: SightCone, view: Point) {
    const cos = Math.cos(cone.heading), sin = Math.sin(cone.heading);
    for (let ring = 0; ring < rings.length; ring++) {
      for (let i = 0; i < part.stride; i++) {
        const at = ring * part.stride + i;
        const lx = part.positions[at * 3], lz = part.positions[at * 3 + 2];
        const wx = cone.p.x + lx * cos + lz * sin;
        const wz = cone.p.z - lx * sin + lz * cos;
        const gap = Math.hypot(wx - view.x, wz - view.z);
        const fade = Math.max(0, Math.min(1, (gap - nearFade.start) / nearFade.span));
        part.colors[at * 4 + 3] = coneProfile.alpha[ring] * fade;
      }
    }
    part.mesh.updateVerticesData(VertexBuffer.ColorKind, part.colors);
  }

  function update(cones: readonly SightCone[], listener: Point, time: number) {
    for (let index = 0; index < rigs.length; index++) {
      const rig = rigs[index];
      const cone = cones[index];
      const gap = cone ? distance(cone.p, listener) : Infinity;
      const visibility = cone && cone.active ? coneVisibility(gap) : 0;
      if (!cone || visibility <= 0) {
        rig.outer.mesh.setEnabled(false);
        rig.inner.mesh.setEnabled(false);
        rig.cached = { x: Infinity, z: Infinity, heading: Infinity, range: Infinity };
        continue;
      }
      const refreshNeeded = Math.abs(rig.cached.x - cone.p.x) > .12 || Math.abs(rig.cached.z - cone.p.z) > .12 ||
        Math.abs(rig.cached.heading - cone.heading) > .05 || Math.abs(rig.cached.range - cone.range) > .01;
      if (refreshNeeded) refresh(rig, cone);
      const lift = floor(cone.p) + coneTuning.lift;
      for (const [part, height] of [[rig.outer, lift], [rig.inner, lift + .012]] as const) {
        part.mesh.setEnabled(true);
        part.mesh.position.set(cone.p.x, height, cone.p.z);
        part.mesh.rotation.y = cone.heading;
      }
      if (Math.abs(rig.camera.x - listener.x) > .18 || Math.abs(rig.camera.z - listener.z) > .18 || refreshNeeded) {
        shade(rig.outer, cone, listener);
        shade(rig.inner, cone, listener);
        rig.camera = { x: listener.x, z: listener.z };
      }
      const style = coneStyle(cone.state, cone.suspicion, cone.liveSight);
      const pulse = style.pulse > 0 ? 1 + Math.sin(time * 5.2) * .14 * style.pulse : 1;
      const color = style.color;
      rig.outer.material.emissiveColor.set(color[0] * .62, color[1] * .62, color[2] * .62);
      rig.inner.material.emissiveColor.set(color[0], color[1], color[2]);
      rig.outer.material.alpha = Math.min(.34, style.alpha * .3 * visibility * pulse);
      rig.inner.material.alpha = Math.min(.52, style.alpha * .52 * visibility * pulse);
    }
  }

  return {
    update,
    dispose() {
      for (const rig of rigs) {
        for (const part of [rig.outer, rig.inner]) { part.mesh.dispose(); part.material.dispose(); }
      }
    }
  };
}
