import type { AnimationGroup } from "@babylonjs/core/Animations/animationGroup.js";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial.js";
import type { AssetContainer } from "@babylonjs/core/assetContainer.js";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader.js";
import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder.js';
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder.js";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import type { Scene } from "@babylonjs/core/scene.js";
import { angleDifference, mix } from "./controller.ts";
import { floor, type Point } from "./site.ts";
import { fabricTiles, rosterModels, wardrobeAccent, type StudentProfile } from './data/roster.ts';
import { crowdMotion, type CrowdGesture } from './crowd-motion.ts';
import { gaitRate } from './gait.ts';
import type { JumpPhase } from './jump.ts';
import { footContact } from './foot-contact.ts';

// Normalized left-ankle lead from the shipped hero clip audit. The
// collision controller still owns displacement; this aligns only poses.
const heroPhase:Readonly<Partial<Record<string,number>>>={walk:0,jog:0,sprint:.85,crouch:.133};
const gaitReference=import.meta.env.DEV&&new URLSearchParams(location.search).has('gaitReference');
const skins=["#aa775b","#875638","#ac7754","#76503d","#9b6747","#b18a6a"];
const shirts=["#537776","#9b5341","#656b8a","#cec39c","#556b54","#865469","#62788d","#b2a381"];
const bags=["#504055","#3a4f57","#64543e","#644c4a","#4b5845"];
const pants=["#383f48","#535451","#3a4650","#625750"];
const dcShirts=["#5a6470","#715747","#465562","#686b5d"];
type StudentAssets={models:AssetContainer[]; hero:AssetContainer|null; roster:(AssetContainer|null)[]; shadow:StandardMaterial};
const assets=new WeakMap<Scene,StudentAssets>();
const clothProps=new WeakMap<Scene,Map<string,StandardMaterial>>();
function propMaterial(scene:Scene,hex:string){
  const materials=clothProps.get(scene)??new Map<string,StandardMaterial>();clothProps.set(scene,materials);
  const found=materials.get(hex);if(found)return found;
  const m=new StandardMaterial(`roster fabric ${hex}`,scene);m.diffuseColor=Color3.FromHexString(hex);m.specularColor.set(.04,.04,.04);materials.set(hex,m);return m;
}
export async function prepareStudents(scene:Scene) {
  const [models,hero,roster]=await Promise.all([
    Promise.all(["short","tied"].map(name=>LoadAssetContainerAsync(`${import.meta.env.BASE_URL}assets/student-${name}.glb`,scene))),
    LoadAssetContainerAsync(`${import.meta.env.BASE_URL}assets/production/student-hero.glb`,scene)
      .catch(error=>{console.warn("Production student unavailable; using the original rig.",error);return null;}),
    Promise.all(rosterModels.map(model=>LoadAssetContainerAsync(`${import.meta.env.BASE_URL}assets/roster/${model}.glb`,scene)
      .catch(error=>{console.warn(`Roster ${model} unavailable; using the original rig.`,error);return null;})))
  ]);
  // Full textured glTF + two cascades + four direct lights exceeds the
  // 16 fragment inputs on some WebGPU devices. The hero uses sun + sky;
  // area point fills stay on the legacy environment/props.
  for(const m of [hero,...roster].flatMap(model=>model?.materials??[]))if(m instanceof PBRMaterial){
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
  assets.set(scene,{models,hero,roster,shadow});
}

export function person(scene:Scene,name:string,variant:number,dc=false,player=false,profile?:StudentProfile) {
  const data=assets.get(scene);
  if(!data)throw new Error("Student assets must be prepared first.");
  const root=new TransformNode(name,scene);
  const hero=player&&variant===8?data.hero:null;
  const palette=variant%8;
  const npc=profile?data.roster[profile.bodyVariant]:null;
  const model=hero??npc??data.models[!dc&&palette%4>=2?1:0];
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
    if(npc&&profile?.outfitSet===0)continue;
    const colors=new Float32Array(uv.length*2);
    const accent=Color3.FromHexString(wardrobeAccent[profile?.outfitSet??0]);
    for(let i=0;i<uv.length/2;i++){
      const color=npc&&profile?(Math.floor(uv[i*2]*4)+4*Math.floor(uv[i*2+1]*4)===fabricTiles[profile.bodyVariant]?accent:Color3.White()):wardrobe[Math.round(uv[i*2]*16)];
      colors.set([color.r,color.g,color.b,1],i*4);
    }
    mesh.makeGeometryUnique();
    mesh.setVerticesData(VertexBuffer.ColorKind,colors);
  }
  const shadow=CreateGround("contact shadow",{width:hero?.94:1.26,height:hero?.65:.88},scene);
  shadow.parent=root;shadow.position.y=.016;shadow.material=data.shadow;shadow.isPickable=false;
  const clips=new Map(modelNodes.animationGroups.map(clip=>[clip.name.slice(name.length+2).toLowerCase(),{clip,weight:0}]));
  let accessory:Mesh|undefined;
  if(npc&&profile?.accessory){
    const kind=profile.accessory;
    const chest=clips.get('idle')?.clip.targetedAnimations.find(({target})=>target instanceof TransformNode&&target.name===`${name}::Chest`)?.target as TransformNode|undefined;
    if(chest){
      accessory=kind==='roll'?CreateCylinder('Fictional club kit roll',{height:.32,diameter:.10,tessellation:8},scene):CreateBox(`Fictional roster ${kind}`,kind==='badge'?{width:.098,height:.064,depth:.027}:kind==='tote'?{width:.22,height:.29,depth:.106}:{width:.205,height:.17,depth:.082},scene);
      accessory.material=propMaterial(scene,kind==='badge'?['#c9a46d','#a6c8bf','#dca688','#b4bf87'][profile.bodyVariant%4]:kind==='roll'?'#52877f':kind==='tote'?'#c6a382':'#526577');
      accessory.isPickable=false;
      accessory.parent=visual;
      accessory.position.set(kind==='badge'?.13:kind==='tote'?-.225:.24,kind==='badge'?1.32:kind==='roll'?1.11:.99,kind==='badge'?.118:kind==='satchel'?.10:-.085);
      accessory.rotation.z=kind==='roll'?.26:kind==='tote'?-.13:.04;
      accessory.setParent(chest);accessory.setEnabled(false);
    }
  }
  const derived:AnimationGroup[]=[];
  const feet=['LeftFoot','RightFoot'].map(joint=>clips.get('walk')?.clip.targetedAnimations.find(({target})=>target.name===`${name}::${joint}`&&target instanceof TransformNode)?.target as TransformNode|undefined);
  const contact=hero&&!gaitReference&&feet[0]&&feet[1]?footContact(scene,root,visual,[feet[0],feet[1]]):null;
  let midClock=0,mid=false,wasFar=false;
  function gestureClip(mode:CrowdGesture,moving:boolean){
    const id=mode==='carry'&&moving?'carry-walk':mode;
    if(clips.has(id))return id;
    const source=clips.get(moving?'walk':'idle');
    if(!source)return 'idle';
    const clip=crowdMotion(source.clip,`${name}::${id}`,mode,scene);
    derived.push(clip);clips.set(id,{clip,weight:0});return id;
  }
  let initial=true;
  let height=0;
  let interaction=0;
  let activeClip="idle";
  let gaitSpeed=0;
  function play(next:AnimationGroup,loop:boolean) {
    if(!next.isStarted)next.start(loop,1,next.from,next.to);
  }
  function pose(dt:number,p:Point,heading:number,speed:number,crouch=false,gesture=0,showDetail=true,lod:'near'|'mid'|'far'='near',activity?:CrowdGesture,air?:{feet:number;phase:JumpPhase;vy:number}) {
    const ground=floor(p);
    if(initial||Math.abs(height-ground)>.26)height=ground;
    else height=mix(height,ground,!gaitReference&&player&&ground>height?32:21,dt);
    const flying=air?.phase==='JUMP_START'||air?.phase==='AIRBORNE';
    const footY=flying&&air?air.feet:height;
    root.position.set(p.x,footY,p.z);
    if(player){
      shadow.position.y=ground-footY+.016;
      // Use the authored tucked stance and directional lean as a shared pose
      // fallback on all existing outfits, not a looping run in the air.
      const lean=flying&&air?(air.vy>0?-.16:.14):air?.phase==='LANDING'?.19:0;
      visual.rotation.x=mix(visual.rotation.x,lean,22,dt);
    }
    const angle=angleDifference(root.rotation.y,heading);
    const turnRate=player?(speed>1?19:14):speed>.35?15:10;
    root.rotation.y=initial?heading:root.rotation.y+angle*(1-Math.exp(-turnRate*dt));
    if(interaction>0)interaction-=dt;
    // Filter the animation signal, not the collision speed, so grazing a wall
    // or taking a stair doesn't restart locomotion clips on alternating frames.
    gaitSpeed=initial?speed:mix(gaitSpeed,speed,speed<gaitSpeed?(player?30:23):16,dt);
    const fast=activeClip==="sprint"?4.49:4.72;
    const jog=activeClip==="jog"||activeClip==="sprint"?2.52:2.78;
    const idle=activeClip==="idle"?.27:player?.23:.18;
    let next=gaitSpeed<idle?"idle":gaitSpeed<jog?"walk":gaitSpeed<fast?"jog":"sprint";
    if(crouch)next=gaitSpeed<.22?"crouch-idle":"crouch";
    else if(interaction>0&&speed<.85)next="interact";
    else if(speed<.89&&Math.abs(angle)>.65)next="turn";
    else if(gesture>.05&&speed<.3)next="chat";
    if(air&&air.phase!=='GROUNDED')next=clips.has('crouch-idle')?'crouch-idle':'idle';
    if(!showDetail && next==="chat")next="idle";
    if(npc){
      const far=lod==='far';
      accessory?.setEnabled(lod==='near');
      if(far!==wasFar){visual.setEnabled(!far);shadow.setEnabled(!far);wasFar=far;}
      if(far){for(const state of clips.values())if(state.clip.isStarted)state.clip.stop();initial=false;return;}
      if(!clips.has(next))next=gaitSpeed<.24?'idle':gaitSpeed<2.65?'walk':'run';
      if(lod==='near'&&showDetail&&activity&&(next==='idle'||activity==='carry'))next=gestureClip(activity,next!=='idle');
    }
    const outgoing=clips.get(activeClip)?.clip;
    const incoming=clips.get(next)?.clip;
    const fromPhase=heroPhase[activeClip],toPhase=heroPhase[next];
    if(hero&&!gaitReference&&next!==activeClip&&outgoing&&incoming&&fromPhase!==undefined&&toPhase!==undefined){
      const frame=outgoing.animatables[0]?.masterFrame;
      if(frame!==undefined&&outgoing.to>outgoing.from&&incoming.to>incoming.from){
        const phase=((frame-outgoing.from)/(outgoing.to-outgoing.from)-fromPhase+toPhase+1)%1;
        play(incoming,true);
        incoming.goToFrame(incoming.from+phase*(incoming.to-incoming.from));
      }
    }
    activeClip=next;
    const nearRate=gaitRate(next,gaitSpeed,!!hero,npc?profile?.bodyVariant:undefined,gaitReference);
    const lowRate=!!npc&&lod==='mid';
    midClock+=dt;
    for(const [id,state] of clips){
      const desired=id===next?1:0;
      state.weight=initial?desired:mix(state.weight,desired,13.5,dt);
      if(state.weight>=.014){
        play(state.clip,id!=="interact");
        const rate=id===next?nearRate:gaitRate(id,gaitSpeed,!!hero,npc?profile?.bodyVariant:undefined,gaitReference);
        state.clip.speedRatio=rate;
        if(lowRate){
          if(state.clip.isPlaying)state.clip.pause();
          const a=state.clip.animatables[0];
          if(a&&midClock>=.1){
            const span=state.clip.to-state.clip.from;
            if(span>0)state.clip.goToFrame(state.clip.from+(a.masterFrame-state.clip.from+midClock*(state.clip.targetedAnimations[0]?.animation.framePerSecond??30)*rate)%span);
          }
        } else if(mid&&state.clip.isStarted&&!state.clip.isPlaying)state.clip.play(true);
        state.clip.setWeightForAllAnimatables(state.weight);
      } else if(state.clip.isStarted)state.clip.stop();
    }
    if(midClock>=.1||!lowRate)midClock=0;
    contact?.tick(dt,next,clips.get(next)?.weight??0,speed);
    mid=lowRate;
    initial=false;
  }
  return {root,pose,hero:!!hero,roster:!!npc,get motion(){return clips.get(activeClip)?.clip.isStarted?activeClip:"bind";},get contactStats(){return contact?.stats;},interact:()=>{interaction=.77;},dispose:()=>{contact?.dispose();for(const clip of derived)clip.dispose();modelNodes.dispose();root.dispose();}};
}
