// Estimate baked straight-line cadence from low-ankle backward travel in authored clips.
// This is a ground contact proxy, not a measurement of skin sole slip or terrain IK.
import { readFile } from 'node:fs/promises';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js';
const inputs=process.argv.slice(2);
if(!inputs.length)throw Error('Pass one or more GLB paths.');
const percentile=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*p)];
function clipRate(gait,speed){return ({walk:1.58,jog:3.2,sprint:5.2,crouch:1.32})[gait]??speed;}
for(const file of inputs){
  const b=await readFile(file),length=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+length)),binary=b.subarray(28+length);
  function accessor(i){
    const a=j.accessors[i],v=j.bufferViews[a.bufferView],size={SCALAR:1,VEC3:3,VEC4:4}[a.type];
    if(a.componentType!==5126||!size||a.sparse)throw Error(`Unexpected animation accessor ${i}`);
    const offset=(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??size*4;
    return Array.from({length:a.count},(_,k)=>Array.from({length:size},(_,n)=>binary.readFloatLE(offset+k*stride+n*4)));
  }
  const parents=new Map(j.nodes.flatMap((n,i)=>(n.children??[]).map(c=>[c,i])));
  const ankles=['L','R'].map(side=>j.nodes.findIndex(n=>n.name===`Foot_${side}`||n.name===`${side==='L'?'Left':'Right'}Foot`));
  if(ankles.includes(-1))throw Error(`Missing identified ankles: ${file}: ${j.nodes.map(n=>n.name).join(',')}`);
  for(const anim of j.animations.filter(a=>['walk','jog','sprint','run','crouch'].includes(a.name.toLowerCase()))){
    const tracks=new Map();let duration=0;
    for(const {sampler,target} of anim.channels){
      const s=anim.samplers[sampler],time=accessor(s.input).flat(),output=accessor(s.output);
      if(!['LINEAR','STEP'].includes(s.interpolation??'LINEAR'))throw Error(`Unsupported sampler in ${anim.name}`);
      duration=Math.max(duration,time.at(-1));
      tracks.set(target.node,[...(tracks.get(target.node)??[]),{time,output,path:target.path,step:s.interpolation==='STEP'}]);
    }
    function sample(t,l){
      let low=0,high=l.time.length-1;
      while(high-low>1){const mid=(high+low)>>1;if(l.time[mid]<=t)low=mid;else high=mid;}
      const a=l.output[low],b=l.output[high];
      const f=l.step?Number(t>=l.time[high]):Math.max(0,Math.min(1,(t-l.time[low])/Math.max(.00001,l.time[high]-l.time[low])));
      return l.path==='rotation'?Quaternion.Slerp(Quaternion.FromArray(a),Quaternion.FromArray(b),f).asArray():a.map((x,i)=>x+(b[i]-x)*f);
    }
    const stride=1/120;
    const trace=Array.from({length:Math.floor(duration/stride)+1},(_,i)=>{
      const world=new Map();
      function resolve(index){
        if(world.has(index))return world.get(index);
        const n=j.nodes[index],tr={scale:n.scale??[1,1,1],rotation:n.rotation??[0,0,0,1],translation:n.translation??[0,0,0]};
        for(const l of tracks.get(index)??[])tr[l.path]=sample(i*stride,l);
        const local=n.matrix?Matrix.FromArray(n.matrix):Matrix.Compose(Vector3.FromArray(tr.scale),Quaternion.FromArray(tr.rotation),Vector3.FromArray(tr.translation));
        const m=parents.has(index)?local.multiply(resolve(parents.get(index))):local;world.set(index,m);return m;
      }
      return ankles.map(n=>resolve(n).getTranslation());
    });
    const strideSeparation=trace.map(([left,right])=>left.z-right.z);
    const leftLeadPhase=strideSeparation.indexOf(Math.max(...strideSeparation))/(duration/stride);
    const samples=trace.flatMap((pair,i)=>i===0||i===trace.length-1?[]:pair.map((a,k)=>({y:a.y,rate:(trace[i+1][k].z-trace[i-1][k].z)/(2*stride),lift:(trace[i+1][k].y-trace[i-1][k].y)/(2*stride)})));
    const threshold=percentile(samples.map(s=>s.y),.38);
    const low=samples.filter(s=>s.y<=threshold&&Math.abs(s.lift)<.5&&Math.abs(s.rate)>.3);
    const direction=Math.sign(percentile(low.map(s=>s.rate),.5));
    const speeds=low.map(s=>s.rate*direction).filter(x=>x>.3);
    const neutral=percentile(speeds,.5);
    const old=file.includes('/roster/')?(anim.name.toLowerCase()==='walk'?1.3:3.1):clipRate(anim.name.toLowerCase(),neutral);
    const meanError=pace=>speeds.reduce((total,s)=>total+Math.abs(s-pace)/pace,0)/speeds.length;
    const round=x=>Number(x.toFixed(3));
    console.log(JSON.stringify({file,clip:anim.name,samples:speeds.length,lowAnkleM:round(threshold),leftLeadPhase:round(leftLeadPhase),neutralMps:round(neutral),previousMps:old,stanceErrorRatioOld:round(meanError(old)),stanceErrorRatioAtMedian:round(meanError(neutral))}));
  }
}
