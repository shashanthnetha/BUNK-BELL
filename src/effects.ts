import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { Color4 } from "@babylonjs/core/Maths/math.color.js";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture.js";
import { ParticleSystem } from "@babylonjs/core/Particles/particleSystem.js";
import { Texture } from "@babylonjs/core/Materials/Textures/texture.js";
import type { Scene } from "@babylonjs/core/scene.js";
import type { Point } from "./site.ts";

// Gameplay feel particles: footstep and landing dust, plus gold sparkles for
// rewards. One shared soft-dot texture; bursts are driven by manualEmitCount
// so emission stays in step with the fixed-step simulation.
function softDot(scene: Scene): Texture {
  const dot = new DynamicTexture("particle soft dot", { width: 64, height: 64 }, scene, false);
  const ctx = dot.getContext() as unknown as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.55, "rgba(255,255,255,.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  dot.update();
  dot.hasAlpha = true;
  return dot;
}

export function campusEffects(scene: Scene) {
  const dot = softDot(scene);

  const dust = new ParticleSystem("foot dust", 400, scene);
  dust.particleTexture = dot;
  dust.emitter = new Vector3(0, -10, 0);
  dust.minEmitBox = new Vector3(-0.16, 0, -0.16);
  dust.maxEmitBox = new Vector3(0.16, 0.02, 0.16);
  dust.color1 = new Color4(0.82, 0.76, 0.64, 0.42);
  dust.color2 = new Color4(0.74, 0.68, 0.58, 0.22);
  dust.colorDead = new Color4(0.7, 0.66, 0.6, 0);
  dust.minSize = 0.05; dust.maxSize = 0.16;
  dust.minLifeTime = 0.28; dust.maxLifeTime = 0.6;
  dust.minEmitPower = 0.25; dust.maxEmitPower = 0.8;
  dust.direction1 = new Vector3(-0.5, 0.8, -0.5);
  dust.direction2 = new Vector3(0.5, 1.4, 0.5);
  dust.gravity = new Vector3(0, -1.6, 0);
  dust.emitRate = 0;
  dust.blendMode = ParticleSystem.BLENDMODE_STANDARD;
  dust.start();

  const sparkle = new ParticleSystem("reward sparkle", 200, scene);
  sparkle.particleTexture = dot;
  sparkle.emitter = new Vector3(0, -10, 0);
  sparkle.minEmitBox = new Vector3(-0.12, 0, -0.12);
  sparkle.maxEmitBox = new Vector3(0.12, 0.35, 0.12);
  sparkle.color1 = new Color4(1, 0.85, 0.4, 0.95);
  sparkle.color2 = new Color4(1, 0.72, 0.25, 0.8);
  sparkle.colorDead = new Color4(1, 0.6, 0.2, 0);
  sparkle.minSize = 0.05; sparkle.maxSize = 0.17;
  sparkle.minLifeTime = 0.5; sparkle.maxLifeTime = 1.05;
  sparkle.minEmitPower = 1.2; sparkle.maxEmitPower = 2.6;
  sparkle.direction1 = new Vector3(-0.7, 1, -0.7);
  sparkle.direction2 = new Vector3(0.7, 2.4, 0.7);
  sparkle.gravity = new Vector3(0, -2.6, 0);
  sparkle.emitRate = 0;
  sparkle.blendMode = ParticleSystem.BLENDMODE_ADD;
  sparkle.start();

  const at = (p: Point, y = 0.05) => new Vector3(p.x, y, p.z);
  return {
    step(p: Point, sprinting: boolean) {
      dust.emitter = at(p, 0.06);
      dust.manualEmitCount = sprinting ? 7 : 4;
    },
    takeoff(p: Point) {
      dust.emitter = at(p, 0.08);
      dust.manualEmitCount = 14;
    },
    land(p: Point, hard: boolean) {
      dust.emitter = at(p, 0.07);
      dust.manualEmitCount = hard ? 26 : 10;
    },
    reward(p: Point) {
      sparkle.emitter = at(p, 0.9);
      sparkle.manualEmitCount = 56;
    },
  };
}

