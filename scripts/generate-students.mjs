import { mkdirSync, writeFileSync } from "node:fs";

const out=new URL("../public/assets/",import.meta.url);
mkdirSync(out,{recursive:true});
const colors = {
  complexion:[.30,.126,.070], hair:[.024,.016,.013], shirt:[.07,.22,.22],
  denim:[.040,.065,.094], canvas:[.089,.046,.054], sneaker:[.18,.189,.172],
  stitching:[.50,.43,.33], detail:[.023,.016,.017]
};
const sides=[-1,1];
const boneList = [
  ["pelvis",null,[0,.89,0]],
  ["spine","pelvis",[0,1.14,0]],
  ["head","spine",[0,1.50,.007]]
];
for(const side of sides){
  const mark=side===-1?"L":"R";
  boneList.push(
    ["upper"+mark,"spine",[side*.199,1.385,-.006]],
    ["fore"+mark,"upper"+mark,[side*.241,1.148,.007]],
    ["hand"+mark,"fore"+mark,[side*.250,.960,.011]],
    ["thigh"+mark,"pelvis",[side*.093,.89,0]],
    ["shin"+mark,"thigh"+mark,[side*.106,.495,.007]],
    ["foot"+mark,"shin"+mark,[side*.106,.103,-.006]]
  );
}
const indices=new Map(boneList.map(([name],i)=>[name,i]));
const quaternion=(rx,ry=0,rz=0)=>{
  const [a,b,c]=[rx,ry,rz].map(n=>Math.sin(n*.5));
  const [x,y,z]=[rx,ry,rz].map(n=>Math.cos(n*.5));
  return [a*y*z-x*b*c,x*b*z+a*y*c,x*y*c-a*b*z,x*y*z+a*b*c];
};
const smooth=(value)=>Math.max(0,Math.min(1,value));

function makeStudent(tiedHair) {
  const streams=Object.fromEntries(Object.keys(colors).map(name=>[name,{p:[],n:[],j:[],w:[],i:[]}]));
  // Each loft row supplies a tailored cross-section and one or two joint weights.
  function loft(name,rows,radial=16){
    const stream=streams[name];
    const offset=stream.p.length/3;
    for(const [y,x,z,rx,rz,joint,secondary,blend=0,flat=0] of rows) {
      for(let i=0;i<radial;i++){
        const a=i*2*Math.PI/radial;
        const cs=Math.cos(a),sn=Math.sin(a);
        stream.p.push(x+Math.sign(cs)*Math.pow(Math.abs(cs),1-flat)*rx,y,z+Math.sign(sn)*Math.pow(Math.abs(sn),1-flat)*rz);
        stream.j.push(indices.get(joint),indices.get(secondary??joint),0,0);
        stream.w.push(1-blend,blend,0,0);
        stream.n.push(0,0,0);
      }
    }
    for(let row=0;row<rows.length-1;row++)for(let i=0;i<radial;i++){
      const a=offset+row*radial+i,b=offset+row*radial+(i+1)%radial;
      const c=a+radial,d=b+radial;
      stream.i.push(a,c,b,b,c,d);
    }
  }
  function oval(name,bone,x,y,z,rx,ry,rz,segments=12,flat=0) {
    const rows=Array.from({length:9},(_,i)=>{
      const a=(i/8-.5)*Math.PI;
      return [y+Math.sin(a)*ry,x,z,Math.max(.0001,Math.cos(a)*rx),Math.max(.0001,Math.cos(a)*rz),bone,undefined,0,flat];
    });
    loft(name,rows,segments);
  }
  const waist=tiedHair?.160:.171;
  loft("shirt",[
    [.91,0,0,.02,.014,"pelvis"],[.94,0,0,waist,.097,"pelvis"],
    [1.02,0,.006,waist*.96,.101,"pelvis","spine",.25],
    [1.15,0,.01,waist*1.03,.119,"spine","pelvis",.17],
    [1.29,0,.008,.190,.119,"spine"],[1.36,0,-.002,.208,.102,"spine"],
    [1.417,0,-.01,.168,.077,"spine"],[1.453,0,.004,.083,.061,"spine"],
    [1.456,0,.004,.05,.047,"spine"]
  ],24);
  loft("denim",[
    [.845,0,-.005,.09,.07,"pelvis"],[.872,0,-.005,.170,.104,"pelvis"],
    [.94,0,-.014,.174,.109,"pelvis"],[.984,0,-.01,.158,.094,"pelvis"],[.99,0,-.01,.04,.036,"pelvis"]
  ],24);
  loft("complexion",[
    [1.423,0,.013,.073,.059,"spine"],[1.471,0,.015,.062,.054,"spine","head",.24],
    [1.529,0,.021,.060,.057,"head","spine",.27],[1.567,0,.021,.068,.058,"head"],
    [1.593,0,.021,.015,.015,"head"]
  ],16);
  // Front and profile are sculpted using unequal cross-sections.
  loft("complexion",[
    [1.519,0,.037,.026,.043,"head"],[1.544,0,.027,.056,.067,"head"],
    [1.57,0,.016,.078,.071,"head"],[1.601,0,.012,.09,.079,"head"],
    [1.638,0,.009,.094,.087,"head"],[1.676,0,.002,.091,.085,"head"],
    [1.719,0,-.001,.080,.077,"head"],[1.75,0,-.003,.059,.059,"head"],
    [1.764,0,-.003,.001,.001,"head"]
  ],24);
  oval("complexion","head",0,1.617,.096,.022,.030,.020,12);
  oval("complexion","head",0,1.601,.104,.026,.015,.015,12);
  oval("detail","head",0,1.574,.087,.026,.0034,.0046,12);
  oval("hair","head",-.006,1.725,-.008,.098,.061,.095,24);
  if(tiedHair){
    oval("hair","head",0,1.643,-.055,.091,.102,.056,18);
    oval("hair","head",.028,1.602,-.101,.052,.044,.042,18);
  } else {
    oval("hair","head",-.023,1.733,.031,.080,.049,.076,18);
    oval("hair","head",.061,1.711,-.018,.037,.038,.071,14);
  }
  for(const side of sides){
    const mark=side===-1?"L":"R";
    const u="upper"+mark,f="fore"+mark,h="hand"+mark;
    const t="thigh"+mark,k="shin"+mark,foot="foot"+mark;
    oval("complexion","head",side*.091,1.615,-.003,.022,.034,.019,14);
    oval("detail","head",side*.040,1.637,.081,.022,.0061,.0060,12);
    oval("hair","head",side*.040,1.656,.079,.027,.0044,.008,12);
    const shoulder=tiedHair?.196:.207;
    loft("shirt",[
      [1.231,side*.231,0,.056,.062,u],[1.244,side*.226,0,.062,.067,u],
      [1.313,side*.216,-.009,.069,.079,u],[1.378,side*shoulder,-.009,.068,.081,u,"spine",.28],
      [1.424,side*.184,-.006,.050,.055,u,"spine",.55],[1.443,side*.169,-.006,.013,.014,"spine"]
    ],18);
    loft("complexion",[
      [.947,side*.250,.014,.024,.030,h,"fore"+mark,.37],
      [.975,side*.247,.012,.028,.036,f,h,.26],[1.031,side*.246,.004,.039,.043,f],
      [1.100,side*.244,-.008,.045,.047,f],[1.148,side*.240,-.010,.046,.052,u,f,.68],
      [1.195,side*.233,-.005,.047,.053,u,f,.21],[1.252,side*.229,-.002,.048,.057,u]
    ],16);
    oval("complexion",h,side*.252,.915,.016,.030,.051,.035,14,.25);
    oval("complexion",h,side*.229,.926,.042,.014,.028,.016,10);
    loft("denim",[
      [.109,side*.106,0,.046,.050,k,foot,.10],[.144,side*.107,0,.053,.060,k],
      [.227,side*.108,-.008,.058,.062,k],[.340,side*.109,-.004,.069,.071,k],
      [.449,side*.109,.004,.070,.073,k,t,.22],[.495,side*.105,.009,.073,.077,k,t,.48],
      [.565,side*.101,.004,.075,.080,t,k,.28],[.675,side*.099,-.005,.083,.086,t],
      [.779,side*.096,-.011,.088,.097,t],[.870,side*.090,-.009,.093,.098,t,"pelvis",.34],
      [.916,side*.083,-.007,.086,.097,"pelvis",t,.21],[.932,side*.077,-.007,.041,.055,"pelvis"]
    ],20);
    loft("sneaker",[
      [.026,side*.106,.041,.052,.105,foot,undefined,0,.31],
      [.041,side*.106,.043,.055,.107,foot,undefined,0,.31],
      [.069,side*.106,.045,.058,.104,foot,undefined,0,.26],
      [.093,side*.106,.027,.051,.081,foot],[.121,side*.106,.003,.044,.046,foot],
      [.126,side*.106,-.002,.012,.019,foot]
    ],20);
    loft("stitching",[
      [.016,side*.106,.041,.047,.102,foot,undefined,0,.32],
      [.024,side*.106,.043,.055,.109,foot,undefined,0,.35],
      [.041,side*.106,.043,.055,.109,foot,undefined,0,.35]
    ],20);
    for(let lace=0;lace<3;lace++){
      oval("stitching",foot,side*.106,.091-lace*.004,.064+lace*.018,.029,.0025,.0041,10);
    }
    // Backpack straps wrap each shoulder and sit above the shirt.
    loft("canvas",[
      [1.048,side*.124,.088,.014,.014,"spine"],
      [1.103,side*.141,.106,.018,.018,"spine"],
      [1.257,side*.148,.106,.019,.022,"spine"],
      [1.361,side*.141,.085,.022,.027,"spine"],
      [1.430,side*.130,.029,.024,.062,"spine"],
      [1.419,side*.126,-.043,.019,.031,"spine"]
    ],10);
  }
  loft("canvas",[
    [1.015,0,-.164,.105,.065,"spine"],[1.040,0,-.170,.145,.081,"spine"],
    [1.103,0,-.172,.156,.084,"spine"],[1.310,0,-.170,.147,.075,"spine"],
    [1.369,0,-.147,.119,.065,"spine"],[1.404,0,-.129,.071,.049,"spine"],
    [1.413,0,-.121,.009,.012,"spine"]
  ],22);
  oval("canvas","spine",0,1.122,-.233,.133,.084,.054,20,.44);
  oval("detail","spine",0,1.190,-.256,.112,.0034,.007,16);
  oval("stitching","spine",.105,1.177,-.265,.007,.025,.006,12);
  oval("stitching","spine",.083,1.299,-.229,.019,.011,.004,10);
  oval("canvas","spine",.006,1.410,-.105,.048,.028,.021,12);

  const sections=[],bufferViews=[],accessors=[];
  function accessor(values,type,component=5126,withBounds=false,target) {
    const tuple={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[type];
    const data=component===5123?Uint16Array.from(values):Float32Array.from(values);
    const source=Buffer.from(data.buffer);
    const offset=sections.reduce((sum,b)=>sum+b.length,0);
    bufferViews.push({buffer:0,byteOffset:offset,byteLength:source.length,...(target?{target}:{})});
    sections.push(source);
    if(source.length%4)sections.push(Buffer.alloc(4-source.length%4));
    const item={bufferView:bufferViews.length-1,componentType:component,count:values.length/tuple,type};
    if(withBounds){
      item.min=Array(tuple).fill(Infinity);item.max=Array(tuple).fill(-Infinity);
      for(let i=0;i<data.length;i++){
        item.min[i%tuple]=Math.min(item.min[i%tuple],data[i]);
        item.max[i%tuple]=Math.max(item.max[i%tuple],data[i]);
      }
    }
    accessors.push(item);
    return accessors.length-1;
  }
  const nodes=[{name:"Student",mesh:0,skin:0}];
  for(const [name,parent,coordinates] of boneList){
    const origin=parent?boneList[indices.get(parent)][2]:[0,0,0];
    const node={name,translation:coordinates.map((n,i)=>n-origin[i])};
    const children=boneList.flatMap(([id,owner],i)=>owner===name?[i+1]:[]);
    if(children.length)node.children=children;
    nodes.push(node);
  }
  const skin=accessor(boneList.flatMap(([, ,p])=>[1,0,0,0,0,1,0,0,0,0,1,0,-p[0],-p[1],-p[2],1]),"MAT4");
  const materials=[{name:"student fabric and skin",pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.86}}];
  function produceNormals({p,n,i}){
    for(let f=0;f<i.length;f+=3){
      const a=i[f]*3,b=i[f+1]*3,c=i[f+2]*3;
      const u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]];
      const v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]];
      const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      for(const index of [a,b,c])for(let xyz=0;xyz<3;xyz++)n[index+xyz]+=cross[xyz];
    }
    for(let f=0;f<n.length;f+=3){
      const scale=Math.hypot(n[f],n[f+1],n[f+2])||1;
      for(let xyz=0;xyz<3;xyz++)n[f+xyz]/=scale;
    }
  }
  // One draw per skinned student. Texture-coordinate U stores the authored wardrobe index.
  const merged={p:[],n:[],j:[],w:[],i:[],uv:[],color:[]};
  for(const [material,stream] of Object.values(streams).entries()){
    produceNormals(stream);
    const offset=merged.p.length/3;
    for(const key of ["p","n","j","w"])merged[key].push(...stream[key]);
    merged.i.push(...stream.i.map(i=>i+offset));
    for(let v=0;v<stream.p.length/3;v++){
      merged.uv.push(material/16,0);
      merged.color.push(...Object.values(colors)[material],1);
    }
  }
  const primitives=[{material:0,attributes:{
    POSITION:accessor(merged.p,"VEC3",5126,true,34962),NORMAL:accessor(merged.n,"VEC3",5126,false,34962),
    JOINTS_0:accessor(merged.j,"VEC4",5123,false,34962),WEIGHTS_0:accessor(merged.w,"VEC4",5126,false,34962),
    TEXCOORD_0:accessor(merged.uv,"VEC2",5126,false,34962),COLOR_0:accessor(merged.color,"VEC4",5126,false,34962)
  },indices:accessor(merged.i,"SCALAR",5123,false,34963)}];
  const animations=[
    ["idle",2.55,0,0],["walk",.94,.36,0],["jog",.71,.53,0],["sprint",.58,.75,0],
    ["crouch",1.01,.35,1],["crouch-idle",2.2,0,1],["turn",.86,.12,0],["interact",.82,0,0],["chat",2.1,0,0]
  ].map(([name,length,stride,crouch])=>{
    const animation={name,channels:[],samplers:[]};
    const samples=Array.from({length:29},(_,i)=>i/28);
    const input=accessor(samples.map(x=>x*length),"SCALAR",5126,true);
    function channel(id,path,values){
      animation.channels.push({sampler:animation.samplers.length,target:{node:indices.get(id)+1,path}});
      animation.samplers.push({input,output:accessor(values.flat(),path==="rotation"?"VEC4":"VEC3"),interpolation:"LINEAR"});
    }
    const wave=(f)=>Math.sin(f*Math.PI*2);
    channel("pelvis","translation",samples.map(f=>[
      wave(f)*stride*.012,.89-crouch*.235+Math.abs(wave(f))*stride*.042+wave(f*2)*.005,0
    ]));
    channel("spine","rotation",samples.map(f=>quaternion(stride*.23+crouch*.34+wave(f)*.016,wave(f)*stride*.13,wave(f)*.02)));
    channel("head","rotation",samples.map(f=>quaternion(-crouch*.20,-wave(f)*stride*.08+wave(f)*(name==="idle"?.11:0))));
    for(const side of sides){
      const mark=side===-1?"L":"R";
      const leg=(f)=>wave(f+(side===1?.5:0));
      const reach=(f)=>smooth(1-Math.abs(f-.49)*2.65);
      channel("upper"+mark,"rotation",samples.map(f=>quaternion(
        -leg(f)*stride*.72-crouch*.25-(name==="interact"&&side===1?reach(f)*1.2:0)+(name==="chat"?wave(f+side*.2)*.28:0),0,side*.075
      )));
      channel("fore"+mark,"rotation",samples.map(f=>quaternion(-.15-stride*.68-(name==="interact"&&side===1?reach(f)*.66:0)+leg(f)*stride*.16)));
      channel("thigh"+mark,"rotation",samples.map(f=>quaternion(-leg(f)*stride-crouch*.58)));
      channel("shin"+mark,"rotation",samples.map(f=>quaternion(.035+Math.max(0,leg(f))*stride*1.4+crouch*.93)));
      channel("foot"+mark,"rotation",samples.map(f=>quaternion(-.035-Math.max(0,leg(f))*stride*.52-crouch*.32)));
    }
    return animation;
  });
  const binary=Buffer.concat(sections);
  const gltf={asset:{version:"2.0",generator:"BUNK//BELL student tailoring and locomotion"},scene:0,scenes:[{nodes:[0,1]}],
    nodes,skins:[{inverseBindMatrices:skin,skeleton:1,joints:boneList.map((_,i)=>i+1)}],meshes:[{primitives}],
    animations,materials,accessors,bufferViews,buffers:[{byteLength:binary.length}]};
  const raw=Buffer.from(JSON.stringify(gltf));
  const json=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)]);
  const header=Buffer.alloc(12);
  header.write("glTF");header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+binary.length,8);
  const chunk=(size,magic)=>{const rawHeader=Buffer.alloc(8);rawHeader.writeUInt32LE(size);rawHeader.writeUInt32LE(magic,4);return rawHeader;};
  writeFileSync(new URL(tiedHair?"student-tied.glb":"student-short.glb",out),Buffer.concat([header,chunk(json.length,0x4e4f534a),json,chunk(binary.length,0x004e4942),binary]));
}
makeStudent(false);
makeStudent(true);
