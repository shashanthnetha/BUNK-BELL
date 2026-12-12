export const bindings = {forward:"KeyW",backward:"KeyS",left:"KeyA",right:"KeyD",sprint:"ShiftLeft",walk:"AltLeft",crouch:"KeyC",jump:"Space",pause:"Escape",interact:"KeyE",item:"KeyQ",map:"KeyM",quests:"Tab",distract:"KeyF",shoulder:"KeyV"};
export type Action=keyof typeof bindings;
export const labels:Record<Action,string>={forward:"Forward",backward:"Backward",left:"Left",right:"Right",sprint:"Sprint",walk:"Walk",crouch:"Crouch",jump:"Jump",pause:"Pause",interact:"Interact",item:"Use item",map:"Campus map",quests:"Jobs",distract:"Distraction",shoulder:"Switch shoulder"};
export type Settings={
  keys:Record<Action,string>; sensitivity:number; padSensitivity:number; invertX:boolean; invertY:boolean;
  crouchToggle:boolean; captions:boolean; scale:number; reducedMotion:boolean; reducedHudMotion:boolean; awarenessScale:number; rotateMinimap:boolean; contrast:boolean; master:number; effects:number; ambience:number; music:number; guide:number; lookLock:boolean; fov:number; outfit:number; quality:string; touch:string;
};
export const settingsKey="bunk-bell.settings.v1";
export const defaults:Settings={keys:bindings,sensitivity:1,padSensitivity:1,invertX:false,invertY:false,crouchToggle:true,captions:true,scale:1,reducedMotion:false,reducedHudMotion:false,awarenessScale:1,rotateMinimap:false,contrast:false,master:.65,effects:.75,ambience:.48,music:.25,guide:0,lookLock:true,fov:64,outfit:8,quality:"medium",touch:"auto"};
export function settings():Settings {
  try {
    const saved=JSON.parse(localStorage.getItem(settingsKey)??"{}");
    const result={...defaults,keys:{...bindings}};
    for(const key of Object.keys(defaults) as (keyof Settings)[]){
      if(key==="keys") continue;
      if(typeof saved[key]===typeof defaults[key]) Object.assign(result,{[key]:saved[key]});
    }
    const used=new Set<string>();
    for(const action of Object.keys(bindings) as Action[]) {
      const code=saved.keys?.[action];
      if(typeof code==='string'&&/^[A-Za-z0-9]{1,28}$/.test(code)&&!used.has(code)&&(code!=='Escape'||action==='pause')){result.keys[action]=code;used.add(code);}
    }
    const actions=Object.keys(bindings) as Action[];
    // Legacy saves may already use Space. Give any newly introduced binding
    // an unused key rather than stealing the user's existing shortcut.
    for(const action of actions.sort((a,b)=>Number(Boolean(saved.keys?.[a]))-Number(Boolean(saved.keys?.[b]))))
      if(actions.some(k=>k!==action&&result.keys[k]===result.keys[action]))result.keys[action]=['Space','KeyJ','KeyP','F8','F9','F10'].find(code=>!Object.values(result.keys).includes(code))??bindings[action];
    result.outfit=Number.isInteger(result.outfit)?Math.max(0,Math.min(8,result.outfit)):defaults.outfit;
    result.touch=['auto','on','off'].includes(result.touch)?result.touch:defaults.touch;
    result.awarenessScale=Number.isFinite(result.awarenessScale)?Math.max(.8,Math.min(1.5,result.awarenessScale)):1;
    return result;
  } catch { return {...defaults,keys:{...bindings}}; }
}
export const keyName=(code:string)=>code.replace(/^(Key|Digit|Arrow)/,"").replace(/(Left|Right)$/,"").replace("Control","Ctrl");
