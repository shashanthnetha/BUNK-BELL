import { distance, quests, type Point } from './site.ts';
import { questPosition, type Run } from './rules.ts';
import { campusJobs, campusJobTarget, offered, trackedCampusJob } from './campus-jobs.ts';
import { fest, festTarget } from './tech-fest.ts';

export const questMarkerConfig={discoveryDistanceM:24,interactionGlowDistanceM:8,pulseHz:.6,showTrackedDistance:true,occlusionMode:'SOFT_DIRECTION_ONLY'} as const;
export type QuestMarker={index:number;title:string;objective:string;p:Point;color:string;state:'AVAILABLE'|'ACTIVE'|'TRACKED'|'COMPLETED'|'FAILED';distance:number;near:boolean};
export function questMarkers(run:Run):QuestMarker[]{
  const tracked=run.trackedQuest??run.quest.findIndex(q=>q===1||q===2);
  const markers=quests.map((q,index):QuestMarker=>{
    const stage=run.quest[index];
    const p=questPosition(run,index)??q.end;
    const metres=distance(run.player,p);
    return {index,title:q.title,objective:stage===1?`Find ${q.prop}`:stage===2?`Deliver ${q.prop}`:q.title,p,color:q.color,
      state:stage===0?'AVAILABLE':stage===3?'COMPLETED':tracked===index?'TRACKED':'ACTIVE',distance:metres,near:metres<=questMarkerConfig.interactionGlowDistanceM};
  });
  const route=festTarget(run);
  if(route||run.fest&&run.fest.result!=='active'||(!run.fest&&run.minute>=fest.opens&&run.minute<fest.ends)){
    const p=route?.p??(run.fest?fest.delivery:fest.helper);
    const metres=distance(run.player,p);
    if(route)for(const m of markers)if(m.state==='TRACKED')m.state='ACTIVE';
    markers.push({index:3,title:fest.title,objective:route?.label??fest.title,p,color:'#f4cf84',state:route?'TRACKED':run.fest?.result==='expired'||run.fest?.result==='abandoned'?'FAILED':run.fest?'COMPLETED':'AVAILABLE',distance:metres,near:metres<=questMarkerConfig.interactionGlowDistanceM});
  }
  const tracking=trackedCampusJob(run)?.job.id;
  if(tracking)for(const m of markers)if(m.state==='TRACKED')m.state='ACTIVE';
  campusJobs.forEach((job,i)=>{
    const stage=run.campusJobs?.[job.id],target=campusJobTarget(run,job.id);
    if(!stage&&!offered(run,job.id))return;
    const p=target?.p??(stage?job.end:job.anchor),metres=distance(run.player,p);
    markers.push({index:4+i,title:job.title,objective:target?.label??job.title,p,color:job.color,distance:metres,near:metres<=8,
      state:!stage?'AVAILABLE':stage.outcome==='complete'?'COMPLETED':stage.outcome!=='active'?'FAILED':tracking===job.id?'TRACKED':'ACTIVE'});
  });
  return markers;
}
