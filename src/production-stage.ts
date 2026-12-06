import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial.js";
import { Texture } from "@babylonjs/core/Materials/Textures/texture.js";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer.js";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import type { Scene } from "@babylonjs/core/scene.js";
import type { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator.js";
import type { AssetContainer } from "@babylonjs/core/assetContainer.js";

export const productionURL=(file:string)=>`${import.meta.env.BASE_URL}assets/production/${file}`;

// Blender metres, GLB y-up. These are presentation anchors, not nav inputs.
// High/low plant pairs share the same transform and retain their cutout cards.
export async function libraryStage(scene:Scene,shadows:ShadowGenerator) {
  const names=["library-front","library-bookcase","terracotta","terracotta-lod"] as const;
  const loaded=await Promise.allSettled(names.map(file=>LoadAssetContainerAsync(productionURL(`${file}.glb`),scene)));
  if(loaded.some(r=>r.status==="rejected")){
    for(const result of loaded)if(result.status==="fulfilled")result.value.dispose();
    console.warn("Library models unavailable; using the original geometry.");
    return null;
  }
  const [front,shelf,plant,plantLod]=loaded.map(r=>(r as PromiseFulfilledResult<AssetContainer>).value);
  const texture=(file:string,linear:boolean)=>{
    const map=new Texture(productionURL(file),scene,false,false,Texture.TRILINEAR_SAMPLINGMODE);
    map.gammaSpace=!linear;
    map.anisotropicFilteringLevel=8;
    map.wrapU=map.wrapV=Texture.WRAP_ADDRESSMODE;
    return map;
  };
  function material(name:string,template?:PBRMaterial) {
    const m=template??new PBRMaterial(name,scene);
    m.maxSimultaneousLights=2;
    m.forceIrradianceInFragment=true;
    m.metallic=0;
    m.roughness=.9;
    return m;
  }
  function maps(m:PBRMaterial,name:string,normalStrength:number,ao:number) {
    m.albedoTexture=texture(`${name}-Diffuse.webp`,false);
    m.bumpTexture=texture(`${name}-nor_gl.webp`,true);
    m.bumpTexture.level=normalStrength;
    m.invertNormalMapY=true;
    m.metallicTexture=texture(`${name}-arm.webp`,true);
    m.ambientTextureStrength=ao;
    m.useAmbientOcclusionFromMetallicTextureRed=true;
    m.useRoughnessFromMetallicTextureAlpha=false;
    m.useRoughnessFromMetallicTextureGreen=true;
    m.useMetallnessFromMetallicTextureBlue=true;
    m.metallic=1;
    m.roughness=1;
    return m;
  }
  const paving=maps(material("library: aggregate pavers"),"paving",.61,.85);
  paving.albedoColor.set(.94,.95,.98);
  const plaster=maps(material("library: wall render"),"plaster",.32,.55);
  plaster.albedoColor.set(.98,.89,.76);
  const terrazzo=paving.clone("library: reading-room concrete");
  terrazzo.albedoColor.set(.71,.75,.73);
  terrazzo.roughness=.64;
  for(const m of front.materials){
    if(!(m instanceof PBRMaterial))continue;
    m.maxSimultaneousLights=2;
    m.forceIrradianceInFragment=true;
    if(m.name==="facade.plaster"){
      m.albedoTexture=plaster.albedoTexture;m.bumpTexture=plaster.bumpTexture;
      m.metallicTexture=plaster.metallicTexture;m.invertNormalMapY=plaster.invertNormalMapY;
      m.useAmbientOcclusionFromMetallicTextureRed=true;
      m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true;
      m.useMetallnessFromMetallicTextureBlue=true;m.metallic=1;m.roughness=1;
      m.albedoColor.copyFrom(plaster.albedoColor);
    }else if(m.name==="facade.glass"){
      // Short, tinted glazing; blend over the room instead of opaque blue boxes.
      m.albedoColor=new Color3(.22,.34,.31);
      m.alpha=.40;m.roughness=.16;m.metallic=.26;
      m.environmentIntensity=1.5;
    }
  }
  for(const model of [shelf,plant,plantLod])for(const m of model.materials)if(m instanceof PBRMaterial){
    m.maxSimultaneousLights=2;
    m.forceIrradianceInFragment=true;
    if(m.albedoTexture)m.albedoTexture.anisotropicFilteringLevel=8;
  }
  function place(model:AssetContainer,label:string,x:number,z:number,scale=1,cast=true,y=0) {
    const root=new TransformNode(label,scene);
    root.position.set(x,y,z);root.scaling.setAll(scale);
    // Instanced repeat units (e.g. four bookcases) share geometry/materials.
    const copy=model.instantiateModelsToScene(name=>`${label}/${name}`,false);
    for(const n of copy.rootNodes)n.parent=root;
    for(const m of root.getChildMeshes()){
      m.isPickable=false;
      m.receiveShadows=true;
      if(cast&&m.getTotalVertices()>0&&m.material?.needAlphaBlending()!==true)shadows.addShadowCaster(m,false);
    }
    root.computeWorldMatrix(true);
    return root;
  }
  place(front,"Library sash assembly",8,54.68);
  const shelves=[1.5,4.75,11.2,14.5].map((x,i)=>place(shelf,`Reading room shelf ${i+1}`,x,62.84,1,true,.008));
  const pots=[{x:1.58,z:54.1,s:1.2},{x:14.38,z:54.12,s:1.19},{x:10.3,z:45,s:1.01}].map(({x,z,s},i)=>{
    return {p:new Vector3(x,0,z),near:place(plant,`Terracotta ${i+1}`,x,z,s),far:place(plantLod,`Terracotta LOD ${i+1}`,x,z,s)};
  });
  // Ground UVs are authored in world metres so adjacent panels share grout
  // orientation and mip sampling. Collision stays in site.ts.
  function surface(mesh:Mesh,indoors=false){
    const p=mesh.position,pos=mesh.getVerticesData(VertexBuffer.PositionKind)??[];
    const uv:number[]=[];
    for(let i=0;i<pos.length;i+=3)uv.push((pos[i]+p.x)/1.95,(pos[i+2]+p.z)/1.95);
    mesh.setVerticesData(VertexBuffer.UVKind,uv);
    mesh.material=indoors?terrazzo:paving;
    mesh.receiveShadows=true;
    mesh.isPickable=false;
  }
  function view(camera:Vector3,quality:string,overhead=false){
    const showShelves=!overhead&&Math.abs(camera.x-8)<25&&Math.abs(camera.z-60)<25;
    for(const mesh of shelves)if(mesh.isEnabled()!==showShelves)mesh.setEnabled(showShelves);
    const threshold=quality==="low"?7:quality==="high"?21:14;
    for(const {p,near,far} of pots){
      const d=Vector3.DistanceSquared(camera,p);
      const limit=near.isEnabled()?threshold+1:threshold-1;
      const detailed=!overhead&&d<limit*limit;
      const shown=overhead||d<53*53;
      if(near.isEnabled()!==detailed)near.setEnabled(detailed);
      if(far.isEnabled()!==(shown&&!detailed))far.setEnabled(shown&&!detailed);
    }
  }
  return {surface,plaster,view};
}
