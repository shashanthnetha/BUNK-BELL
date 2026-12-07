import type { Scene } from "@babylonjs/core/scene.js";
import { person } from "./student.ts";
import { commons } from "./data/plan.ts";
import { dcProfiles, studentProfiles, supportProfiles, type StudentProfile } from './data/roster.ts';
import { distance, floor, lunchRoutes, move, point, quests, routes, zone, type Point } from "./site.ts";
import { findPath } from "./navigation.ts";
import { freshMemory, perceive, type Stimulus } from "./stealth.ts";
import { arriveFestHelper, fest } from './tech-fest.ts';
import { effectOn, exposure, phase, randomFrom, slot, type Run } from "./rules.ts";

type Agent = {
  name:string; p:Point; heading:number; routeIndex:number; variant:number; path:Point[];
  pathTime:number; destination:Point|null; memory:ReturnType<typeof freshMemory>; rig:ReturnType<typeof person>;
  speed:number; active:boolean; wait:number; profile:StudentProfile;
};
function agent(scene:Scene,name:string,p:Point,variant:number,dc:boolean,profile:StudentProfile):Agent {
  return {name,p:{...p},heading:0,routeIndex:0,variant,path:[],pathTime:0,destination:null,memory:freshMemory(),rig:person(scene,name,variant,dc,false,profile),speed:0,active:true,wait:0,profile};
}
function lod(p:Point,player:Point){const d=distance(p,player);return d<21?'near':d<45?'mid':'far';}
function givePersonalSpace(npc:Agent,player:Point,dt:number,others:readonly Agent[]=[]){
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
  npc.p=move(npc.p,Math.sin(angle)*step,Math.cos(angle)*step,.29);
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
const rearLunch=[point(15.8,45.1),point(19.7,49.9),point(22.6,50.38),point(24.9,49.4),point(19.6,45.1),point(26.1,45.15),point(27.1,49.9),point(15.95,49.25)];
const lunchPlaces=[point(-19.2,6.2),point(-22,7.6),point(-25,7.2),point(-27,5),point(-25.3,0),point(-20.8,-1.1),point(-15.9,4.6),point(20.3,8),point(23.4,7.8),point(19,4.7)];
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
    const p=i===11||i===13 ? commons.gathering[i===11?0:1] : i<7 ? point(-13+i*4.2,-2.3+(i%3)*1.1+random()*3.0) : classPlaces[i%classPlaces.length];
    const n=agent(scene,"student "+i,p,i+1,false,studentProfiles[i]);
    n.routeIndex=Math.floor(random()*7);
    n.wait=.75+random()*6;
    n.heading=(random()-.5)*Math.PI*2;
    return n;
  });

  const questGivers=quests.map((quest,i)=>agent(scene,quest.title,point(quest.start.x+.45,quest.start.z+.67),i*2+1,false,supportProfiles[i]));
  questGivers.push(agent(scene,'Library peer',point(10.35,59.6),4,false,supportProfiles[3]));

  function tick(run:Run,dt:number,crouch:boolean,sprinting:boolean,sound:Stimulus|null,holdPatrol=false) {
    const lunch=phase(run.minute)==="Lunch";
    const time=run.elapsed;
    const crowdPeriod=slot(run.minute)?.start??780;
    let festMessage='';
    for (const [i,npc] of crowd.entries()) {
      const index=(i+Math.floor(time/17)+Math.floor(crowdPeriod/60))%(lunch?lunchPlaces.length:classPlaces.length);
      const list=lunch?lunchPlaces:classPlaces;
      const rear=rearLunch[(Math.floor(i/2)+Math.floor(time/24))%rearLunch.length];
      const atCommons=i===11||i===13||(lunch&&i===9);
      const goal=atCommons?commons.gathering[i===11?0:i===13?1:2]:lunch&&i%2===0?rear:!lunch && i%5===0 ? [point(-15,13), point(13,17), point(12,-5), point(-14,-1)][(i+Math.floor(time/13))%4] : list[index];
      const profile=npc.profile;
      const outing=!lunch&&!atCommons&&time>22&&Math.floor(time/29)%3===1
        ? profile.scheduleProfile==='athletics'?(i%2?point(57,33):point(25,5))
          :profile.scheduleProfile==='library'?point(7.9,58.5)
          :profile.scheduleProfile==='garden'?point(-17,43.5):null:null;
      const helping=i===11&&run.fest?.result==='active'&&run.fest.helper!=='idle';
      if(helping){
        walk(npc,fest.delivery,dt,time,1.95);
        if(distance(npc.p,fest.delivery)<1.2)festMessage=arriveFestHelper(run)??festMessage;
      }else if (time>npc.wait || lunch) walk(npc,outing??goal,dt,time,lunch?2.3:profile.locomotionSet==='brisk'?1.82:profile.locomotionSet==='athletic'?1.95:1.51);
      givePersonalSpace(npc,run.player,dt,crowd);
      const neighbor=profile.idleSet==='social'?crowd.find(other=>other!==npc&&distance(other.p,npc.p)<2.35):null;
      if(npc.speed<.1&&neighbor)npc.heading=Math.atan2(neighbor.p.x-npc.p.x,neighbor.p.z-npc.p.z);
      const activity=helping&&run.fest?.helper==='going'?'carry':neighbor?'talk':profile.personality==='FOCUSED'||profile.personality==='QUIET'?'phone':undefined;
      npc.rig.pose(dt,npc.p,npc.heading,npc.speed,false,npc.speed<.1&&neighbor ? .13 : 0,distance(npc.p,run.player)<16,lod(npc.p,run.player),activity);
    }
    for(const npc of questGivers){
      const nearby=distance(npc.p,run.player)<5;
      givePersonalSpace(npc,run.player,dt);
      if(nearby)npc.heading=Math.atan2(run.player.x-npc.p.x,run.player.z-npc.p.z);
      npc.rig.pose(dt,npc.p,npc.heading,0,false,nearby?.16:0,distance(npc.p,run.player)<17,lod(npc.p,run.player),nearby?'talk':npc===questGivers[3]?'phone':'look');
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
      } else if(!holdPatrol)walk(npc,goal,dt,time,1.65+(i===1?-.25:i===3?.42:0)+run.heat/145);
      npc.rig.pose(dt,npc.p,npc.heading,npc.speed,false,visible && m.suspicion>22 ? .55 : 0,distance(npc.p,run.player)<22,lod(npc.p,run.player),m.state==='SEARCH'?'look':m.state==='CONFRONT'||m.state==='APPROACH'?'question':i===1&&npc.speed<.1?'look':undefined);
      danger=Math.max(danger,m.suspicion);
    }
    return {caught,danger,crowd:near,festMessage,heardOnly:guards.some(n=>n.active&&n.memory.suspicion>=20&&n.memory.sense==='hearing')&&!guards.some(n=>n.active&&n.memory.suspicion>=20&&n.memory.liveSight)};
  }
  for(const n of [...crowd,...guards,...questGivers]) n.rig.pose(1,n.p,n.heading,0,false,0,distance(n.p,point(0,-14))<11,lod(n.p,point(0,-14)));
  return {crowd,guards,support:questGivers,tick,dispose:()=>[...crowd,...guards,...questGivers].forEach(n=>n.rig.dispose())};
}
