import { writeFileSync } from "node:fs";
import { campusMap } from "../src/data/plan.ts";

const width=990,height=650,scale=5.8;
const x=z=>610-z*scale;
const y=v=>365-v*scale;
const fill={roof:"#d6c8a9",green:"#8ea184",social:"#90aca2",sport:"#c78f64",path:"#d9d5bb"};
const ink="#283836";
const esc=text=>text.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[c]);
const svg=[
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
  `<rect width="${width}" height="${height}" fill="#f1eddf"/>`,
  `<style>text{font-family:system-ui,sans-serif;fill:${ink}} .caption{font-size:13px}.tag{font-size:11px;font-weight:700;letter-spacing:.07em}</style>`,
  '<text x="49" y="57" font-size="31" font-weight="700">CMRCET campus · Phase 2 layout</text>',
  '<text x="51" y="85" font-size="14">Compressed playable campus in local metres</text>'
];
const outline=(x1,y1,w,h)=>`<rect x="${x1}" y="${y1}" width="${w}" height="${h}" fill="none" stroke="#65786c" stroke-width="1"/>`;
svg.push(outline(235,129,551,433));
for(const entry of campusMap){
  const {name,kind,w,d}=entry;
  const xx=x(entry.z)-d*scale/2, yy=y(entry.x)-w*scale/2;
  svg.push(`<rect x="${xx}" y="${yy}" width="${d*scale}" height="${w*scale}" fill="${fill[kind]}" stroke="#666a5a" ${kind==="roof"||kind==="social"?'stroke-dasharray="4 3"':""}/>`);
  if(name)svg.push(`<text x="${x(entry.z)}" y="${y(entry.x)+4}" text-anchor="middle" class="tag">${esc(name)}</text>`);
}
for(const marker of [[0,-25,"PUBLIC ENTRY"],[-21,34,"REAR PASSAGE"],[22,34,"REAR PASSAGE"]]){
  svg.push(`<circle cx="${x(marker[1])}" cy="${y(marker[0])}" r="3.5" fill="#844e3e"/>`);
  svg.push(`<text x="${x(marker[1])-7}" y="${y(marker[0])+19}" text-anchor="middle" class="tag">${marker[2]}</text>`);
}
svg.push(
  '<path d="M844 222 L855 168 L865 185 L854 181 Z" fill="#283836"/>',
  '<text x="854" y="157" text-anchor="middle" class="tag">N</text>',
  '<path d="M52 209 H168 M52 203 V214 M168 203 V214" stroke="#283836" stroke-width="2"/>',
  '<text x="52" y="229" class="caption">20 m game scale</text>',
  '<rect x="48" y="278" width="21" height="13" fill="#d6c8a9" stroke="#666a5a" stroke-dasharray="4 3"/>',
  '<text x="79" y="290" class="caption">Approximate structure</text>',
  '<rect x="48" y="312" width="21" height="13" fill="#8ea184" stroke="#666a5a"/>',
  '<text x="79" y="324" class="caption">Designed public court</text>',
  '<rect x="48" y="346" width="21" height="13" fill="#90aca2" stroke="#666a5a" stroke-dasharray="4 3"/>',
  '<text x="79" y="358" class="caption">Facility confirmed</text>',
  '<text x="79" y="377" class="caption">Placement estimated</text>',
  '<text x="51" y="602" class="caption">OpenStreetMap supports the approximate frontage axis. Drawn footprints use the original runtime layout.</text>',
  '</svg>'
);
writeFileSync(new URL("../docs/campus-plan.svg",import.meta.url),svg.join("\n")+"\n");
