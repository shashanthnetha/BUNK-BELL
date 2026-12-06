import type { AnimationGroup } from "@babylonjs/core/Animations/animationGroup.js";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial.js";
import type { AssetContainer } from "@babylonjs/core/assetContainer.js";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader.js";
import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder.js";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import type { Scene } from "@babylonjs/core/scene.js";
import { angleDifference, mix } from "./controller.ts";
import { floor, type Point } from "./site.ts";

const skins=["#aa775b","#875638","#ac7754","#76503d","#9b6747","#b18a6a"];
const shirts=["#537776","#9b5341","#656b8a","#cec39c","#556b54","#865469","#62788d","#b2a381"];
const bags=["#504055","#3a4f57","#64543e","#644c4a","#4b5845"];
const pants=["#383f48","#535451","#3a4650","#625750"];
const dcShirts=["#5a6470","#715747","#465562","#686b5d"];
type StudentAssets={models:AssetContainer[]; hero:AssetContainer|null; shadow:StandardMaterial};
const assets=new WeakMap<Scene,StudentAssets>();
export async function prepareStudents(scene:Scene) {
  const [models,hero]=await Promise.all([
    Promise.all(["short","tied"].map(name=>LoadAssetContainerAsync(`${import.meta.env.BASE_URL}assets/student-${name}.glb`,scene))),
    LoadAssetContainerAsync(`${import.meta.env.BASE_URL}assets/production/student-hero.glb`,scene)
      .catch(error=>{console.warn("Production student unavailable; using the original rig.",error);return null;})
  ]);
  // Full textured glTF + two cascades + four direct lights exceeds the
  // 16 fragment inputs on some WebGPU devices. The hero uses sun + sky;
  // area point fills stay on the legacy environment/props.
  for(const m of hero?.materials??[])if(m instanceof PBRMaterial){
    m.maxSimultaneousLights=2;
    m.forceIrradianceInFragment=true;
    m.backFaceCulling=true;
    m.twoSidedLighting=false;
    if(m.albedoTexture)m.albedoTexture.anisotropicFilteringLevel=8;
    if(m.bumpTexture)m.bumpTexture.anisotropicFilteringLevel=4;
  }
  const diffuse=new DynamicTexture("student contact falloff",{width:64,height:64},scene,true);
  const context=diffuse.getContext() as unknown as CanvasRenderingContext2D;
  const fade=context.createRadialGradient(32,32,0,32,32,31);
  fade.addColorStop(0,"rgba(38,33,28,0.41)");
  fade.addColorStop(.4,"rgba(38,33,28,0.24)");
  fade.addColorStop(1,"rgba(38,33,28,0)");
  context.fillStyle=fade;context.fillRect(0,0,64,64);diffuse.update();diffuse.hasAlpha=true;
  const shadow=new StandardMaterial("soft student contact",scene);
  shadow.diffuseTexture=diffuse;
  shadow.useAlphaFromDiffuseTexture=true;
  shadow.disableLighting=true;
  shadow.emissiveColor=Color3.White();
  shadow.backFaceCulling=false;
  assets.set(scene,{models,hero,shadow});
}

export function person(scene:Scene,name:string,variant:number,dc=false,player=false) {
  const data=assets.get(scene);
  if(!data)throw new Error("Student assets must be prepared first.");
  const root=new TransformNode(name,scene);
  const hero=player&&variant===8?data.hero:null;
  const palette=variant%8;
  const model=hero??data.models[!dc&&palette%4>=2?1:0];
  const modelNodes=model.instantiateModelsToScene(source=>name+"::"+source,false,{doNotInstantiate:true});
  const visual=new TransformNode(name+" pose",scene);
  visual.parent=root;
  visual.scaling.setAll(dc?1.045:1);
  for(const node of modelNodes.rootNodes) node.parent=visual;
  const wardrobe=[
    skins[palette%skins.length],palette%7===2?"#302720":"#27201c",
    dc?dcShirts[variant%4]:shirts[variant%8],dc?"#363c49":pants[variant%4],
    dc?"#414650":bags[variant%bags.length],dc?"#343330":"#716b5b","#beaf95","#231a17"
  ].map(hex=>Color3.FromHexString(hex).toLinearSpace());
  for(const mesh of visual.getChildMeshes()){
    mesh.isPickable=false;
    mesh.receiveShadows=true;
    if(hero||!(mesh instanceof Mesh))continue;
    const uv=mesh.getVerticesData(VertexBuffer.UVKind);
    if(!uv?.length)continue;
    const colors=new Float32Array(uv.length*2);
    for(let i=0;i<uv.length/2;i++){
      const color=wardrobe[Math.round(uv[i*2]*16)];
      colors.set([color.r,color.g,color.b,1],i*4);
    }
    mesh.makeGeometryUnique();
    mesh.setVerticesData(VertexBuffer.ColorKind,colors);
  }
  const shadow=CreateGround("contact shadow",{width:hero?.94:1.26,height:hero?.65:.88},scene);
  shadow.parent=root;shadow.position.y=.016;shadow.material=data.shadow;shadow.isPickable=false;
  const clips=new Map(modelNodes.animationGroups.map(clip=>[clip.name.slice(name.length+2),{clip,weight:0}]));
  let initial=true;
  let height=0;
  let interaction=0;
  let activeClip="idle";
  let gaitSpeed=0;
  function play(next:AnimationGroup,loop:boolean) {
    if(!next.isStarted)next.start(loop,1,next.from,next.to);
  }
  function pose(dt:number,p:Point,heading:number,speed:number,crouch=false,gesture=0,showDetail=true) {
    const ground=floor(p);
    if(initial||Math.abs(height-ground)>.26)height=ground;
    else height=mix(height,ground,21,dt);
    root.position.set(p.x,height,p.z);
    const angle=angleDifference(root.rotation.y,heading);
    root.rotation.y=initial?heading:root.rotation.y+angle*(1-Math.exp(-(speed>.35?15:10)*dt));
    if(interaction>0)interaction-=dt;
    // Filter the animation signal, not the collision speed, so grazing a wall
    // or taking a stair doesn't restart locomotion clips on alternating frames.
    gaitSpeed=initial?speed:mix(gaitSpeed,speed,speed<gaitSpeed?23:16,dt);
    const fast=activeClip==="sprint"?4.49:4.72;
    const jog=activeClip==="jog"||activeClip==="sprint"?2.52:2.78;
    const idle=activeClip==="idle"?.27:.18;
    let next=gaitSpeed<idle?"idle":gaitSpeed<jog?"walk":gaitSpeed<fast?"jog":"sprint";
    if(crouch)next=gaitSpeed<.22?"crouch-idle":"crouch";
    else if(interaction>0&&speed<.85)next="interact";
    else if(speed<.89&&Math.abs(angle)>.65)next="turn";
    else if(gesture>.05&&speed<.3)next="chat";
    if(!showDetail && next==="chat")next="idle";
    activeClip=next;
    const cadence=hero
      ? next==="walk"?Math.max(.4,gaitSpeed/1.58):next==="jog"?gaitSpeed/3.2:next==="sprint"?gaitSpeed/5.2:next==="crouch"?Math.max(.4,gaitSpeed/1.32):1
      : next==="walk"?Math.max(.48,gaitSpeed/2.35):next==="jog"?gaitSpeed/3.85:next==="sprint"?gaitSpeed/5.54:next==="crouch"?Math.max(.48,gaitSpeed/1.58):1;
    for(const [id,state] of clips){
      const desired=id===next?1:0;
      state.weight=initial?desired:mix(state.weight,desired,13.5,dt);
      if(state.weight>=.014){
        play(state.clip,id!=="interact");
        if(id===next)state.clip.speedRatio=cadence;
        state.clip.setWeightForAllAnimatables(state.weight);
      } else if(state.clip.isStarted)state.clip.stop();
    }
    initial=false;
  }
  return {root,pose,hero:!!hero,get motion(){return clips.get(activeClip)?.clip.isStarted?activeClip:"bind";},interact:()=>{interaction=.77;},dispose:()=>{modelNodes.dispose();root.dispose();}};
}
