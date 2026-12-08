import { approachBeds, commons, rearPlan } from "./data/plan.ts";
import { block1Walls, eastGardenFence, edgeFixtures, footprints, hoopBases, oldLimit, worldLimit, zoneAt } from './data/world.ts';
export type Point = { x: number; z: number };
export type Point3 = Point & { y: number };
export type Bounds = { x: number; z: number; w: number; d: number; low: number; high: number };
export const point = (x: number, z: number): Point => ({ x, z });
export const spawn = point(0, -14);
export const recovery = point(-5.25, 30.27);
export const limit = worldLimit;
export const stairs = { x: 0, z: 20.6, w: 7, d: 3.2, height: 0.66, count: 4 };
export const box = (x: number, z: number, w: number, d: number, high = 4.12, low = 0): Bounds => ({ x, z, w, d, low, high });

export const rearEntrances = [-21,22] as const;
export const academicBack = [box(-25.7,33.6,4.1,.55),box(.5,33.6,39,.55),box(25.8,33.6,4,.55)];
const {westGallery,rearWing,library,dining}=rearPlan;
export const rearWalls = [
  box(westGallery.x,westGallery.z,westGallery.w,westGallery.d,11.2),
  box(rearWing.x,rearWing.z,rearWing.w,rearWing.d,10.2),
  box(library.x,63.3,17,.44,3.8),
  box(-.25,59,.5,9,3.8),box(16.25,59,.5,9,3.8),
  box(2.4,54.7,5.2,.45,3.8),box(13.25,54.7,6,.45,3.8),
  box(dining.x,53.75,14,.44,3.9),box(28.8,48,.44,12,3.9),
  box(22,51.75,8.6,.77,1.06),
  box(17.9,46,2.9,.8,.77),box(23.6,46,3,.8,.77),box(17.9,48.7,2.9,.8,.77),
  box(-11,46,6,2.5,1.1),box(1,48,4.6,2,1.05),box(5,43,5,1.6,.96)
];
const commonsSolids = [
  ...commons.posts.map(p=>box(p.x,p.z,.24,.24,3.22)),
  ...commons.seats.map(p=>box(p.x,p.z,2.7,.66,.81)),
  box(commons.desk.x,commons.desk.z,commons.desk.w,commons.desk.d,1.05)
];
const baseSolids: Bounds[] = [
  box(-18, 24, 19, 0.55), box(18, 24, 19, 0.55),
  box(-27.7, 29, 0.5, 10.6), box(27.7, 29, 0.5, 10.6),
  academicBack[1], box(-8.4, 28.1, 4.2, 0.42),
  box(10.6, 28.1, 6, 0.42), box(18, 28.1, 4, 0.42),
  box(-13, 30.6, 0.42, 5.3), box(-4, 30.6, 0.42, 5.3), box(7.5, 30.6, 0.42, 5.3),
  box(20.3, 30.6, 0.42, 5.3), box(-3.65, 19.55, 0.42, 0.42, 3.8), box(3.65, 19.55, 0.42, 0.42, 3.8),
  box(-7.5, 4.9, 7.4, 2.9, 1.18), box(7.5, 4.9, 7.4, 2.9, 1.18),
  box(0, 12.5, 8.6, 4.2, 1.23),
  box(-25, 11.4, 12, 0.5, 3.3), box(-30.7, 7.8, 0.5, 7.2, 3.3), box(-23.5, 9.8, 7.3, 0.8, 1.21),
  box(-24.5, 3.3, 2.5, 1.0, 0.8), box(-20.9, 0.5, 2.5, 1, 0.8),
  box(29, 0.5, 0.42, 11, 1.4),
  box(-30.8, 0, 0.5, 45, 1.3),
  box(-18, -24.3, 25.4, 0.45, 1.3), box(18, -24.3, 25.4, 0.45, 1.3),
  box(0,-27.65,63,.25,1.3),
  ...[-15, -11, -7, 0, 7, 11, 15].map(x => box(x, 25.1, 0.39, 0.39, 3.7)),
  academicBack[0],academicBack[2],...rearWalls,
  ...approachBeds.map(p=>box(p.x,p.z,p.w,p.d,1.03))
];
const oldProxies=[...baseSolids.filter(b=>b!==rearWalls[1]),box(-13.5,60,22,8,10.2),box(22,1.7,12.5,.12,2.4,1.45),box(30.9,16,.5,61,1.3)];
export const solids=[...baseSolids,...commonsSolids,...block1Walls,...eastGardenFence,...edgeFixtures,...hoopBases];
export const commonsCheckIn=point(commons.desk.x,commons.desk.z-1.2);
const cameraCeilings = [box(commons.x,commons.z,commons.w,commons.d,3.56,3.15),box(0, 27.8, 55, 11.5, 3.9, 3.48), box(0, 21.35, 8.3, 4.7, 3.94, 3.6), box(-25, 7.4, 12, 8, 4.36, 4.03),box(8,59,17,9,4.12,3.76),box(22,48,14,12,4.45,4.15),box(footprints.block1.x,footprints.block1.z,footprints.block1.w,footprints.block1.d,4.17,3.9)];
// Suspended displays occlude the camera, but do not block walking underneath.
const display=commons.displays;
const cameraDisplays=[-1,0,1].map(i=>box(commons.x+i*display.spacing,display.z,display.width,display.depth,display.y+display.height/2,display.y-display.height/2));
// Place the facing signs beside the ramp axes. Their panels occlude the
// boom and gameplay cues but don't add an invisible barrier to navigation.
export const courtWayfinders=[point(-18.9,37.3),point(19.9,37.3),point(8,53),point(-19.2,50)];
const cameraWayfinders=courtWayfinders.map(({x,z})=>box(x,z-.058,2.4,.10,2.015,1.705));
// Existing overhead geometry; no change to floor plan or navigation.
export const jumpOverheads = [...cameraCeilings,...cameraDisplays,...cameraWayfinders];
export const cameraSolids = [...solids, ...cameraCeilings, ...cameraDisplays, ...cameraWayfinders];

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export function floor(p: Point) {
  const start = stairs.z - stairs.d / 2;
  if (Math.abs(p.x) < stairs.w / 2 && p.z >= start && p.z < start + stairs.d) {
    return stairs.height * (1 + Math.floor((p.z - start) / (stairs.d / stairs.count))) / stairs.count;
  }
  if (p.z>=33.8 && p.z<37.1 && rearEntrances.some(x=>Math.abs(p.x-x)<1.75)) {
    return stairs.height*(1-(p.z-33.8)/3.3);
  }
  return p.z >= 22.2 && p.z < 33.9 && Math.abs(p.x) < 27.8 ? stairs.height : 0;
}
function openAgainst(p:Point,radius:number,bounds:readonly Bounds[],extent=limit) {
  return p.x > extent.west + radius && p.x < extent.east - radius &&
    p.z > extent.south + radius && p.z < extent.north - radius &&
    !bounds.some(b => Math.abs(p.x-b.x) < b.w/2+radius && Math.abs(p.z-b.z) < b.d/2+radius);
}
export function open(p:Point,radius=.33) { return openAgainst(p,radius,solids); }
// A pre-pavilion save can intersect new furniture. Keep the run and move only
// that position; still reject coordinates that were invalid on the old campus.
export function restorePosition(p:Point) {
  if(open(p))return p;
  if(!openAgainst(p,.33,oldProxies,oldLimit))return null;
  for(let r=.25;r<=3;r+=.25)for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    const q=point(p.x+r*Math.cos(a),p.z+r*Math.sin(a));
    if(open(q))return q;
  }
  return null;
}
export function move(p: Point, dx: number, dz: number, radius = 0.33): Point {
  const stepX = { x: p.x + dx, z: p.z };
  const x = open(stepX, radius) && Math.abs(floor(stepX) - floor(p)) <= 0.24 ? stepX.x : p.x;
  const stepZ = { x, z: p.z + dz };
  const z = open(stepZ, radius) && Math.abs(floor(stepZ) - floor({ x, z:p.z })) <= 0.24 ? stepZ.z : p.z;
  return { x, z };
}
export function segmentHit(a: Point3, b: Point3, bounds: readonly Bounds[], padding = 0) {
  let closest = 1;
  for (const block of bounds) {
    let start = 0;
    let end = closest;
    const axes = [
      [a.x,b.x,block.x-block.w/2-padding,block.x+block.w/2+padding],
      [a.y,b.y,block.low-padding,block.high+padding],
      [a.z,b.z,block.z-block.d/2-padding,block.z+block.d/2+padding]
    ];
    for (const [from,to,low,high] of axes) {
      const delta = to-from;
      if (Math.abs(delta) < 1e-7) {
        if (from < low || from > high) { start = 2; break; }
        continue;
      }
      const t1 = (low-from)/delta;
      const t2 = (high-from)/delta;
      start = Math.max(start, Math.min(t1,t2));
      end = Math.min(end, Math.max(t1,t2));
      if (start > end) break;
    }
    if (start <= end && end >= 0) closest = start;
  }
  return closest;
}
export const atEye = (p: Point, height = 1.58): Point3 => ({ ...p, y: floor(p) + height });

export const zone=zoneAt;

export const quests = [
  { id:"projector", title:"Projector Panic", prop:"HDMI adapter", start:point(-4,-11), pickup:point(-10,31), end:point(5,30), role:"Event crew", valid:["Academic","Classroom","Library"], reward:28, color:"#ffd578", instruction:"The presentation starts in five. Find the adapter in the classroom and bring it to the corridor desk." },
  { id:"poster", title:"Poster Run", prop:"fest posters", start:point(-16,0), pickup:point(-20,6), end:point(13,26), role:"Club volunteer", valid:["Canteen","Courtyard","Academic"], reward:24, color:"#ffa897", instruction:"Pick up the festival posters at the canteen and pin them on the academic noticeboard." },
  { id:"cricket", title:"Cricket Rescue", prop:"cricket ball", start:point(17,-2), pickup:point(27,9), end:point(19,4), role:"Sports helper", valid:["Sports","Courtyard"], reward:26, color:"#acd394", instruction:"Someone hit the ball into the far corner. Bring it back to the kit bench." }
] as const;
export const pulses = [point(11,-6), point(-16,15)];
export const shop = point(-23,8.3);
export const diningShop = point(22,50.45);
export const distraction = point(12,16);

export const routes = [
  [point(-11,16),point(-2,17),point(-1,8),point(-14,8),point(-17,15)],
  [point(19,11),point(13,16),point(13,3),point(20,-4),point(26,3.1)],
  [point(4,25.8),point(-4.8,25.8),point(-1,29.5),point(5.5,31.2),point(5.5,26)],
  [point(-17,-7),point(-5,-8),point(1,-2),point(-10,0),point(-18,-2)]
];
export const lunchRoutes = [
  [point(-17,14),point(-16,5),point(-24,-1),point(-26,5)],
  [point(21,2),point(25,12),point(16,15),point(14,4)],
  [point(0,25),point(0,19),point(-10,17),point(-16,15)],
  routes[3]
];
