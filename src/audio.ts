export function soundscape() {
  let audio:AudioContext|undefined;
  let gain:GainNode|undefined;
  let master=0.6;
  let effects=0.75;
  let nextBird=9;
  let nextFoot=0;

  function unlock() {
    try {
      if (!audio) {
        audio=new AudioContext();
        gain=audio.createGain();
        gain.gain.value=master;
        gain.connect(audio.destination);
      }
      if (audio.state==="suspended") void audio.resume().catch(()=>{});
    } catch { audio=undefined; }
  }
  function tone(frequency:number,end:number,length:number,level:number,offset=0,type:OscillatorType="sine") {
    if (!audio || !gain || audio.state!=="running") return;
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
  function cue(id:"bell"|"reward"|"notice"|"caught"|"tap") {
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
    } else tone(330,188,.15,level*.65,0,"triangle");
  }
  function tick(time:number,speed:number,ambience:number,lunch:boolean) {
    if (speed>.35 && time>=nextFoot) {
      nextFoot=time+Math.max(.23,.58-speed*.054);
      tone(115+speed*8,43,.11,effects*(.015+speed*.007),0,"triangle");
    }
    if(time>=nextBird) {
      nextBird=time+(lunch?7.5:11)+Math.sin(time)*1.3;
      tone(1740,2650,.12,ambience*.024);
      tone(2480,1850,.11,ambience*.025,.14);
      if(lunch) tone(150,93,.66,ambience*.015,.31,"triangle");
    }
  }
  return {
    unlock,cue,tick,
    volume(value:number,fx:number){master=value;effects=fx;if(gain)gain.gain.value=value;}
  };
}
