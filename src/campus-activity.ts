import schedule from './data/schedule.json' with {type:'json'};
import { commons } from './data/plan.ts';
import { point, distance, type Point } from './site.ts';

export type CampusActivity='arrive'|'wait'|'lecture'|'queue'|'canteen'|'commons'|'lawn'|'library'|'kiosk'|'help';
export type Anchor={id:string;p:Point;activity:CampusActivity;facing:number};
const anchor=(id:string,x:number,z:number,activity:CampusActivity,facing=0):Anchor=>({id,p:point(x,z),activity,facing});
const assigned=(prefix:string,activity:CampusActivity,positions:readonly (readonly [number,number,number?])[])=>positions.map(([x,z,facing],i)=>anchor(`${prefix}:${i}`,x,z,activity,facing));
// Fictional ground-floor teaching spaces. Each student has a distinct slot rather
// than picking a random position in the hall. The clock is the source of truth.
const lectures=assigned('lecture','lecture',[[-11.4,30.4],[-7.1,30.2],[-9.9,32],[-5.15,31.9],[.5,31.7],[3.3,32],[5.8,31.4],[13.7,31.5],[15.2,31.5],[17,31.3],[22.05,30.4],[24.6,32],[25.65,30.25],[4.3,29.2]]);
const waits=assigned('landing','wait',[[-15.9,26.2],[-13.4,26.25],[-11.6,26.2],[-8.9,26.25],[-5.5,26.2],[-2.4,26.2],[2.2,26.2],[13.95,26.2],[15.35,26.25],[12.1,26.25],[16.55,26.25],[22.2,26.2],[20.1,26.2],[24.5,26.2]]);
const meals=assigned('dining','canteen',[[16.1,45.05,.6],[18.55,44.95,-.5],[19.55,47.05,-1.15],[25.25,47.05,1],[23.9,48.65,-1.57],[21.45,50.05,1.57],[27.2,50,-1.57]]);
// Fictional teaching aide, reusing one existing support actor, not an extra draw slot.
const aideStops=[anchor('aide:doors',-6.1,25.45,'wait',.8),anchor('aide:lecture',-8.55,31.55,'lecture',Math.PI),anchor('aide:returns',10.35,59.6,'library',-1.6)];
export function academicAide(minute:number){
  if(minute<schedule.dayStart+6||minute>=schedule.lunchEnd&&minute<schedule.lunchEnd+10)return aideStops[0];
  if(minute>=schedule.lunchStart+12&&minute<schedule.lunchEnd)return aideStops[2];
  return aideStops[1];
}
export const queueAnchors=assigned('service','queue',Array.from({length:7},(_,i)=>[26.58,50.3-i*1.06,0] as const));
const commonsSlots=commons.gathering.map((p,i)=>anchor(`commons:${i}`,p.x,p.z,'commons',i===0?1.1:-1.1));
const lunchElsewhere:Partial<Record<number,Anchor>>={
  7:anchor('lawn:reading',-17.7,43.5,'lawn',1.15),8:anchor('lawn:friends',-16.25,44.1,'lawn',-1.75),
  9:commonsSlots[2],10:anchor('library:browse',7.9,58.5,'library',-.35),
  11:commonsSlots[0],12:anchor('chai:regular',-22.15,7.45,'kiosk',0),13:commonsSlots[1],
};
// Sparse departures spread out people who share a corridor, not just the cohorts.
const stagger=[0.2,2.4,4.7,7.05,9.4,11.6,13.8,1.3,5.85,8.2,10.5,0,12.7,0];
const release=(i:number)=>schedule.lunchStart+stagger[i];
const recall=(i:number)=>schedule.lunchEnd+stagger[(i+5)%14];
const morningLeave=(i:number)=>schedule.dayStart+1.4+stagger[i]*.62;
export function activityAnchors(){return [...lectures,...waits,...meals,...queueAnchors,...aideStops,...Object.values(lunchElsewhere)].filter((a):a is Anchor=>!!a);}
export function newCampusActivity(){
  const served=new Set<number>();
  let headAt:number|null=null,head=-1;
  return {
    update(minute:number,elapsed:number,positions:readonly Point[]){
      const line=meals.flatMap((_,i)=>minute>=release(i)&&minute<recall(i)&&!served.has(i)?[i]:[]);
      const front=line[0]??-1;
      if(front!==head){head=front;headAt=null;}
      if(front>=0){
        if(distance(positions[front],queueAnchors[0].p)<.62){
          headAt??=elapsed;
          if(elapsed-headAt>=4.5){served.add(front);line.shift();headAt=null;}
        }else headAt=null;
      }
      const reservations=new Map(line.map((id,rank)=>[id,queueAnchors[rank]]));
      return positions.map((p,i):Anchor=>{
        if(i===11||i===13)return lunchElsewhere[i]!;
        if(minute<release(i)){
          if(minute<morningLeave(i)&&i<7)return {id:`arrival:${i}`,p,activity:'arrive',facing:0};
          return minute<morningLeave(i)+9?waits[i]:lectures[i];
        }
        if(minute<recall(i))return reservations.get(i)??meals[i]??lunchElsewhere[i]!;
        return minute<recall(i)+7?waits[i]:lectures[i];
      });
    }
  };
}
