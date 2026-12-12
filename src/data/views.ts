import type { Point } from "../site.ts";

type ArtView = { actor:Point; camera:[number,number,number]; target:[number,number,number]; heading?:number; overhead?:boolean; cueGuards?:Point[]; festStart?:number; canteenJob?:boolean; liveCamera?:boolean };
// Editor-only inspection poses. Normal gameplay follows the third-person controller.
export const views:Record<string,ArtView> = {
  "sky":{actor:{x:0,z:-6},camera:[1.2,1.7,-9.5],target:[7,24,44]},
  "facade":{actor:{x:0,z:-14},camera:[.64,2.12,-17.72],target:[.32,1.48,-11.72]},
  "entrance":{actor:{x:1,z:-19},camera:[1.7,2.7,-15.9],target:[.9,1.73,-24.9],heading:Math.PI},
  "courtyard":{actor:{x:-4.5,z:42.4},camera:[-2.7,2.48,38.82],target:[-13,2.06,52.4],heading:-.53},
  "canteen":{actor:{x:21.6,z:43.66},camera:[23.9,2.62,40.9],target:[19.3,1.7,50.05],heading:.04},
  "lecture-hall":{actor:{x:-9.35,z:26.0},camera:[-14.2,2.72,25.9],target:[-.5,2.11,28.15],heading:1.45},
  "lunch-queue":{actor:{x:22.85,z:43.9},camera:[22.55,2.85,40.7],target:[24.5,1.85,50.2],heading:.19},
  "mission-canteen":{actor:{x:22.85,z:43.9},camera:[22.55,2.85,40.7],target:[24.5,1.85,50.2],heading:.19,canteenJob:true},
  "lunch-ramp":{actor:{x:-18.45,z:39.75},camera:[-18.05,2.75,43.85],target:[-22.2,1.55,33.75],heading:Math.PI},
  "library-entry":{actor:{x:7.65,z:49.4},camera:[8.42,2.18,45.0],target:[7.5,1.75,54.8]},
  "library":{actor:{x:7.95,z:57.25},camera:[9.34,2.35,55.25],target:[7.4,1.48,61.9]},
  "sports":{actor:{x:22,z:-5.1},camera:[23.35,2.84,-8.8],target:[17,2.05,9.2]},
  "character":{actor:{x:-2.4,z:5.7},camera:[-1.52,1.59,7.55],target:[-2.4,1.19,5.7]},
  "cue-front":{actor:{x:0,z:-8},camera:[.65,2.09,-11.8],target:[0,1.48,-3],cueGuards:[{x:-2,z:-2.1}]},
  "cue-rear":{actor:{x:0,z:-8},camera:[.65,2.09,-11.8],target:[0,1.48,-3],cueGuards:[{x:3.5,z:-15.5}]},
  "cue-multiple":{actor:{x:0,z:-8},camera:[.65,2.09,-11.8],target:[0,1.48,-3],cueGuards:[{x:-2,z:-2.1},{x:3.5,z:-15.5}]},
  "fest-start":{actor:{x:-10,z:30.35},camera:[-10.9,2.54,33.05],target:[-9.5,1.53,28.3],heading:Math.PI,festStart:690},
  "systems-clip":{actor:{x:0,z:-8},camera:[.65,2.09,-11.8],target:[0,1.48,-3],cueGuards:[{x:-2,z:-2.1},{x:3.5,z:-15.5}],festStart:690,liveCamera:true},
  "fest-stage":{actor:{x:28.3,z:61.8},camera:[25,2.35,58.1],target:[29.5,1.55,64.5],festStart:705},
  "quest-start":{actor:{x:-3.8,z:-13.0},camera:[-3.08,2.26,-16.91],target:[-4.0,1.45,-7.1]},
  "route-gallery":{actor:{x:29.4,z:61.7},camera:[26.3,2.41,60.92],target:[36.1,1.97,63.05],heading:1.57},
  "world-crowd":{actor:{x:-2,z:-9.5},camera:[-2.3,2.25,-13.64],target:[-1.25,1.75,1.8]},
  "world-blocks":{actor:{x:19,z:55.8},camera:[45,23,29],target:[13,4.3,49],heading:.36},
  "world-lawns":{actor:{x:-17,z:40.7},camera:[-18.4,5.35,34.8],target:[-15,1.9,53.2]},
  "world-ground":{actor:{x:38,z:31},camera:[34.7,4.2,27],target:[55,1.4,42],heading:1.03},
  "lost-page":{actor:{x:-15.2,z:53.6},camera:[-13.1,1.9,51.2],target:[-15.9,1.05,54.3]},
  "overview":{actor:{x:0,z:-14},camera:[23.5,105,26.5],target:[23.5,0,26.5],overhead:true}
};
