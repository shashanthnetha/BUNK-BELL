import { Color3 } from '@babylonjs/core/Maths/math.color.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder.js';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js';
import type { Scene } from '@babylonjs/core/scene.js';
import type { Run } from './rules.ts';
import { fest, festTarget } from './tech-fest.ts';
import { trackedCampusJob } from './campus-jobs.ts';
import { floor } from './site.ts';

export function festProps(scene:Scene){
  const material=(name:string,hex:string)=>{
    const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);m.specularColor.set(.06,.06,.06);return m;
  };
  const navy=material('equipment casing','#465a62'),paper=material('poster kraft paper','#deb177'),band=material('club stock tape','#a05445');
  const attach=(mesh:ReturnType<typeof CreateBox>,parent:TransformNode,m:StandardMaterial)=>{mesh.parent=parent;mesh.material=m;mesh.isPickable=false;return mesh;};
  function adapter(name:string){
    const root=new TransformNode(name,scene);
    attach(CreateBox(`${name} · case`,{width:.29,height:.12,depth:.18},scene),root,navy);
    const sleeve=attach(CreateBox(`${name} · sleeve`,{width:.064,height:.124,depth:.184},scene),root,band);
    sleeve.position.x=.055;return root;
  }
  function poster(name:string){
    const root=new TransformNode(name,scene);
    const roll=attach(CreateCylinder(`${name} · roll`,{height:.65,diameter:.112,tessellation:12},scene),root,paper);
    roll.rotation.z=Math.PI/2;
    const label=attach(CreateCylinder(`${name} · band`,{height:.082,diameter:.114,tessellation:12},scene),root,band);
    label.rotation.z=Math.PI/2;label.position.x=.11;return root;
  }
  const adapterWorld=adapter('Staged Tech Fest adapter'),posterWorld=poster('Staged Tech Fest poster'),adapterCarry=adapter('Packed adapter'),posterCarry=poster('Packed poster roll'),helperCarry=adapter('Helper project case');
  const missionCarry=new TransformNode('Campus favour cargo',scene);
  const packet=attach(CreateBox('Document packet',{width:.23,height:.29,depth:.048},scene),missionCarry,paper);
  const takeaway=attach(CreateBox('Insulated take-away case',{width:.28,height:.22,depth:.26},scene),missionCarry,band);
  for(const prop of [adapterWorld,posterWorld,adapterCarry,posterCarry,helperCarry,missionCarry])prop.setEnabled(false);
  function show(prop:TransformNode,visible:boolean){if(prop.isEnabled(false)!==visible)prop.setEnabled(visible);}
  function carry(prop:TransformNode,parent:TransformNode,x:number,y:number,z:number,angle:number){
    if(prop.parent!==parent){prop.parent=parent;prop.position.set(x,y,z);prop.rotation.z=angle;}
  }
  function place(prop:TransformNode,p:{x:number;z:number}){prop.position.set(p.x,floor(p)+.116,p.z);}
  place(posterWorld,fest.poster);
  function update(run:Run,runner:TransformNode,helper:TransformNode,crouch:boolean){
    const active=run.fest?.result==='active';
    const cargo=active?run.fest?.cargo:null;
    const phase=festTarget(run);
    show(adapterWorld,phase?.action==='adapter');show(posterWorld,phase?.action==='poster');
    if(phase?.action==='adapter')place(adapterWorld,phase.p);
    carry(adapterCarry,runner,.29,.90,-.09,.12);show(adapterCarry,cargo==='adapter');
    carry(posterCarry,runner,.27,1.11,-.17,1.28);show(posterCarry,cargo==='poster');
    adapterCarry.position.y=crouch?.70:.90;posterCarry.position.y=crouch?.87:1.11;
    const job=trackedCampusJob(run);
    const packed=!!job&&job.state.stage>0&&!cargo;
    carry(missionCarry,runner,-.30,crouch?.72:.94,-.17,-.18);
    missionCarry.position.y=crouch?.72:.94;
    show(missionCarry,packed);packet.setEnabled(job?.job.id!=='rush');takeaway.setEnabled(job?.job.id==='rush');
    carry(helperCarry,helper,0,1.02,.37,0);show(helperCarry,!!active&&run.fest?.helper==='going');
  }
  return {update,detach:()=>{for(const prop of [adapterCarry,posterCarry,helperCarry,missionCarry])prop.parent=null;}};
}
