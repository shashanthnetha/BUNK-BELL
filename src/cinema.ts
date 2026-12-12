import { Scene } from "@babylonjs/core/scene.js";
import type { Camera } from "@babylonjs/core/Cameras/camera.js";
import { DefaultRenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline.js";
import { SSAO2RenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/ssao2RenderingPipeline.js";
import { ImageProcessingConfiguration } from "@babylonjs/core/Materials/imageProcessingConfiguration.js";
import { ColorCurves } from "@babylonjs/core/Materials/colorCurves.js";
import { Color4 } from "@babylonjs/core/Maths/math.color.js";

// Cinematic post stack: filmic grade, bloom, ambient occlusion and vignette. Quality presets keep the low tier cheap enough for
// integrated GPUs while the high tier pushes toward an AAA presentation.
export function cinematicLook(scene: Scene, camera: Camera, flags: { post?: boolean; ssao?: boolean; bloom?: boolean; sharpen?: boolean; grade?: boolean; ldr?: boolean } = {}) {
  const usePost = flags.post !== false;
  const useSSAO = flags.ssao !== false;
  const pipeline = new DefaultRenderingPipeline("cinematic grade", flags.ldr ? false : true, scene, usePost ? [camera] : []);
  pipeline.bloomEnabled = flags.bloom !== false;
  pipeline.sharpenEnabled = flags.sharpen !== false;
  pipeline.imageProcessingEnabled = flags.grade !== false;
  pipeline.samples = 1;
  pipeline.fxaaEnabled = true;

  // With the post pipeline off (software WebGL) there is no image processing
  // block to grade; the scene renders straight to the canvas.
  const grade = pipeline.imageProcessing;
  if (grade) {
    grade.toneMappingEnabled = true;
    grade.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    grade.exposure = 1.12;
    grade.contrast = 1.3;
    const curves = new ColorCurves();
    curves.globalSaturation = 30;
    curves.shadowsSaturation = 10;
    curves.highlightsSaturation = -2;
    curves.shadowsHue = 210;
    curves.shadowsDensity = 18;
    curves.highlightsHue = 40;
    curves.highlightsDensity = 12;
    grade.colorCurvesEnabled = true;
    grade.colorCurves = curves;
    grade.vignetteEnabled = true;
    grade.vignetteWeight = 1.25;
    grade.vignetteColor = new Color4(0.03, 0.026, 0.02, 0);
    grade.vignetteBlendMode = ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
    grade.ditheringEnabled = true;
  }

  pipeline.bloomThreshold = 0.84;
  pipeline.bloomWeight = 0.22;
  pipeline.bloomKernel = 64;
  pipeline.bloomScale = 0.5;

  // Sharpen, chromatic aberration and grain were evaluated and removed: the
  // sharpen pass renders a black frame on software/strict WebGL drivers, and
  // aberration/grain did not earn their cost on the campus palette.
  pipeline.sharpenEnabled = false;
  pipeline.chromaticAberrationEnabled = false;
  pipeline.grainEnabled = false;

  // Only build SSAO when it will be used: constructing it compiles the AO
  // shaders, and a driver that rejects them can hang the first frame.
  const ssao = useSSAO ? new SSAO2RenderingPipeline("campus ambient occlusion", scene, { ssaoRatio: 0.6, blurRatio: 0.5 }, [camera], true) : null;
  if (ssao) { ssao.radius = 2.35;
  ssao.totalStrength = 1.15;
  ssao.base = 0.14;
  ssao.samples = 16;
  ssao.maxZ = 115;
  ssao.minZAspect = 0.2;
  ssao.expensiveBlur = false;
  ssao.epsilon = 0.016; }

  const manager = scene.postProcessRenderPipelineManager;
  let ssaoAttached = useSSAO;
  pipeline.fxaaEnabled = usePost;
  pipeline.imageProcessingEnabled = usePost && flags.grade !== false;
  const allowBloom = flags.bloom !== false;
  function setQuality(quality: string) {
    const high = quality === "high";
    const med = (high || quality === "medium") && usePost;
    pipeline.samples = high ? 4 : med ? 2 : 1;
    pipeline.bloomEnabled = med && allowBloom;
    pipeline.bloomWeight = high ? 0.3 : 0.22;
    if (ssao) { ssao.samples = high ? 32 : 16; ssao.totalStrength = high ? 1.3 : 1.15; }
    const wantSSAO = med && useSSAO && !!ssao;
    if (wantSSAO && !ssaoAttached) { manager.attachCamerasToRenderPipeline("campus ambient occlusion", camera); ssaoAttached = true; }
    else if (!wantSSAO && ssaoAttached) { manager.detachCamerasFromRenderPipeline("campus ambient occlusion", camera); ssaoAttached = false; }
  }
  return { pipeline, ssao, setQuality };
}

