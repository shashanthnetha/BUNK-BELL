export const bindings = {forward:"KeyW",backward:"KeyS",left:"KeyA",right:"KeyD",sprint:"ShiftLeft",walk:"AltLeft",crouch:"KeyC",interact:"KeyE",item:"KeyQ",map:"KeyM",quests:"Tab",distract:"KeyF",shoulder:"KeyV"};
export type Action=keyof typeof bindings;
export const labels:Record<Action,string>={forward:"Forward",backward:"Backward",left:"Left",right:"Right",sprint:"Sprint",walk:"Walk",crouch:"Crouch",interact:"Interact",item:"Use item",map:"Campus map",quests:"Jobs",distract:"Distraction",shoulder:"Switch shoulder"};
export type Settings={
  keys:Record<Action,string>; sensitivity:number; padSensitivity:number; invertX:boolean; invertY:boolean;
  crouchToggle:boolean; captions:boolean; scale:number; reducedMotion:boolean; reducedHudMotion:boolean; awarenessScale:number; rotateMinimap:boolean; contrast:boolean; master:number; effects:number; ambience:number; lookLock:boolean; fov:number; outfit:number; quality:string;
};
export const settingsKey="bunk-bell.settings.v1";
export const defaults:Settings={keys:bindings,sensitivity:1,padSensitivity:1,invertX:false,invertY:false,crouchToggle:true,captions:true,scale:1,reducedMotion:false,reducedHudMotion:false,awarenessScale:1,rotateMinimap:false,contrast:false,master:.65,effects:.75,ambience:.48,lookLock:true,fov:64,outfit:8,quality:"medium"};
export function settings():Settings {
  try {
    const saved=JSON.parse(localStorage.getItem(settingsKey)??"{}");
    const result={...defaults,keys:{...bindings}};
    for(const key of Object.keys(defaults) as (keyof Settings)[]){
      if(key==="keys") continue;
      if(typeof saved[key]===typeof defaults[key]) Object.assign(result,{[key]:saved[key]});
    }
    for(const action of Object.keys(bindings) as Action[]) if(typeof saved.keys?.[action]==="string") result.keys[action]=saved.keys[action];
    result.outfit=Number.isInteger(result.outfit)?Math.max(0,Math.min(8,result.outfit)):defaults.outfit;
    result.awarenessScale=Number.isFinite(result.awarenessScale)?Math.max(.8,Math.min(1.5,result.awarenessScale)):1;
    return result;
  } catch { return {...defaults,keys:{...bindings}}; }
}
export const keyName=(code:string)=>code.replace(/^(Key|Digit|Arrow)/,"").replace(/(Left|Right)$/,"").replace("Control","Ctrl");
