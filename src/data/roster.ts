export const rosterModels=['man-with-backpack','woman-in-denim-jacket','man-in-shorts-and-cap','woman-in-dungarees','man-in-flannel-shirt','woman-in-tracksuit','man-in-polo-shirt','older-man-in-cardigan','woman-in-oversized-sweater','man-in-hoodie'] as const;
export type Personality='SOCIAL'|'FOCUSED'|'SPORTY'|'CLUB'|'QUIET';
export interface StudentProfile {
  id:string;bodyVariant:number;hairVariant:string;outfitSet:number;backpackVariant?:string; accessory?:'roll'|'tote'|'satchel'|'badge';
  scheduleProfile:'class'|'athletics'|'garden'|'club'|'library';socialGroup:string;
  idleSet:'social'|'pensive'|'alert';locomotionSet:'casual'|'brisk'|'athletic';personality:Personality;
}
const bases=[
  {hairVariant:'short dark',backpackVariant:'rust rolltop',scheduleProfile:'class',socialGroup:'engineering',idleSet:'social',locomotionSet:'brisk',personality:'SOCIAL'},
  {hairVariant:'long dark',scheduleProfile:'library',socialGroup:'reading',idleSet:'pensive',locomotionSet:'casual',personality:'FOCUSED'},
  {hairVariant:'cap',scheduleProfile:'athletics',socialGroup:'sports',idleSet:'alert',locomotionSet:'athletic',personality:'SPORTY'},
  {hairVariant:'tied back',scheduleProfile:'club',socialGroup:'tech',idleSet:'social',locomotionSet:'brisk',personality:'CLUB'},
  {hairVariant:'short auburn',scheduleProfile:'garden',socialGroup:'engineering',idleSet:'pensive',locomotionSet:'casual',personality:'QUIET'},
  {hairVariant:'long tied',scheduleProfile:'athletics',socialGroup:'sports',idleSet:'social',locomotionSet:'athletic',personality:'SPORTY'},
] as const;
const lineup=[0,1,3,5,4,2,1,0,2,4,5,3,3,0];
const stitchPalettes=[0,2,3,4,1,0,3,4,1,2,0,1,2,3];
const accessories:Partial<Record<number,StudentProfile['accessory']>>={2:'tote',4:'satchel',5:'roll',8:'roll',10:'satchel',12:'tote'};
export const studentProfiles:StudentProfile[]=lineup.map((bodyVariant,i)=>({id:`student-${i}`,bodyVariant,outfitSet:stitchPalettes[i],accessory:accessories[i],...bases[bodyVariant]}));
export const dcProfiles:StudentProfile[]=['Patroller','Observer','Coordinator','Floater'].map((id,i)=>({
  id,bodyVariant:6+i,accessory:'badge',hairVariant:['short','silver','bun','hood down'][i],outfitSet:i%3,scheduleProfile:'class',socialGroup:'Fictional DC',idleSet:'alert',
  locomotionSet:i===0?'brisk':i===3?'athletic':'casual',personality:'FOCUSED'
}));
export const supportProfiles:StudentProfile[]=[
  {...studentProfiles[3],id:'club volunteer'}, {...studentProfiles[11],id:'poster club'},
  {...studentProfiles[8],id:'sports helper'}, {...studentProfiles[7],id:'library peer'},
];
// glTF atlas cells that contain fabric, not faces/hair. Keep synchronized with crowd.py.
export const fabricTiles=[7,7,8,8,8,8,8,7,6,5];
export const wardrobeAccent=['#ffffff','#c7d8b2','#b4c9ed','#e9bca3','#d8c2ea'];
