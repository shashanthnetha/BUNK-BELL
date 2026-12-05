import { Color3, Color4 } from "@babylonjs/core/Maths/math.color.js";
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight.js";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight.js";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator.js";
import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent.js";
import { Texture } from "@babylonjs/core/Materials/Textures/texture.js";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder.js";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder.js";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder.js";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder.js";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder.js";
import { CreatePolyhedron } from "@babylonjs/core/Meshes/Builders/polyhedronBuilder.js";
import { CreateTorus } from "@babylonjs/core/Meshes/Builders/torusBuilder.js";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader.js";
import { Scene } from "@babylonjs/core/scene.js";
import { distraction, floor, pulses, quests, shop, solids, stairs, type Point } from "./site.ts";
import { randomFrom } from "./rules.ts";
import "@babylonjs/loaders/glTF/glTFFileLoader.js";
import "@babylonjs/loaders/glTF/2.0/glTFLoader.js";
const col = Color3.FromHexString;

export async function makeCampus(scene: Scene) {
  scene.clearColor=new Color4(0.66,0.81,0.91,1);
  scene.fogMode=Scene.FOGMODE_LINEAR;
  scene.fogStart=44;
  scene.fogEnd=120;
  scene.fogColor=col("#b6cbd3");
  const ambient=new HemisphericLight("sky bounce",new Vector3(-0.25,1,0.3),scene);
  ambient.diffuse=col("#e5f2ff");
  ambient.groundColor=col("#907957");
  ambient.intensity=0.8;
  const sun=new DirectionalLight("midmorning sun",new Vector3(0.58,-1,0.41),scene);
  sun.position.set(-24,38,-22);
  sun.intensity=1.65;
  sun.diffuse=col("#fff0d3");
  sun.autoCalcShadowZBounds=true;
  const shadows=new ShadowGenerator(1024,sun);
  shadows.usePercentageCloserFiltering=true;
  shadows.filteringQuality=ShadowGenerator.QUALITY_LOW;
  shadows.bias=0.0026;
  shadows.normalBias=0.054;
  shadows.darkness=0.33;

  const materials = new Map<string,StandardMaterial>();
  const groups = new Map<string,Mesh[]>();
  const random=randomFrom(403);
  function mat(color:string,specular=0.065) {
    const key=color+specular;
    if (!materials.has(key)) {
      const m=new StandardMaterial(key,scene);
      m.diffuseColor=col(color);
      m.specularColor=new Color3(specular,specular,specular);
      m.ambientColor=new Color3(0.7,0.7,0.64);
      materials.set(key,m);
    }
    return materials.get(key)!;
  }
  function add(mesh:Mesh,material:StandardMaterial,layer="main",batch=true) {
    mesh.material=material;
    mesh.isPickable=false;
    mesh.receiveShadows=true;
    if (batch) {
      const key=layer+material.name;
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key)!.push(mesh);
    }
    return mesh;
  }
  const cream=mat("#cbbb91"), trim=mat("#e6dbb7"), yellow=mat("#c69935"), concrete=mat("#a69680");
  const interior=mat("#a5a395"), recess=mat("#3e4b4b"), metal=mat("#68777b"), red=mat("#8c3b2d"), earth=mat("#ab774a");
  const glass=[mat("#217ba7",0.46),mat("#2681ad",0.45),mat("#237ca7",0.42),mat("#4087a7",0.46)];
  const green=["#52672a","#637a37","#435d2c","#72843a","#516632","#334c28"].map(c=>mat(c));
  function block(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial,layer="main",turn=0) {
    const mesh=CreateBox(name,{width:w,height:h,depth:d},scene);
    mesh.position.set(x,y,z);
    mesh.rotation.y=turn;
    return add(mesh,m,layer);
  }
  function cylinder(name:string,x:number,y:number,z:number,d1:number,d2:number,h:number,m:StandardMaterial,layer="main",sides=10) {
    const mesh=CreateCylinder(name,{diameterTop:d1,diameterBottom:d2,height:h,tessellation:sides},scene);
    mesh.position.set(x,y,z);
    return add(mesh,m,layer);
  }
  function oval(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial,layer="main") {
    const mesh=CreateSphere(name,{diameter:1,segments:6},scene);
    mesh.scaling.set(w,h,d);
    mesh.position.set(x,y,z);
    return add(mesh,m,layer);
  }
  function texture(name:string,paving:boolean) {
    const tex=new DynamicTexture(name,{width:512,height:512},scene,true);
    const context=tex.getContext();
    context.fillStyle=paving?"#957f64":"#5d7142";
    context.fillRect(0,0,512,512);
    if (paving) {
      for(let row=0;row<16;row++) for(let c=-1;c<16;c++) {
        const shade=Math.floor(140+random()*28);
        context.fillStyle=`rgb(${shade+17},${shade+3},${shade-10})`;
        context.fillRect(c*32+(row%2)*16,row*32,30,30);
      }
    }
    for(let i=0;i<2900;i++) {
      context.fillStyle=random()>.5?"#ffffff13":"#1a20101c";
      context.fillRect(random()*512,random()*512,1+random()*4,1+random()*3);
    }
    tex.update(false);
    return tex;
  }
  function ground(name:string,x:number,y:number,z:number,width:number,height:number,paving:boolean) {
    const mesh=CreateGround(name,{width,height},scene);
    mesh.position.set(x,y,z);
    const material=new StandardMaterial(name,scene);
    const surface=texture(name,paving);
    surface.wrapU=Texture.WRAP_ADDRESSMODE;
    surface.wrapV=Texture.WRAP_ADDRESSMODE;
    surface.anisotropicFilteringLevel=8;
    surface.uScale=width/(paving?8:11);
    surface.vScale=height/(paving?8:11);
    material.diffuseTexture=surface;
    material.specularColor=Color3.Black();
    add(mesh,material,"ground",false);
    mesh.receiveShadows=true;
    return mesh;
  }
  ground("campus turf",0,-0.045,6,210,180,false);
  ground("academic approach",0,-0.015,1,25,45,true);
  ground("canteen terrace",-23,-0.013,4,15,17,true);
  ground("court promenade",21,-0.012,12,17,6,true);
  ground("gallery cross path",0,-0.005,16.4,61,4,true);
  ground("sports court",22,-0.012,1.7,14,19,false).material=mat("#7f532c");
  block("academic plinth",0,0.32,27.9,55.7,0.66,11.4,concrete);
  ground("gallery polished stone",0,.667,27.9,55.5,11.4,true);
  const stepDepth=stairs.d/stairs.count;
  for(let i=0;i<stairs.count;i++) {
    const h=stairs.height*(i+1)/stairs.count;
    const z=stairs.z-stairs.d/2+stepDepth*(i+0.5);
    block("entry stair",0,h/2,z,stairs.w,h,stepDepth+0.008,concrete);
    block("rounded nosing",0,h-0.017,z-stepDepth/2,stairs.w,0.035,0.05,trim);
  }
  for(const b of solids.slice(0,12)) {
    const base=b.z>22.2?0.66:0;
    block("gallery wall",b.x,(b.high+base)/2,b.z,b.w,b.high-base,b.d,interior);
    block("terracotta wall dado",b.x,base+.43,b.z,b.w+.017,.84,b.d+.017,red);
    block("narrow stone skirting",b.x,base+.06,b.z,b.w+.037,.12,b.d+.037,concrete);
  }
  for(const b of solids.slice(12,14)) block("entrance column",b.x,b.high/2,b.z,b.w,b.high,b.d,trim);

  for(let level=0;level<4;level++) {
    const base=0.66+level*3.48;
    if(level>0)block("continuous gallery slab",0,base+0.09,28.09,55.6,0.2,10.95,trim);
    for(const side of [-1,1]) block("eaves line",side*15.81,base+0.24,23.4,23.9,0.17,0.32,concrete);
    if (level>0) block("gallery back",0,base+1.72,27.85,55,3.48,0.45,interior);
    for(const side of [-1,1]) {
      for(let bay=0;bay<6;bay++) {
        const x=side*(5.52+bay*3.63);
        const cap=bay===0||bay===4;
        if (level>0) {
          block("cream spandrel",x,base+0.65,23.4,3.5,0.84,0.35,cap?yellow:cream);
          block("top of open gallery",x,base+3.28,23.4,3.55,0.37,0.42,cream);
          block("inner window shade",x,base+1.97,27.57,2.5,1.49,0.11,recess);
          block("window divider",x,base+1.97,27.48,0.10,1.51,0.11,metal);
          for(let r=0;r<2;r++) block("gallery railing",x,base+1.19+r*0.22,23.51,3.53,0.042,0.052,metal);
        } else {
          block("ground floor upper wall",x,3.60,23.86,3.62,1.18,.47,cream);
          block("ground floor window",x,2.12,23.72,2.75,1.74,0.35,recess);
          block("sill",x,1.25,23.54,3,0.12,0.22,trim);
          for(let r=-1;r<=1;r++) block("ground sash",x+r*.88,2.12,23.50,0.063,1.74,0.04,metal);
        }
        block("pilaster",x+side*1.8,base+1.78,23.34,cap?0.58:0.35,3.55,0.62,trim);
      }
      block("mustard bookend",side*26.8,base+1.74,23.15,1.55,3.48,0.75,yellow);
    }
  }
  block("flat roof",0,14.63,28.25,56.4,0.37,10.6,trim);
  for(const side of [-1,1]) block("roof parapet",side*15.79,15.05,23.14,24.6,0.63,0.43,cream);
  for(const x of [-23,-12,10,21]) block("raised parapet",x,15.56,23.1,4.55,0.65,0.43,yellow);
  block("blue tower crown",0,15.85,23.06,7.22,1.57,0.82,yellow);
  block("tower coping",0,16.67,23,7.7,0.16,1.06,trim);
  for(const side of [-1,1]) {
    block("tower jamb",side*2.72,9.47,23.05,1.68,12.5,0.91,yellow);
    block("window surround",side*1.98,9.40,22.55,0.22,11.94,0.14,trim);
  }
  for(let row=0;row<12;row++) for(let pane=0;pane<4;pane++) {
    block("blue curtain wall pane", (pane-1.5)*0.95,3.77+row*.98,22.67,.934,.959,.20,glass[(row+Math.floor(pane/2))%3]);
  }
  block("portico canopy",0,3.83,21.43,8.35,0.46,4.7,trim);
  block("portico fascia",0,4.08,19.05,8.52,0.28,0.53,concrete);
  block("portico placard",0,4.34,19.0,8.16,0.48,0.13,red);
  function sign(name:string,text:string,x:number,y:number,z:number,w:number,h:number,bg:string,ink:string) {
    const mesh=CreatePlane(name,{width:w,height:h,sideOrientation:Mesh.DOUBLESIDE},scene);
    mesh.position.set(x,y,z);
    const tex=new DynamicTexture(name,{width:1024,height:Math.max(64,Math.round(1024*h/w))},scene,true);
    const {width,height}=tex.getSize();
    const c=tex.getContext() as unknown as CanvasRenderingContext2D;
    c.fillStyle=bg; c.fillRect(0,0,width,height);
    c.fillStyle=ink; c.textAlign="center"; c.textBaseline="middle";
    c.font=`bold ${Math.min(height*.61,width/text.length*1.49)}px Arial`;
    c.fillText(text,width/2,height/2,width*.94);
    tex.update();
    const material=new StandardMaterial(name,scene);
    material.diffuseTexture=tex;
    material.emissiveColor=new Color3(.27,.26,.23);
    material.specularColor=Color3.Black();
    return add(mesh,material,"sign",false);
  }
  sign("tower lettering","C . M . R . C . E . T",0,15.56,22.60,4.0,0.59,"#b58c35","#342e22");
  sign("main name","CMR COLLEGE OF ENGINEERING & TECHNOLOGY",0,4.34,18.908,8.04,0.36,"#87392d","#fff2cd");
  sign("library sign","READING ROOM",13.3,3.0,27.88,2.38,0.32,"#17424b","#f5e8b7");
  sign("classroom sign","SEMINAR  01",-8.2,2.94,27.88,2.2,0.31,"#324043","#fff0c2");
  sign("club board","CAMPUS FEST  /  NOTICEBOARD",13.4,2.25,24.04,3.1,0.69,"#3a4c64","#fff0c2");
  sign("events","TODAY  /  CLUB REHEARSAL",-4.9,2.73,23.88,2.3,.54,"#a24839","#fff0c2");

  const wood=mat("#896343"), leaf=mat("#62743a");
  function hedge(x:number,z:number,w:number,d:number) {
    const base=cylinder("red-edged raised bed",x,0.09,z,1,1,0.19,red,"plant",30);
    base.scaling.set(w,1,d);
    const top=cylinder("mulch",x,0.205,z,1,1,0.085,earth,"plant",27);
    top.scaling.set(w*.97,1,d*.94);
    const evergreen=cylinder("hedge core",x,.49,z,1,1,.56,green[1],"plant",24);
    evergreen.scaling.set(w*.88,1,d*.72);
    const count=Math.round(w*6)+3;
    for(let i=0;i<count;i++) {
      const a=i/count*Math.PI*2;
      oval("clipped hedge",x+Math.cos(a)*w*.42,.54+random()*.11,z+Math.sin(a)*d*.37,.60+random()*.25,.65+random()*.19,.77,green[i%5],"plant");
    }
  }
  hedge(-7.5,4.9,7.8,3.4);
  hedge(7.5,4.9,7.8,3.4);
  hedge(0,12.5,9.3,5.0);
  function tree(x:number,z:number,s:number,palm=false) {
    const trunk=cylinder("trunk",x,s*0.45,z,s*.065,s*.12,s*0.9,wood,"plant",9);
    trunk.rotation.z=-0.05;
    if (palm) {
      for(let i=1;i<10;i++) cylinder("palm growth ring",x+i*s*.002,i*s*0.087,z,s*.11-i*.004,s*.11-i*.004,s*.013,concrete,"plant",9);
      for(let i=0;i<9;i++){
        const a=i*Math.PI*2/9+random()*.12;
        for(let k=0;k<5;k++){
          const spread=s*(0.12+k*.063);
          const m=oval("palm leaflets",x+Math.sin(a)*spread,s*(.97+.07*Math.sin(k)-k*.044),z+Math.cos(a)*spread,s*.075,s*.032,s*.22,green[(i+k)%5],"plant");
          m.rotation.y=a; m.rotation.x=.15+k*.13;
        }
      }
    } else {
      for(let i=0;i<9;i++) {
        const a=i*2.4,r=s*(.1+random()*.19);
        oval("shade crown",x+Math.cos(a)*r,s*(.68+random()*.28),z+Math.sin(a)*r,s*.49,s*.38,s*.47,green[i%6],"plant");
      }
    }
  }
  [[-11,-8,5],[11,-7,5.3],[-12,12,6.5],[11.4,11,6.0],[-19,19,6.2],[21,19,5.8]].forEach(([x,z,s])=>tree(x,z,s,true));
  [[-28,-13,7],[-20,-12,6.2],[25,-17,7.5],[29,16,7],[15,12,5.8],[-29,16,6.6],[-13,20,5.1],[25,22,6],[18,-10,5],[-13,-17,5],[-26,21,6]].forEach(([x,z,s])=>tree(x,z,s));
  for(let n=0;n<25;n++) {
    const side=n%2?1:-1;
    const x=side*(34+random()*22),z=-28+random()*82;
    tree(x,z,4+random()*6);
  }
  for(let x=-29;x<=29;x+=2.4) {
    if(Math.abs(x)<5.35)continue;
    oval("border planting",x,.41,-23.7,2.8,.80,1.15,green[Math.abs(Math.floor(x))%6],"plant");
    block("boundary plinth",x,.34,-24.3,2.4,.65,.35,concrete,"plant");
  }

  block("canteen rear block",-25,1.6,11.4,12,3.2,.48,cream,"canteen");
  block("canteen side",-30.7,1.6,7.8,.49,3.2,7.2,cream,"canteen");
  block("canteen pitched awning",-25,4.13,7.45,12.25,.21,8.1,mat("#627878"),"canteen");
  block("canteen yellow fascia",-25,3.97,3.45,12.35,.48,.22,yellow,"canteen");
  for(const x of [-30.5,-19.2]) block("canteen post",x,1.98,3.5,.23,3.96,.23,recess,"canteen");
  block("counter front",-23.5,.5,9.8,7.3,1,.8,mat("#396e6b"),"canteen");
  block("counter top",-23.5,1.06,9.8,7.45,.15,1.05,trim,"canteen");
  sign("chai kiosk","CAMPUS CANTEEN   /   CHAI & SNACKS",-25,3.97,3.31,9.1,.34,"#b58c35","#2d2923");
  sign("canteen price board","CHAI   •   SAMOSA   •   LIME",-24,2.51,11.08,5.1,.56,"#26483f","#fff1b9");
  const steel=mat("#829395",.27);
  const counterDark=mat("#365653");
  const seating=mat("#363c3a");
  for(const [x,z] of [[-24.5,3.3],[-20.9,.5]]) {
    block("laminated canteen table",x,.79,z,2.52,.12,1.0,seating,"canteen");
    block("brushed table rim",x,.755,z,2.56,.042,1.04,steel,"canteen");
    for(const dx of [-1,1]) for(const dz of [-.42,.42]) block("table leg",x+dx,.39,z+dz,.12,.78,.12,metal,"canteen");
    for(const dz of [-.83,.83]) {
      for(let i=-2;i<=2;i++)cylinder("canteen stool",x+i*.48,.44,z+dz,.35,.35,.074,seating,"canteen",10);
      for(const dx of [-1,1]) block("seat leg",x+dx,.21,z+dz,.1,.42,.1,metal,"canteen");
    }
  }
  const foodColors=[mat("#c2a571"),mat("#9d6b34"),mat("#916655")];
  for(let i=0;i<7;i++){
    const x=-26.7+i*.46;
    cylinder("steel chai tumbler",x,1.17,9.65,.126,.105,.17,steel,"canteen",10);
    cylinder("steel cup rim",x,1.26,9.65,.133,.133,.018,steel,"canteen",12);
  }
  for(let i=0;i<3;i++){
    const x=-24.1+i*.48;
    cylinder("café snack jar",x,1.27,10.07,.29,.32,.265,foodColors[i],"canteen",10);
    cylinder("enamel jar cap",x,1.42,10.07,.33,.33,.045,counterDark,"canteen",12);
  }
  for(let i=0;i<6;i++){
    const x=-28.9+i*.45;
    block("service backsplash",x,1.51,11.10,.42,.47,.08,i%2===0?steel:counterDark,"canteen");
  }
  sign("lunch tokens","REFILL & RETURN CUPS",-28.28,2.10,11.06,2.9,.38,"#6c5944","#fff1c9");
  sign("canteen hours","LUNCH  13:00 — 14:00",-20.04,2.13,11.06,2.6,.39,"#345656","#fff0c2");
  const fans:TransformNode[]=[];
  for(const [x,y,z] of [[-27.0,3.85,6.06],[-22.1,3.85,7.2],[-10.1,3.78,26],[3.9,3.78,26],[15.7,3.78,26]]){
    const pivot=new TransformNode("ceiling fan rotation",scene);
    pivot.position.set(x,y-.24,z);
    cylinder("fan stem",x,y-.12,z,.04,.052,.25,metal,"props");
    cylinder("fan housing",x,y-.27,z,.22,.21,.15,trim,"props");
    for(let i=0;i<3;i++){
      const blade=CreateBox("fan blade",{width:.61,height:.025,depth:.105},scene);
      blade.parent=pivot;
      const angle=i*Math.PI*2/3;
      blade.position.set(.38*Math.cos(angle),-.03,.38*Math.sin(angle));
      blade.rotation.y=-angle;
      add(blade,metal,"fan blade",false);
    }
    fans.push(pivot);
  }
  for(const [x,z] of [[-28.8,3.9],[-17.5,1.05],[-11.8,20.65],[15.0,17.8]]) {
    cylinder("waste sorting bin",x,.38,z,.38,.44,.75,counterDark,"props",10);
    cylinder("bin lid",x,.77,z,.47,.44,.06,steel,"props",10);
    block("bin label",x,.58,z-.195,.19,.125,.018,trim,"props");
  }
  for(const x of [-6.1,-13.9,7.1,15.7]){
    block("framed campus notice",x,2.27,23.64,.84,1.03,.12,recess);
    for(let row=0;row<3;row++)for(let item=0;item<2;item++){
      block("notice paper",x+(item-.5)*.31,1.95+row*.31,23.558,.246,.22,.011,[trim,cream,whiteNotice()][(row+item)%3]);
    }
  }
  function whiteNotice(){return mat("#a5bbc3");}
  const sandstone=mat("#ac9071");
  const masonry=mat("#a28566");
  for(const side of [-1,1]){
    const x=side*5.7;
    block("gate stone pier",x,1.39,-24.75,1.06,2.78,1.04,sandstone,"gate");
    block("gate pier coping",x,2.84,-24.75,1.25,.15,1.20,trim,"gate");
    block("gate side wall",side*8.4,.84,-24.76,4.7,1.68,.53,masonry,"gate");
    block("gate low coping",side*8.4,1.70,-24.76,4.76,.11,.62,sandstone,"gate");
    for(let i=0;i<8;i++){
      block("masonry joint",x,i*.32+.24,-24.75,1.065,.015,1.047,masonry,"gate");
    }
  }
  block("campus entry sign mount",-8.25,2.3,-24.63,4.55,1.13,.18,recess,"gate");
  const entryLabel=sign("campus entry sign","CMRCET  /  KANDLAKOYA",-8.25,2.29,-24.515,4.39,.90,"#354d57","#f0dfb0");
  entryLabel.rotation.y=Math.PI;
  ground("entry road",0,-.006,-29.55,10.58,17.9,true);
  tree(-10.7,-27,7.9);
  tree(8.3,-27,8.2);
  for(let i=0;i<12;i++)block("awning purlin",-30.6+i*1.0,4.03,7.5,.074,.18,8.06,recess,"canteen");
  for(const [x,z] of [[-30.4,3.65],[-19.3,3.65]]) {
    const brace=block("awning knee brace",x,3.53,z+.37,.075,.90,.085,metal,"canteen");
    brace.rotation.x=.71;
  }

  for(const x of [-12.68,12.68]) {
    block("red walkway kerb",x,.034,-1,.31,.12,39,red,"ground trim");
    block("path border",x*.943,.005,-1,.16,.025,39,cream,"ground trim");
  }
  for(const z of [-15,-10,-5,0,5,10,15]){
    for(const sign of [-1,1]) {
      const x=sign*(13.5+random()*.8);
      for(let i=0;i<3;i++) oval("path-side shrubs",x+i*.49,.22,z+.3*i,.67,.54,.78,green[(i+2)%5],"plant");
    }
  }
  for(const [x,z,heading] of [[-13,-8,0],[14,12,.04],[-15,16,.12]]){
    block("wayfinding post",x,1.04,z,.095,2.08,.095,metal,"props");
    block("wayfinding board backing",x,1.75,z,1.7,.63,.11,recess,"props",heading);
    sign("direction sign",x<0?"←  CANTEEN":"COURTS  →",x,1.75,z-.074,1.63,.53,"#31464a","#f1dfb1");
  }
  const white=mat("#e8d9b3");
  for (const x of [16,28]) block("court sideline",x,.007,1.7,.07,.02,18,white,"sport");
  for (const z of [-7.3,1.7,10.7]) block("court baseline",22,.007,z,12,.02,.07,white,"sport");
  for (const x of [15.75,28.25]) cylinder("volleyball pole",x,1.19,1.7,.085,.085,2.38,metal,"sport",8);
  for(let y=1.47;y<=2.39;y+=.135) block("net cable",22,y,1.7,12.5,.018,.020,white,"sport");
  for(let x=15.8;x<28.3;x+=.26) block("net thread",x,1.93,1.7,.017,.92,.016,white,"sport");
  function desk(x:number,z:number) {
    const y=floor({x,z});
    block("desk top",x,y+.77,z,1.06,.08,.59,wood,"props");
    for(const dx of [-.43,.43]) for(const dz of [-.21,.21]) block("desk leg",x+dx,y+.37,z+dz,.055,.74,.055,metal,"props");
  }
  for(const x of [-11.4,-8.8,-6.3]) desk(x,32.9);
  for(const x of [8.8,12,16.5,19]){
    block("library shelf",x,1.54,33.20,2.4,1.76,.54,wood,"props");
    for(let y=1.0;y<2.4;y+=.38) for(let n=0;n<11;n++){
      block("library book",x+(n-5)*.18,y,32.89,.144,.24+random()*.08,.20,[red,glass[2],cream,leaf][(n+Math.floor(y*4))%4],"props");
    }
  }
  desk(5.75,30.1);
  for(const [x,z] of [[-13,-2],[13,-2],[-11,16],[12,18],[18,4],[-17,14]]) {
    block("bench seat",x,.49,z,2.34,.12,.48,wood,"props");
    block("bench back",x,.83,z+.22,2.34,.37,.09,wood,"props");
    for(const dx of [-.91,.91]) block("bench foot",x+dx,.22,z,.15,.44,.42,metal,"props");
  }
  for (const [x,z] of [[-14,-7],[13,14],[-18,4],[19,11],[-5,21]]) {
    cylinder("post base",x,.11,z,.42,.51,.22,concrete,"props");
    cylinder("path lamp",x,1.27,z,.074,.115,2.42,recess,"props");
    cylinder("lamp housing",x,2.51,z,.27,.36,.25,trim,"props");
    cylinder("lamp cap",x,2.66,z,.41,.35,.13,recess,"props");
  }
  const pulseMaterial=mat("#d3a137");
  pulseMaterial.emissiveColor=col("#482b0a");
  const pedestal=await ImportMeshAsync(`${import.meta.env.BASE_URL}assets/pulse-pedestal.glb`,scene);
  const original=pedestal.meshes[0];
  const duplicate=original.clone("Pulse pedestal 2",null,false);
  const pedestals=[original,duplicate];
  for(const [i,node] of pedestals.entries()){
    if(!node)continue;
    const anchor=new TransformNode("Pulse node "+i,scene);
    anchor.position.set(pulses[i].x,floor(pulses[i]),pulses[i].z);
    node.parent=anchor;
    node.getChildMeshes().forEach(mesh=>{mesh.isPickable=false;mesh.receiveShadows=true;});
  }
  const pulseMeshes=pulses.map(p=>{
    const ring=CreateTorus("pulse signal",{diameter:.62,thickness:.066,tessellation:24},scene);
    ring.position.set(p.x,1.11,p.z);
    return add(ring,pulseMaterial,"signal",false);
  });
  block("loose can distraction",distraction.x,.15,distraction.z,.48,.3,.37,red,"props");
  block("chai counter till",shop.x,1.24,9.73,.38,.23,.39,recess,"props");
  const markers=quests.map(q=>[q.start,q.pickup,q.end].map((p,i)=>{
    const m=mat(q.color);
    m.emissiveColor=col(q.color).scale(.45);
    const mesh=i===1 && q.id==="cricket"
      ? CreateSphere(q.prop,{diameter:.32,segments:8},scene)
      : i===1 ? CreateBox(q.prop,{width:.32,height:.12,depth:.23},scene)
      : CreatePolyhedron(q.title,{type:1,size:.21},scene);
    mesh.position.set(p.x,floor(p)+(i===1?.42:1.04),p.z);
    return add(mesh,m,"signal",false);
  }));
  for(const [key,meshes] of groups) {
    const merged=Mesh.MergeMeshes(meshes,true,true,undefined,false,false);
    if (!merged) continue;
    merged.name=key;
    merged.receiveShadows=!key.startsWith("plant")&&!key.startsWith("main");
    merged.isPickable=false;
    if (key.startsWith("main") || key.startsWith("plant") || key.startsWith("canteen") || key.startsWith("gate")) shadows.addShadowCaster(merged);
    merged.freezeWorldMatrix();
  }

  function animate(elapsed:number,progress:number[],stocks:number[]) {
    fans.forEach((fan,i)=>fan.rotation.y=elapsed*(i<2?5.4:4.1)+i);
    pulseMeshes.forEach((m,i)=>{
      m.rotation.x=elapsed*.95+i;
      m.rotation.y=elapsed*.9;
      m.position.y=1.12+Math.sin(elapsed*2.1+i)*.12;
      m.setEnabled(stocks[i]>0);
    });
    markers.forEach((list,q)=>list.forEach((m,i)=>{
      m.setEnabled(progress[q]===i);
      m.rotation.y=elapsed*.7;
      const p=[quests[q].start,quests[q].pickup,quests[q].end][i] as Point;
      m.position.y=floor(p)+(i===1?.42:1.04)+Math.sin(elapsed*2+q)*.09;
    }));
  }
  return {shadows,animate,pedestalCount:pedestals.filter(Boolean).length};
}
