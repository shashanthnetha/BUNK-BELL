/** The axis along the academic frontage points approximately NNW. Positive Z points campus-inward. */
export const campusNorth = { x: 0.98, z: -0.19 };
export const rearPlan = {
  courtyard: {x:-5,z:47,w:39,d:20},
  westGallery: {x:-26.5,z:46,w:6.5,d:24},
  rearWing: {x:-13.5,z:60,w:22,d:8},
  library: {x:8,z:59,w:17,d:9},
  dining: {x:22,z:48,w:14,d:12},
  walk: {x:0,z:39,w:54,d:4.2},
} as const;
// Shared by the 3D landscape, collision and both field maps.
export const approachBeds = [-1,1].map(side=>({x:side*8.4,z:-2.2,w:1.8,d:4.5}));
// Fictional student commons, aligned to the existing garden cross lane.
export const commons = {
  x:-11.8,z:52.3,w:13.4,d:6.4,
  desk:{x:-11.8,z:52.8,w:3.05,d:.86},
  posts:[{x:-17.8,z:49.5},{x:-5.8,z:49.5},{x:-17.8,z:55},{x:-5.8,z:55}],
  seats:[{x:-16.2,z:54.25},{x:-7.4,z:54.25}],
  gathering:[{x:-14.7,z:51.2},{x:-8.7,z:52},{x:-10.2,z:49.1}]
} as const;
export const campusMap = [
  {x:0,z:2,w:19,d:42,name:"",kind:"path"},
  {x:0,z:28,w:55,d:11.3,name:"ACADEMIC",kind:"roof"},
  {x:22,z:1.7,w:14,d:19,name:"COURT",kind:"sport"},
  {x:-25,z:7.4,w:12,d:8,name:"CHAI",kind:"social"},
  {...rearPlan.walk,name:"",kind:"path"},
  {...rearPlan.courtyard,name:"INNER COURT",kind:"green"},
  {...commons,name:"COMMONS",kind:"social"},
  {...rearPlan.westGallery,name:"",kind:"roof"},
  {...rearPlan.rearWing,name:"",kind:"roof"},
  {...rearPlan.library,name:"LIBRARY",kind:"roof"},
  {...rearPlan.dining,name:"CANTEEN",kind:"social"}
] as const;
