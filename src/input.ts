import {bindings,keyName,type Action,type Settings} from './settings.ts';
export type Device='keyboard'|'gamepad'|'touch';
const secondary:Partial<Record<Action,string>>={forward:'ArrowUp',backward:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',sprint:'ShiftRight',crouch:'ControlLeft'};
export const padActions:Partial<Record<Action,number>>={jump:0,crouch:1,interact:2,distract:3,shoulder:4,item:5,map:8,pause:9,sprint:10,quests:12};
const padLabels:Record<number,string>={0:'A / ×',1:'B / ○',2:'X / □',3:'Y / △',4:'LB / L1',5:'RB / R1',8:'View',9:'Menu',10:'L3',12:'D-pad ↑'};
export function keyboardCode(event:KeyboardEvent){
  if(event.code&&event.code!=='Unidentified'&&event.code.length>1)return event.code;
  if(/^[a-z]$/i.test(event.key))return 'Key'+event.key.toUpperCase();
  if(/^[0-9]$/.test(event.key))return 'Digit'+event.key;
  return event.key===' '?'Space':/^(Shift|Control|Alt)$/.test(event.key)?event.key+'Left':event.key;
}
export function mappedAction(keys:Settings['keys'],code:string){
  const actions=Object.keys(keys) as Action[];
  return actions.find(action=>keys[action]===code)??actions.find(action=>keys[action]===bindings[action]&&(secondary[action]===code||action==='crouch'&&code==='ControlRight'));
}
export function rebind(keys:Settings['keys'],action:Action,code:string){
  if(code==='Escape'||!/^[A-Za-z0-9]{1,28}$/.test(code))return false;
  const existing=(Object.keys(keys) as Action[]).find(a=>keys[a]===code);
  if(existing&&existing!==action){
    // Escape is a permanent close/back fallback, not assignable to movement.
    if(keys[action]==='Escape')keys[existing]=['KeyP','KeyJ','F8','F9'].find(k=>!Object.values(keys).includes(k))??keys[existing];
    else keys[existing]=keys[action];
  }
  keys[action]=code;
  return true;
}
const touchLabels:Partial<Record<Action,string>>={interact:'Use',jump:'Jump',map:'Map',item:'Bag',pause:'Pause',quests:'Jobs'};
export function promptKey(device:Device,settings:Settings,action:Action){
  const button=padActions[action];
  return device==='touch'?(touchLabels[action]??keyName(settings.keys[action])):device==='gamepad'&&button!==undefined?padLabels[button]:keyName(settings.keys[action]);
}