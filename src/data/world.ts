// Original metre-scale interpretation. Confidence describes relationships,
// not surveyed dimensions. No reference image or digitized outlines at runtime.
export type WorldPoint = {x:number;z:number};
export type Footprint = WorldPoint & {w:number;d:number};
export type Confidence = 'USER_CONFIRMED_REFERENCE'|'OPEN_DATA'|'REFERENCE_ESTIMATE'|'FICTIONAL_GAMEPLAY';
export type LandmarkType = 'ACADEMIC'|'LIBRARY'|'CANTEEN'|'LAWN'|'SPORTS'|'GROUND'|'SOCIAL'|'CIRCULATION';
export type BoundsData = Footprint & {low:number;high:number};
export interface WorldLandmark {
  id:string; displayName:string; shortName:string; type:LandmarkType;
  worldBounds:BoundsData; mapShape:WorldPoint[]; floor:number; confidence:Confidence; discoverable:boolean;
}
export interface WorldZone {
  id:string; polygon:WorldPoint[]; floor:number; navRegionId:string; scheduleBehaviorId:string;
}
export const oldLimit={west:-32,east:32,south:-28,north:65};
export const worldLimit={west:-32,east:79,south:-28,north:81};
export const footprints = {
  block2:{x:0,z:27.9,w:55.7,d:11.4},
  westGallery:{x:-26.5,z:46,w:6.5,d:24},
  rearWing:{x:-13.5,z:64.8,w:22,d:8},
  block1:{x:29.5,z:67,w:21,d:15},
  library:{x:8,z:59,w:17,d:9},
  dining:{x:22,z:48,w:14,d:12},
  northLawn:{x:-13,z:57.8,w:18,d:4.6},
  southLawn:{x:-13,z:44.6,w:18,d:7.6},
  commons:{x:-11.8,z:52.3,w:13.4,d:6.4},
  gardenWalk:{x:1,z:49,w:48,d:2.8},
  rearWalk:{x:4.3,z:39,w:62.6,d:4.2},
  approach:{x:0,z:1,w:20,d:45},
  crossPath:{x:20,z:16.4,w:101,d:4},
  outdoorSpine:{x:34,z:44,w:3.2,d:54},
  link:{x:25.8,z:56.4,w:17.5,d:3.4},
  kiosk:{x:-25,z:7.4,w:12,d:8},
  basketball:{x:22,z:1.7,w:14,d:19},
  ground:{x:58,z:41,w:35,d:43},
} as const;
export const corners=(r:Footprint):WorldPoint[]=>[
  {x:r.x-r.w/2,z:r.z-r.d/2},{x:r.x+r.w/2,z:r.z-r.d/2},
  {x:r.x+r.w/2,z:r.z+r.d/2},{x:r.x-r.w/2,z:r.z+r.d/2}
];
const confirmed='USER_CONFIRMED_REFERENCE', estimate='REFERENCE_ESTIMATE', fiction='FICTIONAL_GAMEPLAY';
function landmark(id:string,displayName:string,shortName:string,type:LandmarkType,r:Footprint,confidence:Confidence,high=0,discoverable=true):WorldLandmark {
  return {id,displayName,shortName,type,worldBounds:{...r,low:0,high},mapShape:corners(r),floor:0,confidence,discoverable};
}
export const worldLandmarks=[
  landmark('MAIN_CIRCULATION','Main promenade','Entry','CIRCULATION',footprints.approach,confirmed,0,false),
  landmark('CROSS_PATH','Outdoor connection','','CIRCULATION',footprints.crossPath,confirmed,0,false),
  landmark('OUTDOOR_SPINE','Outdoor walkway','','CIRCULATION',footprints.outdoorSpine,estimate,0,false),
  landmark('BLOCK_LINK','Rear connector','','CIRCULATION',footprints.link,fiction,0,false),
  landmark('REAR_WALK','Rear ramp promenade','','CIRCULATION',footprints.rearWalk,fiction,0,false),
  landmark('GARDEN_WALK','Garden walk','','CIRCULATION',footprints.gardenWalk,estimate,0,false),
  landmark('SOUTH_LAWN','South Lawn','S Lawn','LAWN',footprints.southLawn,confirmed),
  landmark('NORTH_LAWN','North Lawn','N Lawn','LAWN',footprints.northLawn,confirmed),
  landmark('LARGE_GROUND','Large Ground','Ground','GROUND',footprints.ground,confirmed),
  landmark('BLOCK_2','Block 2','Block 2','ACADEMIC',footprints.block2,confirmed,15.45),
  landmark('BLOCK_2_WEST','Block 2 west gallery','','ACADEMIC',footprints.westGallery,estimate,11.2,false),
  landmark('BLOCK_2_REAR','Block 2 rear wing','','ACADEMIC',footprints.rearWing,estimate,10.2,false),
  landmark('BLOCK_1','Block 1','Block 1','ACADEMIC',footprints.block1,confirmed,10.7),
  landmark('LIBRARY','Library','Library','LIBRARY',footprints.library,confirmed,4.1),
  landmark('CANTEEN','Canteen','Canteen','CANTEEN',footprints.dining,confirmed,4.45),
  landmark('BASKETBALL_SPORTS','Basketball','Court','SPORTS',footprints.basketball,confirmed),
  landmark('CHAI_KIOSK','Chai kiosk','Chai','SOCIAL',footprints.kiosk,fiction,4.36),
  landmark('SOCIAL_COMMONS','Student Commons','Commons','SOCIAL',footprints.commons,fiction,3.56),
];
function zone(id:string,r:Footprint,scheduleBehaviorId=id):WorldZone {
  return {id,polygon:corners(r),floor:0,navRegionId:id,scheduleBehaviorId};
}
export const worldZones=[
  zone('LIBRARY',{x:8.1,z:67.7,w:17.2,d:26.6},'Library'),
  zone('CANTEEN',{x:22.25,z:47.85,w:14.5,d:12.3},'Canteen'),
  zone('BLOCK_1',footprints.block1,'Block 1'),
  zone('LARGE_GROUND',footprints.ground,'Large Ground'),
  zone('OUTDOOR_SPINE',{x:55.6,z:29,w:46.8,d:114},'Outdoor Walk'),
  zone('INNER_COURT',{x:0,z:58.3,w:64,d:45.4},'Inner Court'),
  zone('READING_CORNER',{x:20,z:32.07,w:24,d:7.14},'Library'),
  zone('CLASSROOM',{x:-18,z:32.07,w:28,d:7.14},'Classroom'),
  zone('BLOCK_2',{x:0,z:28.9,w:64,d:13.4},'Academic'),
  zone('CHAI_KIOSK',{x:-23.5,z:7.6,w:17,d:29.2},'Canteen'),
  zone('BASKETBALL_SPORTS',{x:23.5,z:7.6,w:17,d:31.2},'Sports'),
];
export function inside(bounds:Footprint,p:WorldPoint){return Math.abs(p.x-bounds.x)<=bounds.w/2+1e-8&&Math.abs(p.z-bounds.z)<=bounds.d/2+1e-8;}
export function inPolygon(p:WorldPoint,points:readonly WorldPoint[]){
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[i],b=points[j];
    if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)inside=!inside;
  }
  return inside;
}
export const zoneAt=(p:WorldPoint)=>worldZones.find(z=>inPolygon(p,z.polygon))?.scheduleBehaviorId??'Courtyard';
// The west/east end walls frame a fictional, accessible ground-level public gallery.
const b=footprints.block1;
export const block1Walls:BoundsData[]=[
  {x:b.x-b.w/2+.22,z:b.z,w:.44,d:b.d,low:0,high:3.9},
  {x:b.x+b.w/2-.22,z:b.z,w:.44,d:b.d,low:0,high:3.9},
  ...[-1,1].flatMap(side=>[-1,1].map(edge=>({x:b.x+side*(b.w/4+1.45),z:b.z+edge*(b.d/2-.22),w:b.w/2-2.9,d:.44,low:0,high:3.9}))),
];
export const eastGardenFence:BoundsData[]=[
  {x:30.9,z:-.5,w:.5,d:26,low:0,high:1.3},
  {x:30.9,z:26.5,w:.5,d:13,low:0,high:1.3},
];
export const hoopBases:BoundsData[]=[-1,1].map(f=>({x:footprints.basketball.x,z:footprints.basketball.z+f*8.65,w:.46,d:.54,low:0,high:3.65}));
export const edgeFixtures:BoundsData[]=[
  {x:78.25,z:28,w:.35,d:103,low:0,high:1.2},
  {x:36,z:80.3,w:84,d:.32,low:0,high:1.2},
  {x:55,z:-14.2,w:47,d:.32,low:0,high:1.2},
];
