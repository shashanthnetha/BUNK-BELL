import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-webgl","--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
const out = await page.evaluate(async () => {
  const res = {};
  res.hasGPU = !!navigator.gpu;
  if (navigator.gpu) {
    try { const a = await navigator.gpu.requestAdapter(); res.adapter = !!a; res.adapterInfo = a?.info ? {vendor:a.info.vendor, architecture:a.info.architecture, description:a.info.description} : null; } catch(e){ res.adapterErr = String(e); }
  }
  // A: webgpu context then webgl2 on the same canvas
  const a = document.createElement("canvas");
  const gpu = a.getContext("webgpu");
  res.gpuContext = !!gpu;
  res.webgl2AfterGpu = !!a.getContext("webgl2");
  res.webgl1AfterGpu = !!a.getContext("webgl");
  // B: fresh canvas webgl2
  const b = document.createElement("canvas");
  const gl = b.getContext("webgl2");
  res.freshWebgl2 = !!gl;
  res.renderer = gl ? gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER) : null;
  return res;
});
console.log(JSON.stringify(out, null, 1));
await browser.close();
