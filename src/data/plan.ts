import { footprints, worldLandmarks, type LandmarkType } from './world.ts';

/** The axis along the academic frontage points approximately NNW. Positive Z points campus-inward. */
export const campusNorth = { x: 0.98, z: -0.19 };
export const rearPlan = {
  westGallery: footprints.westGallery,
  rearWing: footprints.rearWing,
  library: footprints.library,
  dining: footprints.dining,
  walk: footprints.rearWalk,
} as const;
// Shared by the 3D landscape, collision and both field maps.
export const approachBeds = [-1,1].map(side=>({x:side*8.4,z:-2.2,w:1.8,d:4.5}));
// Fictional student commons, aligned to the existing garden cross lane.
export const commons = {
  ...footprints.commons,
  desk:{x:-11.8,z:52.8,w:3.05,d:.86},
  posts:[{x:-17.8,z:49.5},{x:-5.8,z:49.5},{x:-17.8,z:55},{x:-5.8,z:55}],
  seats:[{x:-16.2,z:54.25},{x:-7.4,z:54.25}],
  displays:{z:55.02,y:2.28,width:1.84,height:1.22,depth:.12,spacing:1.95},
  gathering:[{x:-14.7,z:51.2},{x:-8.7,z:52},{x:-10.2,z:49.1}]
} as const;
const kinds:Record<LandmarkType,'path'|'roof'|'social'|'sport'|'green'>={ACADEMIC:'roof',LIBRARY:'roof',LAWN:'green',GROUND:'green',CANTEEN:'social',SOCIAL:'social',SPORTS:'sport',CIRCULATION:'path'};
// Legacy SVG utility reads the same records. The runtime maps use polygons.
export const campusMap=worldLandmarks.map(p=>({...p.worldBounds,name:p.shortName,kind:kinds[p.type]}));
