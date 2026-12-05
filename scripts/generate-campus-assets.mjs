import { mkdirSync, writeFileSync } from "node:fs";

const materials = [
  {name:"Enamel",pbrMetallicRoughness:{baseColorFactor:[.052,.13,.14,1],metallicFactor:.2,roughnessFactor:.74}},
  {name:"Light bronze",pbrMetallicRoughness:{baseColorFactor:[.56,.35,.09,1],metallicFactor:.61,roughnessFactor:.43}},
  {name:"Dark ceramic",pbrMetallicRoughness:{baseColorFactor:[.067,.073,.068,1],metallicFactor:.05,roughnessFactor:.83}},
  {name:"Amber indicator",pbrMetallicRoughness:{baseColorFactor:[.91,.50,.08,1],metallicFactor:0,roughnessFactor:.53},emissiveFactor:[.43,.235,.038]}
];
const parts = materials.map(()=>({positions:[],normals:[]}));

function ring(group,bottom,top,lower,upper,sides=12,phase=0) {
  const stream=parts[group];
  const sample=(radius,height,i)=>[radius*Math.cos(i/sides*Math.PI*2+phase),height,radius*Math.sin(i/sides*Math.PI*2+phase)];
  function triangle(a,b,c) {
    const u=b.map((v,i)=>v-a[i]);
    const v=c.map((value,i)=>value-a[i]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const length=Math.hypot(...n);
    if(!length)return;
    stream.positions.push(...a,...b,...c);
    stream.normals.push(...n.map(x=>x/length),...n.map(x=>x/length),...n.map(x=>x/length));
  }
  for(let i=0;i<sides;i++) {
    const a=sample(lower,bottom,i);
    const b=sample(lower,bottom,i+1);
    const c=sample(upper,top,i+1);
    const d=sample(upper,top,i);
    triangle(a,d,b);triangle(b,d,c);
    triangle([0,bottom,0],a,b);triangle([0,top,0],c,d);
  }
}
ring(2,0,.08,.34,.33,10);
ring(1,.08,.144,.32,.269,10);
ring(0,.144,.71,.224,.183,8,Math.PI/8);
ring(1,.69,.745,.204,.211,8,Math.PI/8);
ring(2,.745,.87,.204,.288,10);
ring(1,.87,.927,.291,.175,10);
ring(3,.929,.966,.11,.095,16);
ring(2,.961,1.012,.06,.026,8);

const buffers=[];
const views=[];
const accessors=[];
function attribute(numbers) {
  const values=Float32Array.from(numbers);
  const offset=buffers.reduce((sum,buffer)=>sum+buffer.length,0);
  const bytes=Buffer.from(values.buffer);
  views.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:34962});
  buffers.push(bytes);
  const min=[Infinity,Infinity,Infinity];
  const max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<values.length;i++){
    min[i%3]=Math.min(min[i%3],values[i]);max[i%3]=Math.max(max[i%3],values[i]);
  }
  accessors.push({bufferView:views.length-1,componentType:5126,count:values.length/3,type:"VEC3",min,max});
  return accessors.length-1;
}
const primitives=parts.map((part,i)=>({
  attributes:{POSITION:attribute(part.positions),NORMAL:attribute(part.normals)},material:i
}));
const bin=Buffer.concat(buffers);
const gltf={asset:{version:"2.0",generator:"Campus Shift procedural mesh pipeline"},scene:0,
  scenes:[{nodes:[0]}],nodes:[{mesh:0,name:"Campus Pulse pedestal"}],meshes:[{primitives}],
  materials,accessors,bufferViews:views,buffers:[{byteLength:bin.length}]};
const raw=Buffer.from(JSON.stringify(gltf));
const json=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)]);
const header=Buffer.alloc(12);
header.write("glTF");
header.writeUInt32LE(2,4);
header.writeUInt32LE(28+json.length+bin.length,8);
const chunk=(size,id)=>{const bytes=Buffer.alloc(8);bytes.writeUInt32LE(size);bytes.writeUInt32LE(id,4);return bytes;};
mkdirSync(new URL("../public/assets/",import.meta.url),{recursive:true});
writeFileSync(new URL("../public/assets/pulse-pedestal.glb",import.meta.url),
  Buffer.concat([header,chunk(json.length,0x4e4f534a),json,chunk(bin.length,0x004e4942),bin]));
