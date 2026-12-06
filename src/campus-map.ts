import { campusMap, campusNorth, approachBeds, commons } from "./data/plan.ts";
import { distance, limit, pulses, quests, rearEntrances, type Point } from "./site.ts";
import { effectOn, questPosition, type Run } from "./rules.ts";
import { keyName } from "./settings.ts";

const scale=9;
export const mapPoint=(p:Point)=>({x:655-p.z*scale,y:350-p.x*scale});
export const mapHeading=(heading:number)=>heading*180/Math.PI-90;
const colors={roof:"#4b6768",green:"#bac797",social:"#bb764f",sport:"#73968a",path:"#e3d5b7"};
function rect(p:Point & {w:number;d:number},fill:string,extra="") {
  const {x,y}=mapPoint(p);
  return `<rect x="${x-p.d*scale/2}" y="${y-p.w*scale/2}" width="${p.d*scale}" height="${p.w*scale}" fill="${fill}" ${extra}/>`;
}
function label(p:Point,text:string,cls="landmark") {
  const {x,y}=mapPoint(p);
  return `<text x="${x}" y="${y}" class="${cls}">${text}</text>`;
}
const roofDetail=campusMap.filter(p=>p.kind==="roof").map(p=>rect({...p,w:p.w-1,d:p.d-.8},"none",'stroke="#acc2b5" opacity=".45" stroke-width="1.5"')).join("");
const court=campusMap.find(p=>p.kind==="sport")!;
const mapBase=`<defs><pattern id="plan-grid" width="45" height="45" patternUnits="userSpaceOnUse"><path d="M45 0H0V45" fill="none" stroke="#b3af96" opacity=".25"/></pattern></defs>
  <rect width="1000" height="700" fill="#f1e7cf"/><rect width="1000" height="700" fill="url(#plan-grid)"/>
  ${rect({x:0,z:(limit.north+limit.south)/2,w:limit.east-limit.west,d:limit.north-limit.south},"#d3d4b3",'stroke="#8a977f" stroke-width="2"')}
  ${rect({x:0,z:-26,w:63,d:3},"#a5aa96")}
  ${rect({x:0,z:16.4,w:61,d:4},colors.path)}
  ${rect({x:-23,z:4,w:15,d:17},colors.path)}
  ${rect({x:21,z:12,w:17,d:6},colors.path)}
  ${campusMap.filter(p=>p.name!=="COMMONS").map(p=>rect(p,colors[p.kind],'stroke="#5d7060" stroke-width="1.5"')).join("")}
  ${roofDetail}
  ${rect({x:-7,z:50,w:33,d:2.6},colors.path)}
  ${rect(commons,colors.social,'stroke="#5d7060" stroke-width="1.5"')}
  ${rect({...court,w:court.w-1.5,d:court.d-2},"none",'stroke="#f7eed4" stroke-width="2"')}
  ${rect({...court,d:.12},"#f7eed4")}
  ${[...approachBeds,{x:-7.5,z:4.9,w:7.8,d:3.4},{x:7.5,z:4.9,w:7.8,d:3.4},{x:0,z:12.5,w:9.3,d:5},{x:-11,z:46,w:6.2,d:2.7},{x:1,z:48,w:4.75,d:2.18},{x:5,z:43,w:5.1,d:1.75}].map(p=>{const {x,y}=mapPoint(p);return `<ellipse cx="${x}" cy="${y}" rx="${p.d*4.5}" ry="${p.w*4.5}" fill="#718a60" stroke="#ae725b" stroke-width="3"/>`;}).join("")}
  ${rearEntrances.map(x=>rect({x,z:33.6,w:3.2,d:3.3},"#fff0c6",'stroke="#65715c" stroke-dasharray="4 3"')).join("")}
  ${rect({x:0,z:22.6,w:7,d:3.2},"#fff0c6",'stroke="#65715c" stroke-dasharray="4 3"')}
  ${rect({x:0,z:26.3,w:51,d:1.25},"#8aa097")}
  ${label({x:12,z:29},"Academic","landmark roof-label minor")}
  ${label({x:9.8,z:29},"block","landmark roof-label minor")}
  ${label({x:8,z:59},"Library","landmark roof-label")}
  ${label({x:22,z:48},"Cafeteria","landmark roof-label")}
  ${label({x:-10,z:52.3},"Commons","landmark roof-label minor")}
  ${label({x:-8,z:41.4},"Inner court","landmark minor")}
  ${label({x:22,z:1.7},"Sports court")}
  ${label({x:-25,z:7.4},"Chai kiosk","landmark roof-label")}
  ${label({x:5,z:-5},"Main approach")}
  ${label({x:1,z:-21},"Public entry","landmark minor")}
  ${label({x:0,z:19.6},"Front steps","landmark minor")}
  ${label({x:18.7,z:37.8},"Rear passage","landmark minor")}
  ${label({x:-18,z:37.8},"Rear passage","landmark minor")}
  <g transform="translate(950 76)"><text class="landmark minor" y="-24">N</text><path transform="rotate(${Math.atan2(-campusNorth.z,campusNorth.x)*180/Math.PI})" d="M0 -17L8 13L0 8L-8 13Z" fill="#24463f"/></g>
  <path d="M778 654v-7m0 4h90m0-4v7" stroke="#25463d" stroke-width="2" fill="none"/><text class="landmark minor" x="823" y="674">10 game metres</text>`;

export function mapScreen(run:Run,guards:{p:Point;active:boolean}[],key:string) {
  const player=mapPoint(run.player);
  const marker=(p:Point,shape:string)=>{const {x,y}=mapPoint(p);return `<g transform="translate(${x} ${y})">${shape}</g>`;};
  const pulse=`<circle r="8" fill="#ffe19a" stroke="#5c461e" stroke-width="2"/>`;
  const job=(color:string)=>`<path d="M0 -9L9 0L0 9L-9 0Z" fill="${color}" stroke="#5a402e" stroke-width="2"/>`;
  const dc=`<path d="M-7 -7H7V7H-7Z" fill="#fa9568" stroke="#633427" stroke-width="2"/>`;
  const proxy=effectOn(run,"proxy");
  return `<header class="atlas-head"><div><p class="eyebrow">CMRCET · FIELD MAP</p><h2 id="atlas-title">Campus map</h2></div><button type="button" data-menu="close" aria-label="Close campus map">Close <kbd>${keyName(key)}</kbd></button></header>
  <div class="atlas-scroll" tabindex="0" aria-label="Campus plan; scroll on smaller screens"><svg viewBox="0 0 1000 700" role="img" aria-label="Campus plan showing the academic block, inner court, library, cafeteria, sports court and public entry">${mapBase}
    ${pulses.map((p,i)=>run.nodes[i].stock?marker(p,pulse):"").join("")}
    ${quests.map((q,i)=>{const p=questPosition(run,i);return p?marker(p,job(q.color)):"";}).join("")}
    ${proxy?guards.filter(g=>g.active&&distance(g.p,run.player)<25).map(g=>marker(g.p,dc)).join(""):""}
    <g id="atlas-player" transform="translate(${player.x} ${player.y}) rotate(${mapHeading(run.heading)})"><path d="M0 -14L10 9L0 5L-10 9Z" fill="#fff9e9" stroke="#1b4039" stroke-width="3"/></g>
  </svg></div><footer class="atlas-key"><span><i class="you"></i>You</span><span><i class="job"></i>Job</span><span><i class="pulse"></i>Charged Pulse</span>${proxy?'<span><i class="dc"></i>Nearby DC</span>':""}<small><span class="atlas-pan">Scroll to explore · </span>Playable plan, not a survey</small></footer>`;
}
