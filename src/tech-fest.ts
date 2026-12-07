import type { Run } from './rules.ts';
import { commons } from './data/plan.ts';
import schedule from './data/schedule.json' with { type:'json' };
import { tuning } from './data/tuning.ts';
import { distance, point, zone, type Point } from './site.ts';

export type FestRoute='volunteer'|'fast'|'social';
export type FestAction='adapter'|'poster'|'deliver'|'helper'|'cable';
export type FestState={route:FestRoute;result:'active'|'full'|'partial'|'abandoned'|'expired';cargo:'adapter'|'poster'|null;delivered:number;cable:boolean;helper:'idle'|'going'|'arrived';startCatches:number;shortcut:boolean;rewarded:boolean;deadline?:number};
export const fest={title:'Tech Fest · Last-Minute Setup',opens:690,early:780,ends:840,adapter:point(-10,31.15),serviceAdapter:point(22,31.7),serviceRamp:point(22,35.95),poster:point(22.8,47.25),delivery:point(29.5,63.4),helper:{...commons.gathering[0]},cable:point(11.4,56.9)} as const;
export const routesFest={volunteer:'Volunteer route',fast:'Fast route',social:'Social route'} as const;
const bits={adapter:1,poster:2};
const near=(a:Point,b:Point)=>distance(a,b)<=2.35;
export function allowSocial(run:Run){return run.cred>=10||(run.techRep??0)>0;}
export function festOffer(run:Run){return !run.fest&&run.minute>=fest.opens&&run.minute<tuning.techFest.offerUntil;}
export function proposedFestDeadline(run:Run,route:FestRoute){
  const seconds=run.pace==='express'?schedule.expressDaySeconds:schedule.realDaySeconds;
  const window=tuning.techFest.minimumSeconds[route]*(schedule.dayEnd-schedule.dayStart)/seconds;
  return Math.min(tuning.techFest.latestDelivery,Math.max(fest.ends,Math.ceil((run.minute+window)/5)*5));
}
// v1 saves already on a route keep the 14:00 deadline they originally accepted.
export function festDeadline(run:Run){return run.fest?.deadline??fest.ends;}
export function beginFest(run:Run,route:FestRoute){
  if(!festOffer(run)||!Object.hasOwn(routesFest,route)||route==='social'&&!allowSocial(run))return false;
  run.fest={route,result:'active',cargo:null,delivered:0,cable:false,helper:'idle',startCatches:run.catches,shortcut:false,rewarded:false,deadline:proposedFestDeadline(run,route)};return true;
}
export function festTarget(run:Run):{p:Point;action:FestAction;label:string}|null{
  const f=run.fest;
  if(!f||f.result!=='active')return null;
  if(f.cargo)return {p:fest.delivery,action:'deliver',label:`Deliver ${f.cargo==='adapter'?'projector adapter':'poster roll'}`};
  if(f.route==='social'&&f.helper==='idle')return {p:fest.helper,action:'helper',label:'Ask club friend to carry the adapter'};
  if(f.route!=='social'&&!(f.delivered&1))return {p:f.route==='fast'?fest.serviceAdapter:fest.adapter,action:'adapter',label:f.route==='fast'?'Collect pre-staged adapter (service route)':'Collect projector adapter'};
  if(!(f.delivered&2))return {p:fest.poster,action:'poster',label:'Collect poster roll'};
  if(f.route==='social'&&f.helper!=='idle')return {p:fest.delivery,action:'deliver',label:f.helper==='arrived'?'Check in the adapter':'Meet your helper at Block 1'};
  return null;
}
export function festTargetAt(run:Run){
  if(run.fest?.result!=='active')return null;
  const primary=festTarget(run);
  if(primary&&near(run.player,primary.p))return primary;
  if(!run.fest.cable&&near(run.player,fest.cable))return {p:fest.cable,action:'cable' as const,label:'Take optional spare cable'};
  return null;
}
function settle(run:Run,result:FestState['result']){
  const f=run.fest;
  if(!f||f.rewarded||f.result!=='active')return '';
  f.result=result;f.rewarded=true;f.cargo=null;
  if(result==='abandoned'||result==='expired')return result==='expired'?'Tech Fest closed with no deliveries.':'Left Tech Fest setup. No penalty.';
  const full=result==='full',early=run.minute<fest.early;
  const clean=run.catches===f.startCatches;
  const coins=(full?34:13)+(full&&early?9:0)+(f.cable?7:0)-(clean?0:5);
  const cred=(full?12:5)+(f.route==='volunteer'?4:0);
  run.coins+=coins;run.cred+=cred;
  run.techRep=(run.techRep??0)+(full?2:1)+(f.cable?1:0);
  if(full&&early&&clean&&f.shortcut){run.score+=28;run.windowScore+=28;}
  return `Tech Fest · ${full?'setup complete':'partial delivery'} · +${coins} coins · +${cred} Cred${f.cable?' · Spare cable bonus':''}${clean?'':' · Recovery bonus reduced'}`;
}
export function abandonFest(run:Run){return settle(run,'abandoned');}
export function festClock(run:Run){
  return run.minute>=festDeadline(run)&&run.fest?.result==='active'?settle(run,run.fest.delivered?'partial':'expired'):'';
}
export function actFest(run:Run,action:FestAction){
  const f=run.fest;const target=festTargetAt(run);
  if(!f||f.result!=='active'||target?.action!==action)return '';
  if(action==='cable'){f.cable=true;return 'Spare cable packed. The event crew will remember that.';}
  if(action==='helper'){f.helper='going';return 'Your friend is taking the adapter to Block 1. Pick up the posters.';}
  if(action==='adapter'||action==='poster'){f.cargo=action;return action==='adapter'?'Adapter packed · carrying speed reduced.':'Poster roll collected · carrying speed reduced.';}
  if(f.cargo){f.delivered|=bits[f.cargo];f.cargo=null;}
  if(f.helper==='arrived')f.delivered|=1;
  if(f.delivered===3)return settle(run,'full');
  return f.route==='social'&&f.delivered===2?'Poster roll delivered. Your friend will check in the adapter when they arrive.':'Item delivered. One item still needed.';
}
export function markShortcut(run:Run){
  const f=run.fest;
  if(f?.result!=='active'||f.route!=='fast'||f.cargo!=='adapter'||f.shortcut||!near(run.player,fest.serviceRamp))return false;
  f.shortcut=true;run.heat=Math.min(100,run.heat+6);run.bestHeat=Math.max(run.bestHeat,run.heat);return true;
}
export function arriveFestHelper(run:Run){
  if(run.fest?.result!=='active'||run.fest.helper!=='going')return;
  run.fest.helper='arrived';
  // The friend physically arrives before the carried adapter is credited.
  run.fest.delivered|=1;
  if(run.fest.delivered===3)return settle(run,'full');
  return 'Your friend dropped off the projector adapter.';
}
export function festSpeed(run:Run,crowd:number){
  if(run.fest?.result!=='active')return 1;
  const carry=run.fest.cargo?.length ? .84:1;
  return carry*(run.minute>=fest.early&&zone(run.player)==='Canteen'&&crowd>=2?.82:1);
}
export function festExposure(run:Run,crowd:number){
  const f=run.fest;
  if(f?.result!=='active')return 1;
  const district=zone(run.player);
  if(f.route==='volunteer'&&['Inner Court','Block 1','Academic','Classroom','Canteen'].includes(district))return .73;
  if(f.route==='social'&&f.helper!=='idle'&&crowd>=2)return .72;
  return 1;
}
export function validFest(f:unknown):f is FestState{
  if(!f||typeof f!=='object')return false;
  const s=f as FestState;
  return ['volunteer','fast','social'].includes(s.route)&&['active','full','partial','abandoned','expired'].includes(s.result)&&
    [null,'adapter','poster'].includes(s.cargo)&&[0,1,2,3].includes(s.delivered)&&['idle','going','arrived'].includes(s.helper)&&Number.isInteger(s.startCatches)&&s.startCatches>=0&&
    (s.deadline===undefined||Number.isInteger(s.deadline)&&s.deadline>=fest.ends&&s.deadline<=tuning.techFest.latestDelivery)&&
    typeof s.cable==='boolean'&&typeof s.shortcut==='boolean'&&s.rewarded===(s.result!=='active');
}
