import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
const source='public/assets/roster';
const output=process.argv[2]??source;
const names=readdirSync(source).filter(f=>f.endsWith('.glb'));
assert.equal(names.length,10);
let bytes=0;
for(const name of names){
  const data=readFileSync(join(output,name));bytes+=data.length;
  assert.deepEqual(data,readFileSync(join(source,name)),name);
  assert.equal(data.toString('ascii',0,4),'glTF');
  assert.equal(data.readUInt32LE(4),2);
  assert.equal(data.readUInt32LE(8),data.length);
  const j=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
  const p=j.meshes.flatMap(m=>m.primitives);
  assert.equal(p.length,1);
  assert.ok(j.accessors[p[0].indices].count/3<=9900,name);
  assert.ok(p[0].attributes.JOINTS_0!==undefined&&p[0].attributes.WEIGHTS_0!==undefined,name);
  assert.equal(j.materials.length,1);
  assert.ok(j.skins[0].joints.length===17);
  assert.deepEqual(j.animations.map(a=>a.name).sort(),['Idle','Run','Walk']);
  assert.ok(j.images.every(i=>i.bufferView!==undefined&&!i.uri));
  assert.equal(j.asset.extras.licenseUrl,'https://creativecommons.org/licenses/by/4.0/');
  assert.match(j.asset.copyright,/vinish\.dev.*CC BY 4\.0.*adaptation/);
}
assert.ok(bytes<6_100_000);
assert.match(readFileSync('public/notices/Vinish-Casual-People-CC-BY-4.0.txt','utf8'),/CC-BY-4\.0|by\/4\.0/);
console.log(`10 CC BY roster rigs, built-in credits, embedded textures, and 17-joint/3-clip contract verified (${bytes} bytes).`);
