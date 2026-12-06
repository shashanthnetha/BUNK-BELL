import type { Point } from "../site.ts";

type ArtView = { actor:Point; camera:[number,number,number]; target:[number,number,number]; heading?:number; overhead?:boolean };
// Editor-only inspection poses. Normal gameplay follows the third-person controller.
export const views:Record<string,ArtView> = {
  "facade":{actor:{x:0,z:-14},camera:[.64,2.12,-17.72],target:[.32,1.48,-11.72]},
  "entrance":{actor:{x:1,z:-19},camera:[1.7,2.7,-15.9],target:[.9,1.73,-24.9],heading:Math.PI},
  "courtyard":{actor:{x:-4.5,z:42.4},camera:[-2.7,2.48,38.82],target:[-13,2.06,52.4],heading:-.53},
  "canteen":{actor:{x:21.6,z:43.66},camera:[23.9,2.62,40.9],target:[19.3,1.7,50.05],heading:.04},
  "library-entry":{actor:{x:7.65,z:49.4},camera:[8.42,2.18,45.0],target:[7.5,1.75,54.8]},
  "library":{actor:{x:7.95,z:57.25},camera:[9.34,2.35,55.25],target:[7.4,1.48,61.9]},
  "sports":{actor:{x:22,z:-5.1},camera:[23.35,2.84,-8.8],target:[17,2.05,9.2]},
  "character":{actor:{x:-2.4,z:5.7},camera:[-1.52,1.59,7.55],target:[-2.4,1.19,5.7]},
  "world-blocks":{actor:{x:19,z:55.8},camera:[45,23,29],target:[13,4.3,49],heading:.36},
  "world-lawns":{actor:{x:-17,z:40.7},camera:[-18.4,5.35,34.8],target:[-15,1.9,53.2]},
  "world-ground":{actor:{x:38,z:31},camera:[34.7,4.2,27],target:[55,1.4,42],heading:1.03},
  "overview":{actor:{x:0,z:-14},camera:[23.5,105,26.5],target:[23.5,0,26.5],overhead:true}
};
