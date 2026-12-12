export type Cue = "bell" | "reward" | "notice" | "caught" | "tap" | "jump" | "land" | "land-hard" | "discover" | "fail" | "spotted" | "suspicion" | "lost";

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
  let nextPulse=0;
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
  // World sounds arrive through a stereo panner so a guard on the player's left
  // is heard on the left. Sounds with no position keep the plain mono path.
  function sink(pan:number):AudioNode|undefined {
    if(!gain) return undefined;
    if(!audio || Math.abs(pan)<.04 || typeof audio.createStereoPanner!=="function") return gain;
    const panner=audio.createStereoPanner();
    panner.pan.value=Math.max(-1,Math.min(1,pan));
    panner.connect(gain);
    return panner;
  }
  function tone(frequency:number,end:number,length:number,level:number,offset=0,type:OscillatorType="sine",pan=0) {
    if (level<=0 || !audio || !gain || audio.state!=="running") return;
    const out=sink(pan);
    if(!out) return;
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
    envelope.connect(out);
    oscillator.onended=()=>{envelope.disconnect();if(out!==gain)out.disconnect();};
    oscillator.start(time);
    oscillator.stop(time+length+.02);
  }
  function cue(id:Cue,pan=0,weight=1) {
    const level=.18*effects*Math.max(0,Math.min(1,weight));
    if(id==="bell") for(let i=0;i<3;i++) {
      tone(686,678,1.05,level*.7,i*.28,"triangle",pan);
      tone(1341,1322,.75,level*.2,i*.28,"sine",pan);
    } else if(id==="reward") {
      [440,554,659,880].forEach((f,i)=>tone(f,f,.34,level*.67,i*.076,"triangle",pan));
    } else if(id==="notice") {
      tone(491,342,.2,level*.5,0,"triangle",pan);
    } else if(id==="caught") {
      tone(338,172,.61,level,.0,"triangle",pan);
      tone(222,165,.45,level*.7,.19,"triangle",pan);
    } else if(id==='jump'){footstep(level*.32,true,pan);tone(93,130,.12,level*.17,0,"sine",pan);}
    else if(id==='land'||id==='land-hard'){footstep(level*(id==='land-hard'?.87:.48),id!=='land-hard',pan);tone(104,48,.13,level*.28,0,"triangle",pan);}
    else if(id==='discover'){tone(400,460,.17,level*.45,0,"sine",pan);tone(660,620,.28,level*.36,.13,"sine",pan);}
    else if(id==='fail'){tone(392,310,.21,level*.50,0,"sine",pan);tone(294,223,.35,level*.43,.18,"sine",pan);}
    else if(id==='spotted'){
      // Rising two-step sting: the moment a DC agent locks on.
      tone(392,470,.13,level*.85,0,"triangle",pan);
      tone(588,700,.17,level*.8,.1,"triangle",pan);
      tone(882,1046,.26,level*.42,.21,"sine",pan);
    }
    else if(id==='suspicion'){
      tone(760,806,.09,level*.34,0,"triangle",pan);
      tone(806,742,.12,level*.24,.1,"triangle",pan);
    }
    else if(id==='lost'){
      tone(540,392,.26,level*.34,0,"triangle",pan);
      tone(392,294,.32,level*.22,.16,"sine",pan);
    }
    else tone(330,188,.15,level*.65,0,"triangle",pan);
  }
  function footstep(level:number,soft:boolean,pan=0) {
    if(level<=0||!audio||!grain||!gain||audio.state!=="running")return;
    const out=sink(pan);
    if(!out)return;
    const time=audio.currentTime;
    const step=audio.createBufferSource();step.buffer=grain;
    const shape=audio.createBiquadFilter();
    shape.type="lowpass";shape.frequency.value=soft?365:1180;
    const volume=audio.createGain();
    volume.gain.setValueAtTime(.001,time);
    volume.gain.linearRampToValueAtTime(level,time+.011);
    volume.gain.exponentialRampToValueAtTime(.001,time+.18);
    step.connect(shape);shape.connect(volume);volume.connect(out);
    step.onended=()=>{volume.disconnect();if(out!==gain)out.disconnect();};
    step.start(time,Math.random()*1.52,.20);
  }
  // Duty boots on the plaza: a heavy scuff, a low body and a hint of keys, so a
  // patrol can be heard closing in before it is seen.
  function guardStep(level:number,pan=0) {
    if(level<=0||!audio||audio.state!=="running")return;
    footstep(level*.5,false,pan);
    tone(88,54,.16,level*.4,0,"triangle",pan);
    tone(156,120,.1,level*.16,.02,"sine",pan);
    if(Math.random()<.45)tone(2380,2140,.055,level*.09,.03,"triangle",pan);
  }
  function tick(time:number,speed:number,ambience:number,lunch:boolean,area:string,tension=0,crowd=0) {
    if(time<lastTime){nextMusic=0;nextFoot=0;nextBird=9;phrase=0;nextPulse=0;}
    lastTime=time;
    const strain=Math.max(0,Math.min(1,tension));
    if(music>0&&time>=nextMusic){
      nextMusic=time+7.5;
      const chords=[[146.83,220,329.63],[130.81,196,293.66],[123.47,185,277.18],[130.81,220,329.63]];
      chords[phrase++%chords.length].forEach((f,i)=>tone(f,f*.999,1.8-i*.27,music*.034*(1-.55*strain),i*.16,'sine'));
    }
    // Under pursuit the mix drops the score and adds a heartbeat-ish pulse that
    // speeds up as suspicion climbs.
    if(strain>.18&&time>=nextPulse){
      nextPulse=time+(.92-.42*strain);
      tone(64,44,.24,effects*.055*strain,0,'sine');
      tone(128,96,.12,effects*.022*strain,.01,'triangle');
    }
    if(audio&&roomNoise&&roomFilter&&audio.state==="running"&&(time>=nextAmbience||time<nextAmbience-.5)){
      nextAmbience=time+.25;
      const social=area==="Canteen";
      const company=1+Math.min(.55,crowd*.05);
      roomNoise.gain.setTargetAtTime(ambience*company*(social?(lunch?.21:.085):area==="Library"?.021:.065),audio.currentTime,.8);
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
    unlock,cue,guardStep,tick,
    pause(){if(audio&&roomNoise)roomNoise.gain.setTargetAtTime(0,audio.currentTime,.12);},
    volume(value:number,fx:number,score:number){master=value;effects=fx;music=score;if(gain)gain.gain.value=value;}
  };
}
