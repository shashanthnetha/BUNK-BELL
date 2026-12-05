import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder.js";
import { CreateDisc } from "@babylonjs/core/Meshes/Builders/discBuilder.js";
import { CreateCapsule } from "@babylonjs/core/Meshes/Builders/capsuleBuilder.js";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder.js";
import type { Scene } from "@babylonjs/core/scene.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import { distance, floor, lunchRoutes, move, point, routes, zone, type Point } from "./site.ts";
import { findPath } from "./navigation.ts";
import { freshMemory, perceive, type Stimulus } from "./stealth.ts";
import { effectOn, exposure, phase, randomFrom, slot, type Run } from "./rules.ts";

const skins=["#a56a49","#85543a","#b47c54","#704931","#965b3f","#b88867"];
const shirts=["#5e918b","#9b594b","#6e7794","#e5c895","#4a7066","#965e79","#7594a4","#d1c49d"];
const bags=["#433047","#304957","#68523a","#51373e","#34443d"];
const materialCaches=new WeakMap<Scene,Map<string,StandardMaterial>>();
function material(scene:Scene,color:string) {
  let cache=materialCaches.get(scene);
  if (!cache) { cache=new Map(); materialCaches.set(scene,cache); }
  let value=cache.get(color);
  if (!value) {
    value=new StandardMaterial(color,scene);
    value.diffuseColor=Color3.FromHexString(color);
    value.specularColor.set(.05,.05,.05);
    cache.set(color,value);
  }
  return value;
}

export function person(scene:Scene,name:string,variant:number,dc=false) {
  const root=new TransformNode(name,scene);
  const body=new TransformNode(name+" posture",scene);
  body.parent=root;
  const skin=skins[variant%skins.length];
  const shirt=dc?["#5d6571","#735646","#4d596e","#676747"][variant%4]:shirts[variant%shirts.length];
  const pants=dc?"#343944":["#404b59","#50504d","#384853","#5f5548"][variant%4];
  function shape(label:string,x:number,y:number,z:number,w:number,h:number,d:number,color:string,parent=body,kind:"round"|"box"|"limb"="round") {
    const mesh=kind==="box" ? CreateBox(label,{size:1},scene)
      : kind==="limb" ? CreateCapsule(label,{height:1,radius:.33,tessellation:7,subdivisions:1,capSubdivisions:2},scene)
      : CreateSphere(label,{diameter:1,segments:7},scene);
    mesh.parent=parent;
    mesh.position.set(x,y,z);
    mesh.scaling.set(w,h,d);
    mesh.material=material(scene,color);
    mesh.isPickable=false;
    mesh.receiveShadows=true;
    return mesh;
  }
  shape("shirt",0,1.18,0,.47,.62,.29,shirt);
  shape("waist",0,.9,0,.41,.27,.26,pants);
  shape("neck",0,1.48,0,.11,.15,.13,skin);
  shape("head",0,1.65,.017,.245,.312,.23,skin);
  const hair=variant%4===2?"#30211e":"#252627";
  shape("hair crown",0,1.745,-.015,.256,variant%3===1?.15:.19,.245,hair);
  if(!dc && variant%4===2) {
    shape("pulled-back hair",0,1.72,-.105,.235,.21,.17,hair);
    shape("tied bun",0,1.758,-.164,.145,.15,.155,hair);
  }
  if(!dc && variant%4===3) {
    shape("parted fringe",.057,1.755,.071,.183,.101,.152,hair);
    shape("shoulder length hair",0,1.60,-.087,.251,.34,.17,hair);
  }
  if(!dc && variant%4===1) {
    shape("swept fringe",.035,1.78,.061,.193,.105,.187,hair);
  }
  shape("nose",0,1.632,.125,.045,.06,.06,skin);
  for (const side of [-1,1]) {
    shape("shoe cuff",side*.072,1.666,.12,.026,.021,.015,"#352b29");
    shape("ear",side*.12,1.65,.01,.063,.081,.063,skin);
  }
  if (!dc) {
    const bag=bags[variant%bags.length];
    shape("canvas backpack",0,1.22,-.184,.37,.45,.215,bag);
    shape("bag front pocket",0,1.11,-.28,.30,.19,.11,bag);
    shape("zip pull",.10,1.16,-.337,.05,.015,.012,"#c5a471",body,"box");
    for(const x of [-.121,.121]) shape("shoulder strap",x,1.28,.138,.039,.39,.055,bag);
  } else {
    shape("fictional DC shoulder patch",.2,1.38,.108,.098,.09,.032,"#d5ad60",body,"box");
    shape("lanyard",0,1.29,.155,.035,.26,.025,"#c89945",body,"box");
    shape("badge",0,1.19,.174,.104,.12,.032,"#e4cd91",body,"box");
  }
  const arms:TransformNode[]=[];
  const legs:TransformNode[]=[];
  const knees:TransformNode[]=[];
  for(const side of [-1,1]) {
    const arm=new TransformNode("shoulder",scene);
    arm.parent=body;
    arm.position.set(side*.24,1.38,0);
    arm.rotation.z=side*.12;
    shape("sleeve",0,-.12,0,.198,.31,.19,shirt,arm,"limb");
    shape("forearm",0,-.34,.017,.132,.29,.135,skin,arm,"limb");
    shape("hand",0,-.475,.026,.102,.12,.087,skin,arm);
    arms.push(arm);
    const leg=new TransformNode("hip",scene);
    leg.parent=body;
    leg.position.set(side*.119,.872,0);
    shape("trouser upper",0,-.212,0,.26,.50,.26,pants,leg,"limb");
    const knee=new TransformNode("knee",scene);
    knee.parent=leg;
    knee.position.y=-.413;
    shape("trouser lower",0,-.18,0,.222,.49,.223,pants,knee,"limb");
    shape("shoe",0,-.41,.062,.178,.127,.265,dc?"#262629":"#bdb399",knee);
    legs.push(leg); knees.push(knee);
  }
  const shadow=CreateDisc("contact shadow",{radius:.41,tessellation:18},scene);
  shadow.parent=root;
  shadow.position.y=.019;
  shadow.rotation.x=Math.PI/2;
  shadow.scaling.y=.76;
  const contact=new StandardMaterial("contact",scene);
  contact.disableLighting=true; contact.emissiveColor.set(.19,.19,.14); contact.alpha=.29; contact.backFaceCulling=false;
  shadow.material=contact;
  shadow.isPickable=false;
  let cycle=variant*1.29;
  const width=variant%3===0?1.04:1;
  body.scaling.x=width;
  root.scaling.setAll(dc?1.06:.96+(variant%5)*.025);
  const meshes = root.getChildMeshes();
  const patches = new Map<number,Mesh[]>();
  const modelMaterial=material(scene,"#ffffff");
  for (const mesh of meshes) {
    if (!(mesh instanceof Mesh) || mesh===shadow) continue;
    const color=(mesh.material as StandardMaterial).diffuseColor;
    const colors=new Float32Array(mesh.getTotalVertices()*4);
    for(let i=0;i<colors.length;i+=4) {
      colors[i]=color.r;colors[i+1]=color.g;colors[i+2]=color.b;colors[i+3]=1;
    }
    mesh.setVerticesData(VertexBuffer.ColorKind,colors);
    mesh.material=modelMaterial;
    const key=mesh.parent!.uniqueId;
    if (!patches.has(key)) patches.set(key,[]);
    patches.get(key)!.push(mesh);
  }
  for(const pieces of patches.values()) {
    if (pieces.length<2) continue;
    const parent=pieces[0].parent;
    pieces.forEach(mesh=>{mesh.parent=null; mesh.computeWorldMatrix(true);});
    const merged=Mesh.MergeMeshes(pieces,true,true,undefined,false,false);
    if (merged) { merged.parent=parent; merged.isPickable=false; merged.receiveShadows=true; }
  }
  const detailMeshes=root.getChildMeshes().filter((mesh):mesh is Mesh=>mesh instanceof Mesh&&mesh!==shadow);
  const lodPieces=detailMeshes.map(mesh=>{
    const copy=mesh.clone(mesh.name+" distant",mesh.parent);
    copy.setParent(null);
    copy.computeWorldMatrix(true);
    return copy;
  });
  const distant=Mesh.MergeMeshes(lodPieces,true,true,undefined,false,false);
  if(distant){distant.setParent(root);distant.isPickable=false;distant.setEnabled(false);}
  let close=true;
  function pose(dt:number,p:Point,heading:number,speed:number,crouch=false,gesture=0,showDetail=true) {
    if(distant && close!==showDetail) {
      close=showDetail;
      body.setEnabled(showDetail);
      distant.setEnabled(!showDetail);
    }
    cycle+=dt*(2.1+speed*2.37);
    const stride=Math.min(.74,speed*.19)*(crouch?.65:1);
    root.position.set(p.x,floor(p),p.z);
    const angle=Math.atan2(Math.sin(heading-root.rotation.y),Math.cos(heading-root.rotation.y));
    root.rotation.y+=angle*Math.min(1,dt*16);
    if(distant && !close) {
      distant.rotation.z=Math.sin(cycle)*stride*.085;
      distant.position.y=Math.abs(Math.sin(cycle))*stride*.039;
      return;
    }
    body.position.y=(crouch?-.33:0)+Math.abs(Math.sin(cycle))*stride*.041;
    body.rotation.x=crouch?.31:speed>4.6?.13:0;
    for(let i=0;i<2;i++) {
      const swing=Math.sin(cycle+i*Math.PI);
      legs[i].rotation.x=swing*stride-(crouch?.53:0);
      knees[i].rotation.x=Math.max(0,-swing)*stride*.83+(crouch?.67:0);
      arms[i].rotation.x=-swing*stride*.64-(i===1?gesture*.87:0);
    }
  }
  return {root,pose,dispose:()=>{root.dispose(false,false); contact.dispose();}};
}

type Agent = {
  name:string; p:Point; heading:number; routeIndex:number; variant:number; path:Point[];
  pathTime:number; destination:Point|null; memory:ReturnType<typeof freshMemory>; rig:ReturnType<typeof person>;
  speed:number; active:boolean; wait:number;
};
function agent(scene:Scene,name:string,p:Point,variant:number,dc:boolean):Agent {
  return {name,p:{...p},heading:0,routeIndex:0,variant,path:[],pathTime:0,destination:null,memory:freshMemory(),rig:person(scene,name,variant,dc),speed:0,active:true,wait:0};
}
function walk(npc:Agent,target:Point,dt:number,time:number,speed:number) {
  if (!npc.destination || (time>=npc.pathTime && distance(target,npc.destination)>.75)) {
    npc.path=findPath(npc.p,target);
    npc.pathTime=time+.63;
    npc.destination={...target};
  }
  while(npc.path.length && distance(npc.p,npc.path[0])<.28) npc.path.shift();
  const next=npc.path[0];
  npc.speed=0;
  if (!next) return;
  const gap=distance(npc.p,next);
  const amount=Math.min(speed*dt,gap);
  const dx=(next.x-npc.p.x)/gap*amount;
  const dz=(next.z-npc.p.z)/gap*amount;
  const after=move(npc.p,dx,dz,.29);
  npc.speed=distance(npc.p,after)/dt;
  npc.p=after;
  npc.heading=Math.atan2(dx,dz);
  if (npc.speed<.08 && time>npc.pathTime) npc.destination=null;
}

const classPlaces=[point(-10,30.8),point(-7,30.5),point(5.3,28.8),point(9,31.7),point(-4.7,26),point(14,30.4),point(4.4,26.4)];
const lunchPlaces=[point(-19.2,6.2),point(-22,7.6),point(-25,7.2),point(-27,5),point(-25.3,0),point(-20.8,-1.1),point(-15.9,4.6),point(20.3,8),point(23.4,7.8),point(19,4.7)];
export function population(scene:Scene,seed:number) {
  const random=randomFrom(seed);
  const guardNames=["Patroller","Observer","Coordinator","Floater"];
  const guards=guardNames.map((name,i)=>{
    const n=agent(scene,name,routes[i][0],i,true);
    n.routeIndex=1+Math.floor(random()*2);
    n.active=i<3;
    n.rig.root.setEnabled(n.active);
    return n;
  });
  const crowd=Array.from({length:14},(_,i)=>{
    const p=i<7 ? point(-13+i*4.2,-2.3+(i%3)*1.1+random()*3.0) : classPlaces[i%classPlaces.length];
    const n=agent(scene,"student "+i,p,i+1,false);
    n.routeIndex=Math.floor(random()*7);
    n.wait=.75+random()*6;
    n.heading=(random()-.5)*Math.PI*2;
    return n;
  });

  function tick(run:Run,dt:number,crouch:boolean,sprinting:boolean,sound:Stimulus|null) {
    const lunch=phase(run.minute)==="Lunch";
    const time=run.elapsed;
    const crowdPeriod=slot(run.minute)?.start??780;
    for (const [i,npc] of crowd.entries()) {
      const index=(i+Math.floor(time/17)+Math.floor(crowdPeriod/60))%(lunch?lunchPlaces.length:classPlaces.length);
      const list=lunch?lunchPlaces:classPlaces;
      const goal=!lunch && i%5===0 ? [point(-15,13), point(13,17), point(12,-5), point(-14,-1)][(i+Math.floor(time/13))%4] : list[index];
      if (time>npc.wait || lunch) walk(npc,goal,dt,time,lunch?2.3:1.68);
      npc.rig.pose(dt,npc.p,npc.heading,npc.speed,false,npc.speed<.1 ? .13 : 0,distance(npc.p,run.player)<11);
    }
    const near=crowd.filter(n=>distance(n.p,run.player)<4.5).length;
    let caught="";
    let danger=0;
    for(const [i,npc] of guards.entries()) {
      if(i===3 && !npc.active && run.heat>=50) {
        npc.active=true;
        npc.rig.root.setEnabled(true);
      }
      if (!npc.active) continue;
      const m=npc.memory;
      const canSense=time>=run.graceUntil;
      const visible=perceive(m,npc.p,npc.heading,run.player,time,dt,{
        crouched:crouch,indoor:zone(npc.p)==="Academic"||zone(npc.p)==="Classroom"||zone(npc.p)==="Library",
        multiplier:canSense?exposure(run,near,sprinting):0,sound:canSense?sound:null,cool:effectOn(run,"cool"),rangeBonus:i===1?3:0
      });
      if (!canSense) Object.assign(m,freshMemory());
      const route=(lunch?lunchRoutes:routes)[i];
      if (npc.routeIndex>=route.length || distance(npc.p,route[npc.routeIndex])<.7) npc.routeIndex=(npc.routeIndex+1)%route.length;
      const goal=route[npc.routeIndex];
      if (m.state==="CONFRONT") caught=npc.name;
      if (m.target && (m.state==="VERIFY"||m.state==="APPROACH"||m.state==="SEARCH")) {
        const elapsed=time-m.lastStimulus;
        const search=m.state==="SEARCH" && distance(npc.p,m.target)<1.4;
        if (search) {
          npc.heading+=dt*(elapsed<4 ? .95 : -.85);
          npc.speed=0;
        } else walk(npc,m.target,dt,time,m.state==="APPROACH"?3.3:2.13);
      } else if (m.state==="NOTICE" && m.target) {
        npc.heading=Math.atan2(m.target.x-npc.p.x,m.target.z-npc.p.z);
        npc.speed=0;
      } else walk(npc,goal,dt,time,1.65+(i===1?-.25:i===3?.42:0)+run.heat/145);
      npc.rig.pose(dt,npc.p,npc.heading,npc.speed,false,visible && m.suspicion>22 ? .55 : 0,distance(npc.p,run.player)<22);
      danger=Math.max(danger,m.suspicion);
    }
    return {caught,danger,crowd:near};
  }
  for(const n of [...crowd,...guards]) n.rig.pose(1,n.p,n.heading,0,false,0,distance(n.p,point(0,-14))<11);
  return {crowd,guards,tick,dispose:()=>[...crowd,...guards].forEach(n=>n.rig.dispose())};
}
