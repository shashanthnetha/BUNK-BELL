import { Engine } from "@babylonjs/core/Engines/engine.js";
import { Camera } from "@babylonjs/core/Cameras/camera.js";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js";
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder.js";
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { Scene } from "@babylonjs/core/scene.js";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator.js";
import { SceneInstrumentation } from "@babylonjs/core/Instrumentation/sceneInstrumentation.js";
import { makeCampus } from "./campus.ts";
import { cinematicLook } from "./cinema.ts";
import { campusEffects } from "./effects.ts";
import { createPages, grabPages, lostPages, pageProps, pagesLeft, PAGE_COINS, SET_COINS } from './collectibles.ts';
import { mapScreen } from "./campus-map.ts";
import { population } from "./actors.ts";
import { person, prepareStudents } from "./student.ts";
import { soundscape } from "./audio.ts";
import { defaults, keyName, settings, settingsKey, type Action, type Settings } from "./settings.ts";
import { atEye, cameraSolids, distance, distraction, floor, segmentHit, solids, spawn, zone } from "./site.ts";
import { daylightAt } from "./daylight.ts";
import { decoyArc, decoyCooldownLeft, decoyTarget, decoyTuning } from "./decoy.ts";
import { spatialHUD } from './spatial-hud.ts';
import { questMarkers } from './quest-markers.ts';
import { abandonFest, actFest, beginFest, fest, festClock, festSpeed, festTargetAt, markShortcut, routesFest, type FestRoute } from './tech-fest.ts';
import { festProps } from './fest-props.ts';
import { buy, checkIn, clock, collect, confront, createRun, effectOn, loadRun, nextBell, phase, runKey, tickRun, useItem, workQuest, type Pace, type Run } from "./rules.ts";
import { views } from "./data/views.ts";
import { stepQuality, type Quality } from './perf-guard.ts';
import { tuning, type Item } from "./data/tuning.ts";
import { contractScreen, doneScreen, itemName, jobsScreen, mountUI, nearby, pauseScreen, settingsScreen, shopScreen, startScreen, type Panel } from "./ui.ts";
import { drive } from "./controller.ts";
import { jumper, jumpNoise } from './jump.ts';
import { beginCampusJob, campusCarry, campusJobAction, campusJobs, campusNoise, cleanContacts, expireCampusJobs, leaveCampusJob, profileKey, type CampusJobId } from './campus-jobs.ts';
import { keyboardCode, mappedAction, padActions, promptKey, rebind, type Device } from './input.ts';
import { applyProgress, nextUnlock, progressKey, readProgress, recordShift, shiftResult, type Progress, type ShiftResult, type UnlockId } from './progress.ts';
import { layoutFor, lookGain, renderScale, touchEnabled, type TouchSetting } from './touch-controls.ts';
import { playerCamera } from './player-camera.ts';
import { dayLabel, dayModifiers, eventTick, overcast } from './event-day.ts';
import { rainfall } from './rain.ts';
import type { Stimulus } from "./stealth.ts";
import { visionCones, type SightCone } from './vision-cones.ts';
import { spatialize } from './audio-spatial.ts';
import { escalations } from './alert-audio.ts';
import { strideSteps } from './guard-audio.ts';
import "./style.css";

const ui=mountUI(document.querySelector<HTMLDivElement>("#app")!);
let canvas=ui.canvas;
const options=settings();
const audio=soundscape();
const search=new URLSearchParams(location.search);
const testMode=import.meta.env.DEV && search.has("playtest");
const manualTest=testMode&&search.has("manual");
const artView=import.meta.env.DEV?views[search.get("shot")??search.get("view")??""]:undefined;
const storageKey=testMode?runKey+".test":runKey;
function readSave() { try{return loadRun(localStorage.getItem(storageKey));}catch{return null;} }
let saved=readSave();
const readContacts=()=>{try{return cleanContacts(JSON.parse(localStorage.getItem(profileKey+(testMode?'.test':''))??'{}'));}catch{return {};}};
// Between-shift unlocks live in their own key so a run save stays disposable.
const progressStorageKey=progressKey+(testMode?'.test':'');
const readSavedProgress=()=>{try{return readProgress(localStorage.getItem(progressStorageKey));}catch{return readProgress(null);}};
let progress:Progress=readSavedProgress();
const coarsePointer=()=>matchMedia('(pointer: coarse)').matches;

function capturePointer(element:HTMLElement,id:number) {
  try {
    element.setPointerCapture(id);
  } catch(error) {
    // Embedded browsers may deliver a pointer that is already inactive.
    if(!(error instanceof DOMException && (error.name==="InvalidStateError" || error.name==="NotFoundError"))) throw error;
  }
}

// A canvas is locked to the first context type it hands out: once it has
// returned a "webgpu" context it can never return WebGL. So WebGPU is only ever
// tried on a throwaway canvas, and only when it is asked for by name. WebGL2 on
// a clean canvas is the default: it is the path measured at 60 FPS on the
// hardware this is played on, and the one every browser check covers.
type ContextKind='webgpu'|'webgl2'|'webgl1';
type Booted={engine:any;kind:ContextKind;renderer:string;attempt:number;failures:string[]};
let reducedGraphics=search.has("safe");
let bootInfo:Booted|null=null;

function adoptCanvas(source:HTMLCanvasElement) {
  source.id=canvas.id; source.className=canvas.className; source.tabIndex=canvas.tabIndex;
  for(const attribute of Array.from(canvas.attributes)) if(attribute.name.startsWith("aria-")) source.setAttribute(attribute.name,attribute.value);
  if(canvas.isConnected) canvas.replaceWith(source);
  return source;
}
// Chrome keeps a canvas that refused a context in that refused state, so every
// retry after the first gets a brand-new element.
function cleanCanvas() { return adoptCanvas(document.createElement("canvas")); }

async function renderer():Promise<Booted> {
  const failures:string[]=[];
  if (search.get("renderer")==="webgpu" && !reducedGraphics) {
    const probe=document.createElement("canvas");
    let gpu:any;
    try {
      const { WebGPUEngine } = await import("@babylonjs/core/Engines/webgpuEngine.js");
      if (await WebGPUEngine.IsSupportedAsync) {
        gpu=new WebGPUEngine(probe,{antialias:true});
        await gpu.initAsync();
        // Adopt the probe only once WebGPU is fully up, so a WebGPU failure
        // can never cost us the canvas WebGL needs.
        canvas=adoptCanvas(probe);
        return {engine:gpu,kind:'webgpu',renderer:'WebGPU',attempt:0,failures};
      }
      failures.push("webgpu: unsupported");
    } catch(error) { console.info("Selecting WebGL after WebGPU initialization",error); failures.push("webgpu: "+String(error).slice(0,90)); try{gpu?.dispose();}catch{/* the probe canvas is discarded either way */} }
  }
  const attempts:any[]=reducedGraphics
    ? [{antialias:false,options:{preserveDrawingBuffer:false,stencil:true,failIfMajorPerformanceCaveat:false,powerPreference:"low-power"}}]
    : [
      {antialias:true,options:{preserveDrawingBuffer:false,stencil:true,failIfMajorPerformanceCaveat:false,powerPreference:"high-performance"}},
      {antialias:true,options:{preserveDrawingBuffer:false,stencil:true,failIfMajorPerformanceCaveat:false,powerPreference:"default"}},
      {antialias:false,options:{preserveDrawingBuffer:false,stencil:true,failIfMajorPerformanceCaveat:false,powerPreference:"low-power",disableWebGL2Support:true}},
    ];
  for(const [index,attempt] of attempts.entries()) {
    if(index>0) canvas=cleanCanvas();
    try {
      const engine=new Engine(canvas,attempt.antialias,attempt.options,false);
      if (engine.webGLVersion<1) throw new Error("no WebGL context");
      return {engine,kind:engine.webGLVersion>1?'webgl2':'webgl1',renderer:engine.getGlInfo?.().renderer??"",attempt:index,failures};
    } catch(error) {
      failures.push(`webgl${index+1}: ${String(error).slice(0,90)}`);
      console.info(`WebGL attempt ${index+1} failed`,error);
    }
  }
  // Last resort on a canvas that has never been asked for anything.
  canvas=cleanCanvas();
  try {
    const engine=new Engine(canvas,false,{preserveDrawingBuffer:false,stencil:true,failIfMajorPerformanceCaveat:false,powerPreference:"low-power"},false);
    if (engine.webGLVersion<1) throw new Error("no WebGL context");
    return {engine,kind:engine.webGLVersion>1?'webgl2':'webgl1',renderer:engine.getGlInfo?.().renderer??"",attempt:attempts.length,failures};
  } catch(error) {
    failures.push(`fresh canvas: ${String(error).slice(0,90)}`);
  }
  throw new Error(`no 3D context (${failures.join(" | ")})`);
}

async function boot() {
  const bootAt=performance.now();
  const booted=await renderer();
  bootInfo=booted;
  const engine=booted.engine;
  if (engine instanceof Engine && engine.webGLVersion<1) throw new Error("WebGL is unavailable.");
  // A browser falling back to software WebGL (SwiftShader/llvmpipe) renders this
  // campus at about one frame a second and breaks the depth-based passes: the
  // ground goes black. Detect it and drop to a frame budget that software
  // rasterisation can actually hit.
  const softwareRenderer=engine instanceof Engine&&/swiftshader|llvmpipe|softpipe|software|basic render/i.test(booted.renderer);
  // Three named render paths, chosen from the context we actually got and the
  // device class, never from the user agent string.
  const touchDevice=touchEnabled(options.touch as TouchSetting,coarsePointer())||matchMedia('(any-pointer: coarse)').matches;
  const naturalPath:'desktop'|'mobile'|'software'=softwareRenderer?'software':(touchDevice||booted.kind==='webgl1')?'mobile':'desktop';
  const forced=search.get("path");
  const renderPath:'desktop'|'mobile'|'software'=(forced==='desktop'||forced==='mobile'||forced==='software')?forced:naturalPath;
  // A context that only worked on a retry is still this machine's own context.
  // Keep the full pipeline and let the quality ceiling absorb the doubt instead
  // of handing the player the stripped render for one refused request.
  const recovered=booted.attempt>0;
  let reduced=renderPath==='software';
  (window as any).__OHMYGAME_RENDER__={path:renderPath,context:booted.kind,renderer:booted.renderer,attempt:booted.attempt,recovered,failures:booted.failures};
  const scene=new Scene(engine);
  const profile=(import.meta.env.DEV && search.has("perf"))||search.has("debug");
  const metrics=testMode||profile ? new SceneInstrumentation(scene) : null;
  scene.skipPointerMovePicking=true;
  const camera=new FreeCamera("campus shoulder camera",new Vector3(.8,3.5,-20),scene);
  camera.fov=1.09; camera.minZ=.065; camera.maxZ=125; camera.inputs.clear();
  scene.activeCamera=camera;
  // desktop: the full stack. mobile: no SSAO and no bloom, grade and FXAA kept.
  // software: nothing but the scene itself.
  const flags=renderPath==='software'
    ? {post:false,ssao:false,bloom:false,sharpen:false,grade:false,ldr:true}
    : {post:!search.has('nopost'),ssao:renderPath==='desktop'&&!search.has('nossao'),bloom:renderPath==='desktop'&&!search.has('nobloom'),sharpen:!search.has('nosharpen'),grade:!search.has('nograde'),ldr:search.has('ldr')};
  let cinema:ReturnType<typeof cinematicLook>;
  try {
    cinema=cinematicLook(scene,camera,flags);
  } catch(error) {
    // A driver that rejects the post stack still renders the campus: lose the
    // grade rather than the game.
    console.error("Post-processing unavailable, running without it",error);
    reduced=true;
    cinema=cinematicLook(scene,camera,{post:false,ssao:false,bloom:false,sharpen:false,grade:false,ldr:true});
  }
  const applyDaylight=()=>{
    // A rain day is the same clock under an overcast sky, not a different palette.
    const d=overcast(daylightAt(run.minute),run.eventDay==='rain');
    campus.sun.direction.set(d.sunDirection.x,d.sunDirection.y,d.sunDirection.z);
    campus.sun.diffuse.set(d.sunColor.r,d.sunColor.g,d.sunColor.b);
    campus.sun.intensity=d.sunIntensity;
    campus.ambient.diffuse.set(d.ambientSky.r,d.ambientSky.g,d.ambientSky.b);
    campus.ambient.groundColor.set(d.ambientGround.r,d.ambientGround.g,d.ambientGround.b);
    campus.ambient.intensity=d.ambientIntensity;
    scene.fogColor.set(d.fog.r,d.fog.g,d.fog.b);
    scene.clearColor.set(d.sky.r,d.sky.g,d.sky.b,1);
    campus.atmosphere.setDaylight(d);
  };
  const effects=campusEffects(scene);
  const rain=rainfall(scene);
  let pages=createPages();
  const pageRig=pageProps(scene);
  let baseFov=1.09,fovKick=0,landDip=0;
  const [campus]=await Promise.all([makeCampus(scene,renderPath),prepareStudents(scene)]);
  let runner=person(scene,"student",options.outfit,false,true);
  for(const m of runner.root.getChildMeshes()) if(m.name!=="contact shadow")campus.shadows.addShadowCaster(m);
  let people=population(scene,6627);
  let run=createRun(6627);
  const cones=visionCones(scene,people.guards.length);
  const guardStates=new Map<string,import('./stealth.ts').Awareness>();
  const guardCues=new Map<string,number>();
  const guardStride=new Map<string,number>();
  let guardSight:SightCone[]=[];
  const cues=spatialHUD(ui.select('spatial-cues'));
  const cargoProps=festProps(scene);
  let lastCues:ReturnType<typeof cues.update>=[];
  function updateSpatial(){
    const jobs=questMarkers(run);
    const show=activeRun&&!ui.panel&&!artView?.overhead;
    lastCues=cues.update(camera,run.player,run.elapsed,people.guards.map(n=>({id:n.name,p:n.p,memory:n.memory,active:n.active})),jobs,options,show);
    cones.update(guardSight,{x:camera.position.x,z:camera.position.z},run.elapsed);
    const localJobs=jobs.map(m=>m.distance<=(m.state==='AVAILABLE'?13:8)&&m.state!=='COMPLETED'&&m.state!=='FAILED'&&segmentHit(atEye(run.player,1.46),atEye(m.p,.55),cameraSolids)>=1);
    campus.animate(run.elapsed,run.quest,run.nodes.map(n=>n.stock),localJobs,options.reducedHudMotion||options.reducedMotion);
    pageRig.sync(pages,run.elapsed);
    cargoProps.update(run,runner.root,people.crowd[11].rig.root,crouched);
  }
  let activeRun=false;
  let settingsOrigin:Panel="start";
  let binding:Action|null=null;
  let contract:CampusJobId='relay';
  let guideStart=0,guideTime=0;
  const guideFlag=(bit:number)=>!testMode&&!artView&&!(options.guide&bit);
  function guideDone(bit:number){if(guideFlag(bit)){options.guide|=bit;persistSettings();}}
  function guideEvent(bit:number,text:string){if(guideFlag(bit)){ui.tell(text,6);guideDone(bit);}}
  function updateGuide(){
    let hint='';
    if(!ui.panel&&activeRun&&run.elapsed-guideTime<25){
      if(guideFlag(1))hint=device==='touch'?'Move with the arrows. Drag the view to look.':device==='gamepad'?'Left stick to move · right stick to look':`${['forward','left','backward','right'].map(a=>promptKey(device,options,a as Action)).join(' / ')} to move · drag to look`;
      else if(guideFlag(2))hint=`${promptKey(device,options,'jump')} · Jump, then land before jumping again.`;
      else if(guideFlag(4)&&nearby(run,danger))hint=`${promptKey(device,options,'interact')} · Use the nearby prompt to interact.`;
    }
    ui.select('onboard').hidden=!hint;ui.select('onboard-text').textContent=hint;
  }
  let yaw=0;
  let pitch=.055;
  let crouched=false;
  let velocity={x:0,z:0};
  const jump=jumper();
  let bumps=0;
  let device:Device=touchEnabled(options.touch as TouchSetting,coarsePointer())?'touch':'keyboard';
  function inputDevice(next:Device){device=next; document.body.dataset.input=next;}
  function applyTouchMode(){
    if(touchEnabled(options.touch as TouchSetting,coarsePointer()))inputDevice('touch');
    else if(device==='touch')inputDevice('keyboard');
  }
  function applyLayout(){document.body.dataset.layout=layoutFor(window.innerWidth,window.innerHeight,touchEnabled(options.touch as TouchSetting,coarsePointer()));}
  function frameTitle(){
    const portrait=window.innerHeight>window.innerWidth*1.05;
    camera.position.set(portrait?-2.6:-4.8,portrait?3.1:3.8,portrait?-9:-22);
    camera.setTarget(new Vector3(portrait?1.6:2,portrait?4.4:5.3,portrait?18:23));
  }
  function haptic(milliseconds:number|number[]){
    if(device!=='touch'||typeof navigator.vibrate!=='function')return;
    try{navigator.vibrate(milliseconds);}catch{/* Vibration is a bonus, never a requirement. */}
  }
  applyTouchMode();applyLayout();
  let shoulder=1;
  const rigCamera=playerCamera();
  let hasPointerLock=false;
  let sound:Stimulus|null=null;
  let soundId=0;
  const decoys:{mesh:Mesh;from:{x:number;y:number;z:number};to:{x:number;y:number;z:number};t:number;landed:boolean;fade:number}[]=[];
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
  let boomFraction=1;
  let readyPreview=false;
  let perfFrames=0;
  let perfSeconds=0;
  let fps=0;
  let worstMs=0;
  // The preset the player chose is the ceiling for automatic adjustment.
  const qualityCeiling=(renderPath==='software'?"low":renderPath==='mobile'&&(options.quality as Quality)==='high'?"medium":recovered&&options.quality==='high'?"medium":options.quality) as Quality;
  const touchHeld=(key:Action)=>{
    for(const action of touch.values())if(action===key)return true;
    return false;
  };
  const pressed=(key:Action)=>touchHeld(key)||held.has(options.keys[key])||[...held].some(code=>mappedAction(options.keys,code)===key);
  campus.shadows.getShadowMap()!.refreshRate=1;

  function save(automatic=false) {
    if(!activeRun||artView) return;
    try { localStorage.setItem(storageKey,JSON.stringify({...run,player:jump.safePosition(run.player)})); saved=readSave(); }
    catch { if(!automatic)ui.tell("Device storage is unavailable. Keep this tab open to continue."); }
  }

  function applySettings() {
    document.documentElement.style.setProperty("--scale",String(options.scale));
    document.body.classList.toggle("contrast",options.contrast);
    const ratio=window.devicePixelRatio||1;
    engine.setHardwareScalingLevel(reduced?1.6:renderScale(ratio,coarsePointer(),options.quality));
    scene.shadowsEnabled=!reduced&&options.quality!=="low"&&!artView?.overhead;
    campus.shadows.filteringQuality=options.quality==="high"?ShadowGenerator.QUALITY_HIGH:options.quality==="low"?ShadowGenerator.QUALITY_LOW:ShadowGenerator.QUALITY_MEDIUM;
    cinema.setQuality(options.quality);
    audio.volume(options.master,options.effects,options.music);
    baseFov=Math.max(51,Math.min(78,options.fov))*Math.PI/180;
    camera.fov=baseFov;
    engine.resize();
  }
  function persistSettings() {
    try{localStorage.setItem(settingsKey,JSON.stringify(options));}catch{/* In-memory settings still apply. */}
  }
  let shiftClosed=false;
  let shiftReport:ShiftResult|null=null;
  let shiftEarned:UnlockId[]=[];
  function finishShift(){
    if(shiftClosed)return;
    shiftClosed=true;
    shiftReport=shiftResult(run,pages.filter(page=>page.taken).length);
    const recorded=recordShift(progress,shiftReport);
    progress=recorded.progress;shiftEarned=recorded.earned;
    try{localStorage.setItem(progressStorageKey,JSON.stringify(progress));}catch{/* A private window still plays. */}
    save(true);haptic(80);panel("done");
  }
  function panel(next:Panel) {
    ui.select('onboard').hidden=true;
    clearInputs(); velocity={x:0,z:0};
    if (next && document.pointerLockElement===canvas) { hasPointerLock=false; document.exitPointerLock(); }
    if(next){
      audio.pause();ui.select('spatial-cues').hidden=true;
      if(activeRun)ui.update(run,danger,people.guards,options,nearbyCrowd,device,pages);
    }
    if(next==="start") ui.setPanel(next,startScreen(saved,options,device));
    else if(next==="pause") ui.setPanel(next,pauseScreen(run));
    else if(next==="settings") { ui.setPanel(next,settingsScreen(options,binding,ui.select("sheet").querySelector("details")?.open??false)); const line=ui.select("gfx-path"); if(line&&bootInfo) line.textContent=`${renderPath.toUpperCase()} · ${bootInfo.kind.toUpperCase()}${bootInfo.attempt>0?" · recovered":""}`; }
    else if(next==="shop") ui.setPanel(next,shopScreen(run));
    else if(next==='contract')ui.setPanel(next,contractScreen(run,contract));
    else if(next==="jobs") ui.setPanel(next,jobsScreen(run));
    else if(next==="map") ui.setPanel(next,mapScreen(run,people.guards,options.keys.map,pages));
    else if(next==="done") ui.setPanel(next,doneScreen(run,shiftReport??shiftResult(run,pages.filter(page=>page.taken).length),shiftEarned,nextUnlock(progress),progress));
    else ui.setPanel(null);
  }
  function start(next:Run) {
    pages=createPages();pageRig.reset(pages);
    cargoProps.detach();
    people.dispose();
    people=population(scene,next.seed);
    run=applyProgress(next,progress);
    shiftClosed=false;shiftReport=null;shiftEarned=[];
    run.contacts={...readContacts(),...saved?.contacts,...run.contacts};
    guideStart=run.distance;guideTime=run.elapsed;
    jump.reset(run.player);bumps=0;
    activeRun=true;
    yaw=run.heading; pitch=.055; crouched=false; sound=null; while(decoys.length)decoys.pop()!.mesh.dispose(); velocity={x:0,z:0}; rigCamera.reset();
    stepAccumulator=0; lastAutoSave=run.elapsed; nextFoot=run.elapsed; danger=0;lastLook=run.elapsed;travelForward=0;
    ui.showHUD(); ui.select("perf").hidden=!profile; panel(null); audio.unlock();
    ui.caption("[ First bell · classes are in session ]");
    audio.cue("bell");
    rain.set(run.eventDay==='rain');
    rain.follow(run.player);
    const day=dayModifiers(run.eventDay??'ordinary');
    if((run.eventDay??'ordinary')!=='ordinary'){ui.tell(`${day.label} · ${day.detail}`,9);ui.caption(`[ ${day.label} ]`);}
    if(renderPath==='software')ui.tell(softwareRenderer?"No hardware 3D in this browser: software graphics, and it will stay slow.":"Software graphics path: this browser refused the full 3D setup.",9);
    if(profile)ui.select("perf").hidden=false;
    save(true);
  }
  function newRun(pace:Pace) { start(createRun(testMode?13571:Math.floor(Math.random()*0xffffffff),pace)); }
  function ring() {
    audio.cue("bell");
    if(phase(run.minute)==="Lunch") {
      ui.tell("Lunch bell. Students are heading for the canteen. Blend into the crowd.");
      ui.caption("[ Lunch bell · activity shifts to the canteen ]");
    } else if(phase(run.minute)==="Done") {
      ui.caption("[ Last bell · campus shift complete ]"); save(true); finishShift();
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
  function tossDecoy() {
    if(!activeRun||ui.panel||phase(run.minute)==="Done")return;
    const left=decoyCooldownLeft(run.lastDistraction,run.elapsed);
    if(left>0){ui.tell(`Decoy not ready · ${Math.ceil(left)}s`);return;}
    run.lastDistraction=run.elapsed;
    const aim={x:run.player.x+Math.sin(run.heading)*decoyTuning.range,z:run.player.z+Math.cos(run.heading)*decoyTuning.range};
    const hit=segmentHit({x:run.player.x,y:1.2,z:run.player.z},{x:aim.x,y:1.2,z:aim.z},solids,.1);
    const target=decoyTarget(run.player,run.heading,hit);
    const mesh=CreateSphere("paper decoy",{diameter:.14,segments:6},scene);
    const paper=new StandardMaterial("paper decoy mat",scene);
    paper.diffuseColor=new Color3(1,.97,.88);paper.emissiveColor=new Color3(.55,.52,.44);
    mesh.material=paper;mesh.isPickable=false;
    mesh.position.set(run.player.x,floor(run.player)+1.35,run.player.z);
    decoys.push({mesh,from:{x:run.player.x,y:floor(run.player)+1.35,z:run.player.z},to:{x:target.x,y:floor(target)+.07,z:target.z},t:0,landed:false,fade:0});
    audio.cue("jump");ui.caption("[ Paper ball tossed ]");save(true);
  }
  function interact() {
    if(ui.panel||!jump.supported) return;
    const target=nearby(run,danger);
    if(!target) return;
    guideDone(4);
    if(target.type==='campus-offer'){
      contract=campusJobs[target.index].id;audio.cue('discover');panel('contract');return;
    }
    if(target.type==='campus-job'){
      const job=campusJobs[target.index],result=campusJobAction(run,job.id,nearbyCrowd);
      if(result){
        runner.interact();ui.tell(result.message,7);audio.cue(result.cue);save();
        try{localStorage.setItem(profileKey+(testMode?'.test':''),JSON.stringify({...readContacts(),...run.contacts}));}catch{/* Run save still stores contact stamps. */}
        if('noise' in result&&result.noise)sound={id:++soundId,position:{...run.player},radius:8,strength:18,expires:run.elapsed+.35};
      }
      return;
    }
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
    if(target.type==="shop"){guideEvent(64,'Spend coins on short-lived boosts. Your bag keeps purchases in order.');panel("shop");return;}
    if(target.type==="distraction"){toss();return;}
    if(target.type==="job"){
      const message=workQuest(run,target.index);
      if(message){audio.cue("reward");effects.reward(run.player);ui.tell(run.quest[target.index]===3&&run.cred===tuning.commons.cred?`${message}. Student Commons check-in unlocked.`:message,7);save();}
    } else {
      const award=collect(run,target.index);
      if(award){audio.cue("reward");effects.reward(run.player);ui.tell(`Campus Pulse · +${award} coins`);save();}
      else ui.tell(`Node recharging · ${Math.max(1,Math.ceil(run.nodes[target.index].next-run.elapsed))}s`);
    }
  }
  function action(command:Action) {
    if(command==='pause'){
      if(!ui.panel&&activeRun)panel('pause');
      else if(ui.panel==='settings')menu('settings-back');
      else if(['pause','jobs','shop','map','contract'].includes(ui.panel??''))panel(null);
      return;
    }
    if(command==="map") {
      if(ui.panel==="map")panel(null);
      else if(activeRun&&!ui.panel)panel("map");
      return;
    }
    if(ui.panel) return;
    if(command==='jump')jump.request();
    else if(command==="interact")interact();
    else if(command==="crouch"&&options.crouchToggle)crouched=!crouched;
    else if(command==="shoulder")shoulder=-shoulder;
    else if(command==="quests")panel("jobs");
    else if(command==="distract")tossDecoy();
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
    else if(command==='guide-skip'){options.guide=255;persistSettings();updateGuide();}
    else if(command==='guide-replay'){options.guide=0;guideStart=run.distance;guideTime=run.elapsed;persistSettings();panel(null);}
    else if(command==="settings"){settingsOrigin=ui.panel;panel("settings");}
    else if(command==="settings-back"){binding=null;panel(settingsOrigin);}
  }
  function keyboard(event:KeyboardEvent) {
    const code=keyboardCode(event);
    inputDevice('keyboard');
    if(binding && ui.panel==="settings") {
      event.preventDefault();
      if(rebind(options.keys,binding,code))persistSettings();
      binding=null;panel("settings");
      return;
    }
    if(code==='Escape'||(code===options.keys.pause&&ui.panel!=='start'&&ui.panel!=='settings')){
      if(!event.repeat)action('pause');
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
    const command=mappedAction(options.keys,code);
    if(command||code.startsWith("Arrow"))event.preventDefault();
    held.add(code);
    if(!event.repeat){audio.unlock(); if(command)action(command);}
  }
  let lastLook=-1,travelForward=0;
  function look(dx:number,dy:number,multiplier=1) {
    if(Math.abs(dx)+Math.abs(dy)>.01)lastLook=run.elapsed;
    yaw+=dx*.004*options.sensitivity*multiplier*(options.invertX?-1:1);
    pitch=Math.max(-.45,Math.min(.77,pitch+dy*.0036*options.sensitivity*multiplier*(options.invertY?-1:1)));
  }
  function pad(dt:number) {
    const p=Array.from(navigator.getGamepads?.()??[]).find(Boolean);
    if(!p){padCrouch=false;gamepadButtons=[];return {x:0,z:0,sprint:false};}
    const axis=(i:number)=>Math.abs(p.axes[i]??0)>.16?p.axes[i]:0;
    const button=(i:number)=>p.buttons[i]?.pressed??false;
    const fresh=(i:number)=>button(i)&&!gamepadButtons[i];
    if(p.buttons.some(b=>b.pressed)||[0,1,2,3].some(i=>axis(i)!==0))inputDevice('gamepad');
    for(const [key,index] of Object.entries(padActions))if(fresh(index))action(key as Action);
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
    const speed=Math.hypot(velocity.x,velocity.z);
    const {position,target,arm}=rigCamera.update({p:run.player,feet:jump.feet,dt,yaw,pitch,shoulder:shoulder*(canvas.clientWidth<600?.37:.64),crouched,speed,velocity,forward:travelForward,lookIdle:run.elapsed-lastLook,reduced:options.reducedMotion,lead:options.reducedMotion?0:tuning.locomotion.cameraLead*Math.min(1,speed/tuning.sprint)});
    boomFraction=arm;
    const sprintingNow=!options.reducedMotion&&!crouched&&pressed('sprint')&&Math.hypot(velocity.x,velocity.z)>tuning.run*.92;
    fovKick+=((sprintingNow?1:0)-fovKick)*Math.min(1,6*dt);
    landDip=Math.max(0,landDip-dt*.5);
    camera.position.set(position.x,position.y-landDip,position.z);
    camera.fov=baseFov*(1+fovKick*.055);
    camera.setTarget(new Vector3(target.x,target.y,target.z));
  }
  function step(dt:number) {
    const padInput=pad(dt);
    if(!activeRun || ui.panel || phase(run.minute)==="Done")return;
    const side=Number(pressed('right'))-Number(pressed('left'))+padInput.x;
    const forward=Number(pressed('forward'))-Number(pressed('backward'))+padInput.z;
    crouched=options.crouchToggle?crouched:pressed("crouch")||padCrouch;
    const sprinting=(pressed("sprint")||padInput.sprint)&&!crouched;
    const walking=pressed("walk");
    const maxSpeed=crouched?tuning.crouch:sprinting?tuning.sprint:walking?tuning.walk:tuning.run;
    const max=maxSpeed*(effectOn(run,"chai")?1.15:1)*festSpeed(run,nearbyCrowd)*campusCarry(run);
    const previous=run.player;
    travelForward=forward;
    const motion=drive(previous,velocity,{x:side,z:forward},yaw,max,dt);
    const vertical=jump.step(previous,motion.position,dt);
    const p=vertical.position;
    velocity={x:(p.x-previous.x)/dt,z:(p.z-previous.z)/dt};
    const movingSpeed=Math.hypot(velocity.x,velocity.z);
    if(vertical.headBump)bumps++;
    const moved=movingSpeed*dt;
    const hasDirection=Math.hypot(side,forward)>.12;
    const intent=yaw+Math.atan2(side,forward);
    const dir=movingSpeed>.89?Math.atan2(velocity.x,velocity.z):hasDirection?intent:crouched?yaw:runner.root.rotation.y;
    const oldMinute=run.minute;
    let bell=tickRun(run,dt,p,moved).includes("BELL");
    if(oldMinute<fest.opens&&run.minute>=fest.opens){ui.tell('Tech Club message · Last-Minute Setup is on the Jobs board.',7);audio.cue('tap');}
    if(run.distance-guideStart>=2.1)guideDone(1);
    if(run.elapsed>=14)guideEvent(8,'Use the next bell to plan a detour. Lunch changes where students gather.');
    const expiry=expireCampusJobs(run);
    if(expiry.length){ui.tell(expiry.join(' '),7);audio.cue('fail');save();}
    if(run.eventDay==='rain')rain.follow(run.player);
    const dayNote=eventTick(run,dt);
    if(dayNote){ui.tell(dayNote,8);audio.cue(dayNote.startsWith('Clean')?'reward':'notice');save();}
    const closing=festClock(run);
    if(closing){ui.tell(closing,7);save();}
    if(markShortcut(run)){
      sound={id:++soundId,position:{...p},radius:15,expires:run.elapsed+.65,strength:36};
      ui.tell('Service ramp · wheels rattle, +6 Heat. Keep moving.');audio.cue('tap');save();
    }
    run.heading=yaw;
    if(vertical.event){
      if(vertical.event==='takeoff')guideDone(2);
      if(vertical.event==='takeoff')effects.takeoff(p);
      else{effects.land(p,vertical.event==='hard');if(!options.reducedMotion)landDip=vertical.event==='hard'?.15:.07;}
      const noise=jumpNoise(vertical.event,p,run.elapsed,++soundId,effectOn(run,'quiet'));
      if(!sound||sound.expires<run.elapsed||sound.strength<=noise.strength)sound=noise;
      audio.cue(vertical.event==='takeoff'?'jump':vertical.event==='hard'?'land-hard':'land');
      if(vertical.event==='hard')ui.caption('[ A firm landing carries sound ]');
      nextFoot=run.elapsed+.20;
    }
    if(jump.supported&&movingSpeed>.25 && run.elapsed>=nextFoot){
      effects.step(p,sprinting);
      const radius=(crouched?tuning.hearing.crouch:sprinting?tuning.hearing.sprint:walking?tuning.hearing.walk:tuning.hearing.run)*(effectOn(run,"quiet")?.40:1)*(run.unlocks?.includes('quiet_soles')?.88:1)*(sprinting&&effectOn(run,"chai")?1.12:1)*campusNoise(run)*dayModifiers(run.eventDay??'ordinary').hearing;
      if(!sound || sound.expires<run.elapsed || sound.strength<20)sound={id:++soundId,position:{...p},radius,expires:run.elapsed+.32,strength:sprinting?11:walking||crouched?2.1:5.3};
      nextFoot=run.elapsed+(sprinting?.35:.52);
    }
    for(const index of grabPages(pages,p)){
      run.coins+=PAGE_COINS;
      effects.reward(lostPages[index].p);
      audio.cue('reward');
      const left=pagesLeft(pages);
      if(left===0){run.coins+=SET_COINS;ui.tell(`Yearbook restored · all 5 pages · +${PAGE_COINS+SET_COINS} coins`,8);}
      else ui.tell(`Lost page · ${lostPages[index].label} · ${5-left}/5 collected · +${PAGE_COINS} coins`,5);
      save();
    }
    const result=people.tick(run,dt,crouched,sprinting,sound,!!(testMode&&artView?.cueGuards),Math.max(0,jump.feet-floor(run.player)));
    nearbyCrowd=result.crowd;
    guardSight=result.perception;
    // Guard audio is positional: a patrol heard on the left is a patrol on the left.
    const listener={p:run.player,yaw};
    const alerting=people.guards.filter(n=>n.active);
    for(const event of escalations(guardStates,guardCues,alerting.map(n=>({id:n.name,state:n.memory.state,suspicion:n.memory.suspicion})),run.elapsed)){
      const guard=alerting.find(n=>n.name===event.id);
      if(!guard)continue;
      const space=spatialize(listener,guard.p);
      if(space.gain<=0)continue;
      audio.cue(event.cue,space.pan,space.gain);
    }
    for(const stepEvent of strideSteps(guardStride,alerting.map(n=>({id:n.name,p:n.p,speed:n.speed})),dt)){
      const space=spatialize(listener,stepEvent.p);
      if(space.gain<=0)continue;
      audio.guardStep(stepEvent.level*space.gain,space.pan);
    }
    if(result.festMessage){ui.tell(result.festMessage,7);audio.cue('reward');save();}
    if(result.danger>=22 && danger<22 && run.elapsed-noticeAt>3){
      noticeAt=run.elapsed;guideEvent(16,'The direction cue shows attention. Break sight before they approach.'); audio.cue("notice"); haptic(25); ui.caption(result.heardOnly?'[ A DC agent heard a sound ]':'[ A DC agent noticed something ]');
    }
    danger=result.danger;
    if(result.caught && run.elapsed>=run.graceUntil && phase(run.minute)!=="Done"){
      const boundary=nextBell(run.minute);
      const loss=confront(run);
      bell ||= run.minute>=boundary;
      expireCampusJobs(run).forEach(msg=>ui.caption(msg));
      const expired=festClock(run);
      if(expired)ui.caption(expired);
      audio.cue("caught");haptic([40,70,40]);guideDone(128);
      ui.tell(`CONFRONTED · ${result.caught}: “Excellent attendance. Wrong venue.” −${loss} score · +35 Heat.`,7);
      ui.caption("[ Returned to Seminar 01 · your shift continues ]");
      jump.reset(run.player);yaw=Math.PI; run.heading=yaw; runner.root.rotation.y=yaw; rigCamera.reset(); sound=null; while(decoys.length)decoys.pop()!.mesh.dispose(); danger=0; velocity={x:0,z:0};
      if(phase(run.minute)==="Done") finishShift();
      save();
    }
    runner.pose(dt,run.player,dir,movingSpeed,crouched,run.quest.includes(2)?.4:0,true,'near',undefined,jump);
    audio.tick(run.elapsed,jump.supported?movingSpeed:0,options.ambience,phase(run.minute)==="Lunch",zone(run.player),danger/100,nearbyCrowd);
    if(bell)ring();
    if(run.elapsed-lastAutoSave>=5){lastAutoSave=run.elapsed;save(true);}
  }

  function clearInputs() {
    held.clear();
    jump.clear();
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
  window.addEventListener("resize",()=>{engine.resize();applyLayout();if(ui.panel==='start')frameTitle();});
  matchMedia('(pointer: coarse)').addEventListener?.('change',()=>applyTouchMode());
  window.addEventListener("pagehide",()=>save(true));
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){save(true);clearInputs();if(activeRun&&!ui.panel)panel("pause");}
  });
  canvas.addEventListener("pointerdown",event=>{
    inputDevice(event.pointerType==='touch'?'touch':'keyboard');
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
      look(event.clientX-lastDrag.x,event.clientY-lastDrag.y,lookGain(event.pointerType,1));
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
  ui.select('app').addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch')inputDevice('touch');
    else if(matchMedia('(any-pointer: fine)').matches)inputDevice('keyboard');
  });
  ui.select("app").addEventListener("click",event=>{
    const button=(event.target as HTMLElement).closest<HTMLButtonElement>("button");
    if(!button)return;
    audio.unlock();
    if(button.dataset.contract&&ui.panel==='contract'){
      const [id,route]=button.dataset.contract.split(':');
      if(id===contract&&(route==='0'||route==='1')&&beginCampusJob(run,contract,Number(route) as 0|1)){
        save();panel(null);audio.cue('discover');guideDone(32);
        ui.tell(`${campusJobs.find(j=>j.id===id)?.title} accepted · follow the tracked marker.`,6);
      }
      return;
    }
    if(ui.panel==='jobs'&&(button.dataset.campusTrack||button.dataset.campusLeave)){
      const j=campusJobs.find(x=>x.id===(button.dataset.campusTrack??button.dataset.campusLeave));
      if(j&&run.campusJobs?.[j.id]?.outcome==='active'){
        if(button.dataset.campusLeave)leaveCampusJob(run,j.id);else run.trackedCampus=j.id;
        save();panel('jobs');
      }
      return;
    }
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
    if(key==="touch")applyTouchMode();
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
  // A portrait phone shows a narrow slice of the forecourt, so it gets its own framing.
  frameTitle();
  runner.pose(1,spawn,0,0);
  campus.animate(0,run.quest,run.nodes.map(n=>n.stock));
  if(artView) {
    const staged=createRun(13571,"express");
    staged.player={...artView.actor};
    staged.heading=artView.heading??0;
    if(testMode&&artView.festStart){staged.minute=artView.festStart;staged.cred=10;}
    if(testMode&&search.has('clock'))staged.minute=Math.min(955,Math.max(550,Number(search.get('clock'))||550));
    staged.graceUntil=testMode&&artView.cueGuards?0:20;
    start(staged);
    if(testMode&&artView.cueGuards)people.guards.forEach((n,i)=>{
      const spot=artView.cueGuards?.[i];
      n.active=!!spot;
      n.rig.root.setEnabled(n.active);
      if(spot){n.p={...spot};n.heading=Math.atan2(staged.player.x-spot.x,staged.player.z-spot.z);}
    });
    if(testMode&&artView.canteenJob){
      run.campusJobs={rush:{stage:1,route:0,due:600,outcome:'active',lunch:true,startedCatches:0}};
      run.trackedCampus='rush';
    }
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
    ready:readyPreview, footContact:runner.contactStats, boomFraction, animation:runner.motion, panel:ui.panel, area:ui.select("area").textContent, backend:engine instanceof Engine?"WebGL":"WebGPU",
    renderPath, run:structuredClone(run), danger:Math.round(danger), crowdNear:nearbyCrowd, fps:Math.round(fps), worstFrameMs:Math.round(worstMs),
    crowdAtCanteen:people.crowd.filter(n=>zone(n.p)==="Canteen").length, pulseModels:campus.pedestalCount, skinnedStudents:people.crowd.length+1,
    hero:runner.hero, productionStage:!!campus.showcase, roster:[...people.crowd,...people.guards,...people.support].filter(n=>n.rig.roster).length, rosterBodies:new Set(people.crowd.filter(n=>n.rig.roster).map(n=>n.profile.bodyVariant)).size, wardrobeCombinations:new Set(people.crowd.map(n=>`${n.profile.bodyVariant}:${n.profile.outfitSet}`)).size, crowdLOD:people.crowd.reduce((counts,n)=>{const d=distance(n.p,run.player);counts[d<21?'near':d<45?'mid':'far']++;return counts;},{near:0,mid:0,far:0}), awareness:lastCues, meshes:scene.meshes.length, drawCalls:metrics?.drawCallsCounter.current??0, activeFaces:Math.round(scene.getActiveIndices()/3),
    ...(profile?{students:people.crowd.map(n=>({p:n.p,heading:n.heading,speed:n.speed,goal:n.destination,path:n.path.length,activity:n.activity,reservation:n.reservation})),renderBatches:scene.getActiveMeshes().data.slice(0,scene.getActiveMeshes().length).map(m=>({name:m.name,triangles:Math.round(m.getTotalIndices()/3)})).filter(m=>m.triangles>0)}:{}),
    perception:guardSight.map(cone=>({id:cone.id,state:cone.state,suspicion:Math.round(cone.suspicion),range:cone.range,liveSight:cone.liveSight})),
    agents:people.guards.filter(n=>n.active).map(n=>({name:n.name,state:n.memory.state,p:n.p,seen:n.memory.lastSeen,heading:n.heading,target:n.memory.target,suspicion:n.memory.suspicion,liveSight:n.memory.liveSight,reactedAt:n.memory.lastReactedAt,stimulusAt:n.memory.lastStimulus,heard:n.memory.lastHeard,lastSound:n.memory.lastSound,sense:n.memory.sense})),
    speed:Math.hypot(velocity.x,velocity.z),crouched,jump:{phase:jump.phase,feet:jump.feet,vy:jump.vy,supported:jump.supported,bumps},device,stimulus:sound
  });
  // Read-only live observation: do not use the fixed seed or clock controls of playtest mode.
  if(import.meta.env.DEV&&search.has('observe')&&!testMode&&!artView) Object.assign(globalThis,{__OHMYGAME_PLAYTEST__:{snapshot:()=>structuredClone(snapshot())}});
  if(testMode) Object.assign(globalThis,{
    __OHMYGAME_SCENE__:scene,
    __OHMYGAME_PLAYTEST__:{
      snapshot,reset:()=>{start(createRun(13571,"express"));return snapshot();},
      setSeed:(seed:number)=>{start(createRun(seed,"express"));return snapshot();},
      // Jump the game clock so a capture can inspect the end of a shift without
      // simulating eight real minutes. Dev-only, like the rest of this object.
      jumpTo:(minute:number)=>{
        run.minute=Math.min(959.5,Math.max(550,minute));run.lastActive=run.elapsed;step(1/60);
        applyDaylight();placeCamera(1);updateSpatial();ui.update(run,danger,people.guards,options,nearbyCrowd,device,pages);
        return snapshot();
      },
      step:(milliseconds:number)=>{
        for(let i=0;i<Math.floor(Math.min(60000,Math.max(0,milliseconds))/(1000/60));i++)step(1/60);
        applyDaylight();
        placeCamera(1);campus.showcase?.view(camera.position,options.quality,artView?.overhead);updateSpatial();ui.update(run,danger,people.guards,options,nearbyCrowd,device,pages);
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
    if(perfSeconds>=2){
      fps=perfFrames/perfSeconds;perfFrames=0;perfSeconds=0;
      if(!artView&&document.visibilityState==='visible'){
        const next=stepQuality(options.quality as Quality,qualityCeiling,fps,2);
        if(next){
          options.quality=next;applySettings();
          ui.tell(next===qualityCeiling?'Graphics restored to your chosen quality.':'Graphics lowered to keep the frame rate smooth.',4);
        }
      }
    }
    if(!ui.panel){
      stepAccumulator=manualTest?0:Math.min(.11,stepAccumulator+dt);
      while(stepAccumulator>=1/60){
        step(1/60);stepAccumulator-=1/60;
      }
      placeCamera(dt);
      updateSpatial();
      if(performance.now()-lastHUD>=110){ui.update(run,danger,people.guards,options,nearbyCrowd,device,pages);updateGuide();
        if(profile)ui.select("perf").textContent=`${renderPath.toUpperCase()} · ${Math.round(fps)} FPS · ${Math.round(1000/Math.max(1,fps))} ms · ${metrics?.drawCallsCounter.current} draws · ${Math.round(scene.getActiveIndices()/3)} tris · ${people.crowd.length+people.guards.filter(n=>n.active).length} NPCs`;
        lastHUD=performance.now();}
    }
    if(ui.panel)pad(0);
    applyDaylight();
    for(let i=decoys.length-1;i>=0;i--){
      const d=decoys[i];
      if(!d.landed){
        d.t+=dt/decoyTuning.flightSeconds;
        if(d.t>=1){d.landed=true;d.mesh.position.set(d.to.x,d.to.y,d.to.z);
          sound={id:++soundId,position:{x:d.to.x,z:d.to.z},radius:tuning.hearing.distraction,strength:47,expires:run.elapsed+.7};
          audio.cue("tap");effects.land({x:d.to.x,z:d.to.z},false);ui.caption("[ The paper ball patters across the ground ]");}
        else{const p=decoyArc(d.from,d.to,d.t);d.mesh.position.set(p.x,p.y,p.z);d.mesh.rotation.x+=dt*9;}
      } else {
        d.fade+=dt;
        if(d.fade>6){d.mesh.dispose();decoys.splice(i,1);}
      }
    }
    campus.showcase?.view(camera.position,options.quality,artView?.overhead);
    if(run.eventDay==='rain')rain.follow(run.player);
    scene.render();
    // Never hold the player on the loading sheet: clear it on the first
    // finished scene, or after 12 s of trying, whichever comes first.
    if(!readyPreview&&(scene.isReady()||performance.now()-bootAt>12000)){
      readyPreview=true;
      if(!artView)panel("start");
    }
  });
}
void boot().catch(error=>{
  console.error(error);
  ui.setPanel("start",`<p class="eyebrow">CAMPUS SHIFT</p><h2>Couldn’t open the campus</h2><p>This browser turned down every way of starting 3D. That is usually a graphics driver being blocked, not the site.</p><div class="menu-actions"><button id="retry-normal" class="primary">Try again</button><button id="retry-safe">Retry with reduced graphics</button></div><p class="controls">If both fail, open the link in another browser, or unblock hardware acceleration in this one's settings.</p>`);
  document.getElementById("retry-normal")?.addEventListener("click",()=>{location.href=location.pathname;});
  document.getElementById("retry-safe")?.addEventListener("click",()=>{location.search="?safe";});
});
