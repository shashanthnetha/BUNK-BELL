import type { Scene } from "@babylonjs/core/scene.js";
import { person } from "./student.ts";
import { commons } from "./data/plan.ts";
import { dcProfiles, studentProfiles, supportProfiles, type StudentProfile } from './data/roster.ts';
import { distance, floor, lunchRoutes, move, open, point, quests, routes, zone, type Point } from "./site.ts";
import { findPath } from "./navigation.ts";
import { angleDifference, mix } from './controller.ts';
import { academicAide, newCampusActivity, type CampusActivity } from './campus-activity.ts';
import { freshMemory, perceive, type Awareness, type Stimulus } from "./stealth.ts";
import { tuning } from './data/tuning.ts';
import { arriveFestHelper, fest } from './tech-fest.ts';
import { effectOn, exposure, phase, randomFrom, type Run } from "./rules.ts";

type Agent = {
  name:string; p:Point; heading:number; routeIndex:number; variant:number; path:Point[];
  pathTime:number; destination:Point|null; memory:ReturnType<typeof freshMemory>; rig:ReturnType<typeof person>;
  speed:number; active:boolean; profile:StudentProfile; activity?:CampusActivity; reservation?:string; via?:Point;
};
function agent(scene:Scene,name:string,p:Point,variant:number,dc:boolean,profile:StudentProfile):Agent {
  return {name,p:{...p},heading:0,routeIndex:0,variant,path:[],pathTime:0,destination:null,memory:freshMemory(),rig:person(scene,name,variant,dc,false,profile),speed:0,active:true,profile};
}
function lod(p:Point,player:Point){const d=distance(p,player);return d<21?'near':d<45?'mid':'far';}
function givePersonalSpace(npc:Agent,player:Point,dt:number,others:readonly Agent[]=[]){
  const clearance=others.length ? .33 : .29;
  const height=floor(npc.p);
  let nearest=player,gap=distance(npc.p,player),space=.72;
  if(Math.abs(height-floor(player))>.35)gap=Infinity;
  for(const other of others){
    if(other===npc)continue;
    const d=distance(npc.p,other.p);
    if(d<.63&&d<gap&&Math.abs(height-floor(other.p))<.35){nearest=other.p;gap=d;space=.63;}
  }
  if(gap>=space)return;
  const angle=gap>.015?Math.atan2(npc.p.x-nearest.x,npc.p.z-nearest.z):npc.heading+(npc.variant%2?1:-1)*Math.PI/2;
  const step=Math.min(space-gap,dt*1.4);
  npc.p=move(npc.p,Math.sin(angle)*step,Math.cos(angle)*step,clearance);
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
// Students share the navigation surface with the player, but gently yield at the
// next step rather than oscillating between randomly chosen room destinations.
function walkStudent(npc:Agent,target:Point,dt:number,time:number,speed:number,crowd:readonly Agent[],player:Point){
  const remaining=distance(npc.p,target);
  if(remaining<.23){npc.speed=0;npc.path.length=0;npc.destination={...target};return;}
  if(!npc.destination||distance(target,npc.destination)>.35||(!npc.path.length&&time>=npc.pathTime)){
    npc.destination={...target};npc.path=findPath(npc.p,target);
    npc.pathTime=time+1.65+npc.variant*.037;
  }
  while(npc.path.length>1&&distance(npc.p,npc.path[0])<.27)npc.path.shift();
  const next=npc.path[0];
  if(!next){npc.speed=0;return;}
  const gap=distance(npc.p,next), x=(next.x-npc.p.x)/Math.max(gap,.001), z=(next.z-npc.p.z)/Math.max(gap,.001);
  let bend=0,limit=1;
  for(const other of crowd){
    if(other===npc)continue;
    const ox=other.p.x-npc.p.x,oz=other.p.z-npc.p.z;
    const ahead=ox*x+oz*z,side=ox*z-oz*x;
    if(ahead<.03||ahead>1.27||Math.abs(side)>.63)continue;
    const sameLane=npc.activity==='queue'&&other.activity==='queue';
    const toward=other.speed>.3&&Math.sin(other.heading)*x+Math.cos(other.heading)*z<-.35;
    if(!sameLane && (toward||other.speed<.17&&remaining>1.6))bend=Math.max(bend,Math.min(.55,(1.27-ahead)*.82));
    if(Math.abs(side)<.53)limit=Math.min(limit,Math.max(.27,(ahead-.3)*1.05));
  }
  const pg=distance(npc.p,player);
  if(pg<1.18&&(player.x-npc.p.x)*x+(player.z-npc.p.z)*z>0){bend=Math.max(bend,.37);limit=Math.min(limit,.62);}
  const pace=Math.min(speed*limit,Math.sqrt(5*Math.max(0,remaining-.13)));
  const stride=Math.min(gap,mix(npc.speed,pace,pace>npc.speed?9:14,dt)*dt);
  const before=npc.p;
  const length=Math.hypot(1,bend);
  let after=move(before,(x+z*bend)*stride/length,(z-x*bend)*stride/length,.33);
  if(bend&&distance(after,before)<stride*.25)after=move(before,x*stride,z*stride,.33);
  npc.speed=distance(before,after)/dt;
  npc.p=after;
  if(npc.speed<.09&&time>=npc.pathTime){npc.destination=null;return;}
  const dir=Math.atan2(after.x-before.x,after.z-before.z);
  if(npc.speed>.12)npc.heading+=Math.max(-5.3*dt,Math.min(5.3*dt,angleDifference(npc.heading,dir)));
}
export function population(scene:Scene,seed:number) {
  const random=randomFrom(seed);
  const guardNames=["Patroller","Observer","Coordinator","Floater"];
  const guards=guardNames.map((name,i)=>{
    const n=agent(scene,name,routes[i][0],i,true,dcProfiles[i]);
    n.routeIndex=1+Math.floor(random()*2);
    n.active=i<3;
    n.rig.root.setEnabled(n.active);
    return n;
  });
  const crowd=Array.from({length:14},(_,i)=>{
    const initial=i===11||i===13 ? commons.gathering[i===11?0:1] : i<7 ? point(-13+i*4.2,-2.3+(i%3)*1.1+random()*3.0) : classPlaces[i%classPlaces.length];
    // Some seed-dependent forecourt arrivals used to start inside a planter.
    const p=[initial,point(initial.x,initial.z+1.4),point(initial.x,initial.z-2.8),point(initial.x,-6)].find(candidate=>open(candidate,.44))??initial;
    const n=agent(scene,"student "+i,p,i+1,false,studentProfiles[i]);
    n.routeIndex=Math.floor(random()*7);
    random(); // keep the same seeded opening roster layout and heading distribution
    n.heading=(random()-.5)*Math.PI*2;
    return n;
  });
  const activityPlan=newCampusActivity();
  let planAt=-1;
  let assignments:ReturnType<typeof activityPlan.update>=[];

  const questGivers=quests.map((quest,i)=>agent(scene,quest.title,point(quest.start.x+.45,quest.start.z+.67),i*2+1,false,supportProfiles[i]));
  const aide=agent(scene,'Academic aide',academicAide(0).p,4,false,supportProfiles[3]);
  questGivers.push(aide);

  function tick(run:Run,dt:number,crouch:boolean,sprinting:boolean,sound:Stimulus|null,holdPatrol=false,airHeight=0) {
    const lunch=phase(run.minute)==="Lunch";
    const time=run.elapsed;
    if(time>=planAt){
      assignments=activityPlan.update(run.minute,time,crowd.map(n=>n.p));
      planAt=time+.12;
    }
    let festMessage='';
    for (const [i,npc] of crowd.entries()) {
      const order=assignments[i],profile=npc.profile;
      const helping=i===11&&run.fest?.result==='active'&&run.fest.helper==='going';
      npc.activity=helping?'help':order.activity;
      npc.reservation=helping?'fest:helper':order.id;
      const goal=helping?fest.delivery:order.p;
      const west=i===0||i===2||i===4||i===6||i===7||i===8||i===9||i===10;
      // Split both directions of bell traffic over the two existing ramps.
      if(npc.via&&(npc.via.z>35)!==(goal.z>=39))npc.via=undefined;
      if(goal.z>=39&&npc.p.z<34&&npc.p.z>20)npc.via??=point(west?-21:22,38.5);
      else if(goal.z>=24&&goal.z<=33.5){
        if(npc.p.z>38)npc.via??=point(west?-21:22,26.15);
        else if(i<7&&npc.p.z<22.2)npc.via??=point(i<3?-1.22:1.21,23.3);
      }
      if(npc.via&&distance(npc.p,npc.via)<.56)npc.via=undefined;
      const hurrying=order.activity==='lecture'&&i%4===2&&distance(npc.p,goal)>5;
      const pace=helping?1.95:hurrying?2.55:lunch?2.1:profile.locomotionSet==='casual'?1.59:1.88;
      const before=npc.p;
      if(order.activity==='arrive'&&!helping){npc.speed=0;npc.destination=null;npc.path.length=0;}
      else walkStudent(npc,npc.via??goal,dt,time,pace,crowd,run.player);
      if(helping&&distance(npc.p,fest.delivery)<1.2)festMessage=arriveFestHelper(run)??festMessage;
      givePersonalSpace(npc,run.player,dt,crowd);
      npc.speed=distance(npc.p,before)/dt;
      const social=['commons','lawn','canteen','wait'].includes(order.activity);
      const neighbor=social?crowd.find(other=>other!==npc&&other.speed<.24&&distance(other.p,npc.p)<2.55):null;
      const idle=npc.speed<.20;
      if(idle&&distance(npc.p,goal)<.8){
        const facing=neighbor?Math.atan2(neighbor.p.x-npc.p.x,neighbor.p.z-npc.p.z):order.facing;
        npc.heading+=angleDifference(npc.heading,facing)*(1-Math.exp(-4*dt));
      }
      const gesture=helping?'carry':idle&&order.activity==='canteen'?'snack':idle&&neighbor?'talk':idle&&order.activity==='queue'&&i%2===0?'phone':idle&&(order.activity==='library'||order.activity==='lecture'&&i%4===0)?'look':undefined;
      npc.rig.pose(dt,npc.p,npc.heading,npc.speed,false,idle&&neighbor ? .13 : 0,distance(npc.p,run.player)<16,lod(npc.p,run.player),gesture);
    }
    for(const npc of questGivers){
      const nearby=distance(npc.p,run.player)<5;
      if(npc===aide){
        const duty=academicAide(run.minute);
        const before=npc.p;
        walkStudent(npc,duty.p,dt,time,1.63,crowd,run.player);
        givePersonalSpace(npc,run.player,dt,crowd);
        npc.speed=distance(npc.p,before)/dt;
        if(npc.speed<.19)npc.heading+=angleDifference(npc.heading,duty.facing)*(1-Math.exp(-3*dt));
        npc.rig.pose(dt,npc.p,npc.heading,npc.speed,false,0,distance(npc.p,run.player)<17,lod(npc.p,run.player),duty.activity==='lecture'?'talk':'look');
        continue;
      }
      givePersonalSpace(npc,run.player,dt);
      if(nearby)npc.heading=Math.atan2(run.player.x-npc.p.x,run.player.z-npc.p.z);
      npc.rig.pose(dt,npc.p,npc.heading,0,false,nearby?.16:0,distance(npc.p,run.player)<17,lod(npc.p,run.player),nearby?'talk':'look');
    }
    const near=crowd.filter(n=>distance(n.p,run.player)<4.5).length;
    let caught="";
    let danger=0;
    const perception:{id:string;p:Point;heading:number;state:Awareness;suspicion:number;range:number;liveSight:boolean;active:boolean}[]=[];
    for(const [i,npc] of guards.entries()) {
      if(i===3 && !npc.active && run.heat>=50) {
        npc.active=true;
        npc.rig.root.setEnabled(true);
      }
      if (!npc.active) continue;
      const m=npc.memory;
      const canSense=time>=run.graceUntil;
      const indoor=zone(npc.p)==="Academic"||zone(npc.p)==="Classroom"||zone(npc.p)==="Library";
      const rangeBonus=i===1?3:0;
      const range=(indoor?tuning.vision.indoor:tuning.vision.outdoor)+rangeBonus;
      const visible=perceive(m,npc.p,npc.heading,run.player,time,dt,{
        crouched:crouch&&airHeight<.05,airHeight,indoor,
        multiplier:canSense?exposure(run,near,sprinting):0,sound:canSense?sound:null,cool:effectOn(run,"cool"),rangeBonus
      });
      perception.push({id:npc.name,p:{...npc.p},heading:npc.heading,state:m.state,suspicion:m.suspicion,range,liveSight:m.liveSight,active:true});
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
      } else if(!holdPatrol)walk(npc,goal,dt,time,1.65+(i===1?-.25:i===3?.42:0)+run.heat/145);
      npc.rig.pose(dt,npc.p,npc.heading,npc.speed,false,visible && m.suspicion>22 ? .55 : 0,distance(npc.p,run.player)<22,lod(npc.p,run.player),m.state==='SEARCH'?'look':m.state==='CONFRONT'||m.state==='APPROACH'?'question':i===1&&npc.speed<.1?'look':undefined);
      danger=Math.max(danger,m.suspicion);
    }
    return {caught,danger,crowd:near,festMessage,perception,heardOnly:guards.some(n=>n.active&&n.memory.suspicion>=20&&n.memory.sense==='hearing')&&!guards.some(n=>n.active&&n.memory.suspicion>=20&&n.memory.liveSight)};
  }
  for(const n of [...crowd,...guards,...questGivers]) n.rig.pose(1,n.p,n.heading,0,false,0,distance(n.p,point(0,-14))<11,lod(n.p,point(0,-14)));
  return {crowd,guards,support:questGivers,tick,dispose:()=>[...crowd,...guards,...questGivers].forEach(n=>n.rig.dispose())};
}
