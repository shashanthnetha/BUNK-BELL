// Correct glTF poses in exported asset space (after Blender's inverse-bind conversion).
// Usage: node scripts/production-assets/ground-clips.mjs <staged.glb> <runtime.glb>
import { readFile, writeFile } from 'node:fs/promises';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js';
const [source,destination]=process.argv.slice(2);
if(!source||!destination)throw Error('Pass a source and output GLB.');
const bytes=await readFile(source);
if(bytes.toString('ascii',0,4)!=='glTF'||bytes.readUInt32LE(4)!==2)throw Error('Expected GLB 2.0');
const jsonSize=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+jsonSize));
const body=Buffer.from(bytes.subarray(28+jsonSize));
const parents=new Map(doc.nodes.flatMap((node,index)=>(node.children??[]).map(c=>[c,index])));
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function attribute(index){
  const a=doc.accessors[index],v=doc.bufferViews[a.bufferView];
  const [stride,read,div]=({5126:[4,'readFloatLE',1],5123:[2,'readUInt16LE',65535],5121:[1,'readUInt8',255]})[a.componentType]??[];
  if(!stride||a.sparse)throw Error(`Unsupported accessor ${index}`);
  const n=widths[a.type],start=(v.byteOffset??0)+(a.byteOffset??0),step=v.byteStride??stride*n;
  return {length:a.count,at:i=>Array.from({length:n},(_,j)=>body[read](start+step*i+stride*j)/(a.normalized?div:1)),
    put:(i,array)=>array.forEach((val,j)=>body.writeFloatLE(val,start+step*i+4*j))};
}
const hips=doc.nodes.findIndex(n=>n.name==='Hips');
const skin=doc.skins?.[0];
if(hips<0||!skin)throw Error('Expected a skinned, mapped hero with a Hips joint');
const inverse=attribute(skin.inverseBindMatrices);
const bind=skin.joints.map((_,i)=>Matrix.FromArray(inverse.at(i)));
const soles=[];
const repaired=new Set();
for(const n of doc.nodes.filter(n=>n.skin===0))for(const p of doc.meshes[n.mesh].primitives){
  const {TANGENT,NORMAL}=p.attributes;
  if(TANGENT!==undefined&&NORMAL!==undefined&&!repaired.has(TANGENT)){
    repaired.add(TANGENT);
    const tangents=attribute(TANGENT),normals=attribute(NORMAL);
    for(let i=0;i<tangents.length;i++){
      const [x,y,z,sign]=tangents.at(i),length=Math.hypot(x,y,z);
      if(Math.abs(length-1)<.00001)continue;
      const normal=Vector3.FromArray(normals.at(i)).normalize();
      const axis=Math.abs(normal.x)<.8?Vector3.Right():Vector3.Up();
      const tangent=length>.00001?new Vector3(x/length,y/length,z/length):Vector3.Cross(normal,axis).normalize();
      tangents.put(i,[...tangent.asArray(),sign<0?-1:1]);
    }
  }
  const pos=attribute(p.attributes.POSITION), joints=attribute(p.attributes.JOINTS_0), weights=attribute(p.attributes.WEIGHTS_0);
  const candidate=[];
  for(let i=0;i<pos.length;i++){const point=pos.at(i);if(point[1]<.075)candidate.push([Vector3.FromArray(point),joints.at(i),weights.at(i)]);}
  soles.push(...candidate);
}
if(soles.length<10)throw Error('Insufficient ground-level sole vertices. Normalize the source mesh before baking.');
function sample(t,track){
  let lo=0,hi=track.time.length-1;
  while(hi-lo>1){const mid=(hi+lo)>>1;if(track.time[mid]<=t)lo=mid;else hi=mid;}
  const frac=track.mode==='STEP'?(t>=track.time[hi]?1:0):Math.max(0,Math.min(1,(t-track.time[lo])/Math.max(1e-6,track.time[hi]-track.time[lo])));
  const a=track.value.at(lo), b=track.value.at(hi);
  return track.path==='rotation'?Quaternion.Slerp(Quaternion.FromArray(a),Quaternion.FromArray(b),frac).asArray():a.map((v,i)=>v+(b[i]-v)*frac);
}
const quantile=(values,p)=>[...values].sort((a,b)=>a-b)[Math.floor((values.length-1)*p)];
for(const anim of doc.animations){
  const tracks=new Map();
  for(const c of anim.channels){
    const s=anim.samplers[c.sampler],time=attribute(s.input);
    const mode=s.interpolation??'LINEAR';
    if(!['LINEAR','STEP'].includes(mode))throw Error('Bake linear or stepped glTF tracks first');
    const t={out:s.output,mode,path:c.target.path,time:Array.from({length:time.length},(_,i)=>time.at(i)[0]),value:attribute(s.output)};
    if(!tracks.has(c.target.node))tracks.set(c.target.node,[]);
    tracks.get(c.target.node).push(t);
  }
  const hipTrack=tracks.get(hips)?.find(t=>t.path==='translation');
  if(!hipTrack)throw Error(`Missing Hips translation on ${anim.name}`);
  const frames=hipTrack.time.map(t=>{
    const world=new Map();
    function at(i){
      if(world.has(i))return world.get(i);
      const n=doc.nodes[i],tr={translation:n.translation??[0,0,0],scale:n.scale??[1,1,1],rotation:n.rotation??[0,0,0,1]};
      for(const track of tracks.get(i)??[])tr[track.path]=sample(t,track);
      const local=n.matrix?Matrix.FromArray(n.matrix):Matrix.Compose(Vector3.FromArray(tr.scale),Quaternion.FromArray(tr.rotation),Vector3.FromArray(tr.translation));
      const result=parents.has(i)?local.multiply(at(parents.get(i))):local;
      world.set(i,result);return result;
    }
    const transforms=skin.joints.map((j,i)=>bind[i].multiply(at(j)));
    const height=soles.map(([p,joints,weights])=>joints.reduce((y,j,k)=>y+(weights[k]?Vector3.TransformCoordinates(p,transforms[j]).y*weights[k]:0),0));
    const parent=parents.has(hips)?at(parents.get(hips)):Matrix.Identity();
    return {y:quantile(height,.014),inverse:Matrix.Invert(parent)};
  });
  const reference=quantile(frames.map(f=>f.y),.16);
  const freeFlight=['jog','sprint'].includes(anim.name);
  let minimum=Infinity,maximum=-Infinity;
  frames.forEach(({y,inverse},i)=>{
    const corrections=frames.slice(Math.max(0,i-1),i+2).map(f=>f.y);
    const smooth=corrections.reduce((a,b)=>a+b,0)/corrections.length;
    const base=.005-reference;
    const adjust=freeFlight?base:base+Math.max(-.075,Math.min(.075,reference-smooth));
    const offset=Vector3.TransformNormal(new Vector3(0,adjust,0),inverse);
    hipTrack.value.put(i,hipTrack.value.at(i).map((n,j)=>n+offset.asArray()[j]));
    minimum=Math.min(minimum,y+adjust);maximum=Math.max(maximum,y+adjust);
  });
  const a=doc.accessors[hipTrack.out], values=frames.map((_,i)=>hipTrack.value.at(i));
  a.min=[0,1,2].map(i=>Math.min(...values.map(v=>v[i])));a.max=[0,1,2].map(i=>Math.max(...values.map(v=>v[i])));
  console.log(`${anim.name}: source sole ${reference.toFixed(3)} m, grounded range ${minimum.toFixed(3)}…${maximum.toFixed(3)} m`);
}
const raw=Buffer.from(JSON.stringify(doc)),json=Buffer.alloc(Math.ceil(raw.length/4)*4,0x20);raw.copy(json);
const headers=Buffer.alloc(28);
bytes.copy(headers,0,0,12);headers.writeUInt32LE(28+json.length+body.length,8);headers.writeUInt32LE(json.length,12);headers.write('JSON',16);headers.writeUInt32LE(body.length,20);headers.writeUInt32LE(0x004e4942,24);
await writeFile(destination,Buffer.concat([headers.subarray(0,20),json,headers.subarray(20),body]));
