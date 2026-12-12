import config from "./data/schedule.json" with { type:"json" };
import { items, tuning, type Item } from "./data/tuning.ts";
import { inside, worldLandmarks } from './data/world.ts';
import { campusJobExposure, cleanContacts, validateCampusJobs, type CampusJobId, type CampusJobState, type CampusProfile } from './campus-jobs.ts';
import { dayModifiers, eventDayFor, eventDays, type EventDay } from './event-day.ts';
import { festExposure, validFest, type FestState } from './tech-fest.ts';
import { commonsCheckIn, distance, pulses, quests, recovery, restorePosition, spawn, zone, type Point } from "./site.ts";

export type Pace = "standard" | "express";
export type Phase = "Class" | "Lunch" | "Done";
type Pulse = { stock:number; next:number };
export interface Run {
  version:1; seed:number; pace:Pace; elapsed:number; minute:number;
  player:Point; heading:number; score:number; windowScore:number; coins:number; cred:number;
  heat:number; catches:number; graceUntil:number; visited:string[];
  quest:number[]; nodes:Pulse[]; inventory:Item[]; effect:{id:Item; expires:number}|null;
  commonsWindow?:number; discovered?:string[]; trackedQuest?:number; fest?:FestState; techRep?:number;
  campusJobs?:Partial<Record<CampusJobId,CampusJobState>>; trackedCampus?:CampusJobId; contacts?:CampusProfile;
  lastAnchor:Point; lastActive:number; lastDistraction:number; distance:number; windows:number; bestHeat:number;
  /** Between-shift unlocks applied to this run, and the bag size they imply. */
  unlocks?:string[]; bag?:number;
  /** The seeded event day for this shift, and how far its own script has run. */
  eventDay?:EventDay; eventStage?:number;
}
export const runKey="bunk-bell.run.v1";
export const phase = (minute:number):Phase => minute>=config.dayEnd ? "Done" : minute>=config.lunchStart && minute<config.lunchEnd ? "Lunch" : "Class";
export const slot = (minute:number) => config.classSlots.find(period => minute>=period.start && minute<period.end);
export const nextBell = (minute:number) => slot(minute)?.end ?? config.lunchEnd;
export const clock = (minute:number) => `${Math.floor(minute/60).toString().padStart(2,"0")}:${Math.floor(minute%60).toString().padStart(2,"0")}`;
export const scored = (run:Run) => Math.floor(run.score);
export const effectOn = (run:Run,id:Item) => run.effect?.id===id && run.effect.expires>run.elapsed;
export const multiplier = (run:Run) => (1+run.heat/150)*Math.max(0.25,1-Math.max(0,run.elapsed-run.lastActive-tuning.idleAfter)/16);

export function createRun(seed:number,pace:Pace="standard"):Run {
  return {
    version:1,seed,pace,elapsed:0,minute:config.dayStart,player:{...spawn},heading:0,score:0,windowScore:0,
    coins:20,cred:0,heat:0,catches:0,graceUntil:10,visited:[zone(spawn)],quest:quests.map(()=>0),
    discovered:[],nodes:pulses.map(()=>({stock:1,next:tuning.pulse.interval})),inventory:[],effect:null,lastAnchor:{...spawn},
    lastActive:0,lastDistraction:-30,distance:0,windows:0,bestHeat:0,
    eventDay:eventDayFor(seed),eventStage:0
  };
}

type ClockEvent="CLASS_WINDOW_START"|"CLASS_WINDOW_END"|"LUNCH_START"|"LUNCH_END"|"DAY_END"|"BELL";
const eventsByMinute=new Map<number,ClockEvent[]>();
function scheduleEvent(minute:number,event:ClockEvent) {
  const events=eventsByMinute.get(minute)??[];
  events.push(event);
  eventsByMinute.set(minute,events);
}
config.classSlots.forEach(period=>scheduleEvent(period.end,"CLASS_WINDOW_END"));
scheduleEvent(config.lunchStart,"LUNCH_START");
scheduleEvent(config.lunchEnd,"LUNCH_END");
config.classSlots.forEach(period=>scheduleEvent(period.start,"CLASS_WINDOW_START"));
scheduleEvent(config.dayEnd,"DAY_END");
const boundaries=[...eventsByMinute.entries()].sort(([a],[b])=>a-b);

export function advanceTime(run:Run,minutes:number) {
  const before=run.minute;
  run.minute=Math.min(config.dayEnd,before+minutes);
  const events:ClockEvent[]=[];
  for(const [minute,boundary] of boundaries) {
    if(minute<=before || minute>run.minute)continue;
    if(boundary.includes("CLASS_WINDOW_END")){
      run.windows++;
      run.windowScore=0;
    }
    events.push(...boundary,"BELL");
  }
  return events;
}

export function tickRun(run:Run,dt:number,player:Point,moved:number) {
  if (phase(run.minute)==="Done") return [];
  run.elapsed+=dt;
  run.distance+=moved;
  run.player=player;
  const bell=advanceTime(run,dt*(config.dayEnd-config.dayStart)/(run.pace==="standard" ? config.realDaySeconds : config.expressDaySeconds));
  const area=zone(player);
  if (!run.visited.includes(area)) run.visited.push(area);
  const discovery=run.discovered??=[];
  for(const l of worldLandmarks)if(l.discoverable&&!discovery.includes(l.id)){
    const b=l.worldBounds;
    if(inside({...b,w:b.w+10,d:b.d+10},player))discovery.push(l.id);
  }
  if (distance(run.lastAnchor,player)>3) {
    run.lastActive=run.elapsed;
    run.lastAnchor={...player};
  }
  if (phase(run.minute)==="Class" && area!=="Classroom") {
    const gain=dt*tuning.baseScore*multiplier(run);
    run.score+=gain;
    run.windowScore+=gain;
  }
  run.heat=Math.max(0,run.heat-dt*(phase(run.minute)==="Lunch" ? 0.32 : 0.065));
  if (run.effect && run.effect.expires<=run.elapsed) run.effect=null;
  for (let i=0;i<run.nodes.length;i++) {
    const node=run.nodes[i];
    while (run.elapsed>=node.next) {
      const hot=Math.floor(node.next/120)%run.nodes.length;
      node.stock=Math.min(tuning.pulse.capacity,node.stock+1);
      node.next+=tuning.pulse.interval*(hot===i ? 1 : 1.35);
    }
  }
  return bell;
}

export function questPosition(run:Run,index:number) {
  const definition=quests[index];
  return [definition.start,definition.pickup,definition.end][run.quest[index]];
}

export function workQuest(run:Run,index:number) {
  const current=run.quest[index];
  const quest=quests[index];
  const location=quest && questPosition(run,index);
  if (!location || distance(run.player,location)>2.5) return "";
  run.quest[index]++;
  if(current===0)run.trackedQuest=index;
  if(current===2&&run.trackedQuest===index)delete run.trackedQuest;
  run.lastActive=run.elapsed;
  if (current===0) return quest.instruction;
  if (current===1) return `Picked up the ${quest.prop}. Context earned: ${quest.role}.`;
  run.coins+=quest.reward;
  run.cred+=10;
  return `${quest.title} complete · +${quest.reward} coins · +10 Cred`;
}

export function commonsStatus(run:Run,awareness=0) {
  if (phase(run.minute)==="Done") return {label:"Commons is closed",available:false};
  if (run.cred<tuning.commons.cred) return {label:"Commons · Finish a campus job first",available:false};
  if (awareness>=tuning.commons.awarenessLimit) return {label:"Commons · Lose attention first",available:false};
  if (run.commonsWindow===nextBell(run.minute)) return {label:"Commons · Available after the next bell",available:false};
  if (run.heat<1) return {label:"Commons · No Heat to clear",available:false};
  const amount=phase(run.minute)==="Lunch"?tuning.commons.lunchHeat:tuning.commons.breakHeat;
  return {label:`Check in at Commons · up to −${amount} Heat`,available:true,amount};
}

export function checkIn(run:Run,awareness:number) {
  if (distance(run.player,commonsCheckIn)>tuning.commons.range) return {message:"",cooled:false};
  const status=commonsStatus(run,awareness);
  if (!status.available || status.amount===undefined) return {message:status.label,cooled:false};
  const amount=Math.min(run.heat,status.amount);
  run.heat-=amount;
  run.commonsWindow=nextBell(run.minute);
  return {message:`Student Commons · −${amount.toFixed(1).replace(/\.0$/, "")} Heat. Next check-in after the bell.`,cooled:true};
}

export function roleAt(run:Run) {
  const roles=quests.filter((_,index)=>run.quest[index]===2);
  return roles.find(q=>(q.valid as readonly string[]).includes(zone(run.player)));
}

export function exposure(run:Run,crowd:number,sprinting:boolean) {
  if (zone(run.player)==="Classroom" && !sprinting) return 0;
  const social = phase(run.minute)==="Lunch" ? (crowd>=2 ? 0.48 : 0.68) : 1;
  const role = roleAt(run) ? 0.57 : run.quest.includes(2) ? 1.12 : 1;
  const day = dayModifiers(run.eventDay ?? 'ordinary').suspicion;
  return social*role*festExposure(run,crowd)*campusJobExposure(run,crowd)*day*(1+run.heat/180)*(sprinting ? 1.3 : 1);
}

export function collect(run:Run,index:number) {
  const node=run.nodes[index];
  if (!node || node.stock===0 || distance(run.player,pulses[index])>2.5) return 0;
  const reward=node.stock*9+(run.visited.length>=3 || run.quest.includes(2) ? 8 : 0);
  node.stock=0;
  node.next=run.elapsed+tuning.pulse.dormancy;
  run.visited=[zone(run.player)];
  run.coins+=reward;
  run.lastActive=run.elapsed;
  return reward;
}

export function buy(run:Run,id:Item) {
  const item=items.find(candidate=>candidate.id===id);
  if (!item || run.coins<item.cost || run.inventory.length>=(run.bag??4)) return false;
  run.coins-=item.cost;
  run.inventory.push(item.id);
  return true;
}
export function useItem(run:Run) {
  if (run.effect || !run.inventory.length) return null;
  const id=run.inventory.shift()!;
  const item=items.find(candidate=>candidate.id===id)!;
  run.effect={id,expires:run.elapsed+item.seconds};
  return item;
}

export function confront(run:Run) {
  if (run.elapsed<run.graceUntil || phase(run.minute)==="Done") return 0;
  const lost=run.windowScore*tuning.lostWindowFraction;
  run.score-=lost;
  run.windowScore-=lost;
  run.heat=Math.min(100,run.heat+tuning.confrontationHeat);
  run.bestHeat=Math.max(run.bestHeat,run.heat);
  run.catches++;
  run.graceUntil=run.elapsed+13;
  run.player={...recovery};
  run.lastAnchor={...recovery};
  run.lastActive=run.elapsed;
  advanceTime(run,4);
  return Math.floor(lost);
}

const finite = (n:unknown) => typeof n==="number" && Number.isFinite(n);
const vector = (v:Point) => v && finite(v.x) && finite(v.z);
const itemId = (id:unknown) => items.some(item=>item.id===id);
export function loadRun(raw:string|null):Run|null {
  try {
    if (!raw) return null;
    const r=JSON.parse(raw) as Run;
    if (!r || r.version!==1 || !["standard","express"].includes(r.pace)) return null;
    if (![r.seed,r.elapsed,r.minute,r.heading,r.score,r.windowScore,r.coins,r.cred,r.heat,r.catches,
      r.graceUntil,r.lastActive,r.lastDistraction,r.distance,r.windows,r.bestHeat].every(finite)) return null;
    if (r.minute<config.dayStart || r.minute>config.dayEnd || r.coins<0 || r.heat<0 || r.heat>100 || !vector(r.player) || !vector(r.lastAnchor)) return null;
    if (!Array.isArray(r.quest) || r.quest.length!==quests.length || r.quest.some(q=>![0,1,2,3].includes(q))) return null;
    if (!Array.isArray(r.nodes) || r.nodes.length!==pulses.length || r.nodes.some(n=>!n || !finite(n.stock) || !finite(n.next) || n.stock<0 || n.stock>3 || n.next<r.elapsed)) return null;
    if (!Array.isArray(r.visited) || !r.visited.every(z=>typeof z==="string") || !Array.isArray(r.inventory) || r.inventory.length>4 || !r.inventory.every(itemId)) return null;
    if (r.commonsWindow!==undefined && (!finite(r.commonsWindow) || !boundaries.some(([minute])=>minute===r.commonsWindow))) return null;
    if (r.effect && (!itemId(r.effect.id) || !finite(r.effect.expires))) return null;
    if(r.discovered!==undefined&&!Array.isArray(r.discovered))delete r.discovered;
    r.discovered=[...new Set((r.discovered??[]).filter(id=>worldLandmarks.some(p=>p.id===id&&p.discoverable)))];
    if(r.trackedQuest!==undefined&&(!Number.isInteger(r.trackedQuest)||![1,2].includes(r.quest[r.trackedQuest])))delete r.trackedQuest;
    if(r.fest!==undefined&&!validFest(r.fest))delete r.fest;
    if(r.techRep!==undefined&&(!Number.isInteger(r.techRep)||r.techRep<0))delete r.techRep;
    if(r.campusJobs!==undefined)r.campusJobs=validateCampusJobs(r.campusJobs);
    if(!eventDays.includes(r.eventDay as EventDay))r.eventDay=eventDayFor(r.seed);
    if(!Number.isInteger(r.eventStage)||(r.eventStage as number)<0||(r.eventStage as number)>2)r.eventStage=0;
    if(r.contacts!==undefined)r.contacts=cleanContacts(r.contacts);
    if(r.trackedCampus!==undefined&&r.campusJobs?.[r.trackedCampus]?.outcome!=='active')delete r.trackedCampus;
    const player=restorePosition(r.player),lastAnchor=restorePosition(r.lastAnchor);
    return player&&lastAnchor?{...r,player,lastAnchor}:null;
  } catch { return null; }
}

export function randomFrom(seed:number) {
  let value=seed>>>0;
  return () => {
    value=(Math.imul(value,1664525)+1013904223)>>>0;
    return value/4294967296;
  };
}
