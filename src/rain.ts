// Rain layer for the rain event day. A single stretched-streak particle system
// that travels with the player, so the weather reads everywhere on campus
// without adding geometry or draw calls per building.
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { Color4 } from "@babylonjs/core/Maths/math.color.js";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture.js";
import { ParticleSystem } from "@babylonjs/core/Particles/particleSystem.js";
import { Texture } from "@babylonjs/core/Materials/Textures/texture.js";
import type { Scene } from "@babylonjs/core/scene.js";
import type { Point } from "./site.ts";

function streakTexture(scene: Scene): Texture {
  const texture = new DynamicTexture("rain streak", { width: 8, height: 64 }, scene, false);
  const ctx = texture.getContext() as unknown as CanvasRenderingContext2D;
  const gradient = ctx.createLinearGradient(0, 0, 0, 64);
  gradient.addColorStop(0, "rgba(214,232,244,0)");
  gradient.addColorStop(.3, "rgba(222,238,248,.8)");
  gradient.addColorStop(.75, "rgba(236,246,255,.55)");
  gradient.addColorStop(1, "rgba(240,248,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(2, 0, 4, 64);
  texture.update();
  texture.hasAlpha = true;
  return texture;
}

export function rainfall(scene: Scene) {
  const rain = new ParticleSystem("campus rain", 3000, scene);
  rain.particleTexture = streakTexture(scene);
  rain.emitter = new Vector3(0, 9, 0);
  rain.minEmitBox = new Vector3(-9, -1.2, -9);
  rain.maxEmitBox = new Vector3(9, 3, 9);
  rain.color1 = new Color4(.96, .98, 1, .85);
  rain.color2 = new Color4(.8, .88, .97, .62);
  rain.colorDead = new Color4(.7, .78, .86, 0);
  rain.minSize = 1.2; rain.maxSize = 2.2;
  rain.minScaleX = .26; rain.maxScaleX = .32;
  rain.minScaleY = 1; rain.maxScaleY = 1;
  rain.minLifeTime = .55; rain.maxLifeTime = .85;
  rain.minEmitPower = 20; rain.maxEmitPower = 27;
  rain.direction1 = new Vector3(-1.15, -1, -.25);
  rain.direction2 = new Vector3(-.35, -1, .25);
  rain.gravity = new Vector3(0, -11, 0);
  rain.emitRate = 0;
  rain.blendMode = ParticleSystem.BLENDMODE_ADD;
  rain.start();
  return {
    set(on: boolean) {
      rain.emitRate = on ? 2200 : 0;
      if (!on) rain.reset();
    },
    follow(p: Point) {
      rain.emitter = new Vector3(p.x, 9, p.z);
    },
  };
}
