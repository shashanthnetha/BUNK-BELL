import { footprints } from './data/world.ts';
import { distance, point, zone, type Point } from './site.ts';
import type { Run } from './rules.ts';

const at=(key:keyof typeof footprints,x=0,z=0)=>point(footprints[key].x+x,footprints[key].z+z);
export const campusJobs=[
  {id:'relay',title:'Library Relay',color:'#abcfd6',anchor:at('commons',3.8,-1.3),end:at('rearWalk',-8.3,2),reward:32,track:'Student Network',
    brief:'Recover the study packet from either stack. Return it to the court handoff before the runners leave.',
    choices:['Rear stacks · quiet route','Reading annex · academic detour']},
  {id:'rush',title:'Canteen Rush',color:'#efb689',anchor:at('dining',1,-3),end:at('basketball',4,10.3),reward:35,track:'Campus Crew',
    brief:'Take the sports order. Lunch shifts collection to the queue; after pickup, deliver while it is warm.',
    choices:['Queue / table service · crowd cover','Side counter · quicker pickup, louder handling']},
  {id:'attendance',title:'Attendance Rescue',color:'#e5d3a4',anchor:at('crossPath',-24.5,1.2),end:at('rearWalk',17.7,-.2),reward:38,track:'Faculty Trust',
    brief:'During class, pick up the spare sign-in slip and bring it to the rear-walk aide. A faculty referral is available through the Student Network.',
    choices:['Spare slip · quiet classroom route','Referral · public corridor and legitimate cover']},
] as const;
export type CampusJobId=typeof campusJobs[number]['id'];
export type CampusJobState={stage:0|1|2; route:0|1; due:number; outcome:'active'|'complete'|'expired'|'left'; lunch:boolean; startedCatches:number; cargoDue?:number};
export type CampusProfile=Partial<Record<CampusJobId,true>>;
export const profileKey='bunk-bell.contacts.v1';
export const cleanContacts=(input:unknown):CampusProfile=>{
  if(!input||typeof input!=='object')return {};
  return Object.fromEntries(campusJobs.filter(j=>(input as CampusProfile)[j.id]===true).map(j=>[j.id,true]));
};
export function validateCampusJobs(input:unknown){
  if(!input||typeof input!=='object')return {};
  const result: Partial<Record<CampusJobId,CampusJobState>>={};
  for(const {id} of campusJobs){
    const r=(input as typeof result)[id];
    if(r&&[0,1,2].includes(r.stage)&&[0,1].includes(r.route)&&Number.isFinite(r.due)&&r.due>=0&&typeof r.lunch==='boolean'&&Number.isSafeInteger(r.startedCatches)&&r.startedCatches>=0&&['active','complete','expired','left'].includes(r.outcome)&&(r.cargoDue===undefined||Number.isFinite(r.cargoDue)))result[id]=r;
  }
  return result;
}
const lunch=(minute:number)=>minute>=780&&minute<840;
export const offered=(run:Run,id:CampusJobId)=>run.minute<948&&!run.campusJobs?.[id]&&(id!=='attendance'||!lunch(run.minute));
export const canChoose=(run:Run,id:CampusJobId,route:number)=>route===0||route===1&&(id!=='attendance'||!!run.contacts?.relay);
export function beginCampusJob(run:Run,id:CampusJobId,route:0|1){
  const job=campusJobs.find(j=>j.id===id);
  if(!job||!offered(run,id)||!canChoose(run,id,route)||distance(run.player,job.anchor)>2.5)return false;
  (run.campusJobs??={})[id]={stage:0,route,due:run.elapsed+(id==='rush'?95:120),outcome:'active',lunch:lunch(run.minute),startedCatches:run.catches};
  run.trackedCampus=id;return true;
}
const service=(s:CampusJobState)=>s.lunch?point(25.6,49.2):point(21.4,49.4);
export function campusJobTarget(run:Run,id:CampusJobId):{p:Point;label:string}|undefined{
  const j=campusJobs.find(j=>j.id===id),s=run.campusJobs?.[id];
  if(!j||s?.outcome!=='active')return;
  if(s.stage===2||s.stage===1&&id!=='relay')return {p:j.end,label:id==='rush'?'Deliver the warm order':id==='attendance'?'Give the slip to the rear-walk aide':'Hand off the checked packet'};
  if(s.stage===1)return {p:at('commons',.1,-.7),label:'Check the packet at Commons'};
  if(id==='relay')return s.route?{p:point(16,30),label:'Collect the annex packet'}:{p:at('library',-2.5,-2),label:'Collect the rear-stack packet'};
  if(id==='rush')return s.route?{p:at('dining',4,-4.7),label:'Pick up from the side counter'}:{p:service(s),label:s.lunch?'Queue pickup · stay with the lunch crowd':'Collect the advance order'};
  return s.route?{p:point(1.8,31),label:'Pick up your referred slip'}:{p:point(-5.8,31),label:'Collect the spare slip'};
}
export function expireCampusJobs(run:Run){
  const messages:string[]=[];
  for(const j of campusJobs){
    const s=run.campusJobs?.[j.id];
    if(s?.outcome!=='active')continue;
    if(run.elapsed<s.due&&(s.cargoDue===undefined||run.elapsed<s.cargoDue)&&run.minute<960)continue;
    s.outcome='expired';messages.push(`${j.title} expired · no penalty. Your shift continues.`);
  }
  return messages;
}
export function leaveCampusJob(run:Run,id:CampusJobId){
  const s=run.campusJobs?.[id];if(s?.outcome!=='active')return false;
  s.outcome='left';return true;
}
export function campusJobAction(run:Run,id:CampusJobId,crowd=0){
  const j=campusJobs.find(j=>j.id===id),s=run.campusJobs?.[id];
  if(!j||!s||s.outcome!=='active')return null;
  const target=campusJobTarget(run,id);
  if(!target||distance(run.player,target.p)>2.25)return null;
  const expired=expireCampusJobs(run);
  if((s.outcome as string)==='expired')return {message:expired.find(m=>m.startsWith(j.title))??'The window closed.',cue:'fail'} as const;
  if(s.stage===0){
    s.stage=1;
    if(id==='rush')s.cargoDue=Math.min(s.due,run.elapsed+(s.route?33:s.lunch?44:39)+(run.contacts?.rush?6:0));
    return {message:id==='rush'?`Order packed · ${Math.ceil(s.cargoDue!-run.elapsed)}s to the sports bench${s.lunch&&!s.route&&crowd>=2?' · crowd cover':''}`:`${j.title} · item collected`,cue:'tap',noise:id==='rush'&&s.route} as const;
  }
  if(id==='relay'&&s.stage===1){s.stage=2;return {message:'Packet checked · take it to the court handoff.',cue:'tap'} as const;}
  s.outcome='complete';
  const first=!run.contacts?.[id];
  (run.contacts??={})[id]=true;
  const clean=id==='attendance'&&run.catches===s.startedCatches&&run.heat<25;
  const payment=j.reward+(clean?8:0);
  run.coins+=payment;run.cred+=10;run.lastActive=run.elapsed;
  return {message:`${j.title} complete · +${payment} coins · +10 Cred${first?` · ${j.track} unlocked`:''}${clean?' · clean handoff bonus':''}`,cue:'reward'} as const;
}
export function trackedCampusJob(run:Run){
  const job=campusJobs.find(j=>j.id===run.trackedCampus&&run.campusJobs?.[j.id]?.outcome==='active')??campusJobs.find(j=>run.campusJobs?.[j.id]?.outcome==='active');
  return job&&{job,target:campusJobTarget(run,job.id)!,state:run.campusJobs![job.id]!};
}
export function campusJobExposure(run:Run,crowd:number){
  const active=(id:CampusJobId)=>{const s=run.campusJobs?.[id];return s?.outcome==='active'&&s.stage>0?s:null;};
  const area=zone(run.player),relay=active('relay'),rush=active('rush'),attendance=active('attendance');
  if(relay&&['Library','Inner Court'].includes(area))return .77;
  if(rush&&rush.lunch&&!rush.route&&crowd>=2&&area==='Canteen')return .80;
  if(attendance&&attendance.route&&['Academic','Inner Court'].includes(area))return run.contacts?.attendance?.72:.82;
  return 1;
}