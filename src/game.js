'use strict';
// All simulation coordinates are in game pixels. Time is in 1/60 second ticks.
const SW=320, SH=338, STAGES=['风车群岛','落日海港','星夜要塞'], BOSSES=['拉基图','大乌贼','库巴'];
// The legend, firing order and rewards all follow this list.
const MEDALS=[
  {art:'trump',name:'懂五',label:'火力',text:'懂五 火力+1',color:'#ffdf29',points:250,
    apply:p=>p.power=Math.min(3,p.power+1)},
  {art:'musk',name:'火星马',label:'护盾',text:'火星马 星舰护盾+1',color:'#69f7ff',points:250,
    apply:p=>p.shield=Math.min(2,p.shield+1)},
  {art:'huang',name:'皮衣黄',label:'生命',text:'皮衣黄 GPU超频 生命+1',color:'#ff9cae',points:250,
    apply:p=>p.hp=Math.min(5,p.hp+1)},
  {art:'zuck',name:'小扎',label:'得分',text:'小扎 +1000分',color:'#8dff82',points:1000},
  {art:'leijun',name:'雷布斯',label:'复活',text:'雷布斯 r u ok 1UP',color:'#ffb44a',points:250,
    apply:p=>p.lives++}
];
const MEDAL_RADIUS=16;
const medalIndex=kind=>typeof kind==='string'&&/^medal[0-4]$/.test(kind)?Number(kind.slice(5)):-1;
const clip=(x,min,max)=>Math.min(max,Math.max(min,x));
const hit=(a,b,r)=> (a.x-b.x)**2+(a.y-b.y)**2 < r*r;
const clock=(i,n)=>i%n===0;
const speed=[.52,.64,.78];
const empty=()=>{};
class Flight{
  constructor(sound=empty,best=0,record=empty){
    this.sound=sound;this.best=best;this.record=record;
    this.home();
  }
  home(){
    this.state='title';this.menu=0;this.paused=false;this.score=0;this.stage=0;this.players=[];
  }
  start(count){
    this.count=count;this.score=0;this.stage=0;this.players=[];
    this.load(false);
  }
  load(retry){
    this.state='play';this.menu=0;this.paused=false;
    if(retry)this.score=this.before;
    this.before=this.score;
    this.tick=0;this.scroll=0;this.shake=0;this.finish=0;this.boss=null;this.flash=0;
    this.mode="vertical";this.bossTime=1920+this.stage*300;
    for(const k of ['foes','shots','bad','drops','clouds','debris','bombs','fx','beams','labels'])this[k]=[];
    this.players=Array.from({length:this.count},(_,i)=>{
      const old=retry?null:this.players[i];
      return {i,hero:i?'luigi':'mario',x:this.count===1?160:112+96*i,y:285,hp:old?clip(old.hp+2,4,5):5,
        power:old?old.power:(retry?1:0),shield:old?old.shield:1,lives:old?.lives??0,
        inv:115,gun:0,bomb:0,lean:0};
    });
    this.sound('go');
  }
  pause(){
    if(this.state!=='play')return;
    this.paused=!this.paused;this.menu=0;this.sound('move');
  }
  points(value){
    this.score+=value;
    if(this.score>this.best){this.best=this.score;this.record(this.best)}
  }
  label(p,str,col){this.labels.push({i:p.i,str,col,t:120})}
  effect(x,y,size=1,color='#ffb32a'){
    this.fx.push({x,y,r:8*size,t:15,color});
    for(let i=0;i<8*size;i++){
      let a=2.4*i,v=0.6+Math.random()*1.8;
      this.debris.push({x,y,dx:v*Math.sin(a),dy:v*Math.cos(a),life:11+Math.random()*17,col:[color,'#fff3c0','#fc5541'][i%3]});
    }
  }
  damage(p){
    if(p.inv||!p.hp||this.finish)return;
    if(p.shield>0){p.shield--;p.inv=68;this.effect(p.x,p.y,1,'#60f6ff');this.sound('shield');return}
    p.hp--;p.inv=144;p.power=Math.max(0,p.power-1);
    if(!p.hp&&p.lives){
      p.lives--;p.hp=5;
      this.label(p,'1UP 满血复活','#ffb44a');
      this.effect(p.x,p.y,1.4,'#ffb44a');this.sound('up');return;
    }
    this.shake=8;this.flash=4;this.sound('hurt',p.hp,p.i?.35:-.18);this.effect(p.x,p.y,p.hp?1.4:2.4);
    if(!this.players.some(f=>f.hp)){
      this.state='lost';this.menu=0;this.sound('lost');
    }
  }
  collect(p,s){
    const kind=typeof s.kind==='string'?medalIndex(s.kind):s.kind;
    const medal=MEDALS[kind];
    if(!medal)return false;
    s.kind=kind;
    medal.apply?.(p);
    this.points(medal.points);this.label(p,medal.text,medal.color);
    if(s.kind===0)p.trail=220;
    if(s.kind===1)p.rocket=60;
    if(s.kind===2)p.gpu=360;
    if(s.kind===3)p.bubble=95;
    this.sound('up');s.dead=true;
    return true;
  }
  move(p,keys){
    if(p.hp<=0)return;
    if(p.inv)p.inv--;if(p.gun)p.gun--;if(p.bomb)p.bomb--;
    const key=(a,b)=>(!p.i&&keys.has(a))||((p.i||this.count===1)&&keys.has(b));
    let dx=+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),dy=+key('KeyS','ArrowDown')-key('KeyW','ArrowUp');
    const v=dx&&dy?1.66:2.35;
    p.x=clip(p.x+dx*v,12,SW-12);p.y=clip(p.y+dy*v,19,SH-16);p.lean=dx;
    if(this.finish)return;
    if(!p.gun&&key('KeyJ','KeyZ')){
      p.gun=p.gpu?4:p.power>=3?6:7;
      const fire=(tx,dx,dy,amt)=>this.shots.push({x:p.x+tx,y:p.y-11,dx,dy,i:p.i,amt,gpu:p.gpu});
      if(!p.power)fire(0,0,-5.6,1);
      else{
        fire(-5,0,-6,.84);fire(5,0,-6,.84);
        if(p.power>=2){fire(-7,-1.45,-5.7,.68);fire(7,1.45,-5.7,.68)}
      }
      this.sound(p.gpu?'rapid':p.power>=2?'spread':'pop',0,p.x/SW*2-1);
    }
    if(!p.bomb&&key('KeyK','KeyX')){
      p.bomb=36;this.bombs.push({x:p.x,y:p.y,target:Math.max(9,p.y-72),t:0,i:p.i});this.sound('bomb');
    }
  }
  aim(x,y){
    let nearest=Infinity,angle=Math.PI/2;
    for(const p of this.players)if(p.hp){
      let d=(p.x-x)**2+(p.y-y)**2;
      if(d<nearest){angle=Math.atan2(p.y-y,p.x-x);nearest=d}
    }
    return angle;
  }
  volley(x,y,n,a,step,v,kind=0){
    if(n>=3)this.sound('volley');
    for(let j=0;j<n;j++){
      const t=a+(j-(n-1)/2)*step;
      this.bad.push({x,y,dx:Math.cos(t)*v,dy:Math.sin(t)*v,kind});
    }
  }
  spawn(){
    const t=this.tick,level=this.stage,end=this.bossTime;
    if(t===end-110)this.sound('alert');
    if(t===end){
      let hp=[75,99,128][level]*(this.count===2?1.48:1);
      this.boss={x:160,y:-55,t:0,hp,max:hp,phase:1,flash:0};this.foes=[];this.bad=[];
      return;
    }
    if(t>end-245)return;
    const cadence=[148,130,110][level];
    if(t>=42&&clock(t-42,cadence)){
      const wave=(t-42)/cadence,sign=wave%2?1:-1;
      let kind=[0,0,1,0,2,1,0,2,1,0,1,2][wave%12];
      if(level>0&&wave%4===1)kind=1;
      const number=kind===2?2+level:5+level;
      let base=[160,82,208,215,105,116,200,145][wave%8];
      for(let i=0;i<number;i++){
        let k=i-(number-1)/2;
        let x=kind===1?(sign>0?15:305):clip(base+k*(kind===2?55:29),21,299);
        let y=-15-(kind===1?i*21:Math.abs(k)*16);
        this.foes.push({kind,x,y,orig:x,t:0,hp:[1,1.5,4][kind],sign,idx:i,phase:wave,flash:0});
      }
    }
    if(t>=140&&clock(t-140,410-level*35)){
      const ix=(t-140)/(410-level*35);
      const x=[96,232,158,59,260][ix%5];
      this.foes.push({kind:3,x,y:-30,t:0,hp:1,flash:0});
    }
    if(t>=68&&clock(t-68,335)){
      let ix=(t-68)/335;
      this.clouds.push({x:[160,68,226,98,200,118,247][ix%7],y:-20,t:0});
      if(this.count===2)this.clouds.push({x:ix%2?213:54,y:-66,t:0});
    }
  }
  enemy(e){
    const l=this.stage;
    e.t++;if(e.flash)e.flash--;
    if(e.kind===0){
      e.x=clip(e.orig+Math.sin(e.t*.038+e.phase)*22,12,308);e.y+=1.03+.12*l;
    }else if(e.kind===1){
      e.x+=e.sign*(1.45+.12*l);e.y+=1.23+.11*l+.34*Math.cos(e.t*.04);
    }else if(e.kind===2){
      e.y+=e.t<125?.98:.65;
      const pilot=this.players.find(p=>p.hp&&p.i===e.idx%this.count)||this.players.find(p=>p.hp);
      if(pilot&&e.y>30&&e.y<pilot.y-40)e.orig+=clip(pilot.x-e.orig,-.41,.41);
      e.x=clip(e.orig+Math.sin(e.t*.032)*36,15,305);
    }else e.y+=speed[l];
    if(e.y<8||e.y>SH-48)return;
    const shot=(e.kind<2&&e.idx%3===1&&e.t===115)||
      (e.kind===2&&e.t%128===74)||(e.kind===3&&e.t%135===95);
    if(shot){
      const n=e.kind===2?3:e.kind===3&&l>0?2:1;
      this.volley(e.x,e.y+5,n,this.aim(e.x,e.y),.32,1.34+l*.17,e.kind===3?1:0);
    }
  }
  bossAI(){
    const b=this.boss,l=this.stage;
    b.t++;if(b.flash)b.flash--;
    b.x=160+Math.sin(b.t*[.023,.026,.032][l])*[90,99,88][l]*Math.min(1,b.t/110);
    b.y=Math.min(70,-55+b.t*1.4)+Math.sin(b.t*.04)*10;
    if(b.t<100)return;
    if(b.phase===1&&b.hp<=b.max*.5){
      b.phase=2;this.shake=8;this.sound('alert');this.effect(b.x,b.y,1.8);
    }
    let hard=b.phase===2,t=b.t-100,x=b.x,y=b.y+24,down=Math.PI/2;
    if(l===0){
      if(clock(t,hard?56:78)){
        const dir=(Math.floor(t/(hard?56:78))%2)?35:-35;
        this.volley(x+dir,y,hard?3:1,this.aim(x+dir,y),.23,2.05);
      }
      if(t%116===38)this.volley(x,y,hard?9:7,down,.29,1.49,1);
    }else if(l===1){
      if(clock(t,hard?60:85)){
        for(let d of [-1,1])this.volley(x+d*43,y-18,hard?4:3,down+d*.37,.27,1.81);
      }
      if(t%146<88&&clock(t,11)){
        let a=.36+(t%146)/36;
        this.volley(x,y,1,a,0,2.25,1);
        if(hard)this.volley(x,y,1,Math.PI-a,0,2.1,1);
      }
    }else{
      if(clock(t,hard?16:21))this.volley(x,y,hard?7:6,t*.016,2*Math.PI/(hard?7:6),1.57);
      if(t%176===64){
        const chosen=this.players.filter(p=>p.hp);
        for(const p of chosen)this.beams.push({x:p.x,t:68});
        if(hard)this.beams.push({x:b.x,t:68});
        this.sound('charge');
      }
    }
  }
  strike(e,amt){
    e.hp-=amt;e.flash=5;
    if(e.hp>0&&e===this.boss)this.sound('hit');
    if(e.hp<=0){
      e.dead=true;
      if(e===this.boss){
        this.finish=1;this.points((this.stage+1)*5000);
        this.bad=[];this.beams=[];this.shots=[];this.shake=16;this.flash=8;this.sound('crash');
      }else{this.points([100,160,300,600][e.kind]);this.sound('boom')}
      this.effect(e.x,e.y,e===this.boss?3:e.kind===3?1.7:1);
    }
  }
  collisions(){
    for(const b of this.bombs){
      if(++b.t===24){
        this.effect(b.x,b.target,2.6,'#ffee4a');this.sound('boom');
        for(const e of this.foes)if(!e.dead&&e.kind===3&&hit(e,{x:b.x,y:b.target},42))this.strike(e,2);
      }
    }
    this.bombs=this.bombs.filter(a=>a.t<24);
    for(const a of this.shots){
      a.x+=a.dx;a.y+=a.dy;
      for(const s of this.drops)if(!s.dead&&!s.lock&&hit(s,a,MEDAL_RADIUS)){
        a.dead=true;s.kind=(s.kind+1)%MEDALS.length;s.lock=32;s.vy=-.44;this.sound('star');break;
      }
      if(a.dead)continue;
      for(const c of this.clouds)if(!c.dead&&hit(c,a,17)){
        c.dead=a.dead=true;this.drops.push({kind:0,x:c.x,y:Math.max(c.y,MEDAL_RADIUS),vy:-.3,lock:39,t:0});
        this.effect(c.x,c.y,.9,'#8afaff');this.sound('star');break;
      }
      if(a.dead)continue;
      for(const e of this.foes)if(!e.dead&&e.kind!==3&&hit(a,e,13)){
        this.strike(e,a.amt);a.dead=true;break;
      }
      const b=this.boss;
      if(!a.dead&&b&&!b.dead&&b.t>=82&&((a.x-b.x)/54)**2+((a.y-b.y)/37)**2<=1){
        a.dead=true;this.strike(b,a.amt);if(this.finish)break;
      }
    }
    for(const a of this.bad){a.x+=a.dx;a.y+=a.dy}
    for(const b of this.beams){b.t--;if(b.t===17)this.sound('thunder')}
    for(const s of this.drops){
      s.t++;s.x=clip(s.x+.35*Math.sin(s.t*.055),MEDAL_RADIUS,SW-MEDAL_RADIUS);s.vy=Math.min(1.32,s.vy+.134);
      s.y=Math.max(MEDAL_RADIUS,s.y+s.vy);if(s.lock)s.lock--;
    }
    for(const p of this.players){
      if(!p.hp)continue;
      for(const s of this.drops)if(!s.dead&&hit(p,s,MEDAL_RADIUS+14))this.collect(p,s);
      if(p.inv)continue;
      for(const a of this.bad)if(!a.dead&&hit(a,p,7)){this.damage(p);a.dead=true;break}
      for(const e of this.foes)if(!e.dead&&e.kind!==3&&hit(e,p,14)){
        this.damage(p);e.dead=true;this.effect(e.x,e.y);
      }
      if(this.boss&&((p.x-this.boss.x)/54)**2+((p.y-this.boss.y)/35)**2<1)this.damage(p);
      for(const bolt of this.beams)if(bolt.t<18&&Math.abs(p.x-bolt.x)<11)this.damage(p);
    }
    this.beams=this.beams.filter(a=>a.t>0);
    const live=o=> !o.dead&&o.y<SH+34&&o.x>-40&&o.x<SW+40;
    this.foes=this.foes.filter(live);
    for(const k of ['bad','shots','drops','clouds'])this[k]=this[k].filter(a=>live(a)&&a.y>(k==='clouds'?-90:-28));
  }
  advance(){
    if(this.stage===2){this.state='won';this.menu=0;this.sound('win')}
    else{this.stage++;this.load(false)}
  }
  update(keys){
    if(this.paused||this.state!=='play')return;
    this.tick++;this.scroll+=speed[this.stage];if(this.shake)this.shake--;if(this.flash)this.flash--;
    if(this.finish){
      this.finish++;
      if(this.finish<98&&clock(this.finish,9)){
        this.effect(this.boss.x+Math.random()*88-44,this.boss.y+Math.random()*62-31,2.3);
        this.shake=5;this.sound('boom');
      }
      if(this.finish===98){this.sound('clear');this.flash=8;this.boss=null}
      if(this.finish===224){
        this.advance();
        return;
      }
    }else{
      this.spawn();
      for(const p of this.players)this.move(p,keys);
      for(const c of this.clouds){c.y+=.82;c.x+=.42*Math.sin(++c.t*.05)}
      for(const e of this.foes)this.enemy(e);
      if(this.boss)this.bossAI();
      this.collisions();
    }
    this.effects();
  }
  effects(){
    this.fx=this.fx.filter(f=>--f.t>0);
    for(const a of this.debris){a.x+=a.dx;a.y+=a.dy;a.dy+=.07;a.life--}
    this.debris=this.debris.filter(a=>a.life>0);
    this.labels=this.labels.filter(a=>--a.t>0);
  }
}
if(typeof module!=='undefined'){
  Flight.MEDALS=MEDALS;
  Flight.medalIndex=medalIndex;
  module.exports=Flight;
}
