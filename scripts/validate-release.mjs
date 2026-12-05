import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const index = resolve("dist/index.html");
const html = readFileSync(index,"utf8");
const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]);
assert.ok(urls.some(url=>url.endsWith(".js")),"Production index must load the compiled game.");
for (const url of urls) {
  assert.ok(url.startsWith("./"),`Use relative asset URLs: ${url}`);
  assert.ok(existsSync(resolve(dirname(index),url)),`Missing built file: ${url}`);
}
const publishedModel = "dist/assets/pulse-pedestal.glb";
const glb = readFileSync(publishedModel);
assert.equal(glb.toString("utf8",0,4),"glTF");
assert.equal(glb.readUInt32LE(4),2);
assert.equal(glb.readUInt32LE(8),glb.length);
assert.equal(glb.readUInt32LE(16),0x4e4f534a);
const jsonLength = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.toString("utf8",20,20+jsonLength));
assert.equal(gltf.asset.version,"2.0");
assert.ok(gltf.meshes[0].primitives.length>1);
assert.equal(glb.readUInt32LE(24+jsonLength),0x004e4942);
assert.equal(glb.readUInt32LE(20+jsonLength),gltf.buffers[0].byteLength);
assert.deepEqual(glb,readFileSync("public/assets/pulse-pedestal.glb"));
assert.match(readFileSync("docs/ASSET_LICENSES.md","utf8"),/pulse-pedestal\.glb/);
for(const file of ["notices/Babylon-Apache-2.0.txt","notices/Babylon-NOTICE.txt"]) {
  assert.ok(existsSync(resolve("dist",file)),`Missing notice: ${file}`);
}
console.log("Production paths, GLB payload, provenance entry, and bundled notices verified.");
