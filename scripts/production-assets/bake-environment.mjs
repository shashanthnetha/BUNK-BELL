// Turns the licensed source HDR into GPU-ready RGBD mips + diffuse SH once, offline.
// Requires the running, managed Vite preview and the project's Chrome test dependency.
import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const origin=process.env.BUNK_TEST_URL;
if(!origin)throw new Error('Set BUNK_TEST_URL to the active project preview origin.');
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--enable-unsafe-swiftshader']});
try {
  const p=await browser.newPage();
  await p.goto(origin);
  const encoded=await p.evaluate(async()=>{
    const base='/node_modules/@babylonjs/core/';
    const [{Engine},{Scene},{HDRCubeTexture},{CreateEnvTextureAsync}]=await Promise.all([
      import(base+'Engines/engine.js'),import(base+'scene.js'),
      import(base+'Materials/Textures/hdrCubeTexture.js'),import(base+'Misc/environmentTextureTools.js')
    ]);
    const engine=new Engine(document.createElement('canvas'),false);
    const scene=new Scene(engine);
    try {
      const source=await new Promise((resolve,reject)=>{
        const texture=new HDRCubeTexture('/assets/campus-daylight.hdr',scene,128,false,true,false,true,()=>resolve(texture),(message,error)=>reject(error??new Error(message)));
      });
      const file=await CreateEnvTextureAsync(source);
      const data=new Uint8Array(file);
      let bytes='';
      for(let i=0;i<data.length;i+=16384)bytes+=String.fromCharCode(...data.subarray(i,i+16384));
      return btoa(bytes);
    } finally { scene.dispose();engine.dispose(); }
  });
  await writeFile('public/assets/production/campus-daylight.env',Buffer.from(encoded,'base64'));
} finally {await browser.close();}
