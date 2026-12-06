import { distance, quests, type Point } from './site.ts';
import { questPosition, type Run } from './rules.ts';

export const questMarkerConfig={discoveryDistanceM:32,interactionGlowDistanceM:8,pulseHz:.6,showTrackedDistance:true,occlusionMode:'SOFT_DIRECTION_ONLY'} as const;
export type QuestMarker={index:number;title:string;objective:string;p:Point;color:string;state:'AVAILABLE'|'ACTIVE'|'TRACKED'|'COMPLETED';distance:number;near:boolean};
export function questMarkers(run:Run):QuestMarker[]{
  const tracked=run.trackedQuest??run.quest.findIndex(q=>q===1||q===2);
  return quests.map((q,index)=>{
    const stage=run.quest[index];
    const p=questPosition(run,index)??q.end;
    const metres=distance(run.player,p);
    return {index,title:q.title,objective:stage===1?`Find ${q.prop}`:stage===2?`Deliver ${q.prop}`:q.title,p,color:q.color,
      state:stage===0?'AVAILABLE':stage===3?'COMPLETED':tracked===index?'TRACKED':'ACTIVE',distance:metres,near:metres<=questMarkerConfig.interactionGlowDistanceM};
  });
}
