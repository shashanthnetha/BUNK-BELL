import { atEye, distance, segmentHit, solids, type Point } from "./site.ts";
import { tuning } from "./data/tuning.ts";

const occluders=solids.filter(block=>block.low===0);

export type Awareness = "ROUTINE" | "NOTICE" | "VERIFY" | "APPROACH" | "SEARCH" | "CONFRONT" | "COOLDOWN" | "RETURN_ROUTE";
export interface Stimulus { position: Point; radius: number; expires: number; id: number; strength: number }
export interface Memory { suspicion:number; state:Awareness; lastSeen:Point|null; lastHeard:Point|null; target:Point|null; lastStimulus:number; lastSound:number; liveSight:boolean; sense:'sight'|'hearing'|null; lastReactedAt:Point|null }
export const freshMemory = (): Memory => ({suspicion:0,state:"ROUTINE",lastSeen:null,lastHeard:null,target:null,lastStimulus:-100,lastSound:-1,liveSight:false,sense:null,lastReactedAt:null});

export function perceive(
  memory: Memory, observer: Point, heading: number, player: Point, time: number, dt: number,
  options: { crouched: boolean; indoor: boolean; multiplier: number; sound: Stimulus | null; cool: boolean; rangeBonus: number; airHeight?:number }
) {
  const {vision} = tuning;
  const gap = distance(observer,player);
  const inner = Math.cos(vision.primary*Math.PI/360);
  const outer = Math.cos(vision.peripheral*Math.PI/360);
  const direction = ((player.x-observer.x)*Math.sin(heading)+(player.z-observer.z)*Math.cos(heading))/Math.max(gap,0.001);
  const ray = segmentHit(atEye(observer),atEye(player,(options.crouched ? 0.83 : 1.43)+(options.airHeight??0)),occluders);
  const range = (options.indoor ? vision.indoor : vision.outdoor) + options.rangeBonus;
  const visible = gap < range && (direction >= outer || gap < 1.25) && ray >= 1;
  // Distance matters: a guard at the far rim of their cone takes longer to
  // register you than one standing over you, so backing off buys real time.
  const reach = 1 - .42 * Math.min(1, gap / Math.max(1, range));
  const sound = options.sound;
  const audible = sound && sound.expires >= time && sound.id !== memory.lastSound && distance(observer,sound.position) <= sound.radius *
    (segmentHit(atEye(observer),atEye(sound.position,0.75),occluders)<1 ? 0.55 : 1);
  memory.liveSight=visible;
  if (visible) {
    memory.sense='sight';
    memory.lastReactedAt={...observer};
    const rate = (gap<5 ? vision.closeGain : vision.gain)*reach*(direction>=inner || gap<1.25 ? 1 : vision.peripheralGain);
    memory.suspicion += rate*options.multiplier*(options.crouched ? 0.62 : 1)*dt;
    memory.lastSeen = {...player};
    memory.target = memory.lastSeen;
    memory.lastStimulus=time;
  }
  if (audible && sound) {
    memory.lastSound=sound.id;
    memory.lastHeard={...sound.position};
    if (!visible) {
      memory.sense='hearing';
      memory.lastReactedAt={...observer};
      memory.target=memory.lastHeard;
      memory.lastStimulus=time;
      memory.suspicion=Math.min(83,memory.suspicion+sound.strength);
    }
  }
  const age = time-memory.lastStimulus;
  if (!visible && !audible && age>vision.grace) memory.suspicion-=vision.decay*(options.cool ? 1.5 : 1)*dt;
  memory.suspicion=Math.max(0,Math.min(100,memory.suspicion));
  if (visible && memory.suspicion>=100 && gap<3.1) memory.state="CONFRONT";
  else if (visible && memory.suspicion>=70) memory.state="APPROACH";
  else if (memory.suspicion>=45 && age<=vision.grace) memory.state="VERIFY";
  else if (!visible && memory.target && age>vision.grace && age<8 && (memory.suspicion>=15 || memory.state==="SEARCH")) memory.state="SEARCH";
  else if (memory.suspicion>=20 && age<=vision.grace) memory.state="NOTICE";
  else if (memory.target && age<10) memory.state="COOLDOWN";
  else if (memory.target) {
    memory.state="RETURN_ROUTE";
    memory.target=null;
    memory.lastSeen=null;
    memory.lastHeard=null;
  } else memory.state="ROUTINE";
  return visible;
}
