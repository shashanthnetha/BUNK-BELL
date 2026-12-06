import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';

const src='public/assets/production';
const root=process.argv[2]??src;
const budgets={'student-hero.glb':[27000,1], 'library-front.glb':[10000,6], 'library-bookcase.glb':[12000,2], 'terracotta.glb':[7000,2], 'terracotta-lod.glb':[3200,2]};
const sizes={};
let bytes=0;
for(const file of readdirSync(src)){
  const buffer=readFileSync(join(root,file));
  bytes+=buffer.length;
  assert.ok(buffer.length>0,file);
  assert.deepEqual(buffer,readFileSync(join(src,file)),`${file}: packaged file differs`);
  if(file.endsWith('.webp'))assert.equal(buffer.toString('ascii',8,12),'WEBP');
  if(!file.endsWith('.glb'))continue;
  assert.equal(buffer.toString('ascii',0,4),'glTF');
  assert.equal(buffer.readUInt32LE(4),2);
  assert.equal(buffer.readUInt32LE(8),buffer.length);
  const jsonEnd=20+buffer.readUInt32LE(12);
  assert.equal(buffer.readUInt32LE(16),0x4e4f534a);
  assert.equal(buffer.readUInt32LE(jsonEnd+4),0x004e4942);
  const doc=JSON.parse(buffer.toString('utf8',20,jsonEnd));
  const length=buffer.readUInt32LE(jsonEnd);
  assert.equal(jsonEnd+8+length,buffer.length);
  assert.equal(doc.buffers.length,1);
  assert.ok(!doc.buffers[0].uri&&doc.buffers[0].byteLength<=length);
  for(const view of doc.bufferViews)assert.ok(view.buffer===0&&(view.byteOffset??0)+view.byteLength<=length);
  for(const image of doc.images??[])assert.ok(!image.uri&&doc.bufferViews[image.bufferView],`${file}: external image`);
  let triangles=0;
  for(const primitive of doc.meshes.flatMap(mesh=>mesh.primitives)){
    assert.equal(primitive.mode??4,4);
    assert.ok(doc.accessors[primitive.attributes.POSITION]&&doc.materials[primitive.material]);
    const count=doc.accessors[primitive.indices].count;
    assert.equal(count%3,0);
    triangles+=count/3;
    if(file==='student-hero.glb'){
      assert.ok(doc.accessors[primitive.attributes.WEIGHTS_0]);
      assert.ok(doc.accessors[primitive.attributes.JOINTS_0]);
    }
  }
  const [triBudget,materialBudget]=budgets[file];
  assert.ok(triangles<=triBudget&&doc.materials.length<=materialBudget,`${file}: budget exceeded`);
  if(file==='student-hero.glb'){
    assert.equal(doc.skins.length,1);
    assert.equal(doc.skins[0].joints.length,24);
    assert.ok(doc.accessors[doc.skins[0].inverseBindMatrices]);
    assert.deepEqual(doc.animations.map(a=>a.name).sort(),['chat','crouch','crouch-idle','idle','interact','jog','sprint','turn','walk']);
    for(const clip of doc.animations)for(const channel of clip.channels){
      const sampler=clip.samplers[channel.sampler];
      assert.ok(doc.nodes[channel.target.node]&&doc.accessors[sampler.input].count>=2&&doc.accessors[sampler.output]);
    }
  }
  sizes[file]=triangles;
  console.log(`${file}: ${triangles} triangles, ${doc.materials.length} materials, ${buffer.length} bytes`);
}
assert.deepEqual(Object.keys(sizes).sort(),Object.keys(budgets).sort());
assert.ok(sizes['terracotta-lod.glb']<sizes['terracotta.glb']*.5,'LOD must remove at least half of triangles');
assert.ok(bytes<8_500_000,`Production showcase payload exceeded 8.5 MB: ${bytes}`);
console.log(`Showcase payload: ${bytes} bytes`);
