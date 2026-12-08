export function soundscape() {
  let audio:AudioContext|undefined;
  let gain:GainNode|undefined;
  let master=0.6;
  let effects=0.75;
  let music=.25;
  let nextMusic=0, phrase=0;
  let lastTime=-1;
  let nextBird=9;
  let nextFoot=0;
  let grain:AudioBuffer|undefined;
  let nextAmbience=0;
  let roomNoise:GainNode|undefined;
  let roomFilter:BiquadFilterNode|undefined;

  function unlock() {
    try {
      if (!audio) {
        audio=new AudioContext();
        gain=audio.createGain();
        gain.gain.value=master;
        gain.connect(audio.destination);
        grain=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
        const samples=grain.getChannelData(0);
        let low=0;
        for(let i=0;i<samples.length;i++){
          const white=Math.random()*2-1;
          low=low*.91+white*.09;
          samples[i]=white*.62+low*.38;
        }
        const hush=audio.createBufferSource();
        hush.buffer=grain;
        hush.loop=true;
        roomFilter=audio.createBiquadFilter();roomFilter.type="lowpass";
        roomFilter.frequency.value=520;
        roomNoise=audio.createGain();roomNoise.gain.value=0;
        hush.connect(roomFilter);roomFilter.connect(roomNoise);roomNoise.connect(gain);hush.start();
      }
      if (audio.state==="suspended") void audio.resume().catch(()=>{});
    } catch { audio=undefined; }
  }
  function tone(frequency:number,end:number,length:number,level:number,offset=0,type:OscillatorType="sine") {
    if (level<=0 || !audio || !gain || audio.state!=="running") return;
    const time=audio.currentTime+offset;
    const envelope=audio.createGain();
    const oscillator=audio.createOscillator();
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(frequency,time);
    oscillator.frequency.exponentialRampToValueAtTime(end,time+length);
    envelope.gain.setValueAtTime(.0001,time);
    envelope.gain.exponentialRampToValueAtTime(Math.max(.0002,level),time+.014);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+length);
    oscillator.connect(envelope);
    envelope.connect(gain);
    oscillator.start(time);
    oscillator.stop(time+length+.02);
  }
  function cue(id:"bell"|"reward"|"notice"|"caught"|"tap"|'jump'|'land'|'land-hard'|'discover'|'fail') {
    const level=.18*effects;
    if(id==="bell") for(let i=0;i<3;i++) {
      tone(686,678,1.05,level*.7,i*.28,"triangle");
      tone(1341,1322,.75,level*.2,i*.28);
    } else if(id==="reward") {
      [440,554,659,880].forEach((f,i)=>tone(f,f,.34,level*.67,i*.076,"triangle"));
    } else if(id==="notice") {
      tone(491,342,.2,level*.5,0,"triangle");
    } else if(id==="caught") {
      tone(338,172,.61,level,.0,"triangle");
      tone(222,165,.45,level*.7,.19,"triangle");
    } else if(id==='jump'){footstep(level*.32,true);tone(93,130,.12,level*.17);}
    else if(id==='land'||id==='land-hard'){footstep(level*(id==='land-hard'?.87:.48),id!=='land-hard');tone(104,48,.13,level*.28);}
    else if(id==='discover'){tone(400,460,.17,level*.45);tone(660,620,.28,level*.36,.13);}
    else if(id==='fail'){tone(392,310,.21,level*.50);tone(294,223,.35,level*.43,.18);}
    else tone(330,188,.15,level*.65,0,"triangle");
  }
  function footstep(level:number,soft:boolean) {
    if(level<=0||!audio||!grain||!gain||audio.state!=="running")return;
    const time=audio.currentTime;
    const step=audio.createBufferSource();step.buffer=grain;
    const shape=audio.createBiquadFilter();
    shape.type="lowpass";shape.frequency.value=soft?365:1180;
    const volume=audio.createGain();
    volume.gain.setValueAtTime(.001,time);
    volume.gain.linearRampToValueAtTime(level,time+.011);
    volume.gain.exponentialRampToValueAtTime(.001,time+.18);
    step.connect(shape);shape.connect(volume);volume.connect(gain);
    step.start(time,Math.random()*1.52,.20);
  }
  function tick(time:number,speed:number,ambience:number,lunch:boolean,area:string) {
    if(time<lastTime){nextMusic=0;nextFoot=0;nextBird=9;phrase=0;}
    lastTime=time;
    if(music>0&&time>=nextMusic){
      nextMusic=time+7.5;
      const chords=[[146.83,220,329.63],[130.81,196,293.66],[123.47,185,277.18],[130.81,220,329.63]];
      chords[phrase++%chords.length].forEach((f,i)=>tone(f,f*.999,1.8-i*.27,music*.034,i*.16,'sine'));
    }
    if(audio&&roomNoise&&roomFilter&&audio.state==="running"&&(time>=nextAmbience||time<nextAmbience-.5)){
      nextAmbience=time+.25;
      const social=area==="Canteen";
      roomNoise.gain.setTargetAtTime(ambience*(social?(lunch?.21:.085):area==="Library"?.021:.065),audio.currentTime,.8);
      roomFilter.frequency.setTargetAtTime(social?690:area==="Library"?180:390,audio.currentTime,.7);
    }
    if (speed>.35 && time>=nextFoot) {
      nextFoot=time+Math.max(.23,.58-speed*.054);
      footstep(effects*(.035+speed*.018),area==="Sports"||area==="Inner Court");
      tone(104+speed*5,40,.10,effects*(.008+speed*.005),0,"triangle");
    }
    if(time>=nextBird) {
      nextBird=time+(lunch?7.5:11)+Math.sin(time)*1.3;
      if(['Academic','Classroom','Library'].includes(area))return;
      tone(1740,2650,.12,ambience*.024);
      tone(2480,1850,.11,ambience*.025,.14);
      if(lunch) tone(150,93,.66,ambience*.015,.31,"triangle");
    }
  }
  return {
    unlock,cue,tick,
    pause(){if(audio&&roomNoise)roomNoise.gain.setTargetAtTime(0,audio.currentTime,.12);},
    volume(value:number,fx:number,score:number){master=value;effects=fx;music=score;if(gain)gain.gain.value=value;}
  };
}
