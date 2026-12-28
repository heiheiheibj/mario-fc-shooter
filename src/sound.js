// Audio starts only after a gesture. All sounds share the same sample clock.
const cueNotes={
  move:[78],star:[90,98],shield:[93,85,78],go:[72,76,79,86],clear:[72,81,76,84,88],
  coin:[91,98],lost:[69,65,62,57,50],up:[76,81,88,93],win:[67,72,76,79,84,83,86,91,96],
  combo:[79,86,91],checkpoint:[74,81,86,90],link:[81,88,93],freed:[69,76,83,88],key:[95,90,102]
};
const spacing={pop:.062,spread:.065,rapid:.055,laser:.066,zap:.066,hit:.09,boom:.07,enemy:.115,
  volley:.19,down:.25,link:2.4,combo:.6,hurt:.32,alert:.53,pass:.18,skid:.65,coin:.05};
class Synth {
  constructor(enabled){
    this.enabled=enabled;this.step=0;this.next=0;this.channel='';
    this.last=new Map();this.turn=new Map();this.quiet=0;this.voiceEnd=0;
  }
  connect(ctx){
    this.ac=ctx;
    const g=this.master=ctx.createGain();g.gain.value=.54;g.connect(ctx.destination);
    this.bgm=new Soundtrack(ctx,g);
    this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const a=this.noise.getChannelData(0);
    let seed=4211;
    for(let i=0;i<a.length;i++)a[i]=(seed=Math.imul(1664525,seed)+1013904223|0)/2147483648;
    this.voices=new Map();
  }
  init(){
    if(!this.enabled)return;
    try{
      if(!this.ac)this.connect(new (window.AudioContext||window.webkitAudioContext)());
      if(this.ac.state==='suspended')this.ac.resume().catch(()=>{});
    }catch{this.enabled=false}
  }
  set(v){
    this.enabled=v;if(v)this.init();
    if(!v)this.bgm?.pause();
    if(this.master)this.master.gain.setTargetAtTime(v?.54:0,this.ac.currentTime,.005);
  }
  level(t){
    return .82-.48*Math.max(0,Math.min(1,(this.quiet-t)/.16));
  }
  // A noise event sweeps a band-pass filter, a voiced event plays a cached
  // synthesized syllable, and a pitched effect bends an oscillator.
  tone(freq,end,duration,volume,type='square',delay=0,pan=0){
    if(!this.ac||!this.enabled)return;
    const c=this.ac,t=c.currentTime+delay,white=type==='noise',speech=type.startsWith('@');
    const o=white||speech?c.createBufferSource():c.createOscillator(),g=c.createGain();
    if(speech){
      const id=type.slice(1);
      if(!this.voices.has(id))this.voices.set(id,cartoonVoice(c,id));
      o.buffer=this.voices.get(id);o.playbackRate.value=freq;
      duration=o.buffer.duration/freq;
      o.connect(g);g.gain.value=volume;
    }else{
      if(white){
        o.buffer=this.noise;o.loop=true;
        const f=c.createBiquadFilter();f.type='bandpass';f.Q.value=.74;
        f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(end,t+duration);
        o.connect(f);f.connect(g);
      }else{
        o.type=type;o.frequency.setValueAtTime(freq,t);
        o.frequency.exponentialRampToValueAtTime(end,t+duration);o.connect(g);
      }
      const attack=Math.min(duration*.2,type==='sine'?.009:.003);
      g.gain.setValueAtTime(.0001,t);
      g.gain.linearRampToValueAtTime(volume,t+attack);
      g.gain.exponentialRampToValueAtTime(.0001,t+duration+.006);
    }
    if(pan&&c.createStereoPanner){
      const p=c.createStereoPanner();p.pan.value=Math.max(-.66,Math.min(.66,pan*.53));
      g.connect(p);p.connect(this.master);
    }else g.connect(this.master);
    if(white)o.start(t,(t*.73)%1);else o.start(t);
    o.stop(t+duration+.012);
  }
  sfx(id,value=0,pan=0){
    if(!this.ac||!this.enabled)return;
    const now=this.ac.currentTime;
    if(now-(this.last.get(id)??-10)<(spacing[id]??.033))return;
    this.last.set(id,now);
    const turn=(this.turn.get(id)||0)+1;this.turn.set(id,turn);
    const v=[1.03,1,.96,1.015][turn%4];
    const t=(f,e,d,a,w='square',delay=0,x=pan)=>this.tone(f,e,d,a,w,delay,x);
    const n=(f,e,d,a,delay=0,x=pan)=>t(f,e,d,a,'noise',delay,x);
    const body=(f,d,a,delay=0)=>t(f,43,d,a,'triangle',delay);
    const duck=len=>{this.quiet=Math.max(this.quiet,now+len)};
    const voice=(name,rate,delay,volume=.36,priority=false)=>{
      if(!priority&&now+delay<this.voiceEnd+.21)return;
      const len=gestures[name].at(-1),duration=(len[0]+len[1])/rate;
      t(rate,rate,duration,volume,'@'+name,delay);
      this.voiceEnd=now+delay+duration;duck(delay+duration+.13);
    };
    if(cueNotes[id]){
      if(['clear','win','lost','go','up','freed'].includes(id))duck(.53);
      if(id==='win')voice('laugh',1.03,.63,.44,true);
      if(id==='freed')voice('woo',1.08,.58,.39);
      const step=id==='lost'?.18:id==='win'?.078:.063;
      cueNotes[id].forEach((pitch,i)=>{
        const f=440*2**((pitch-69)/12);
        t(f,f,id==='move'?.09:.21,id==='move'?.07:.092,'square',i*step);
        if(id==='clear'||id==='win')t(f/2,f/2,.32,.14,'triangle',i*step+.02);
      });
      return;
    }
    switch(id){
      // Weapons and feedback on armour.
      case 'pop': t(710*v,183,.085,.046);n(3900,950,.055,.071);break;
      case 'rapid': n(5300,1200,.06,.155);body(344*v,.065,.091);break;
      case 'spread': t(470*v,119,.098,.058,'sawtooth');n(4200,510,.11,.175);body(247,.096,.089);break;
      case 'laser': t(1360*v,231,.14,.055,'sawtooth');t(680,112,.13,.071,'triangle');break;
      case 'seek': t(450,940,.065,.061,'triangle');t(940,160,.103,.049,'square',.033);break;
      case 'fireball': t(260,732,.082,.067);t(660,88,.14,.064,'triangle',.04);break;
      case 'zap': t(940*v,242,.102,.062,'triangle');t(485,115,.081,.045);break;
      case 'echo': for(let i=0;i<3;i++)t(527*v,85,.155,.11/(1+2*i),'sawtooth',i*.069,i%2?.51:-.25);n(4900,510,.11,.19);break;
      case 'volley': t(177,432,.18,.074,'sawtooth');n(600,2100,.19,.126);break;
      case 'enemy': n(2090,711,.14,.22);t(321,77,.15,.06,'square');break;
      case 'hit': n(7250,2800,.051,.14);t(904*v,522,.059,.06,'triangle');break;
      case 'charge': t(223,1330,.88,.139,'sawtooth');t(238,1390,.8,.07,'triangle',.05);break;
      case 'alert': duck(.99);for(let i=0;i<3;i++)t(385,792,.29,.104,'sawtooth',i*.31);break;
      case 'bomb': t(325,75,.33,.098,'triangle');break;
      case 'cannon': n(2090,181,.18,.41);body(172*v,.29,.27);n(6700,1300,.068,.11,.066);break;
      case 'rifle': n(8200,860,.14,.38);body(288,.16,.22);break;
      case 'target': t(1630,1540,.28,.12,'sine',.048);t(2387,2400,.24,.07,'sine',.055);break;
      case 'reload': case 'rung': case 'block': case 'ricochet':
        n(6300,2100,.107,.25);t(id==='rung'?479:1040,386,.14,.116,'triangle');
        if(id==='reload'){n(1800,4700,.12,.32,.104);body(313,.111,.14,.118)}
        if(id==='ricochet')t(2540,832,.255,.088,'sine',.022);
        break;
      // Impacts layer a crack, a low pitch sweep and a delayed rumble.
      case 'boom': case 'blast': case 'crash': case 'thunder': case 'quake': case 'pulse': {
        const big=id!=='boom',len=big?.65:.23;
        body((big?163:231)*v,len,big?.38:.18);n(3670,201,len,big?.54:.26);
        if(big){
          duck(.47);n(634,81,.83,.64,.068);n(5160,450,.28,.28,.146,-pan);
          t(87,34,.82,.25,'sine',.12);
          if(id==='crash'||id==='thunder'){body(239,.38,.23,.31);n(2440,175,.55,.4,.32)}
          if(id==='pulse')t(146,1790,.68,.15,'triangle',.02);
        }
        break;
      }
      case 'fuse': body(258,.14,.21);n(7110,3900,.375,.18,.029);break;
      case 'tick': t(829+value*6,650,.081,.095);break;
      case 'rubble': for(let i=0;i<3;i++)n(2120+i*854,521,.14,.23,i*.032);break;
      case 'hurt':
        n(3900,306,.27,.35);body(175,.28,.24);
        voice(value<=1?'fall':'ow',pan>0?1.14:.98,.034,.41,true);break;
      case 'down': body(205,.24,.24);n(1270,209,.27,.32);voice(value?'fall':'ow',value?.8:.74*v,.028,.32);break;
      case 'land': body(149,.14,.15);n(1100,320,.105,.15);break;
      case 'jump': t(265,842,.208,.084);t(137,410,.193,.09,'triangle');break;
      case 'spring': t(98,965,.34,.16,'triangle');t(915,428,.21,.08,'triangle',.115);break;
      case 'stomp': t(290,68,.125,.13);n(1840,328,.073,.23);break;
      case 'barrel': body(191,.138,.16);body(132,.172,.15,.092);break;
      case 'door': n(410,2120,.43,.31);body(101,.34,.22);n(1740,620,.12,.36,.25);break;
      case 'portal': for(let i=0;i<4;i++)t(730-i*93,123,.17,.11,'triangle',i*.068);break;
      case 'flap': n(1300,420,.185,.18);t(264,410,.163,.069,'sine');break;
      case 'rescue':
        t(520+value*70,793+value*70,.18,.12,'triangle');t(1080,1240,.22,.12,'sine',.06);
        if(value%3===0)voice(value===6?'woo':'yay',1.12,.095);
        break;
      case 'engine': {
        const rpm=42+value*16;
        t(rpm,rpm*v,.26,.097,'sawtooth');t(rpm/2,rpm/2,.33,.148,'triangle');break;
      }
      case 'pass': n(3200,260,.41,.26);t(235+value*22,107,.325,.109,'triangle');break;
      case 'skid': n(4130,805,.48,.215);t(1190,635,.32,.074,'sawtooth');break;
      case 'launch': t(361,1270,.19,.165,'triangle');break;
      case 'rim': t(765+value*290,630,.118,.111,'sine');break;
      case 'bat': body(215+value*50,.129,.12);t(451,637,.103,.091,'triangle');break;
      case 'brick': {
        const f=[1175,988,784,660][value];t(f,f,.196,.136,'triangle');t(f*1.5,f*1.5,.162,.088,'sine',.042);break;
      }
      case 'swing': n(2310,505,.119,.17);break;
      case 'kick': n(1210,380,.223,.31);body(233,.17,.116);break;
      case 'slash': case 'spin':
        for(let i=0;i<(id==='spin'?3:1);i++){n(4780,621,.205,.24,i*.094);t(520,122,.146,.089,'triangle',i*.094)}
        break;
      case 'throw': n(584,2380,.28,.31);voice('fall',.87,.043,.29);body(197,.31,.37,.29);break;
      case 'jab': case 'impact': {
        const hard=id==='impact';n(2580,342,hard?.21:.119,hard?.49:.37);
        body((hard?175:305)*v,hard?.25:.115,.31);if(hard)n(5940,1840,.08,.21,.023);break;
      }
      case 'bell': case 'ko':
        for(const [f,a] of [[827,.162],[1682,.094],[2357,.059]])t(f,f,.78,a,'sine');
        if(id==='ko'){body(212,.41,.26);voice('fall',.84,.038,.34)}
        break;
      case 'shoot': n(1420,274,.17,.32);body(202,.21,.29);if(value)t(507,192,.45,.083,'sine',.075);break;
      case 'save': body(236,.213,.23);n(1710,450,.23,.32);voice('ow',.86,.09,.3);break;
      case 'goal':
        for(let i=0;i<4;i++)n(1610,750,.73,.235,.066*i,i%2?.94:-.94);
        voice(value%2?'yay':'woo',1.035*v,.075,.4);break;
    }
  }
  music(g){
    if(!this.ac)return;
    if(this.bgm?.update(g,this.enabled,this.level(this.ac.currentTime)))return;
    // The original sequencer also bridges slow or unavailable downloads.
    if(!this.enabled||g.paused||g.state!=='play'||g.finish)return;
    const now=this.ac.currentTime,mode=g.mode+(g.boss?'boss':'stage')+g.stage;
    if(mode!==this.channel){this.channel=mode;this.step=0;this.next=now+.08}
    if(this.next<now-.2)this.next=now;
    const tracks={
      platform:[[4,9,14,16,12,9,16,19,21,17,12,5,7,14,11,7],[0,5,2,7],.126],
      run:[[0,3,2,7,10,7,5,2,0,7,12,10,8,5,2,5],[0,-2,-4,3],.104],
      tower:[[7,4,0,9,7,4,14,12,16,12,11,9,5,2,7,11],[0,4,5,7],.151],
      wing:[[0,12,15,19,17,15,12,10,3,10,14,17,19,15,10,7],[0,3,5,2],.1],
      maze:[[0,3,0,8,7,0,2,0,5,2,0,10,8,7,2,3],[0,1,-4,-2],.185],
      bonus:[[7,14,16,11,12,4,0,7,9,17,16,9,7,11,9,4],[0,7,5,0],.116]
    };
    const song=tracks[g.mode];
    const lead=song?song[0]:g.boss?[0,7,3,0,10,7,12,10,6,7,3,6,2,0,8,7]:
      [12,7,9,16,14,9,7,4,12,16,19,14,9,7,14,16,17,12,9,12,16,14,7,4,11,14,19,21,17,16,14,7];
    const bass=song?song[1]:g.boss?[0,0,-4,-2]:[0,4,-3,-5,5,4,2,7];
    const beat=song?song[2]*(g.boss?.93:1):g.boss?.109:.136-g.stage*.004;
    while(this.next<now+.085){
      const i=this.step++,delay=Math.max(0,this.next-now),key=58+(g.stage%3)*2;
      const mix=this.level(this.next);
      const note=(pitch,len,vol,type)=>{
        const f=440*2**((pitch-69)/12);
        this.tone(f,f,len*beat,vol*mix,type,delay);
      };
      const root=bass[(i>>3)%bass.length];
      if(!(i%2))note(key-12+root+(i%8===6?7:0),2.3,.15,'triangle');
      if(i%8!==3&&i%8!==7)note(key+lead[(i>>1)%lead.length]+(i%2?12:0),i%2?.73:1.6,i%2?.025:.067,'square');
      if(i%2===1) this.tone(7400,3000,.065,(i%4===3?.11:.055)*mix,'noise',delay,.22);
      if(i%4===0)this.tone(125,48,.12,.17*mix,'sine',delay);
      this.next+=beat;
    }
  }
}
