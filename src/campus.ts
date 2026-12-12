import { Color3, Color4 } from "@babylonjs/core/Maths/math.color.js";
import { Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight.js";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight.js";
import { ImageProcessingConfiguration } from "@babylonjs/core/Materials/imageProcessingConfiguration.js";
import { CascadedShadowGenerator } from "@babylonjs/core/Lights/Shadows/cascadedShadowGenerator.js";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer.js";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData.js";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator.js";
import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent.js";
import { Texture } from "@babylonjs/core/Materials/Textures/texture.js";
import { PointLight } from "@babylonjs/core/Lights/pointLight.js";
import { CubeTexture } from "@babylonjs/core/Materials/Textures/cubeTexture.js";
import "@babylonjs/core/Materials/Textures/Loaders/envTextureLoader.js";
import { cloudBanks, cloudSeed, cloudTint, cloudX } from './atmosphere.ts';
import type { Daylight } from './daylight.ts';
import { leafMass, turfFinish } from './campus-finish.ts';
import { libraryStage, productionURL } from "./production-stage.ts";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture.js";
import type { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder.js";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder.js";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder.js";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder.js";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder.js";
import { CreateTorus } from "@babylonjs/core/Meshes/Builders/torusBuilder.js";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader.js";
import { Scene } from "@babylonjs/core/scene.js";
import { PBRMetallicRoughnessMaterial } from "@babylonjs/core/Materials/PBR/pbrMetallicRoughnessMaterial.js";
import { approachBeds, commons, rearPlan } from "./data/plan.ts";
import { block1Walls, eastGardenFence, edgeFixtures, footprints, hoopBases } from './data/world.ts';
import { academicBack, courtWayfinders, rearEntrances, rearWalls, distraction, floor, pulses, quests, shop, solids, stairs, type Point } from "./site.ts";
import { randomFrom } from "./rules.ts";
import "@babylonjs/loaders/glTF/glTFFileLoader.js";
import "@babylonjs/loaders/glTF/2.0/glTFLoader.js";
const col = Color3.FromHexString;

export async function makeCampus(scene: Scene, tier:'desktop'|'mobile'|'software'='desktop') {
  // Load prefiltered RGBD mips and baked irradiance. No float HDR filtering
  // pass at runtime (the old WebGPU conversion produced black PBR surfaces).
  const daylight=CubeTexture.CreateFromPrefilteredData(productionURL("campus-daylight.env"),scene);
  daylight.rotationY=.36;
  scene.environmentTexture=daylight;
  scene.environmentIntensity=tier==='desktop'?.6:.48;
  scene.clearColor=new Color4(0.55,0.72,0.86,1);
  scene.imageProcessingConfiguration.toneMappingEnabled=true;
  scene.imageProcessingConfiguration.toneMappingType=ImageProcessingConfiguration.TONEMAPPING_ACES;
  scene.imageProcessingConfiguration.exposure=1.0;
  scene.imageProcessingConfiguration.contrast=1.035;
  scene.fogMode=Scene.FOGMODE_LINEAR;
  scene.fogStart=56;
  scene.fogEnd=150;
  scene.fogColor=col("#c2d1d8");
  const ambient=new HemisphericLight("sky bounce",new Vector3(-0.25,1,0.3),scene);
  ambient.diffuse=col("#e5f2ff");
  ambient.groundColor=col("#a48e72");
  ambient.intensity=.67;
  const sun=new DirectionalLight("midmorning sun",new Vector3(0.58,-1,0.41),scene);
  sun.position.set(-24,38,-22);
  sun.intensity=2.55;
  sun.diffuse=col("#ffeccb");
  sun.autoCalcShadowZBounds=true;
  const engine=scene.getEngine();
  // Textured, shadowed PBR needs extra inter-stage slots. Stay on WebGPU
  // with one map on baseline-limit adapters rather than risking a blank frame.
  const cascades=CascadedShadowGenerator.IsSupported&&(!engine.isWebGPU||engine.getCaps().maxVaryingVectors>=18);
  // The desktop tier gets sharper, longer shadows: a 2048 map with three
  // cascades and high-quality PCF is what makes the buildings read as solid
  // instead of pasted on the sky. Phones keep the cheap map.
  const highTier=tier==='desktop';
  const shadowSize=highTier?2048:1024;
  const shadows=cascades?new CascadedShadowGenerator(shadowSize,sun):new ShadowGenerator(shadowSize,sun);
  if(shadows instanceof CascadedShadowGenerator){
    shadows.numCascades=highTier?3:2;
    shadows.shadowMaxZ=highTier?64:54;
    shadows.lambda=highTier?.55:.65;
    shadows.stabilizeCascades=true;
    shadows.autoCalcDepthBounds=highTier;
  }
  shadows.usePercentageCloserFiltering=true;
  shadows.filteringQuality=highTier?ShadowGenerator.QUALITY_HIGH:ShadowGenerator.QUALITY_LOW;
  shadows.bias=highTier?0.0018:0.0026;
  shadows.normalBias=highTier?0.018:0.024;
  shadows.darkness=highTier?0.2:0.13;
  const showcaseTask=libraryStage(scene,shadows);

  type Surface = StandardMaterial | PBRMetallicRoughnessMaterial | PBRMaterial;
  const materials = new Map<string,PBRMetallicRoughnessMaterial>();
  const groups = new Map<string,Mesh[]>();
  const random=randomFrom(403);
  function mat(color:string,specular=0.065) {
    const key=color+specular;
    if (!materials.has(key)) {
      const m=new PBRMetallicRoughnessMaterial(key,scene);
      const tint=col(color);
      m.baseColor=tint.toLinearSpace();
      m.emissiveColor=tint.toLinearSpace().scale(.08);
      m.roughness=specular>.35?.24:specular>.19?.47:.83;
      m.metallic=specular>.35?.21:specular>.19?.32:.025;
      materials.set(key,m);
    }
    return materials.get(key)!;
  }
  function add(mesh:Mesh,material:Surface,layer="main",batch=true) {
    mesh.material=material;
    mesh.isPickable=false;
    mesh.receiveShadows=true;
    if (batch) {
      const key=layer+material.name;
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key)!.push(mesh);
    }
    return mesh;
  }
  const cream=mat("#e5d9ba"), trim=mat("#eee6cf"), yellow=mat("#cea755"), concrete=mat("#b3a69a");
  const interior=mat("#a5a395"), recess=mat("#3e4b4b"), metal=mat("#68777b"), red=mat("#8c3b2d"), earth=mat("#ab774a");
  const glass=[mat("#217ba7",0.46),mat("#2681ad",0.45),mat("#237ca7",0.42),mat("#4087a7",0.46)];
  const green=["#566c39","#677c41","#476036","#778b4c","#556941","#394e30"].map(c=>mat(c));
  const stoneNormal=new Texture(`${import.meta.env.BASE_URL}assets/materials/concrete-normal.webp`,scene);
  stoneNormal.gammaSpace=false;stoneNormal.level=.23;stoneNormal.anisotropicFilteringLevel=4;
  const stoneResponse=new Texture(`${import.meta.env.BASE_URL}assets/materials/concrete-arm.webp`,scene);
  stoneResponse.gammaSpace=false;
  const masonrySurfaces=new Set<Surface>([cream,trim,yellow,concrete]);
  for(const surface of [cream,trim,yellow,concrete]){
    surface.normalTexture=stoneNormal;
    surface.metallicRoughnessTexture=stoneResponse;
    surface.occlusionTexture=stoneResponse;
    surface.occlusionStrength=.31;
  }
  const leafGrain=new DynamicTexture("authored foliage grain",{width:256,height:256},scene,true);
  const leafCanvas=leafGrain.getContext() as unknown as CanvasRenderingContext2D;
  const leafRandom=randomFrom(7381);
  leafCanvas.fillStyle="#d5d9ca";
  leafCanvas.fillRect(0,0,256,256);
  for(let index=0;index<3400;index++){
    const u=leafRandom()*256,v=leafRandom()*256,shade=Math.floor(155+leafRandom()*85);
    leafCanvas.fillStyle=`rgba(${shade},${shade+1},${Math.max(0,shade-19)},.43)`;
    leafCanvas.beginPath();
    leafCanvas.ellipse(u,v,1.2+leafRandom()*3.3,.55+leafRandom()*1.33,leafRandom()*Math.PI,0,2*Math.PI);
    leafCanvas.fill();
  }
  leafGrain.update(false);
  for(const surface of green)surface.baseTexture=leafGrain;
  const horizonLeaves=mat("#ffffff");
  horizonLeaves.baseTexture=leafGrain;
  horizonLeaves.emissiveColor.set(.01,.014,.007);
  function crownBatch(mesh:Mesh,leaf:PBRMetallicRoughnessMaterial,layer:string){
    // A single material/sector, with vertex tint instead of six separate submissions.
    const c=leaf.baseColor,colors=new Float32Array(mesh.getTotalVertices()*4);
    for(let i=0;i<colors.length;i+=4){colors[i]=c.r;colors[i+1]=c.g;colors[i+2]=c.b;colors[i+3]=1;}
    mesh.setVerticesData(VertexBuffer.ColorKind,colors);
    return add(mesh,horizonLeaves,layer);
  }
  function block(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:Surface,layer="main",turn=0) {
    const mesh=CreateBox(name,{width:w,height:h,depth:d},scene);
    mesh.position.set(x,y,z);
    mesh.rotation.y=turn;
    if(masonrySurfaces.has(m)) {
      const pos=mesh.getVerticesData(VertexBuffer.PositionKind)!;
      const normal=mesh.getVerticesData(VertexBuffer.NormalKind)!;
      const uv=[];
      for(let i=0;i<pos.length;i+=3){
        const [nx,ny]=[Math.abs(normal[i]),Math.abs(normal[i+1])];
        const horizontal=nx>.5?pos[i+2]+z:pos[i]+x;
        const vertical=ny>.5?pos[i+2]+z:pos[i+1]+y;
        uv.push(horizontal/2.4,vertical/2.4);
      }
      mesh.setVerticesData(VertexBuffer.UVKind,uv);
    }
    return add(mesh,m,layer);
  }
  function cylinder(name:string,x:number,y:number,z:number,d1:number,d2:number,h:number,m:Surface,layer="main",sides=10) {
    const mesh=CreateCylinder(name,{diameterTop:d1,diameterBottom:d2,height:h,tessellation:sides},scene);
    mesh.position.set(x,y,z);
    return add(mesh,m,layer);
  }
  function oval(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:Surface,layer="main",segments=4) {
    const mesh=CreateSphere(name,{diameter:1,segments},scene);
    mesh.scaling.set(w,h,d);
    mesh.position.set(x,y,z);
    return layer.startsWith("horizon")&&m instanceof PBRMetallicRoughnessMaterial?crownBatch(mesh,m,layer):add(mesh,m,layer);
  }
  function texture(name:string,paving:boolean) {
    const tex=new DynamicTexture(name,{width:512,height:512},scene,true);
    const context=tex.getContext() as unknown as CanvasRenderingContext2D;
    context.fillStyle=paving?"#957f64":"#5d7142";
    context.fillRect(0,0,512,512);
    if (paving) {
      for(let row=0;row<16;row++) for(let c=-1;c<16;c++) {
        const shade=Math.floor(136+random()*14);
        context.fillStyle=`rgb(${shade+17},${shade+3},${shade-10})`;
        context.fillRect(c*32+(row%2)*16,row*32,30,30);
      }
    }
    if(paving)for(let i=0;i<720;i++){
      context.fillStyle=i%3===0?'#615a482c':'#c8b29135';
      const x=random()*512,y=random()*512;
      context.beginPath();context.ellipse(x,y,1.4+random()*4,.5+random()*1.5,random()*Math.PI,0,Math.PI*2);context.fill();
    }
    for(let i=0;i<2900;i++) {
      context.fillStyle=random()>.5?"#ffffff13":"#1a20101c";
      context.fillRect(random()*512,random()*512,1+random()*4,1+random()*3);
    }
    tex.update(false);
    return tex;
  }
  function ground(name:string,x:number,y:number,z:number,width:number,height:number,paving:boolean) {
    const mesh=CreateGround(name,{width,height},scene);
    mesh.position.set(x,y,z);
    const material=new PBRMetallicRoughnessMaterial(name,scene);
    material.roughness=.91; material.metallic=0;
    material.baseColor.set(.83,.84,.84);
    material.emissiveColor.set(.05,.044,.036);
    const surface=texture(name,paving);
    surface.wrapU=Texture.WRAP_ADDRESSMODE;
    surface.wrapV=Texture.WRAP_ADDRESSMODE;
    surface.anisotropicFilteringLevel=8;
    surface.uScale=width/(paving?8:11);
    surface.vScale=height/(paving?8:11);
    material.baseTexture=surface;
    if(paving) {
      const normal=new DynamicTexture(name+" surface normal",{width:128,height:128},scene,true);
      const ctx=normal.getContext() as unknown as CanvasRenderingContext2D;
      const pixels=ctx.createImageData(128,128);
      for(let z=0;z<128;z++)for(let x=0;x<128;x++){
        const index=(z*128+x)*4;
        const across=(x+(Math.floor(z/8)%2)*4)%8;
        pixels.data[index]=across===0?106:across===7?150:128+(random()-.5)*11;
        pixels.data[index+1]=z%8===0?105:z%8===7?151:128+(random()-.5)*11;
        pixels.data[index+2]=253;pixels.data[index+3]=255;
      }
      ctx.putImageData(pixels,0,0);normal.update(false);
      normal.wrapU=normal.wrapV=Texture.WRAP_ADDRESSMODE;
      normal.uScale=surface.uScale; normal.vScale=surface.vScale;
      normal.level=.29;
      material.normalTexture=normal;
    }
    add(mesh,material,"ground",false);
    mesh.receiveShadows=true;
    return mesh;
  }
  const placeGround=(name:string,p:{x:number;z:number;w:number;d:number},y:number,paved:boolean)=>ground(name,p.x,y,p.z,p.w,p.d,paved);
  const mown=turfFinish(scene);mown.uScale=7;mown.vScale=6;
  const campusTurf=ground('campus turf',22,-.045,14,238,197,false).material as PBRMetallicRoughnessMaterial;
  campusTurf.baseTexture=mown;
  placeGround("academic approach",footprints.approach,-.015,true);
  ground("canteen terrace",-23,-0.013,4,15,17,true);
  ground("court promenade",21,-0.012,12,17,6,true);
  placeGround("gallery cross path",footprints.crossPath,-.005,true);
  placeGround("outdoor promenade",footprints.outdoorSpine,-.009,true);
  placeGround("block-to-block connector",footprints.link,-.006,true);
  placeGround("basketball court",footprints.basketball,-.012,false).material=mat("#526f68");
  const mainBlock=footprints.block2;
  block("academic plinth",mainBlock.x,.32,mainBlock.z,mainBlock.w,.66,mainBlock.d,concrete);
  placeGround("gallery polished stone",mainBlock,.667,true);
  const stepDepth=stairs.d/stairs.count;
  for(let i=0;i<stairs.count;i++) {
    const h=stairs.height*(i+1)/stairs.count;
    const z=stairs.z-stairs.d/2+stepDepth*(i+0.5);
    block("entry stair",0,h/2,z,stairs.w,h,stepDepth+0.008,concrete);
    block("rounded nosing",0,h-0.017,z-stepDepth/2,stairs.w,0.035,0.05,trim);
  }
  for(const b of solids.slice(0,12)) {
    const base=b.z>22.2?0.66:0;
    block("gallery wall",b.x,(b.high+base)/2,b.z,b.w,b.high-base,b.d,interior);
    block("terracotta wall dado",b.x,base+.43,b.z,b.w+.017,.84,b.d+.017,red);
    block("narrow stone skirting",b.x,base+.06,b.z,b.w+.037,.12,b.d+.037,concrete);
  }
  for(const b of solids.slice(12,14)) block("entrance column",b.x,b.high/2,b.z,b.w,b.high,b.d,trim);

  for(let level=0;level<4;level++) {
    const base=0.66+level*3.48;
    if(level>0)block("continuous gallery slab",0,base+0.09,28.09,55.6,0.2,10.95,trim);
    for(const side of [-1,1]) block("eaves line",side*15.81,base+0.24,23.4,23.9,0.17,0.32,concrete);
    if (level>0) block("gallery back",0,base+1.72,27.85,55,3.48,0.45,interior);
    for(const side of [-1,1]) {
      for(let bay=0;bay<6;bay++) {
        const x=side*(5.52+bay*3.63);
        const cap=bay===0||bay===4;
        if (level>0) {
          block("cream spandrel",x,base+0.65,23.4,3.5,0.84,0.35,cap?yellow:cream);
          block("top of open gallery",x,base+3.28,23.4,3.55,0.37,0.42,cream);
          block("inner window shade",x,base+1.97,27.57,2.5,1.49,0.11,recess);
          block("window divider",x,base+1.97,27.48,0.10,1.51,0.11,metal);
          block('recessed gallery drip sill',x,base+1.19,27.42,2.7,.11,.29,trim);
          if((bay+level)%4===0)for(const offset of [-.82,-.41,.41,.82])block('ventilation bay fin',x+offset,base+1.98,27.40,.035,1.50,.13,metal);
          for(let r=0;r<2;r++) block("gallery railing",x,base+1.19+r*0.22,23.51,3.53,0.042,0.052,metal);
        } else {
          block("ground floor upper wall",x,3.60,23.86,3.62,1.18,.47,cream);
          block("ground floor window",x,2.12,23.72,2.75,1.74,0.35,recess);
          block("sill",x,1.25,23.54,3,0.12,0.22,trim);
          for(let r=-1;r<=1;r++) block("ground sash",x+r*.88,2.12,23.50,0.063,1.74,0.04,metal);
          block('transom cap',x,2.58,23.51,2.77,.042,.045,metal);
          block('deep window jamb return',x-side*1.41,2.12,23.56,.11,1.80,.22,trim);
        }
        block("pilaster",x+side*1.8,base+1.78,23.34,cap?0.58:0.35,3.55,0.62,trim);
      }
      block("mustard bookend",side*26.8,base+1.74,23.15,1.55,3.48,0.75,yellow);
    }
  }
  block("flat roof",0,14.63,28.25,56.4,0.37,10.6,trim);
  for(const side of [-1,1]) block("roof parapet",side*15.79,15.05,23.14,24.6,0.63,0.43,cream);
  for(const x of [-23,-12,10,21]) block("raised parapet",x,15.56,23.1,4.55,0.65,0.43,yellow);
  block("blue tower crown",0,15.85,23.06,7.22,1.57,0.82,yellow);
  block("tower coping",0,16.67,23,7.7,0.16,1.06,trim);
  for(const side of [-1,1]) {
    block("tower jamb",side*2.72,9.47,23.05,1.68,12.5,0.91,yellow);
    block("window surround",side*1.98,9.40,22.55,0.22,11.94,0.14,trim);
  }
  for(let row=0;row<12;row++) for(let pane=0;pane<4;pane++) {
    block("blue curtain wall pane", (pane-1.5)*0.95,3.77+row*.98,22.67,.934,.959,.20,glass[(row+Math.floor(pane/2))%3]);
  }
  for(const x of [-1.89,-.95,0,.95,1.89])block('anodised tower mullion',x,9.17,22.554,.037,11.83,.026,metal);
  for(const y of [4.24,7.17,10.13,13.06,15.11])block('curtain wall stack joint',0,y,22.546,3.81,.044,.028,metal);
  block("portico canopy",0,3.83,21.43,8.35,0.46,4.7,trim);
  block("portico fascia",0,4.08,19.05,8.52,0.28,0.53,concrete);
  block("portico placard",0,4.34,19.0,8.16,0.48,0.13,red);
  const signSize=2048,signTex=new DynamicTexture('Campus wayfinding atlas',{width:signSize,height:signSize},scene,true);
  const signInk=signTex.getContext() as unknown as CanvasRenderingContext2D;
  const signSurface=new StandardMaterial('Campus wayfinding print',scene);
  signSurface.diffuseTexture=signTex;signSurface.emissiveColor.set(.27,.26,.23);signSurface.specularColor=Color3.Black();
  signTex.wrapU=signTex.wrapV=Texture.CLAMP_ADDRESSMODE;
  let signCount=0;
  function sign(name:string,text:string,x:number,y:number,z:number,w:number,h:number,bg:string,ink:string,oneSide=false) {
    const mesh=CreatePlane(name,{width:w,height:h,sideOrientation:oneSide?Mesh.FRONTSIDE:Mesh.DOUBLESIDE},scene);
    mesh.position.set(x,y,z);
    const index=signCount++;
    if(index>=32)throw new Error('Campus wayfinding atlas exceeds 32 tiles.');
    const cx=index%4*512,cy=Math.floor(index/4)*256;
    signInk.fillStyle=bg;signInk.fillRect(cx,cy,512,256);
    const width=492,height=Math.max(32,Math.min(236,Math.round(width*h/w)));
    signInk.fillStyle=ink;signInk.textAlign='center';signInk.textBaseline='middle';
    signInk.font=`bold ${Math.min(height*.60,width/text.length*1.49)}px Arial`;
    signInk.fillText(text,cx+256,cy+128,width*.94);
    const uv=mesh.getVerticesData(VertexBuffer.UVKind)!;
    for(let i=0;i<uv.length;i+=2){uv[i]=(cx+256+(uv[i]-.5)*width)/signSize;uv[i+1]=1-(cy+128+(.5-uv[i+1])*height)/signSize;}
    mesh.setVerticesData(VertexBuffer.UVKind,uv);
    return add(mesh,signSurface,z>40?'sign-rear':z>22?'sign-academic':'sign-forecourt');
  }
  sign("campus roof lettering","CMR COLLEGE OF ENGINEERING & TECHNOLOGY",-15.05,15.22,23.12,16.3,.53,"#d7c9a3","#584034");
  sign("tower lettering","C . M . R . C . E . T",0,15.56,22.60,4.0,0.59,"#b58c35","#342e22");
  sign("main name","CMR COLLEGE OF ENGINEERING & TECHNOLOGY",0,4.34,18.908,8.04,0.36,"#87392d","#fff2cd");
  sign("library sign","READING ROOM",13.3,3.0,27.88,2.38,0.32,"#17424b","#f5e8b7");
  sign("classroom sign","SEMINAR  01",-8.2,2.94,27.88,2.2,0.31,"#324043","#fff0c2");
  sign("club board","CAMPUS FEST  /  NOTICEBOARD",13.4,2.25,24.04,3.1,0.69,"#3a4c64","#fff0c2");
  sign("events","TODAY  /  CLUB REHEARSAL",-4.9,2.73,23.88,2.3,.54,"#a24839","#fff0c2");
  for(const x of [-16.5,15.4]){
    block('corridor noticeboard backing',x,2.09,28.36,1.78,.73,.11,earth);
    for(let i=0;i<5;i++)block('unlettered student notice',x-.67+i*.335,2.08+(i%3)*.058,28.424,.205,.37-(i%2)*.08,.016,i===1?yellow:trim);
  }

  const wood=mat("#896343"), leaf=mat("#62743a");
  const bark=mat('#6a503a');
  bark.normalTexture=stoneNormal;
  const shrub=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,seed:number,shade:number,layer:string,detail=6)=>{
    const crown=leafMass(scene,name,seed,detail);
    crown.position.set(x,y,z);crown.scaling.set(w,h,d);
    return crownBatch(crown,green[shade%green.length],layer);
  };
  function hedge(x:number,z:number,w:number,d:number) {
    const base=cylinder("red-edged raised bed",x,0.09,z,1,1,0.19,red,"plant",30);
    base.scaling.set(w,1,d);
    const top=cylinder("mulch",x,0.205,z,1,1,0.085,earth,"plant",27);
    top.scaling.set(w*.97,1,d*.94);
    const evergreen=cylinder("hedge core",x,.49,z,1,1,.56,green[1],"plant",24);
    evergreen.scaling.set(w*.88,1,d*.72);
    const count=Math.round(w*6)+3;
    for(let i=0;i<count;i++) {
      const a=i/count*Math.PI*2;
      const crown=shrub('trimmed leaf clusters',x+Math.cos(a)*w*.42,.54+random()*.08,z+Math.sin(a)*d*.37,1.01+random()*.22,.66+random()*.15,.81,i*1.31,i%5,'plant',5);
      crown.rotation.y=Math.atan2(-d*Math.cos(a),-w*Math.sin(a));
    }
  }
  hedge(-7.5,4.9,7.8,3.4);
  hedge(7.5,4.9,7.8,3.4);
  hedge(0,12.5,9.3,5.0);
  for(const bed of approachBeds) hedge(bed.x,bed.z,bed.w,bed.d);
  function palmCanopy(x:number,z:number,size:number) {
    const positions:number[]=[],indices:number[]=[],uvs:number[]=[];
    const leafMaterial=green[2];
    leafMaterial.backFaceCulling=false;
    for(let frond=0;frond<9;frond++){
      const angle=frond*2*Math.PI/9+random()*.28;
      const dx=Math.sin(angle),dz=Math.cos(angle);
      const reach=size*(.37+random()*.16);
      for(let leaflet=0;leaflet<13;leaflet++){
        const t=(leaflet+1)/14;
        const r=reach*t;
        const y=size*(.91+.24*Math.sin(t*Math.PI)-.18*t*t);
        const tipY=y-size*(.035+Math.sin(Math.PI*t)*.044);
        const spread=size*(.052+Math.sin(t*Math.PI)*.083)*(1-t*.6);
        const u=x+dx*r,v=z+dz*r;
        for(const side of [-1,1]){
          const count=positions.length/3;
          positions.push(u,y,v,u+dx*reach*.075,y+.018,v+dz*reach*.075,
            u+dz*spread*side+dx*reach*.20,tipY,v-dx*spread*side+dz*reach*.20);
          indices.push(count,count+1,count+2);uvs.push(0,0,1,0,.5,1);
        }
      }
    }
    const normals:number[]=[];
    VertexData.ComputeNormals(positions,indices,normals);
    const data=new VertexData();data.positions=positions;data.indices=indices;data.normals=normals;data.uvs=uvs;
    const mesh=new Mesh("date palm blade clusters",scene);
    data.applyToMesh(mesh);
    add(mesh,leafMaterial,"plant");
  }
  function tree(x:number,z:number,s:number,palm=false) {
    const distant=Math.abs(x)>32||z< -31;
    const layer=distant?`horizon${Math.sign(x)}:${z<15?0:1}:`:z>34?'plant-rear':'plant-front';
    const variation=randomFrom(Math.abs(Math.round(x*317.1+z*227.3))+19);
    const form=Math.floor(variation()*3);
    const trunk=cylinder('tapered tree trunk',x,s*.42,z,s*.047,s*.118,s*.84,palm?wood:bark,layer,distant?6:10);
    trunk.rotation.z=(variation()-.5)*.12;
    if (palm) {
      for(let i=1;i<10;i++) cylinder("palm growth ring",x+i*s*.002,i*s*0.087,z,s*.11-i*.004,s*.11-i*.004,s*.013,concrete,"plant",9);
      palmCanopy(x,z,s);
    } else {
      for(let i=0;i<12;i++) {
        const a=i*2.4+x*.19, rr=random(), lift=random();
        const r=s*(form===1?.065+rr*.23:form===2?.20+rr*.24:.12+rr*.28);
        const cx=x+Math.cos(a)*r, cz=z+Math.sin(a)*r*(form===2?.68:1);
        const cy=s*(form===1?.64+lift*.42:form===2?.66+lift*.19:.66+lift*.29);
        if(i<(distant?3:5)){
          const branch=cylinder("shade fork",(cx+x)*.5,cy*.5+s*.25,(cz+z)*.5,s*.015,s*.055,Math.hypot(r,cy-s*.5),distant?wood:bark,layer,distant?5:7);
          branch.rotationQuaternion=Quaternion.Identity();
          Quaternion.FromUnitVectorsToRef(Vector3.Up(),new Vector3(cx-x,cy-s*.5,cz-z).normalize(),branch.rotationQuaternion);
        }
        const spread=.27+random()*.23;
        const height=s*(.21+random()*.13);
        if(distant){if(i<8)oval('distant canopy',cx,cy,cz,s*spread,height,s*spread,green[(i+2)%6],layer,2);}
        else {
          shrub('irregular shade crown',cx,cy,cz,s*spread*1.19,height*(form===1?1.28:1),s*spread,variation()*15,(i+2)%6,layer,5);
          if(i<9)shrub('outer leaf spray',cx+Math.cos(a)*s*.119,cy+s*(variation()-.35)*.145,cz+Math.sin(a)*s*.12,s*.23,s*.175,s*.25,variation()*16,(i+3)%6,layer,3);
        }
      }
    }
  }
  [[-11,-8,5],[11,-7,5.3],[-12,12,6.5],[11.4,11,6.0],[-19,19,6.2],[21,19,5.8]].forEach(([x,z,s])=>tree(x,z,s,true));
  [[-28,-13,7],[-20,-12,6.2],[25,-17,7.5],[29,16,7],[15,12,5.8],[-29,16,6.6],[-13,20,5.1],[25,22,6],[18,-10,5],[-13,-17,5],[-26,21,6]].forEach(([x,z,s])=>tree(x,z,s));
  for(let n=0;n<25;n++) {
    const side=n%2?1:-1;
    const x=side*(34+random()*22),z=-28+random()*82;
    const size=4+random()*6;
    if(side<0||z<8)tree(x,z,size);
  }
  for(let x=-29;x<=29;x+=2.4) {
    if(Math.abs(x)<5.35)continue;
    oval("border planting",x,.41,-23.7,2.8,.80,1.15,green[Math.abs(Math.floor(x))%6],"plant");
    block("boundary plinth",x,.34,-24.3,2.4,.65,.35,concrete,"plant");
  }

  block("canteen rear block",-25,1.6,11.4,12,3.2,.48,cream,"canteen");
  block("canteen side",-30.7,1.6,7.8,.49,3.2,7.2,cream,"canteen");
  block("canteen pitched awning",-25,4.13,7.45,12.25,.21,8.1,mat("#627878"),"canteen");
  block("canteen yellow fascia",-25,3.97,3.45,12.35,.48,.22,yellow,"canteen");
  for(const x of [-30.5,-19.2]) block("canteen post",x,1.98,3.5,.23,3.96,.23,recess,"canteen");
  block("counter front",-23.5,.5,9.8,7.3,1,.8,mat("#396e6b"),"canteen");
  block("counter top",-23.5,1.06,9.8,7.45,.15,1.05,trim,"canteen");
  sign("chai kiosk","COURTYARD CHAI   /   SNACKS",-25,3.97,3.31,9.1,.34,"#b58c35","#2d2923");
  sign("kiosk price board","CHAI   •   SAMOSA   •   LIME",-24,2.51,11.08,5.1,.56,"#26483f","#fff1b9");
  const steel=mat("#829395",.27);
  const counterDark=mat("#365653");
  const seating=mat("#363c3a");
  function stool(x:number,z:number,seat:Surface,layer:string) {
    cylinder("canteen stool seat",x,.43,z,.37,.35,.074,seat,layer,10);
    cylinder("steel stool pedestal",x,.207,z,.074,.099,.414,metal,layer,7);
    cylinder("stool floor plate",x,.025,z,.225,.235,.043,recess,layer,8);
  }
  for(const [x,z] of [[-24.5,3.3],[-20.9,.5]]) {
    block("laminated canteen table",x,.79,z,2.52,.12,1.0,seating,"canteen");
    block("brushed table rim",x,.755,z,2.56,.042,1.04,steel,"canteen");
    for(const dx of [-1,1]) for(const dz of [-.42,.42]) block("table leg",x+dx,.39,z+dz,.12,.78,.12,metal,"canteen");
    for(const dz of [-.83,.83]) {
      for(let i=-2;i<=2;i++)stool(x+i*.48,z+dz,seating,"canteen");
    }
  }
  const foodColors=[mat("#c2a571"),mat("#9d6b34"),mat("#916655")];
  for(let i=0;i<7;i++){
    const x=-26.7+i*.46;
    cylinder("steel chai tumbler",x,1.17,9.65,.126,.105,.17,steel,"canteen",10);
    cylinder("steel cup rim",x,1.26,9.65,.133,.133,.018,steel,"canteen",12);
  }
  for(let i=0;i<3;i++){
    const x=-24.1+i*.48;
    cylinder("café snack jar",x,1.27,10.07,.29,.32,.265,foodColors[i],"canteen",10);
    cylinder("enamel jar cap",x,1.42,10.07,.33,.33,.045,counterDark,"canteen",12);
  }
  for(let i=0;i<6;i++){
    const x=-28.9+i*.45;
    block("service backsplash",x,1.51,11.10,.42,.47,.08,i%2===0?steel:counterDark,"canteen");
  }
  sign("lunch tokens","REFILL & RETURN CUPS",-28.28,2.10,11.06,2.9,.38,"#6c5944","#fff1c9");
  sign("canteen hours","LUNCH  13:00 — 14:00",-20.04,2.13,11.06,2.6,.39,"#345656","#fff0c2");
  const fans:TransformNode[]=[];
  for(const [x,y,z] of [[-27.0,3.85,6.06],[-22.1,3.85,7.2],[-10.1,3.78,26],[3.9,3.78,26],[15.7,3.78,26]]){
    const pivot=new TransformNode("ceiling fan rotation",scene);
    pivot.position.set(x,y-.24,z);
    cylinder("fan stem",x,y-.12,z,.04,.052,.25,metal,"props");
    cylinder("fan housing",x,y-.27,z,.22,.21,.15,trim,"props");
    for(let i=0;i<3;i++){
      const blade=CreateBox("fan blade",{width:.61,height:.025,depth:.105},scene);
      blade.parent=pivot;
      const angle=i*Math.PI*2/3;
      blade.position.set(.38*Math.cos(angle),-.03,.38*Math.sin(angle));
      blade.rotation.y=-angle;
      add(blade,metal,"fan blade",false);
    }
    fans.push(pivot);
  }
  for(const [x,z] of [[-28.8,3.9],[-17.5,1.05],[-11.8,20.65],[15.0,17.8]]) {
    cylinder("waste sorting bin",x,.38,z,.38,.44,.75,counterDark,"props",10);
    cylinder("bin lid",x,.77,z,.47,.44,.06,steel,"props",10);
    block("bin label",x,.58,z-.195,.19,.125,.018,trim,"props");
  }
  for(const x of [-6.1,-13.9,7.1,15.7]){
    block("framed campus notice",x,2.27,23.64,.84,1.03,.12,recess);
    for(let row=0;row<3;row++)for(let item=0;item<2;item++){
      block("notice paper",x+(item-.5)*.31,1.95+row*.31,23.558,.246,.22,.011,[trim,cream,whiteNotice()][(row+item)%3]);
    }
  }
  function whiteNotice(){return mat("#a5bbc3");}
  const sandstone=mat("#ac9071");
  const masonry=mat("#a28566");
  for(const side of [-1,1]){
    const x=side*5.7;
    block("gate stone pier",x,1.39,-24.75,1.06,2.78,1.04,sandstone,"gate");
    block("gate pier coping",x,2.84,-24.75,1.25,.15,1.20,trim,"gate");
    block("gate side wall",side*8.4,.84,-24.76,4.7,1.68,.53,masonry,"gate");
    block("gate low coping",side*8.4,1.70,-24.76,4.76,.11,.62,sandstone,"gate");
    for(let i=0;i<8;i++){
      block("masonry joint",x,i*.32+.24,-24.75,1.065,.015,1.047,masonry,"gate");
    }
  }
  block("campus entry sign mount",-8.25,2.3,-24.63,4.55,1.13,.18,recess,"gate");
  const entryLabel=sign("campus entry sign","CMRCET  /  KANDLAKOYA",-8.25,2.29,-24.515,4.39,.90,"#354d57","#f0dfb0");
  entryLabel.rotation.y=Math.PI;
  ground("entry road",0,-.006,-29.55,10.58,17.9,true);
  tree(-10.7,-27,7.9);
  tree(8.3,-27,8.2);
  for(let i=0;i<12;i++)block("awning purlin",-30.6+i*1.0,4.03,7.5,.074,.18,8.06,recess,"canteen");
  for(const [x,z] of [[-30.4,3.65],[-19.3,3.65]]) {
    const brace=block("awning knee brace",x,3.53,z+.37,.075,.90,.085,metal,"canteen");
    brace.rotation.x=.71;
  }

  for(const x of [-12.68,12.68]) {
    block("red walkway kerb",x,.034,-1,.31,.12,39,red,"ground trim");
    block("path border",x*.943,.005,-1,.16,.025,39,cream,"ground trim");
  }
  for(const z of [-15,-10,-5,0,5,10,15]){
    for(const sign of [-1,1]) {
      const x=sign*(13.5+random()*.8);
      for(let i=0;i<3;i++) oval("path-side shrubs",x+i*.49,.22,z+.3*i,.67,.54,.78,green[(i+2)%5],"plant");
    }
  }
  for(const [x,z,heading] of [[-13,-8,0],[14,12,.04],[-15,16,.12]]){
    block("wayfinding post",x,1.04,z,.095,2.08,.095,metal,"props");
    block("wayfinding board backing",x,1.75,z,1.7,.63,.11,recess,"props",heading);
    sign("direction sign",x<0?"←  CANTEEN":"COURTS  →",x,1.75,z-.074,1.63,.53,"#31464a","#f1dfb1");
  }
  const white=mat("#e8d9b3");
  const court=footprints.basketball;
  for(const dx of [-1,1])block("court sideline",court.x+dx*(court.w/2-.55),.007,court.z,.07,.02,court.d-1,white,"sport");
  for(const dz of [-1,0,1])block("court line",court.x,.007,court.z+dz*(court.d/2-.5),court.w-1.1,.02,.07,white,"sport");
  for(const dx of [-1,1])for(const end of [-1,1])block("painted basketball lane",court.x+dx*1.75,.007,court.z+end*6.32,.055,.02,5,white,"sport");
  for(const [i,p] of hoopBases.entries()){
    const face=i===0?1:-1;
    block("basketball post",p.x,1.63,p.z,.18,3.26,.19,metal,"sport");
    block("basketball pad",p.x,.65,p.z,.40,1.3,.43,red,"sport");
    block("basketball backboard",p.x,3.2,p.z+face*.28,1.49,.88,.12,cream,"sport");
    for(let s=0;s<12;s++){
      const a=s*Math.PI/6;
      block("basketball rim",p.x+.23*Math.cos(a),2.99,p.z+face*.62+.23*Math.sin(a),.123,.024,.024,red,"sport",-a-Math.PI/2);
    }
  }
  for(const p of [...eastGardenFence,...edgeFixtures]){
    block("low site boundary",p.x,.21,p.z,p.w,.42,p.d,concrete,"world-edge");
    block("site boundary rail",p.x,1.16,p.z,p.w*.78,.08,p.d*.97,metal,"world-edge");
    for(let s=2;s<Math.max(p.w,p.d);s+=4.5){
      const horizontal=p.w>p.d;
      block("boundary upright",p.x+(horizontal?s-p.w/2:0),.72,p.z+(horizontal?0:s-p.d/2),.13,1.43,.13,metal,"world-edge");
    }
  }
  const field=footprints.ground;
  const grass=[mat('#d1e0bd'),mat('#dbe6bf')];
  for(const s of grass)s.baseTexture=mown;
  for(let i=0;i<8;i++)block("grounds mowing band",field.x,0,field.z+((i+.5)/8-.5)*field.d,field.w,.016,field.d/8,grass[i%2],"grounds");
  for(const f of [-1,1])block("field touchline",field.x+f*(field.w/2-1),.01,field.z,.075,.014,field.d-2,white,"grounds");
  for(const f of [-1,0,1])block("field chalk line",field.x,.01,field.z+f*(field.d/2-1),field.w-2,.014,.075,white,"grounds");
  for(let i=0;i<28;i++){
    const a=i*Math.PI/14;
    block("field centre circle",field.x+3.6*Math.cos(a),.01,field.z+3.6*Math.sin(a),.83,.012,.07,white,"grounds",-a-Math.PI/2);
  }
  for(const [x,z] of [[37,22],[37,32],[44.7,63],[47,68],[69,66],[74,51],[74,20],[44,11]])tree(x,z,4.9+random()*1.15);
  sign("grounds orientation","LARGE GROUND",41,1.95,18.02,4.7,.56,"#324a40","#f6e8bf");
  block("grounds orientation post",41,1,18.12,.14,2,.14,metal,"grounds");
  function desk(x:number,z:number) {
    const y=floor({x,z});
    block("desk top",x,y+.77,z,1.06,.08,.59,wood,"props");
    for(const dx of [-.43,.43]) for(const dz of [-.21,.21]) block("desk leg",x+dx,y+.37,z+dz,.055,.74,.055,metal,"props");
  }
  for(const x of [-11.4,-8.8,-6.3]) desk(x,32.9);
  for(const x of [8.8,12,16.5,19]){
    block("library shelf",x,1.54,33.20,2.4,1.76,.54,wood,"props");
    for(let y=1.0;y<2.4;y+=.38) for(let n=0;n<11;n++){
      block("library book",x+(n-5)*.18,y,32.89,.144,.24+random()*.08,.20,[red,glass[2],cream,leaf][(n+Math.floor(y*4))%4],"props");
    }
  }
  desk(5.75,30.1);
  for(const [x,z] of [[-13,-2],[13,-2],[-11,16],[12,18],[18,4],[-17,14]]) {
    block("bench seat",x,.49,z,2.34,.12,.48,wood,"props");
    block("bench back",x,.83,z+.22,2.34,.37,.09,wood,"props");
    for(const dx of [-.91,.91]) block("bench foot",x+dx,.22,z,.15,.44,.42,metal,"props");
  }
  for (const [x,z] of [[-14,-7],[13,14],[-18,4],[19,11],[-5,21]]) {
    cylinder("post base",x,.11,z,.42,.51,.22,concrete,"props");
    cylinder("path lamp",x,1.27,z,.074,.115,2.42,recess,"props");
    cylinder("lamp housing",x,2.51,z,.27,.36,.25,trim,"props");
    cylinder("lamp cap",x,2.66,z,.41,.35,.13,recess,"props");
  }
  // Build the additional campus depth around a court and two independently drawn public rooms.
  placeGround("rear promenade",footprints.rearWalk,.002,true);
  placeGround("garden walk",footprints.gardenWalk,.007,true);
  const lawnGreen=mat('#e9efd3');
  lawnGreen.baseTexture=mown;
  const lawnEdge=mat('#839461');
  for(const [i,p] of [footprints.southLawn,footprints.northLawn].entries()){
    block(i?'North Lawn turf':'South Lawn turf',p.x,-.004,p.z,p.w,.02,p.d,lawnGreen,"garden");
    const edgeRandom=randomFrom(995+i*89);
    for(let n=0;n<18;n++){
      const x=p.x+(edgeRandom()-.5)*(p.w-.6),z=p.z+(n%2?1:-1)*(p.d*.5-.20-edgeRandom()*.47);
      const sprig=block('small verge grass tuft',x,.043,z,.035,.075+edgeRandom()*.10,.16,lawnEdge,'garden',edgeRandom()*Math.PI);
      sprig.rotation.z=.25-edgeRandom()*.5;
    }
    for(const edge of [-1,1]){
      block("lawn flush kerb",p.x,.02,p.z+edge*p.d/2,p.w,.05,.15,sandstone,"garden");
      block("lawn flush kerb",p.x+edge*p.w/2,.02,p.z,.15,.05,p.d,sandstone,"garden");
    }
  }
  sign("south lawn name","SOUTH LAWN",-6,1.05,41.2,2.35,.43,"#375145","#f6e8bf");
  sign("north lawn name","NORTH LAWN",-20,1.09,54.45,2.35,.43,"#375145","#f6e8bf");
  const newBlock=footprints.block1;
  const {x:bx,z:bz,w:bw,d:bd}=newBlock;
  placeGround("Block 1 gallery floor",newBlock,.008,true);
  for(const wall of block1Walls)block("Block 1 ground wall",wall.x,wall.high*.5,wall.z,wall.w,wall.high,wall.d,cream,"block-one");
  block("Block 1 upper volume",bx,7.15,bz,bw,6.5,bd,cream,"block-one");
  for(const level of [4.05,7.27,10.51])block("Block 1 expressed slab",bx,level,bz,bw+.38,.28,bd+.43,trim,"block-one");
  for(const f of [-1,1])for(const y of [5.63,8.84])for(let i=0;i<6;i++){
    const x=bx+(i-2.5)*3.28,z=bz+f*(bd*.5+.03);
    block("Block 1 window frame",x,y,z,2.56,1.78,.17,recess,"block-one");
    block("Block 1 tinted windows",x,y,z+f*.1,2.33,1.5,.075,glass[(i+1)%glass.length],"block-one");
    block("Block 1 window sill",x,y-.87,z+f*.18,2.67,.1,.3,trim,"block-one");
  }
  for(const f of [-1,1])block("Block 1 entrance pier trim",bx+f*3.04,2,bz-bd*.5-.075,.23,4,.22,yellow,"block-one");
  block("Block 1 portico",bx,3.71,bz-bd*.5-.58,7.6,.27,1.55,concrete,"block-one");
  sign("Block 1 ID","BLOCK 1  /  ACADEMIC GALLERY",bx,3.27,bz-bd*.5-.69,5.15,.61,"#35534b","#f8edc8",true);
  // Fictional student-event fitout; align fixtures to the walls, keep the gallery opening clear.
  const eventOak=mat('#b77c4d'),eventGreen=mat('#35534b'),eventCloth=mat('#a34d37');
  sign('tech fest gallery board','TECH FEST  /  SETUP DESK',34.1,2.06,60.03,3.75,.56,'#35534b','#ffe9ba');
  block('event wall display backing',34.1,1.85,60.22,4.3,1.23,.12,eventOak,'block-one');
  block('event wall display ledge',34.1,1.24,60.34,4.2,.12,.39,eventGreen,'block-one');
  for(const x of [32.7,33.65,34.6,35.55]){
    block('folded event stock',x,1.38,60.35,.61,.13,.24,eventCloth,'block-one');
    block('event poster pin board',x,2.46,60.13,.67,.34,.09,trim,'block-one');
  }
  for(const side of [-1,1]){
    const x=bx+side*1.15;
    block('level entrance inlay',x,.019,59.68,.11,.021,4.05,eventGreen,'block-one');
    block('gallery roof light channels',x,3.82,66,.10,.05,10.9,trim,'block-one');
  }
  for(const side of [-1,1]){
    const x=bx+side*3.06;
    block('gallery reveal pilaster',x,1.91,59.91,.29,3.82,.58,trim,'block-one');
    block('gallery rail bedded into jamb',x,1.01,60.31,.13,.105,1.25,eventGreen,'block-one');
    for(const z of [59.9,60.85])block('gallery rail pin',x,.53,z,.085,1.06,.085,eventGreen,'block-one');
  }
  for(const z of [62.4,65.6,68.8,72])block('gallery opal diffuser',bx,3.76,z,1.34,.081,.21,trim,'block-one');
  for(const x of [19.2,22,24.8]){
    block('eatery canopy ventilation fascia',x,3.28,42.31,2.45,.195,.10,recess,'rear');
    for(const y of [3.23,3.285,3.34])block('eatery painted louvre',x,y,42.24,2.40,.035,.075,metal,'rear');
  }
  sign('lawn fork wayfinding','←  LIBRARY   |   BLOCK 1  ↑',24.9,1.59,57.95,2.96,.40,'#35534b','#ffe9ba');
  block('route index post',24.9,.69,58.05,.11,1.38,.11,eventGreen,'block-one');
  sign("Block 2 ID","BLOCK 2",-20,3.4,23.62,2.7,.53,"#35534b","#f8edc8");
  const libraryApproach=ground("library approach",8,.003,50,18,10,true);
  ground("garden cross lane",-7,.001,50,33,2.6,true);
  ground("garden promenade",-19,.003,48,2.7,21,true);
  const libraryFloor=ground("library floor",8,.006,59,16.8,8.8,true);
  ground("cafeteria terrazzo",22,.008,48,13.8,11.8,true);
  // Flush tactile/color transitions carry the route from the courtyard to the gallery and outdoor spine.
  for(const x of [21.25,23.0,27.3,30.8,34.05])for(const z of [55.42,57.32]){
    block('fired clay route tile',x,.025,z,1.15,.026,.10,eventCloth,'block-one');
  }
  for(const x of [19.03,34.17])block('link paving border',x,.017,56.42,.11,.026,3.25,eventGreen,'block-one');
  for(const x of [16.8,27.3]){
    block('canteen fascia trim',x,3.15,53.43,2.15,.11,.12,eventOak,'canteen');
    for(let i=0;i<5;i++)block('canteen wall batten',x+(i-2)*.28,1.76,53.48,.09,2.53,.12,eventOak,'canteen');
  }
  for(const x of rearEntrances){
    const ramp=block("rear entry ramp",x,.31,35.44,3.5,.11,3.38,concrete,"rear");
    ramp.rotation.x=.193;
    for(const side of [-1,1]){
      const edge=block("ramp curb",x+side*1.72,.39,35.46,.13,.16,3.39,trim,"rear");
      edge.rotation.x=.193;
      block("door jamb",x+side*1.53,2.25,33.59,.18,3.2,.49,trim,"rear");
    }
    block("transom",x,3.65,33.65,3.65,.27,.61,trim,"rear");
    block("rear canopy",x,3.82,34.8,4.1,.22,2.9,trim,"rear");
  }
  for (const b of [academicBack[0],academicBack[2]]) {
    block("rear corridor end",b.x,2.36,b.z,b.w,3.44,b.d,interior,"rear");
  }
  const {westGallery,rearWing,library,dining}=rearPlan;
  function academicWing(x:number,z:number,w:number,d:number,levels:number) {
    const height=levels*3.26;
    block("wing structure",x,height*.5,z,w-.46,height,d-.46,cream,"rear");
    for(let floorIndex=0;floorIndex<levels;floorIndex++){
      const base=floorIndex*3.26;
      block("continuous slab",x,base+.14,z,w+.12,.26,d+.12,trim,"rear");
      for(const [length,side] of [[w,0],[d,1]] as const){
        const bays=Math.max(1,Math.floor(length/2.7));
        for(const sign of [-1,1])for(let i=0;i<bays;i++){
          const along=(i+.5)*length/bays-length/2;
          const face=(side===0?d:w)/2;
          const xx=x+(side===0?along:sign*face);
          const zz=z+(side===0?sign*face:along);
          const span=length/bays;
          block("recessed gallery band",xx,base+1.86,zz,side===0?span*.75:.16,1.51,side===0?.16:span*.75,recess,"rear");
          block("sunshade",xx,base+2.7,zz,side===0?span*.92:.43,.105,side===0?.43:span*.92,trim,"rear");
          block("window rail",xx,base+1.38,zz,side===0?span*.75:.21,.066,side===0?.21:span*.75,metal,"rear");
        }
      }
    }
    block("wing roof lip",x,height+.16,z,w+.28,.28,d+.28,yellow,"rear");
    for (let a=x-w/2+.85;a<x+w/2-.65;a+=1.42) for(let b=z-d/2+1;b<z+d/2-.75;b+=1.95) {
      const panel=block("roof photovoltaic panel",a,height+.39,b,1.2,.044,1.6,glass[0],"rear");
      panel.rotation.x=.11;
    }
  }
  academicWing(westGallery.x,westGallery.z,westGallery.w,westGallery.d,3);
  academicWing(rearWing.x,rearWing.z,rearWing.w,rearWing.d,3);
  // Upper courses connect the existing façade to the rear transit hall.
  for(let level=1;level<4;level++) {
    const y=.66+level*3.48;
    block("main rear wall",0,y+1.72,33.46,55.25,3.44,.44,cream,"rear");
    block("rear stringcourse",0,y+.19,33.72,55.55,.27,.64,trim,"rear");
    for(let x=-25;x<=25;x+=2.82) {
      block("rear aluminum sash",x,y+1.77,33.72,1.97,1.40,.145,recess,"rear");
      block("rear sash rail",x,y+1.86,33.806,1.98,.046,.047,metal,"rear");
    }
  }
  const showcase=await showcaseTask;
  if(showcase){
    for(const mesh of [libraryApproach,libraryFloor])mesh.material?.dispose(false,true);
    showcase.surface(libraryApproach);
    showcase.surface(libraryFloor,true);
    masonrySurfaces.add(showcase.plaster);
  }
  for(const [i,b] of rearWalls.entries()){
    if(i<2 || i>=10 || (showcase&&(i===5||i===6)))continue;
    const surface=(showcase&&i<5)?showcase.plaster:b.high>3?cream:b.high<1.1?mat("#455b53"):interior;
    block("rear floor boundary",b.x,b.high/2,b.z,b.w,b.high,b.d,surface,showcase&&i<5?"rearLibrary":"rear");
  }
  block("library canopy",library.x,3.89,58.65,17.3,.3,10,trim,"rear");
  block("library parapet",library.x,4.28,59,17.35,.64,9.25,cream,"rear");
  block("library roof",library.x,4.64,59,17.55,.12,9.47,trim,"rear");
  if(!showcase)for(const x of [2.4,12.7]){
    block("library glazing",x,2.15,54.438,4.63,1.93,.08,glass[0],"rear");
    for(let dx=-1.92;dx<2;dx+=.74)block("library mullion",x+dx,2.15,54.373,.062,1.93,.085,trim,"rear");
    block("library glazing sill",x,1.15,54.394,4.75,.115,.18,trim,"rear");
  }
  sign("library entrance marker","CENTRAL LIBRARY",8,3.18,54.37,6.6,.56,"#294842","#eee6cd");
  sign("library collection marker","READING ROOM  /  RETURNS",8,2.78,63.035,4.5,.38,"#405445","#f0e6c9");
  if(!showcase)for(const spot of [1.5,4.75,11.2,14.5]){
    block("library return shelf",spot,.93,62.88,2.67,1.86,.46,wood,"rear");
    for(let level=0;level<4;level++)for(let i=0;i<13;i++){
      const width=.11+random()*.05;
      block("book spine",spot+(i-6)*.17,.20+level*.43,62.61,width,.27+(i%4)*.031,.16,[leaf,red,trim,glass[2]][(i+level)%4],"rear");
    }
  }
  for(const x of [2.7,12.6])desk(x,58.8);
  const canopy=block("cafeteria steel roof",dining.x,4.36,48,14.65,.17,12.75,metal,"rear");
  canopy.rotation.x=-.041;
  for(const x of [15.15,28.55])for(const z of [42.1,49.45]){
    block("cafeteria steel column",x,2.09,z,.205,4.18,.205,recess,"rear");
    block("cafeteria column footing",x,.14,z,.42,.28,.42,concrete,"rear");
  }
  for(let x=15.3;x<29;x+=.78)block("canteen roof seam",x,4.49,48,.056,.045,12.43,concrete,"rear");
  block("steel front beam",dining.x,3.79,42.2,14.52,.29,.21,recess,"rear");
  block("counter overhang",22,1.12,51.67,8.96,.105,.99,trim,"rear");
  sign("cafeteria entrance marker","CAMPUS CAFETERIA",22,3.79,42.05,7.1,.45,"#293d3a","#eddec0");
  sign("cafeteria chai menu","CHAI  •  SAMOSA  •  LIME",22,2.42,53.49,5.2,.45,"#376258","#f3e7c6");
  for(const [x,z] of [[17.9,46],[23.6,46],[17.9,48.7]]){
    block("cafeteria dining table",x,.79,z,2.92,.10,.80,metal,"rear");
    for(const xx of [-1.15,1.15])block("cafeteria table leg",x+xx,.38,z,.11,.75,.66,recess,"rear");
    for(let i=0;i<6;i++)stool(x+(i%3-1)*.91,z+(i>2?.68:-.68),seating,"rear");
  }
  // Original student-built pavilion: open approach, deep shade, readable landmark.
  const {x:cx,z:cz,w:cw,d:cd,posts,seats,desk:checkIn}=commons;
  const rail=mat("#285753"), deck=mat("#98614a"), oak=mat("#ba8956"), linen=mat("#e6cf96");
  ground("commons terracotta floor",cx,.011,cz,cw,cd,false).material=deck;
  for(const x of [cx-cw/2+.18,cx+cw/2-.18])block("commons side inlay",x,.012,cz,.08,.016,cd-.28,linen,"commons");
  for(const z of [cz-cd/2+.18,cz+cd/2-.18])block("commons end inlay",cx,.012,z,cw-.28,.016,.08,linen,"commons");
  for(const {x,z} of posts){
    block("powder-coated steel column",x,1.62,z,.22,3.24,.22,rail,"commons");
    block("pavilion precast foot",x,.18,z,.24,.36,.24,concrete,"commons");
  }
  for(const z of [cz-2.8,cz+2.7])block("perimeter steel beam",cx,3.12,z,cw-.5,.24,.23,rail,"commons");
  block("standing-seam pavilion roof",cx,3.36,cz,cw,.16,cd,rail,"commons");
  for(let n=0;n<21;n++){
    const x=cx+(n-10)*.62;
    block("roof raised seam",x,3.453,cz,.032,.052,cd-.12,metal,"commons");
    block("wood soffit fins",x,3.20,cz,.10,.13,cd-.26,oak,"commons");
  }
  for(const {x,z} of seats){
    for(let n=0;n<5;n++)block("commons bench slat",x,.48,z+(n-2)*.085,2.66,.075,.066,oak,"commons");
    for(const side of [-1,1])block("commons bench support",x+side*1.03,.23,z,.15,.46,.53,rail,"commons");
    block("commons bench back",x,.71,z+.28,2.63,.20,.085,oak,"commons");
  }
  block("check-in counter plinth",checkIn.x,.49,checkIn.z,2.91,.98,.72,rail,"commons");
  block("check-in counter worktop",checkIn.x,1.015,checkIn.z,3.05,.07,.86,oak,"commons");
  for(let n=0;n<17;n++)block("check-in timber facing",checkIn.x+(n-8)*.16,.52,checkIn.z-.37,.08,.74,.054,oak,"commons");
  for(let n=0;n<5;n++)block("registration forms",checkIn.x-.8,1.06+n*.008,checkIn.z,.38,.014,.24,linen,"commons",n*.08);
  const display=commons.displays;
  for(const [i,color] of ["#a74f3d","#cc994c","#47776f"].entries()){
    const x=cx+(i-1)*display.spacing;
    for(const side of [-1,1])block("club display hanger",x+side*.73,2.99,display.z,.035,.38,.048,rail,"commons");
    block("club display panel",x,display.y,display.z,display.width,display.height,display.depth,mat(color),"commons");
    for(let n=0;n<3;n++)block("club display stripe",x,2.40-n*.16,display.z-display.depth/2-.011,1.32-n*.22,.044,.025,linen,"commons");
  }
  block("pavilion sign fascia",cx,3.17,cz-3.19,5.84,.37,.18,rail,"commons");
  sign("commons identity","STUDENT COMMONS",cx,3.17,cz-3.286,5.75,.32,"#234941","#f7e3a6");
  sign("commons check-in","CHECK-IN  /  CLUB VOLUNTEERS",checkIn.x,.77,checkIn.z-.409,2.68,.27,"#254a44","#fff0cc");
  hedge(-11,46,6.2,2.7);hedge(1,48,4.75,2.18);hedge(5,43,5.1,1.75);
  for(const [x,z] of [[-13,42],[-20.2,54],[-2,53],[13,43],[-28,37],[-29,59],[18.45,60],[37,54.9]])tree(x,z,5.4+random()*2);
  for(const [x,z] of [[3,52],[13,47],[-4,40]]){
    block("garden bench seat",x,.46,z,1.74,.09,.44,wood,"rear");
    block("garden bench back",x,.80,z+.21,1.74,.33,.075,wood,"rear");
    for(const offset of [-.7,.7])block("garden bench frame",x+offset,.22,z,.102,.44,.40,metal,"rear");
  }
  for(const {x,z} of courtWayfinders){
    block("court wayfinder post",x,1.06,z,.08,2.12,.08,metal,"rear");
    sign("inner court direction","LIBRARY  /  CAFETERIA",x,1.86,z-.058,2.4,.31,"#334843","#ece1c5");
  }

  for(const [x,z] of [[-16,44],[-19.5,55],[4,51],...(showcase?[]:[[10,45]])]){
    const foliage=cylinder("raised planting crock",x,.26,z,.65,.48,.52,red,"rear",12);
    foliage.rotation.y=.18;
    oval("potted groundcover",x,.59,z,.69,.51,.70,green[1],"plant");
    for(let i=0;i<8;i++){
      const theta=i*Math.PI*.25;
      const stem=oval("potted grass blade",x+Math.cos(theta)*.16,.75,z+Math.sin(theta)*.16,.038,.49,.032,green[i%4],"plant");
      stem.rotation.z=Math.sin(theta)*.41;
      stem.rotation.x=Math.cos(theta)*.41;
    }
  }
  const shadeLight=new PointLight("library daylight bounce",new Vector3(8,2.92,58.7),scene);
  shadeLight.diffuse=col("#e0e9ee");shadeLight.intensity=7.6;shadeLight.range=10.5;
  const cafeLight=new PointLight("cafeteria diffuse fill",new Vector3(22,3.37,47.6),scene);
  cafeLight.diffuse=col("#fff2df");cafeLight.intensity=5.4;cafeLight.range=10;
  const tubeMaterial=mat("#e6e4cd");
  tubeMaterial.emissiveColor=col("#cbc8ab").toLinearSpace().scale(.53);
  for(const [x,y,z] of [[3.2,3.67,58.2],[10.8,3.67,58.2],[18.8,4.07,48],[24.5,4.07,48]]){
    block("housing for tube light",x,y+.04,z,1.22,.091,.14,metal,"rear");
    block("frosted tube light",x,y-.015,z,1.17,.032,.068,tubeMaterial,"rear");
  }
  for(const [x,z] of [[3.6,59.5],[12.4,60.0]]){
    block("reading table top",x,.77,z,2.59,.09,.92,wood,"rear");
    for(const side of [-1,1])block("reading table foot",x+side*1.0,.37,z,.11,.73,.72,recess,"rear");
  }
  for(const z of [-34.5,-37]){
    ground("outside road",0,-.021,z,44,2.6,true).material=mat("#727571");
  }
  for(const x of [-25,-20,-14,-8,8,14,20,25]) {
    block("scenic grounds boundary",x,.69,-39,6.5,1.38,.4,cream,"gate");
    if(x%2===0)tree(x,-40,5.1+random()*1.5);
  }
  const pulseMaterial=mat("#d3a137");
  pulseMaterial.emissiveColor=col("#482b0a");
  const pedestal=await ImportMeshAsync(`${import.meta.env.BASE_URL}assets/pulse-pedestal.glb`,scene);
  const original=pedestal.meshes[0];
  const duplicate=original.clone("Pulse pedestal 2",null,false);
  const pedestals=[original,duplicate];
  for(const [i,node] of pedestals.entries()){
    if(!node)continue;
    const anchor=new TransformNode("Pulse node "+i,scene);
    anchor.position.set(pulses[i].x,floor(pulses[i]),pulses[i].z);
    node.parent=anchor;
    node.getChildMeshes().forEach(mesh=>{mesh.isPickable=false;mesh.receiveShadows=true;});
  }
  const pulseMeshes=pulses.map(p=>{
    const ring=CreateTorus("pulse signal",{diameter:.62,thickness:.066,tessellation:24},scene);
    ring.position.set(p.x,1.11,p.z);
    return add(ring,pulseMaterial,"signal",false);
  });
  block("loose can distraction",distraction.x,.15,distraction.z,.48,.3,.37,red,"props");
  block("chai counter till",shop.x,1.24,9.73,.38,.23,.39,recess,"props");
  const markers=quests.map(q=>[q.start,q.pickup,q.end].map((p,i)=>{
    const m=mat(q.color);
    m.emissiveColor=col(q.color).scale(.45);
    const mesh=i===1 && q.id==="cricket"
      ? CreateSphere(q.prop,{diameter:.14,segments:8},scene)
      : i===1 ? CreateBox(q.prop,{width:.27,height:.055,depth:.18},scene)
      : CreateTorus(q.title,{diameter:.91,thickness:.024,tessellation:32},scene);
    mesh.position.set(p.x,floor(p)+(i===1?.10:.025),p.z);
    return add(mesh,m,"signal",false);
  }));

  // --- Living sky: gradient dome, soft cloud banks, kite flocks, waving campus flags ---
  // Soft cloud sprite: overlapping radial gradients read as a ragged cumulus
  // edge instead of the hard rim a lit sphere gives.
  const cloudSprite=(()=>{
    const size=128;
    const tex=new DynamicTexture("cloud sprite",{width:size,height:size},scene,false);
    const ctx=tex.getContext() as unknown as CanvasRenderingContext2D;
    ctx.clearRect(0,0,size,size);
    const rnd=cloudSeed(23);
    for(let i=0;i<8;i++){
      const r=20+rnd()*24,cx=size/2+(rnd()-.5)*40,cy=size/2+(rnd()-.5)*26;
      const g=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
      g.addColorStop(0,"rgba(255,255,255,0.92)");
      g.addColorStop(.55,"rgba(255,255,255,0.52)");
      g.addColorStop(1,"rgba(255,255,255,0)");
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
    }
    tex.hasAlpha=true;tex.update(false);
    return tex;
  })();
  const cloudMat=new StandardMaterial("cloud puffs",scene);
  // Unlit: the sprite carries the colour through emissive so the banks stay
  // bright against the sky; the diffuse copy supplies the alpha mask.
  cloudSprite.hasAlpha=true;
  cloudMat.emissiveTexture=cloudSprite;
  cloudMat.diffuseTexture=cloudSprite;
  cloudMat.useAlphaFromDiffuseTexture=true;
  cloudMat.diffuseColor=Color3.Black();
  cloudMat.disableLighting=true;
  cloudMat.fogEnabled=false;cloudMat.backFaceCulling=false;cloudMat.disableDepthWrite=true;
  cloudMat.specularColor=Color3.Black();
  const clouds:{node:TransformNode;baseX:number;speed:number}[]=[];
  for(const [i,bank] of cloudBanks(7,7).entries()){
    const node=new TransformNode("cloud bank "+i,scene);
    node.position.set(bank.x,bank.y,bank.z);
    for(const puff of bank.puffs){
      const plane=CreatePlane("cloud puff",{size:1},scene);
      plane.scaling.set(puff.scale,puff.scale*.62,puff.scale);
      plane.position.set(puff.dx,puff.dy,puff.dz);
      plane.rotation.z=puff.spin;
      plane.billboardMode=Mesh.BILLBOARDMODE_ALL;
      plane.material=cloudMat;plane.isPickable=false;plane.parent=node;
      plane.applyFog=false;
    }
    clouds.push({node,baseX:bank.x,speed:bank.speed});
  }
  // The sky itself stays the graded clear colour (a dome mesh fights the SSAO
  // pre-pass); the cloud banks carry the daylight tint instead.
  let skyKey="";
  const setDaylight=(day:Daylight)=>{
    const tint=cloudTint(day),key=`${tint.r.toFixed(3)}|${tint.g.toFixed(3)}|${tint.b.toFixed(3)}`;
    if(key===skyKey)return;
    skyKey=key;
    cloudMat.emissiveColor.set(tint.r,tint.g,tint.b);
  };
  const birdMat=new StandardMaterial("kite birds",scene);
  birdMat.emissiveColor=col("#26241f");birdMat.disableLighting=true;birdMat.fogEnabled=false;
  const flocks:{node:TransformNode;wings:Mesh[];phase:number;speed:number;z:number;y:number}[]=[];
  for(let f=0;f<2;f++){
    const node=new TransformNode("kite flock "+f,scene);
    const wings:Mesh[]=[];
    for(let b=0;b<4;b++){
      const bird=new TransformNode("kite "+f+"-"+b,scene);
      bird.parent=node;
      bird.position.set(-b*1.3,(b%2)*.5,b*1.1);
      const left=CreateBox("kite wing l",{width:.95,height:.025,depth:.24},scene);
      left.parent=bird;left.position.x=-.4;left.rotation.z=.5;left.material=birdMat;left.isPickable=false;
      const right=CreateBox("kite wing r",{width:.95,height:.025,depth:.24},scene);
      right.parent=bird;right.position.x=.4;right.rotation.z=-.5;right.material=birdMat;right.isPickable=false;
      wings.push(left,right);
    }
    flocks.push({node,wings,phase:f*57,speed:2.1+f*.5,z:16+f*24,y:19+f*3.5});
  }
  const flagCloths:{mesh:Mesh;base:Float32Array;phase:number}[]=[];
  [[6.8,10.5,"#c9722e"],[13.5,37.5,"#2c5d46"]].forEach(([x,z,shade],i)=>{
    const poleMat=new StandardMaterial("flag pole "+i,scene);
    poleMat.diffuseColor=col("#8f8a7d");poleMat.specularColor=col("#333333");
    const pole=CreateCylinder("flag pole",{height:5.2,diameter:.07,tessellation:8},scene);
    pole.position.set(Number(x),2.6,Number(z));pole.material=poleMat;pole.isPickable=false;
    const clothMat=new StandardMaterial("flag cloth "+i,scene);
    clothMat.diffuseColor=col(String(shade));clothMat.emissiveColor=col(String(shade)).scale(.38);clothMat.backFaceCulling=false;
    const cloth=CreatePlane("campus flag",{width:1.2,height:.62,sideOrientation:Mesh.DOUBLESIDE,updatable:true},scene);
    cloth.position.set(Number(x)+.63,4.72,Number(z));cloth.material=clothMat;cloth.isPickable=false;
    const base=Float32Array.from(cloth.getVerticesData(VertexBuffer.PositionKind)!);
    flagCloths.push({mesh:cloth,base,phase:i*2.1});
  });

  signTex.update();
  // The color pass still uses the original material and sector meshes. For opaque static
  // casters the shadow pass only needs world-space positions, normals and winding.
  const shadowBatches=new Map<boolean,VertexData[]>();
  for(const [key,meshes] of groups) {
    const merged=Mesh.MergeMeshes(meshes,true,true,undefined,false,false);
    if (!merged) continue;
    merged.name=key;
    merged.receiveShadows=key.startsWith("rearLibrary")||(!key.startsWith("horizon")&&!key.startsWith("plant")&&!key.startsWith("main")&&!key.startsWith("rear"));
    merged.isPickable=false;
    merged.freezeWorldMatrix();
    if (key.startsWith("main") || key.startsWith("plant") || key.startsWith("canteen") || key.startsWith("gate") || (key.startsWith("rear") && (key.includes("#e5d9ba") || key.includes("#68777b")))) {
      const material=merged.material;
      const positions=merged.getVerticesData(VertexBuffer.PositionKind);
      const normals=merged.getVerticesData(VertexBuffer.NormalKind);
      const indices=merged.getIndices();
      if(!(material instanceof PBRMetallicRoughnessMaterial)||material.needAlphaBlending()||material.needAlphaTesting()||!positions||!normals||!indices) {
        shadows.addShadowCaster(merged);
        continue;
      }
      const data=new VertexData();
      data.positions=Float32Array.from(positions);
      data.normals=Float32Array.from(normals);
      data.indices=Uint32Array.from(indices);
      data.transform(merged.getWorldMatrix());
      const cull=material.backFaceCulling;
      const batch=shadowBatches.get(cull)??[];
      batch.push(data);shadowBatches.set(cull,batch);
    }
  }
  for(const [cull,[first,...rest]] of shadowBatches){
    const proxy=new Mesh(`static opaque shadow caster (${cull?'culled':'two sided'})`,scene);
    first.merge(rest,true).applyToMesh(proxy);
    const material=new StandardMaterial(proxy.name,scene);
    material.backFaceCulling=cull;
    proxy.material=material;
    // An explicit shadow render list ignores layer masks; the player camera does not.
    proxy.layerMask=0;proxy.isPickable=false;proxy.freezeWorldMatrix();
    shadows.addShadowCaster(proxy);
  }

  function animate(elapsed:number,progress:number[],stocks:number[],localJobs:readonly boolean[]=[],still=false) {
    fans.forEach((fan,i)=>fan.rotation.y=elapsed*(i<2?5.4:4.1)+i);
    pulseMeshes.forEach((m,i)=>{
      m.rotation.x=elapsed*.95+i;
      m.rotation.y=elapsed*.9;
      m.position.y=1.12+Math.sin(elapsed*2.1+i)*.12;
      m.setEnabled(stocks[i]>0);
    });
    markers.forEach((list,q)=>list.forEach((m,i)=>{
      m.setEnabled(progress[q]===i&&!!localJobs[q]);
      if(i===1)m.rotation.y=still?0:elapsed*.7;
      if(i===0){const breath=still?1:1+Math.sin(elapsed*3.6+q)*.085;m.scaling.set(breath,1,breath);}
      const p=[quests[q].start,quests[q].pickup,quests[q].end][i] as Point;
      m.position.y=floor(p)+(i===1?.13+(still?0:Math.sin(elapsed*2+q)*.04):.026);
    }));
    if(!still){
      clouds.forEach(c=>{c.node.position.x=cloudX(c.baseX,elapsed,c.speed);});
      flocks.forEach((f,fi)=>{
        f.node.position.set(((elapsed*f.speed+f.phase)%170)-85,f.y+Math.sin(elapsed*.7+fi)*1.2,f.z+Math.sin(elapsed*.31+fi*2)*3);
        f.wings.forEach((w,wi)=>{const side=w.position.x<0?1:-1;w.rotation.z=side*(.34+.36*Math.sin(elapsed*8+wi));});
      });
      flagCloths.forEach(f=>{
        const positions=f.mesh.getVerticesData(VertexBuffer.PositionKind)!;
        for(let v=0;v<positions.length;v+=3){
          const weight=(f.base[v]+.6)/1.2;
          positions[v+2]=f.base[v+2]+Math.sin(f.base[v]*5.2-elapsed*7+f.phase)*.12*weight;
          positions[v+1]=f.base[v+1]+Math.cos(f.base[v]*3.1-elapsed*5+f.phase)*.05*weight;
        }
        f.mesh.updateVerticesData(VertexBuffer.PositionKind,positions);
      });
    }
  }
  return {shadows,animate,showcase,sun,ambient,atmosphere:{setDaylight},pedestalCount:pedestals.filter(Boolean).length};
}
