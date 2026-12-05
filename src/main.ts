import { Engine } from "@babylonjs/core/Engines/engine.js";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js";
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { Scene } from "@babylonjs/core/scene.js";
import { SceneInstrumentation } from "@babylonjs/core/Instrumentation/sceneInstrumentation.js";
import { makeCampus } from "./campus.ts";
import { person, population } from "./actors.ts";
import { soundscape } from "./audio.ts";
import { defaults, keyName, settings, settingsKey, type Action, type Settings } from "./settings.ts";
import { atEye, cameraSolids, distance, distraction, floor, move, segmentHit, spawn, zone } from "./site.ts";
import { buy, clock, collect, confront, createRun, effectOn, loadRun, nextBell, phase, runKey, tickRun, useItem, workQuest, type Pace, type Run } from "./rules.ts";
import { tuning, type Item } from "./data/tuning.ts";
import { doneScreen, itemName, jobsScreen, mountUI, nearby, pauseScreen, settingsScreen, shopScreen, startScreen, type Panel } from "./ui.ts";
import type { Stimulus } from "./stealth.ts";
import "./style.css";

const ui=mountUI(document.querySelector<HTMLDivElement>("#app")!);
const canvas=ui.canvas;
const options=settings();
const audio=soundscape();
const search=new URLSearchParams(location.search);
const testMode=import.meta.env.DEV && search.has("playtest");
const manualTest=testMode&&search.has("manual");
const storageKey=testMode?runKey+".test":runKey;
function readSave() { try{return loadRun(localStorage.getItem(storageKey));}catch{return null;} }
let saved=readSave();

async function renderer() {
  if (search.get("renderer")!=="webgl") {
    let gpu:import("@babylonjs/core/Engines/webgpuEngine.js").WebGPUEngine|undefined;
    try {
      const { WebGPUEngine } = await import("@babylonjs/core/Engines/webgpuEngine.js");
      if (await WebGPUEngine.IsSupportedAsync) {
        gpu=new WebGPUEngine(canvas,{antialias:true});
        await gpu.initAsync();
        return gpu;
      }
    } catch(error) { console.info("Selecting WebGL after WebGPU initialization",error); gpu?.dispose(); }
  }
  return new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true},false);
}

async function boot() {
  const engine=await renderer();
  if (engine instanceof Engine && engine.webGLVersion<1) throw new Error("WebGL is unavailable.");
  const scene=new Scene(engine);
  const profile=import.meta.env.DEV && search.has("perf");
  const metrics=testMode||profile ? new SceneInstrumentation(scene) : null;
  scene.skipPointerMovePicking=true;
  const camera=new FreeCamera("campus shoulder camera",new Vector3(.8,3.5,-20),scene);
  camera.fov=1.09; camera.minZ=.065; camera.maxZ=125; camera.inputs.clear();
  scene.activeCamera=camera;
  const campus=await makeCampus(scene);
  let runner=person(scene,"student",options.outfit);
  for(const m of runner.root.getChildMeshes()) if(m.name!=="contact shadow")campus.shadows.addShadowCaster(m);
  let people=population(scene,6627);
  let run=createRun(6627);
  let activeRun=false;
  let settingsOrigin:Panel="start";
  let binding:Action|null=null;
  let yaw=0;
  let pitch=.055;
  let crouched=false;
  let velocity=0;
  let sound:Stimulus|null=null;
  let soundId=0;
  let nextFoot=0;
  let lastAutoSave=0;
  let lastHUD=0;
  let noticeAt=0;
  let stepAccumulator=0;
  let nearbyCrowd=0;
  let danger=0;
  let drag:number|null=null;
  let lastDrag={x:0,y:0};
  const held=new Set<string>();
  const touch=new Set<Action>();
  let gamepadButtons:boolean[]=[];
  let padCrouch=false;
  const cameraPosition=new Vector3(0,0,0);
  let readyCamera=false;
  let perfFrames=0;
  let perfSeconds=0;
  let fps=0;
  let worstMs=0;
  const pressed=(key:Action)=>held.has(options.keys[key]) || touch.has(key)
    || (key==="crouch" && (held.has("ControlLeft")||held.has("ControlRight"))) || (key==="sprint"&&held.has("ShiftRight"));
  campus.shadows.getShadowMap()!.refreshRate=1;

  function save(automatic=false) {
    if(!activeRun) return;
    try { localStorage.setItem(storageKey,JSON.stringify(run)); saved=readSave(); }
    catch { if(!automatic)ui.tell("Device storage is unavailable. Keep this tab open to continue."); }
  }

  function applySettings() {
    document.documentElement.style.setProperty("--scale",String(options.scale));
    document.body.classList.toggle("contrast",options.contrast);
    const ratio=window.devicePixelRatio||1;
    engine.setHardwareScalingLevel(options.quality==="low"?1.5:options.quality==="high"?Math.max(.65,1/ratio):1);
    campus.shadows.getShadowMap()!.refreshRate=options.quality==="low"?0:1;
    audio.volume(options.master,options.effects);
    engine.resize();
  }
  function persistSettings() {
    try{localStorage.setItem(settingsKey,JSON.stringify(options));}catch{/* In-memory settings still apply. */}
  }
  function panel(next:Panel) {
    held.clear(); touch.clear(); velocity=0;
    if (next && document.pointerLockElement===canvas) document.exitPointerLock();
    if(next==="start") ui.setPanel(next,startScreen(saved));
    else if(next==="pause") ui.setPanel(next,pauseScreen(run));
    else if(next==="settings") ui.setPanel(next,settingsScreen(options,binding,ui.select("sheet").querySelector("details")?.open??false));
    else if(next==="shop") ui.setPanel(next,shopScreen(run));
    else if(next==="jobs") ui.setPanel(next,jobsScreen(run));
    else if(next==="done") ui.setPanel(next,doneScreen(run));
    else ui.setPanel(null);
  }
  function start(next:Run) {
    people.dispose();
    people=population(scene,next.seed);
    run=next;
    activeRun=true;
    yaw=run.heading; pitch=.055; crouched=false; sound=null; velocity=0; readyCamera=false;
    stepAccumulator=0; lastAutoSave=run.elapsed; nextFoot=run.elapsed; danger=0;
    ui.showHUD(); ui.select("perf").hidden=!profile; panel(null); audio.unlock();
    ui.caption("[ First bell · classes are in session ]");
    audio.cue("bell");
    save(true);
  }
  function newRun(pace:Pace) { start(createRun(testMode?13571:Math.floor(Math.random()*0xffffffff),pace)); }
  function ring() {
    audio.cue("bell");
    if(phase(run.minute)==="Lunch") {
      ui.tell("Lunch bell. Students are heading for the canteen. Blend into the crowd.");
      ui.caption("[ Lunch bell · activity shifts to the canteen ]");
    } else if(phase(run.minute)==="Done") {
      ui.caption("[ Last bell · campus shift complete ]"); save(true); panel("done");
    } else {
      ui.tell(`${clock(run.minute)} bell · A new class window has started.`);
      ui.caption("[ Class bell ]");
    }
    save(true);
  }
  function toss() {
    if(distance(run.player,distraction)>3 || run.elapsed-run.lastDistraction<24) {
      ui.tell(distance(run.player,distraction)>3 ? "Find the loose tin near the east approach." : "The DC has already heard that one.");
      return;
    }
    run.lastDistraction=run.elapsed;
    sound={id:++soundId,position:{...distraction},radius:tuning.hearing.distraction,strength:47,expires:run.elapsed+.7};
    audio.cue("tap"); ui.caption("[ A tin rattles across the path ]"); save(true);
  }
  function interact() {
    if(ui.panel) return;
    const target=nearby(run);
    if(!target) return;
    if(target.type==="shop"){panel("shop");return;}
    if(target.type==="distraction"){toss();return;}
    if(target.type==="job"){
      const message=workQuest(run,target.index);
      if(message){audio.cue("reward");ui.tell(message,7);save();}
    } else {
      const award=collect(run,target.index);
      if(award){audio.cue("reward");ui.tell(`Campus Pulse · +${award} coins`);save();}
      else ui.tell(`Node recharging · ${Math.max(1,Math.ceil(run.nodes[target.index].next-run.elapsed))}s`);
    }
  }
  function action(command:Action) {
    if(ui.panel) return;
    if(command==="interact")interact();
    else if(command==="crouch"&&options.crouchToggle)crouched=!crouched;
    else if(command==="map")ui.toggleMap();
    else if(command==="quests")panel("jobs");
    else if(command==="distract")toss();
    else if(command==="item"){
      const item=useItem(run);
      if(item){audio.cue("reward");ui.tell(`${item.name} active · ${item.seconds}s`);save();}
      else ui.tell(run.effect?"Let the active boost wear off first.":"Your bag is empty. The canteen sells boosts.");
    }
  }
  function menu(command:string) {
    if(command==="start")newRun("standard");
    else if(command==="express")newRun("express");
    else if(command==="again")newRun(run.pace);
    else if(command==="resume-saved"&&saved)start(saved);
    else if(command==="pause")panel("pause");
    else if(command==="close")panel(null);
    else if(command==="jobs")panel("jobs");
    else if(command==="save-exit"){save();activeRun=false;ui.select("hud").hidden=true;panel("start");}
    else if(command==="settings"){settingsOrigin=ui.panel;panel("settings");}
    else if(command==="settings-back"){binding=null;panel(settingsOrigin);}
  }
  function keyboardCode(event:KeyboardEvent) {
    if(event.code && event.code!=="Unidentified" && event.code.length>1)return event.code;
    const key=event.key;
    if(/^[a-z]$/i.test(key))return "Key"+key.toUpperCase();
    if(/^[0-9]$/.test(key))return "Digit"+key;
    if(key==="Shift"||key==="Control"||key==="Alt")return key+"Left";
    return key;
  }
  function keyboard(event:KeyboardEvent) {
    const code=keyboardCode(event);
    if(binding && ui.panel==="settings") {
      event.preventDefault();
      if(code!=="Escape") {
        const existing=(Object.keys(options.keys) as Action[]).find(key=>options.keys[key]===code);
        if(existing)options.keys[existing]=options.keys[binding];
        options.keys[binding]=code; persistSettings();
      }
      binding=null;panel("settings");
      return;
    }
    if(code==="Escape"){
      if(event.repeat)return;
      if(!ui.panel)panel("pause");
      else if(ui.panel==="settings")menu("settings-back");
      else if(["pause","jobs","shop"].includes(ui.panel))panel(null);
      return;
    }
    if(ui.panel)return;
    const command=(Object.keys(options.keys) as Action[]).find(key=>options.keys[key]===code);
    if(command||code.startsWith("Arrow"))event.preventDefault();
    held.add(code);
    if(!event.repeat){audio.unlock(); if(command)action(command); else if(code==="ControlLeft")action("crouch");}
  }
  function look(dx:number,dy:number,multiplier=1) {
    yaw+=dx*.004*options.sensitivity*multiplier*(options.invertX?-1:1);
    pitch=Math.max(-.55,Math.min(.88,pitch+dy*.0036*options.sensitivity*multiplier*(options.invertY?-1:1)));
  }
  function pad(dt:number) {
    const p=Array.from(navigator.getGamepads?.()??[]).find(Boolean);
    if(!p) return {x:0,z:0,sprint:false};
    const axis=(i:number)=>Math.abs(p.axes[i]??0)>.16?p.axes[i]:0;
    const button=(i:number)=>p.buttons[i]?.pressed??false;
    const fresh=(i:number)=>button(i)&&!gamepadButtons[i];
    if(fresh(9)&&activeRun&&ui.panel!=="done")menu(ui.panel?"close":"pause");
    if(fresh(2))action("interact");
    if(fresh(5))action("item");
    if(fresh(12))action("quests");
    if(fresh(8))action("map");
    if(fresh(1)&&options.crouchToggle)action("crouch");
    padCrouch=button(1);
    gamepadButtons=p.buttons.map(b=>b.pressed);
    if(!ui.panel)look(axis(2)*dt*560,axis(3)*dt*560,options.padSensitivity);
    return {x:axis(0),z:-axis(1),sprint:button(10)};
  }
  function placeCamera(dt:number) {
    const p=run.player;
    const height=floor(p);
    const lookingForward={x:Math.sin(yaw),z:Math.cos(yaw)};
    const anchor=atEye(p,crouched?1.13:1.57);
    const distanceBack=3.65;
    const desired = {
      x:anchor.x-lookingForward.x*Math.cos(pitch)*distanceBack+Math.cos(yaw)*.69,
      z:anchor.z-lookingForward.z*Math.cos(pitch)*distanceBack-Math.sin(yaw)*.69,
      y:Math.max(height+.52,anchor.y+Math.sin(pitch)*distanceBack+.28)
    };
    const hit=segmentHit(anchor,desired,cameraSolids,.11);
    const fraction=hit<1?Math.max(.11,hit-.052):1;
    const goal=new Vector3(
      anchor.x+(desired.x-anchor.x)*fraction,
      anchor.y+(desired.y-anchor.y)*fraction,
      anchor.z+(desired.z-anchor.z)*fraction
    );
    if(!readyCamera || hit<1 || options.reducedMotion) cameraPosition.copyFrom(goal);
    else Vector3.LerpToRef(cameraPosition,goal,1-Math.exp(-dt*13),cameraPosition);
    readyCamera=true;
    camera.position.copyFrom(cameraPosition);
    camera.setTarget(new Vector3(p.x+lookingForward.x*(1.9)+Math.cos(yaw)*.40,height+(crouched?1.2:1.75)-Math.sin(pitch)*1.9,p.z+lookingForward.z*1.9-Math.sin(yaw)*.40));
  }
  function step(dt:number) {
    const padInput=pad(dt);
    if(!activeRun || ui.panel || phase(run.minute)==="Done")return;
    const side=Number(pressed("right")||held.has("ArrowRight"))-Number(pressed("left")||held.has("ArrowLeft"))+padInput.x;
    const forward=Number(pressed("forward")||held.has("ArrowUp"))-Number(pressed("backward")||held.has("ArrowDown"))+padInput.z;
    const input=Math.min(1,Math.hypot(side,forward));
    crouched=options.crouchToggle?crouched:pressed("crouch")||padCrouch;
    const sprinting=(pressed("sprint")||padInput.sprint)&&!crouched;
    const walking=pressed("walk");
    const maxSpeed=crouched?tuning.crouch:sprinting?tuning.sprint:walking?tuning.walk:tuning.run;
    const targetSpeed=maxSpeed*input*(effectOn(run,"chai")?1.15:1);
    velocity+=(targetSpeed-velocity)*Math.min(1,dt*13);
    const dir=Math.atan2(side,forward)+yaw;
    const previous=run.player;
    const p=input>.03?move(previous,Math.sin(dir)*velocity*dt,Math.cos(dir)*velocity*dt):previous;
    const moved=distance(previous,p);
    const movingSpeed=moved/dt;
    let bell=tickRun(run,dt,p,moved).includes("BELL");
    run.heading=yaw;
    if(movingSpeed>.25 && run.elapsed>=nextFoot){
      const radius=(crouched?tuning.hearing.crouch:sprinting?tuning.hearing.sprint:walking?tuning.hearing.walk:tuning.hearing.run)*(effectOn(run,"quiet")?.40:1)*(sprinting&&effectOn(run,"chai")?1.12:1);
      if(!sound || sound.expires<run.elapsed || sound.strength<20)sound={id:++soundId,position:{...p},radius,expires:run.elapsed+.32,strength:sprinting?11:walking||crouched?2.1:5.3};
      nextFoot=run.elapsed+(sprinting?.35:.52);
    }
    const result=people.tick(run,dt,crouched,sprinting,sound);
    nearbyCrowd=result.crowd;
    if(result.danger>=22 && danger<22 && run.elapsed-noticeAt>3){
      noticeAt=run.elapsed; audio.cue("notice"); ui.caption("[ A DC agent is watching ]");
    }
    danger=result.danger;
    if(result.caught && run.elapsed>=run.graceUntil && phase(run.minute)!=="Done"){
      const boundary=nextBell(run.minute);
      const loss=confront(run);
      bell ||= run.minute>=boundary;
      audio.cue("caught");
      ui.tell(`${result.caught}: “Excellent attendance. Wrong venue.” −${loss} score · +35 Heat.`,7);
      ui.caption("[ Returned to Seminar 01 · your shift continues ]");
      yaw=Math.PI; run.heading=yaw; runner.root.rotation.y=yaw; readyCamera=false; sound=null; danger=0; velocity=0;
      if(phase(run.minute)==="Done") panel("done");
      save();
    }
    runner.pose(dt,run.player,input>.01?dir:runner.root.rotation.y,movingSpeed,crouched,run.quest.includes(2)?.4:0);
    audio.tick(run.elapsed,movingSpeed,options.ambience,phase(run.minute)==="Lunch");
    if(bell)ring();
    if(run.elapsed-lastAutoSave>=5){lastAutoSave=run.elapsed;save(true);}
  }

  window.addEventListener("keydown",keyboard);
  window.addEventListener("keyup",event=>held.delete(keyboardCode(event)));
  window.addEventListener("blur",()=>{held.clear();touch.clear();});
  window.addEventListener("resize",()=>engine.resize());
  window.addEventListener("pagehide",()=>save(true));
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){save(true);held.clear();touch.clear();if(activeRun&&!ui.panel)panel("pause");}
  });
  canvas.addEventListener("pointerdown",event=>{
    if(ui.panel||event.button!==0)return;
    audio.unlock();
    if(options.lookLock && event.pointerType==="mouse" && canvas.requestPointerLock){
      try {const lock=canvas.requestPointerLock(); if(lock)void lock.catch(()=>{});}catch{/* Drag remains available. */}
    }
    drag=event.pointerId;
    lastDrag={x:event.clientX,y:event.clientY};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove",event=>{
    if(ui.panel)return;
    if(document.pointerLockElement===canvas)look(event.movementX,event.movementY);
    else if(drag===event.pointerId){
      look(event.clientX-lastDrag.x,event.clientY-lastDrag.y);
      lastDrag={x:event.clientX,y:event.clientY};
    }
  });
  canvas.addEventListener("lostpointercapture",()=>{drag=null;});
  canvas.addEventListener("auxclick",event=>{if(event.button===1){event.preventDefault();action("distract");}});
  ui.select("app").addEventListener("click",event=>{
    const button=(event.target as HTMLElement).closest<HTMLButtonElement>("button");
    if(!button)return;
    audio.unlock();
    if(button.dataset.menu){menu(button.dataset.menu);return;}
    if(button.dataset.action){action(button.dataset.action as Action);return;}
    if(button.dataset.bind){binding=button.dataset.bind as Action;panel("settings");return;}
    if(button.dataset.buy&&ui.panel==="shop"){
      const id=button.dataset.buy as Item;
      if(buy(run,id)){audio.cue("reward");ui.tell(`${itemName(id)} packed · [${keyName(options.keys.item)}] to use`);save();}
      panel("shop");return;
    }
    if(button.id==="prompt")interact();
    if(button.id==="pause")panel("pause");
  });
  ui.select("app").addEventListener("input",event=>{
    const node=event.target as HTMLInputElement|HTMLSelectElement;
    const key=node.dataset.setting as keyof Settings;
    if(!key || !(key in defaults))return;
    const value=node instanceof HTMLInputElement&&node.type==="checkbox"?node.checked:
      typeof defaults[key]==="number"?Number(node.value):node.value;
    Object.assign(options,{[key]:value});
    if(key==="outfit"){
      runner.dispose();runner=person(scene,"student",options.outfit);
      for(const m of runner.root.getChildMeshes())if(m.name!=="contact shadow")campus.shadows.addShadowCaster(m);
      runner.pose(1,run.player,yaw,0);
    }
    applySettings();persistSettings();
  });
  for(const button of document.querySelectorAll<HTMLButtonElement>("[data-hold]")){
    const key=button.dataset.hold as Action;
    button.addEventListener("pointerdown",event=>{event.preventDefault();button.setPointerCapture(event.pointerId);touch.add(key);if(key==="crouch")action(key);});
    button.addEventListener("lostpointercapture",()=>touch.delete(key));
  }

  applySettings();
  // Frame the façade on the title screen, then cut to the playable starting position.
  camera.position.set(-4.8,3.8,-22);
  camera.setTarget(new Vector3(2,5.3,23));
  runner.pose(1,spawn,0,0);
  campus.animate(0,run.quest,run.nodes.map(n=>n.stock));
  panel("start");
  const snapshot=()=>({
    ready:true, panel:ui.panel, area:ui.select("area").textContent, backend:engine instanceof Engine?"WebGL":"WebGPU",
    run:structuredClone(run), danger:Math.round(danger), crowdNear:nearbyCrowd, fps:Math.round(fps), worstFrameMs:Math.round(worstMs),
    crowdAtCanteen:people.crowd.filter(n=>zone(n.p)==="Canteen").length, pulseModels:campus.pedestalCount,
    meshes:scene.meshes.length, drawCalls:metrics?.drawCallsCounter.current??0, activeFaces:Math.round(scene.getActiveIndices()/3),
    agents:people.guards.filter(n=>n.active).map(n=>({name:n.name,state:n.memory.state,p:n.p,seen:n.memory.lastSeen}))
  });
  if(testMode) Object.assign(globalThis,{
    __OHMYGAME_PLAYTEST__:{
      snapshot,reset:()=>{start(createRun(13571,"express"));return snapshot();},
      setSeed:(seed:number)=>{start(createRun(seed,"express"));return snapshot();},
      step:(milliseconds:number)=>{
        for(let i=0;i<Math.floor(Math.min(60000,Math.max(0,milliseconds))/(1000/60));i++)step(1/60);
        placeCamera(1);ui.update(run,danger,people.guards,options,nearbyCrowd);scene.render();return snapshot();
      }
    }
  });
  engine.runRenderLoop(()=>{
    const raw=engine.getDeltaTime()/1000;
    const dt=Math.max(.0001,Math.min(.075,raw));
    perfFrames++;
    perfSeconds+=raw;
    if(perfFrames>5 && raw<1)worstMs=Math.max(worstMs,raw*1000);
    if(perfSeconds>=2){fps=perfFrames/perfSeconds;perfFrames=0;perfSeconds=0;}
    if(!ui.panel){
      stepAccumulator=manualTest?0:Math.min(.11,stepAccumulator+dt);
      while(stepAccumulator>=1/60){
        step(1/60);stepAccumulator-=1/60;
      }
      placeCamera(dt);
      campus.animate(run.elapsed,run.quest,run.nodes.map(n=>n.stock));
      if(performance.now()-lastHUD>=110){ui.update(run,danger,people.guards,options,nearbyCrowd);
        if(profile)ui.select("perf").textContent=`${Math.round(fps)} FPS · ${Math.round(1000/Math.max(1,fps))} ms · ${metrics?.drawCallsCounter.current} draws · ${Math.round(scene.getActiveIndices()/3)} tris · ${people.crowd.length+people.guards.filter(n=>n.active).length} NPCs`;
        lastHUD=performance.now();}
    }
    scene.render();
  });
}
void boot().catch(error=>{
  console.error(error);
  ui.setPanel("start",`<p class="eyebrow">CAMPUS SHIFT</p><h2>Couldn’t open the campus</h2><p>Check that the browser supports hardware-accelerated 3D, then reload.</p>`);
});
