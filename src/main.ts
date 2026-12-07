import { Engine } from "@babylonjs/core/Engines/engine.js";
import { Camera } from "@babylonjs/core/Cameras/camera.js";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js";
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { Scene } from "@babylonjs/core/scene.js";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator.js";
import { SceneInstrumentation } from "@babylonjs/core/Instrumentation/sceneInstrumentation.js";
import { makeCampus } from "./campus.ts";
import { mapScreen } from "./campus-map.ts";
import { population } from "./actors.ts";
import { person, prepareStudents } from "./student.ts";
import { soundscape } from "./audio.ts";
import { defaults, keyName, settings, settingsKey, type Action, type Settings } from "./settings.ts";
import { atEye, cameraSolids, distance, distraction, floor, segmentHit, spawn, zone } from "./site.ts";
import { spatialHUD } from './spatial-hud.ts';
import { questMarkers } from './quest-markers.ts';
import { abandonFest, actFest, beginFest, fest, festClock, festSpeed, festTargetAt, markShortcut, routesFest, type FestRoute } from './tech-fest.ts';
import { festProps } from './fest-props.ts';
import { buy, checkIn, clock, collect, confront, createRun, effectOn, loadRun, nextBell, phase, runKey, tickRun, useItem, workQuest, type Pace, type Run } from "./rules.ts";
import { views } from "./data/views.ts";
import { tuning, type Item } from "./data/tuning.ts";
import { doneScreen, itemName, jobsScreen, mountUI, nearby, pauseScreen, settingsScreen, shopScreen, startScreen, type Panel } from "./ui.ts";
import { angleDifference, cameraRig, cameraSafe, drive, mix, trailingYaw } from "./controller.ts";
import type { Stimulus } from "./stealth.ts";
import "./style.css";

const ui=mountUI(document.querySelector<HTMLDivElement>("#app")!);
const canvas=ui.canvas;
const options=settings();
const audio=soundscape();
const search=new URLSearchParams(location.search);
const testMode=import.meta.env.DEV && search.has("playtest");
const manualTest=testMode&&search.has("manual");
const artView=import.meta.env.DEV?views[search.get("shot")??search.get("view")??""]:undefined;
const storageKey=testMode?runKey+".test":runKey;
function readSave() { try{return loadRun(localStorage.getItem(storageKey));}catch{return null;} }
let saved=readSave();

function capturePointer(element:HTMLElement,id:number) {
  try {
    element.setPointerCapture(id);
  } catch(error) {
    // Embedded browsers may deliver a pointer that is already inactive.
    if(!(error instanceof DOMException && (error.name==="InvalidStateError" || error.name==="NotFoundError"))) throw error;
  }
}

async function renderer() {
  if (search.get("renderer")!=="webgl") {
    let gpu:import("@babylonjs/core/Engines/webgpuEngine.js").WebGPUEngine|undefined;
    try {
      const { WebGPUEngine } = await import("@babylonjs/core/Engines/webgpuEngine.js");
      if (await WebGPUEngine.IsSupportedAsync) {
        gpu=new WebGPUEngine(canvas,{antialias:true,setMaximumLimits:true});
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
  const [campus]=await Promise.all([makeCampus(scene),prepareStudents(scene)]);
  let runner=person(scene,"student",options.outfit,false,true);
  for(const m of runner.root.getChildMeshes()) if(m.name!=="contact shadow")campus.shadows.addShadowCaster(m);
  let people=population(scene,6627);
  let run=createRun(6627);
  const cues=spatialHUD(ui.select('spatial-cues'));
  const cargoProps=festProps(scene);
  let lastCues:ReturnType<typeof cues.update>=[];
  function updateSpatial(){
    const jobs=questMarkers(run);
    const show=activeRun&&!ui.panel&&!artView?.overhead;
    lastCues=cues.update(camera,run.player,run.elapsed,people.guards.map(n=>({id:n.name,p:n.p,memory:n.memory,active:n.active})),jobs,options,show);
    const localJobs=jobs.map(m=>m.near&&m.state!=='COMPLETED'&&segmentHit(atEye(run.player,1.46),atEye(m.p,.55),cameraSolids)>=1);
    campus.animate(run.elapsed,run.quest,run.nodes.map(n=>n.stock),localJobs,options.reducedHudMotion||options.reducedMotion);
    cargoProps.update(run,runner.root,people.crowd[11].rig.root,crouched);
  }
  let activeRun=false;
  let settingsOrigin:Panel="start";
  let binding:Action|null=null;
  let yaw=0;
  let pitch=.055;
  let crouched=false;
  let velocity={x:0,z:0};
  let shoulder=1, shoulderOffset=.65, orbitYaw=0, orbitPitch=.055, cameraGround=0;
  let hasPointerLock=false;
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
  const touch=new Map<number,Action>();
  let gamepadButtons:boolean[]=[];
  let padCrouch=false;
  const cameraPosition=new Vector3(0,0,0);
  let readyCamera=false;
  let readyPreview=false;
  let perfFrames=0;
  let perfSeconds=0;
  let fps=0;
  let worstMs=0;
  const touchHeld=(key:Action)=>{
    for(const action of touch.values())if(action===key)return true;
    return false;
  };
  const pressed=(key:Action)=>held.has(options.keys[key]) || touchHeld(key)
    || (key==="crouch" && (held.has("ControlLeft")||held.has("ControlRight"))) || (key==="sprint"&&held.has("ShiftRight"));
  campus.shadows.getShadowMap()!.refreshRate=1;

  function save(automatic=false) {
    if(!activeRun||artView) return;
    try { localStorage.setItem(storageKey,JSON.stringify(run)); saved=readSave(); }
    catch { if(!automatic)ui.tell("Device storage is unavailable. Keep this tab open to continue."); }
  }

  function applySettings() {
    document.documentElement.style.setProperty("--scale",String(options.scale));
    document.body.classList.toggle("contrast",options.contrast);
    const ratio=window.devicePixelRatio||1;
    engine.setHardwareScalingLevel(options.quality==="low"?1.5:options.quality==="high"?Math.max(.65,1/ratio):1);
    scene.shadowsEnabled=options.quality!=="low"&&!artView?.overhead;
    campus.shadows.filteringQuality=options.quality==="high"?ShadowGenerator.QUALITY_MEDIUM:ShadowGenerator.QUALITY_LOW;
    audio.volume(options.master,options.effects);
    camera.fov=Math.max(51,Math.min(78,options.fov))*Math.PI/180;
    engine.resize();
  }
  function persistSettings() {
    try{localStorage.setItem(settingsKey,JSON.stringify(options));}catch{/* In-memory settings still apply. */}
  }
  function panel(next:Panel) {
    clearInputs(); velocity={x:0,z:0};
    if (next && document.pointerLockElement===canvas) { hasPointerLock=false; document.exitPointerLock(); }
    if(next){
      audio.pause();ui.select('spatial-cues').hidden=true;
      if(activeRun)ui.update(run,danger,people.guards,options,nearbyCrowd);
    }
    if(next==="start") ui.setPanel(next,startScreen(saved));
    else if(next==="pause") ui.setPanel(next,pauseScreen(run));
    else if(next==="settings") ui.setPanel(next,settingsScreen(options,binding,ui.select("sheet").querySelector("details")?.open??false));
    else if(next==="shop") ui.setPanel(next,shopScreen(run));
    else if(next==="jobs") ui.setPanel(next,jobsScreen(run));
    else if(next==="map") ui.setPanel(next,mapScreen(run,people.guards,options.keys.map));
    else if(next==="done") ui.setPanel(next,doneScreen(run));
    else ui.setPanel(null);
  }
  function start(next:Run) {
    cargoProps.detach();
    people.dispose();
    people=population(scene,next.seed);
    run=next;
    activeRun=true;
    yaw=run.heading; pitch=.055; crouched=false; sound=null; velocity={x:0,z:0}; readyCamera=false;
    stepAccumulator=0; lastAutoSave=run.elapsed; nextFoot=run.elapsed; danger=0;lastLook=run.elapsed;travelForward=0;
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
    const target=nearby(run,danger);
    if(!target) return;
    if(target.type==="commons"){
      const result=checkIn(run,danger);
      if(result.cooled){runner.interact();audio.cue("reward");save();}
      if(result.message)ui.tell(result.message,6);
      return;
    }
    runner.interact();
    if(target.type==='fest-offer'){panel('jobs');return;}
    if(target.type==='fest'){
      const objective=festTargetAt(run);
      const message=objective?actFest(run,objective.action):'';
      if(message){ui.tell(message,7);audio.cue('reward');save();}return;
    }
    if(target.type==="shop"){panel("shop");return;}
    if(target.type==="distraction"){toss();return;}
    if(target.type==="job"){
      const message=workQuest(run,target.index);
      if(message){audio.cue("reward");ui.tell(run.quest[target.index]===3&&run.cred===tuning.commons.cred?`${message}. Student Commons check-in unlocked.`:message,7);save();}
    } else {
      const award=collect(run,target.index);
      if(award){audio.cue("reward");ui.tell(`Campus Pulse · +${award} coins`);save();}
      else ui.tell(`Node recharging · ${Math.max(1,Math.ceil(run.nodes[target.index].next-run.elapsed))}s`);
    }
  }
  function action(command:Action) {
    if(command==="map") {
      if(ui.panel==="map")panel(null);
      else if(activeRun&&!ui.panel)panel("map");
      return;
    }
    if(ui.panel) return;
    if(command==="interact")interact();
    else if(command==="crouch"&&options.crouchToggle)crouched=!crouched;
    else if(command==="shoulder")shoulder=-shoulder;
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
    else if(command==="map")action("map");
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
      else if(["pause","jobs","shop","map"].includes(ui.panel))panel(null);
      return;
    }
    if(ui.panel==="map") {
      if(code===options.keys.map){event.preventDefault();if(!event.repeat)action("map");}
      else if(code==="Tab"){
        event.preventDefault();
        const controls=Array.from(ui.select('sheet').querySelectorAll<HTMLElement>('button, input, [tabindex="0"]'));
        const current=controls.indexOf(document.activeElement as HTMLElement);
        const next=(current+(event.shiftKey?-1:1)+controls.length)%controls.length;
        controls[next]?.focus();
      }
      return;
    }
    if(ui.panel)return;
    const command=(Object.keys(options.keys) as Action[]).find(key=>options.keys[key]===code);
    if(command||code.startsWith("Arrow"))event.preventDefault();
    held.add(code);
    if(!event.repeat){audio.unlock(); if(command)action(command); else if(code==="ControlLeft")action("crouch");}
  }
  let lastLook=-1,travelForward=0;
  function look(dx:number,dy:number,multiplier=1) {
    if(Math.abs(dx)+Math.abs(dy)>.01)lastLook=run.elapsed;
    yaw+=dx*.004*options.sensitivity*multiplier*(options.invertX?-1:1);
    pitch=Math.max(-.45,Math.min(.77,pitch+dy*.0036*options.sensitivity*multiplier*(options.invertY?-1:1)));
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
    if(artView&&!artView.liveCamera) {
      camera.position.set(...artView.camera);
      if(artView.overhead){
        camera.mode=Camera.ORTHOGRAPHIC_CAMERA;
        const aspect=engine.getAspectRatio(camera);
        const span=Math.max(61,63/aspect);
        const xSpan=span*aspect;
        camera.orthoTop=span;camera.orthoBottom=-span;
        camera.orthoLeft=-xSpan;camera.orthoRight=xSpan;
        camera.rotation.set(Math.PI/2,0,0);
        return;
      }
      camera.setTarget(new Vector3(...artView.target));
      return;
    }
    const p=run.player;
    const height=floor(p);
    const width=canvas.clientWidth;
    const desiredSide=shoulder*(width<600?.37:.64);
    if(!readyCamera) {
      orbitYaw=yaw;orbitPitch=pitch;cameraGround=height;shoulderOffset=desiredSide;
    }
    const rate=options.reducedMotion?30:19;
    const speed=Math.hypot(velocity.x,velocity.z);
    const travelHeading=speed>.7?Math.atan2(velocity.x,velocity.z):yaw;
    const preferredYaw=trailingYaw(yaw,travelHeading,speed,travelForward,run.elapsed-lastLook,!options.reducedMotion);
    orbitYaw+=angleDifference(orbitYaw,preferredYaw)*(1-Math.exp(-rate*dt));
    orbitPitch=mix(orbitPitch,pitch,rate,dt);
    cameraGround=mix(cameraGround,height,options.reducedMotion?28:13,dt);
    shoulderOffset=mix(shoulderOffset,desiredSide,9,dt);
    const lead=options.reducedMotion?0:tuning.locomotion.cameraLead*Math.min(1,speed/tuning.sprint);
    const {anchor,goal,target}=cameraRig(p,cameraGround,orbitYaw,orbitPitch,shoulderOffset,crouched,lead);
    const clear=cameraSafe(anchor,goal);
    const restricted=distance(goal,clear)>.04;
    if(!readyCamera||restricted)cameraPosition.set(clear.x,clear.y,clear.z);
    else {
      cameraPosition.set(mix(cameraPosition.x,clear.x,14,dt),mix(cameraPosition.y,clear.y,15,dt),mix(cameraPosition.z,clear.z,14,dt));
      const safe=cameraSafe(anchor,cameraPosition);
      cameraPosition.set(safe.x,safe.y,safe.z);
    }
    readyCamera=true;
    camera.position.copyFrom(cameraPosition);
    camera.setTarget(new Vector3(target.x,target.y,target.z));
  }
  function step(dt:number) {
    const padInput=pad(dt);
    if(!activeRun || ui.panel || phase(run.minute)==="Done")return;
    const side=Number(pressed("right")||held.has("ArrowRight"))-Number(pressed("left")||held.has("ArrowLeft"))+padInput.x;
    const forward=Number(pressed("forward")||held.has("ArrowUp"))-Number(pressed("backward")||held.has("ArrowDown"))+padInput.z;
    crouched=options.crouchToggle?crouched:pressed("crouch")||padCrouch;
    const sprinting=(pressed("sprint")||padInput.sprint)&&!crouched;
    const walking=pressed("walk");
    const maxSpeed=crouched?tuning.crouch:sprinting?tuning.sprint:walking?tuning.walk:tuning.run;
    const max=maxSpeed*(effectOn(run,"chai")?1.15:1)*festSpeed(run,nearbyCrowd);
    const previous=run.player;
    travelForward=forward;
    const motion=drive(previous,velocity,{x:side,z:forward},yaw,max,dt);
    velocity=motion.velocity;
    const p=motion.position;
    const movingSpeed=motion.speed;
    const moved=movingSpeed*dt;
    const hasDirection=Math.hypot(side,forward)>.12;
    const intent=yaw+Math.atan2(side,forward);
    const dir=movingSpeed>.89?Math.atan2(velocity.x,velocity.z):hasDirection?intent:crouched?yaw:runner.root.rotation.y;
    const oldMinute=run.minute;
    let bell=tickRun(run,dt,p,moved).includes("BELL");
    if(oldMinute<fest.opens&&run.minute>=fest.opens){ui.tell('Tech Club message · Last-Minute Setup is on the Jobs board.',7);audio.cue('tap');}
    const closing=festClock(run);
    if(closing){ui.tell(closing,7);save();}
    if(markShortcut(run)){
      sound={id:++soundId,position:{...p},radius:15,expires:run.elapsed+.65,strength:36};
      ui.tell('Service ramp · wheels rattle, +6 Heat. Keep moving.');audio.cue('tap');save();
    }
    run.heading=yaw;
    if(movingSpeed>.25 && run.elapsed>=nextFoot){
      const radius=(crouched?tuning.hearing.crouch:sprinting?tuning.hearing.sprint:walking?tuning.hearing.walk:tuning.hearing.run)*(effectOn(run,"quiet")?.40:1)*(sprinting&&effectOn(run,"chai")?1.12:1);
      if(!sound || sound.expires<run.elapsed || sound.strength<20)sound={id:++soundId,position:{...p},radius,expires:run.elapsed+.32,strength:sprinting?11:walking||crouched?2.1:5.3};
      nextFoot=run.elapsed+(sprinting?.35:.52);
    }
    const result=people.tick(run,dt,crouched,sprinting,sound,!!(testMode&&artView?.cueGuards));
    nearbyCrowd=result.crowd;
    if(result.festMessage){ui.tell(result.festMessage,7);audio.cue('reward');save();}
    if(result.danger>=22 && danger<22 && run.elapsed-noticeAt>3){
      noticeAt=run.elapsed; audio.cue("notice"); ui.caption(result.heardOnly?'[ A DC agent heard a sound ]':'[ A DC agent noticed something ]');
    }
    danger=result.danger;
    if(result.caught && run.elapsed>=run.graceUntil && phase(run.minute)!=="Done"){
      const boundary=nextBell(run.minute);
      const loss=confront(run);
      bell ||= run.minute>=boundary;
      const expired=festClock(run);
      if(expired)ui.caption(expired);
      audio.cue("caught");
      ui.tell(`CONFRONTED · ${result.caught}: “Excellent attendance. Wrong venue.” −${loss} score · +35 Heat.`,7);
      ui.caption("[ Returned to Seminar 01 · your shift continues ]");
      yaw=Math.PI; run.heading=yaw; runner.root.rotation.y=yaw; readyCamera=false; sound=null; danger=0; velocity={x:0,z:0};
      if(phase(run.minute)==="Done") panel("done");
      save();
    }
    runner.pose(dt,run.player,dir,movingSpeed,crouched,run.quest.includes(2)?.4:0);
    audio.tick(run.elapsed,movingSpeed,options.ambience,phase(run.minute)==="Lunch",zone(run.player));
    if(bell)ring();
    if(run.elapsed-lastAutoSave>=5){lastAutoSave=run.elapsed;save(true);}
  }

  function clearInputs() {
    held.clear();
    touch.clear();
    drag=null;
  }
  function releasePointer(event:PointerEvent) {
    if(drag===event.pointerId)drag=null;
    touch.delete(event.pointerId);
  }

  window.addEventListener("keydown",keyboard);
  window.addEventListener("keyup",event=>held.delete(keyboardCode(event)));
  window.addEventListener("blur",clearInputs);
  window.addEventListener("resize",()=>engine.resize());
  window.addEventListener("pagehide",()=>save(true));
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){save(true);clearInputs();if(activeRun&&!ui.panel)panel("pause");}
  });
  canvas.addEventListener("pointerdown",event=>{
    if(ui.panel||event.button!==0||drag!==null||document.pointerLockElement===canvas)return;
    audio.unlock();
    drag=event.pointerId;
    lastDrag={x:event.clientX,y:event.clientY};
    if(options.lookLock && !manualTest && event.pointerType==="mouse" && canvas.requestPointerLock){
      try {
        const lock=canvas.requestPointerLock();
        if(lock)void lock.catch(()=>{}); // Window-level drag remains available if lock is denied.
      } catch { /* Embedded browsers can deny pointer lock synchronously. */ }
    } else {
      capturePointer(canvas,event.pointerId);
    }
  });
  window.addEventListener("pointermove",event=>{
    if(ui.panel)return;
    if(document.pointerLockElement===canvas)look(event.movementX,event.movementY);
    else if(drag===event.pointerId){
      if(event.buttons===0){releasePointer(event);return;}
      look(event.clientX-lastDrag.x,event.clientY-lastDrag.y);
      lastDrag={x:event.clientX,y:event.clientY};
    }
  });
  document.addEventListener("pointerlockchange",()=>{
    const locked=document.pointerLockElement===canvas;
    if(locked) {
      drag=null;
      if(ui.panel){document.exitPointerLock();return;}
    }
    if(hasPointerLock&&!locked&&!ui.panel)panel("pause");
    hasPointerLock=locked;
  });
  window.addEventListener("pointerup",releasePointer);
  window.addEventListener("pointercancel",releasePointer);
  canvas.addEventListener("lostpointercapture",releasePointer);
  canvas.addEventListener("auxclick",event=>{if(event.button===1){event.preventDefault();action("distract");}});
  ui.select("app").addEventListener("click",event=>{
    const button=(event.target as HTMLElement).closest<HTMLButtonElement>("button");
    if(!button)return;
    audio.unlock();
    if(button.dataset.fest&&ui.panel==='jobs'){
      const route=button.dataset.fest;
      if(route==='abandon'){const msg=abandonFest(run);if(msg){save();panel(null);ui.tell(msg);}}
      else if(beginFest(run,route as FestRoute)){save();panel(null);ui.tell(`${routesFest[route as FestRoute]} · Tech Fest tracked on the map.`);}
      return;
    }
    if(button.dataset.menu){menu(button.dataset.menu);return;}
    if(button.dataset.action){action(button.dataset.action as Action);return;}
    if(button.dataset.bind){binding=button.dataset.bind as Action;panel("settings");return;}
    if(button.dataset.track!==undefined&&ui.panel==='jobs'){
      const index=Number(button.dataset.track);
      if(Number.isInteger(index)&&[1,2].includes(run.quest[index])){run.trackedQuest=index;save();panel('jobs');}
      return;
    }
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
      cargoProps.detach();
      runner.dispose();runner=person(scene,"student",options.outfit,false,true);
      for(const m of runner.root.getChildMeshes())if(m.name!=="contact shadow")campus.shadows.addShadowCaster(m);
      runner.pose(1,run.player,yaw,0);
    }
    applySettings();persistSettings();
  });
  for(const button of document.querySelectorAll<HTMLButtonElement>("[data-hold]")){
    const key=button.dataset.hold as Action;
    button.addEventListener("pointerdown",event=>{
      if(ui.panel||event.button!==0)return;
      event.preventDefault();
      touch.set(event.pointerId,key);
      capturePointer(button,event.pointerId);
      if(key==="crouch")action(key);
    });
    button.addEventListener("lostpointercapture",releasePointer);
  }

  applySettings();
  // Frame the façade on the title screen, then cut to the playable starting position.
  camera.position.set(-4.8,3.8,-22);
  camera.setTarget(new Vector3(2,5.3,23));
  runner.pose(1,spawn,0,0);
  campus.animate(0,run.quest,run.nodes.map(n=>n.stock));
  if(artView) {
    const staged=createRun(13571,"express");
    staged.player={...artView.actor};
    staged.heading=artView.heading??0;
    if(testMode&&artView.festStart){staged.minute=artView.festStart;staged.cred=10;}
    staged.graceUntil=testMode&&artView.cueGuards?0:20;
    start(staged);
    if(testMode&&artView.cueGuards)people.guards.forEach((n,i)=>{
      const spot=artView.cueGuards?.[i];
      n.active=!!spot;
      n.rig.root.setEnabled(n.active);
      if(spot){n.p={...spot};n.heading=Math.atan2(staged.player.x-spot.x,staged.player.z-spot.z);}
    });
    runner.pose(1,run.player,run.heading,0);
    if(artView.overhead){
      ui.select("hud").hidden=true;
      scene.fogEnabled=false;
      scene.shadowsEnabled=false;
    }
    placeCamera(1);
  }
  const snapshot=()=>({
    camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z,shoulder},
    ready:readyPreview, animation:runner.motion, panel:ui.panel, area:ui.select("area").textContent, backend:engine instanceof Engine?"WebGL":"WebGPU",
    run:structuredClone(run), danger:Math.round(danger), crowdNear:nearbyCrowd, fps:Math.round(fps), worstFrameMs:Math.round(worstMs),
    crowdAtCanteen:people.crowd.filter(n=>zone(n.p)==="Canteen").length, pulseModels:campus.pedestalCount, skinnedStudents:people.crowd.length+1,
    hero:runner.hero, productionStage:!!campus.showcase, roster:[...people.crowd,...people.guards,...people.support].filter(n=>n.rig.roster).length, rosterBodies:new Set(people.crowd.filter(n=>n.rig.roster).map(n=>n.profile.bodyVariant)).size, wardrobeCombinations:new Set(people.crowd.map(n=>`${n.profile.bodyVariant}:${n.profile.outfitSet}`)).size, crowdLOD:people.crowd.reduce((counts,n)=>{const d=distance(n.p,run.player);counts[d<21?'near':d<45?'mid':'far']++;return counts;},{near:0,mid:0,far:0}), awareness:lastCues, meshes:scene.meshes.length, drawCalls:metrics?.drawCallsCounter.current??0, activeFaces:Math.round(scene.getActiveIndices()/3),
    ...(profile?{students:people.crowd.map(n=>({p:n.p,heading:n.heading,speed:n.speed,goal:n.destination,path:n.path.length,activity:n.activity,reservation:n.reservation})),renderBatches:scene.getActiveMeshes().data.slice(0,scene.getActiveMeshes().length).map(m=>({name:m.name,triangles:Math.round(m.getTotalIndices()/3)})).filter(m=>m.triangles>0)}:{}),
    agents:people.guards.filter(n=>n.active).map(n=>({name:n.name,state:n.memory.state,p:n.p,seen:n.memory.lastSeen}))
  });
  if(testMode) Object.assign(globalThis,{
    __OHMYGAME_PLAYTEST__:{
      snapshot,reset:()=>{start(createRun(13571,"express"));return snapshot();},
      setSeed:(seed:number)=>{start(createRun(seed,"express"));return snapshot();},
      step:(milliseconds:number)=>{
        for(let i=0;i<Math.floor(Math.min(60000,Math.max(0,milliseconds))/(1000/60));i++)step(1/60);
        placeCamera(1);campus.showcase?.view(camera.position,options.quality,artView?.overhead);updateSpatial();ui.update(run,danger,people.guards,options,nearbyCrowd);
        // Only the engine loop should submit a frame to the WebGPU swap chain.
        return snapshot();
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
      updateSpatial();
      if(performance.now()-lastHUD>=110){ui.update(run,danger,people.guards,options,nearbyCrowd);
        if(profile)ui.select("perf").textContent=`${Math.round(fps)} FPS · ${Math.round(1000/Math.max(1,fps))} ms · ${metrics?.drawCallsCounter.current} draws · ${Math.round(scene.getActiveIndices()/3)} tris · ${people.crowd.length+people.guards.filter(n=>n.active).length} NPCs`;
        lastHUD=performance.now();}
    }
    campus.showcase?.view(camera.position,options.quality,artView?.overhead);
    scene.render();
    if(!readyPreview&&scene.isReady()){
      readyPreview=true;
      if(!artView)panel("start");
    }
  });
}
void boot().catch(error=>{
  console.error(error);
  ui.setPanel("start",`<p class="eyebrow">CAMPUS SHIFT</p><h2>Couldn’t open the campus</h2><p>Check that the browser supports hardware-accelerated 3D, then reload.</p>`);
});
