import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder.js';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture.js';
import { Texture } from '@babylonjs/core/Materials/Textures/texture.js';
import type { Scene } from '@babylonjs/core/scene.js';
import { randomFrom } from './rules.ts';

/** Authored, solid canopy mesh: smooth normals with irregular mass at two scales.
 * Material and sector batching are owned by the parent campus kit. */
export function leafMass(scene:Scene,name:string,seed:number,detail:number){
  const mesh=CreateSphere(name,{diameter:1,segments:detail},scene);
  const pos=mesh.getVerticesData(VertexBuffer.PositionKind)!;
  for(let i=0;i<pos.length;i+=3){
    const [x,y,z]=[pos[i]*2,pos[i+1]*2,pos[i+2]*2];
    const r=1+.12*Math.sin(x*5.7+y*3.6+seed)*Math.cos(z*4.7+y*1.6)+.052*Math.cos(z*10.4+x*6.3+seed*2)*Math.sin(y*8.3+x);
    pos[i]*=r;pos[i+1]*=r;pos[i+2]*=r;
  }
  const normals:number[]=[];VertexData.ComputeNormals(pos,mesh.getIndices()!,normals);
  mesh.setVerticesData(VertexBuffer.PositionKind,pos);mesh.setVerticesData(VertexBuffer.NormalKind,normals);
  return mesh;
}

/** Wrap-safe sparse microdetail + lower frequency turf patches in one texture. */
export function turfFinish(scene:Scene){
  const size=256,t=new DynamicTexture('mown grass and sun-dry patches',{width:size,height:size},scene,true);
  const ctx=t.getContext() as unknown as CanvasRenderingContext2D;
  const data=ctx.createImageData(size,size),rng=randomFrom(63011);
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
    const u=x/size*2*Math.PI,v=z/size*2*Math.PI;
    const broad=Math.sin(u+v)*4+Math.cos(u*3-v*2+1.4)*3+Math.sin(u*9+v*7)*2.7;
    const dust=Math.max(0,Math.sin(u*2-v)*Math.cos(u+v*3))**3;
    const fine=(rng()-.5)*12,index=(z*size+x)*4;
    data.data.set([101+broad+fine+dust*24,120+broad+fine+dust*10,72+broad+fine*.68+dust*8,255],index);
  }
  ctx.putImageData(data,0,0);t.update(false);t.wrapU=t.wrapV=Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=4;
  return t;
}