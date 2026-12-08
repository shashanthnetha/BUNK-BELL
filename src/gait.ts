// Neutral clip rates from low-ankle travel in the shipped bakes (audit-gait.mjs).
// Hero's walk/crouch are short-stepping clips. A bounded speed-up reduces slide
// without making the feet scurry; remaining toe slip needs new motion or IK.
const heroStride:Readonly<Record<string,number>>={walk:.76,jog:4.42,sprint:6.25,crouch:.56};
const rosterWalk=[1.76,1.68,1.77,1.63,1.82,1.70,1.80,1.74,1.64,1.79];
const rosterRun=[4.67,4.47,4.70,4.34,4.83,4.53,4.78,4.62,4.37,4.75];
const classicStride:Readonly<Record<string,number>>={walk:2.35,jog:3.85,sprint:5.54,crouch:1.58};
export function gaitRate(clip:string,speed:number,hero:boolean,body?:number,reference=false){
  const roster=body!==undefined;
  const stride=roster?(clip==='walk'||clip==='carry-walk'?rosterWalk[body]:clip==='run'?rosterRun[body]:undefined)
    :(hero?heroStride:classicStride)[clip];
  if(!stride)return 1;
  const max=hero?(clip==='crouch'?(reference?1.72:1.82):clip==='walk'?(reference?1.92:2.04):1.32):1.55;
  return Math.max(roster?.30:.35,Math.min(max,speed/stride));
}
