'use strict';
const fightClamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const sideOf=(a,b)=>Math.sign(b.x-a.x)||a.face;
function fighter(x,y,i,look,hero){
  return {x,y,i,look,hero,face:i===1?-1:1,z:0,vz:0,vx:0,walk:0,stun:0,move:null,chain:0,chainTime:0,
    guard:false,duck:false,up:false,cd:0,blink:0,life:100};
}
// Frames before contact, recovery, reach and power. Every swing hits each
// target at most once, even when the fighters overlap for multiple ticks.
const moves={
  jab:[4,10,39,9],cross:[5,12,44,11],kick:[8,17,55,16],sweep:[8,17,56,15],
  fly:[3,16,51,17],wave:[11,23,0,12],throw:[3,20,26,25],
  slash:[4,12,54,12],spin:[6,26,59,18],smash:[12,25,52,21]
};
function beginMove(p,kind){
  const [wind,recover,reach,damage]=moves[kind];
  p.move={kind,wind,reach,damage,t:0,total:wind+recover,hit:new Set()};
  p.guard=false;
}
function stepBody(p){
  for(const key of ['stun','blink','cd','chainTime','thrown'])if(p[key])p[key]--;
  if(!p.chainTime)p.chain=0;
  if(p.move&&++p.move.t>=p.move.total)p.move=null;
  p.x+=p.vx;p.vx*=.79;p.walk=0;
  if(p.z||p.vz){
    p.z+=p.vz;p.vz-=.46;
    if(p.z<=0){p.vz=0;p.z=0}
  }
}
class Fights{
  constructor(g){
    this.fighting=true;this.cam=0;this.hold=0;this.fallen=[];
    this.duel=g.mode==='duel';this.belt=g.mode==='belt';
    if(this.duel){
      this.wins=[0,0];this.round=0;this.newRound(g);return;
    }
    this.wave=0;
    for(const p of g.players)Object.assign(p,fighter(76+p.i*45,this.belt?164+p.i*37:198,p.i,g.mode,p.hero),{face:1});
    this.spawn(g);
  }
  spawn(g){
    this.wave++;
    const last=this.wave===3;
    const pack=(this.belt?[3,4,3]:[2,3,2])[this.wave-1]+g.count-1;
    for(let j=0;j<pack;j++){
      const boss=last&&j===0,x=this.cam+(j===1&&this.wave>1?24:241+(j*57)%123);
      const hp=(boss?118:26+this.wave*5)*(g.count===2?1.45:1);
      const e={...fighter(x,this.belt?144+(j*37)%79:198,2+j%2,this.belt?'claw':'punk'),
        hp,max:hp,boss,face:-1,cd:32+j*13,slot:j};
      g.foes.push(e);
      if(boss){g.boss=e;g.sound('alert')}
    }
  }
  newRound(g){
    this.round++;this.time=60*60;this.intro=67;this.end=0;this.result=-1;
    this.pair=[fighter(99,199,0,'duel',g.players[0].hero),
      g.count===2?fighter(285,199,1,'duel',g.players[1].hero):fighter(285,199,1,'rival')];
    g.shots=[];g.fx=[];g.debris=[];
    g.players.forEach((p,i)=>Object.assign(p,{x:this.pair[i].x,y:199}));
  }
  control(g,p,k){
    const up=this.belt?k.jump:k.y<0,press=up&&!p.up;
    p.up=up;p.guard=p.duck=false;
    if(p.stun)return;
    if(!p.move){
      if(press&&!p.z){p.vz=7.6;g.sound('jump')}
      p.duck=this.duel&&!p.z&&!p.vz&&k.y>0;
      p.guard=this.duel&&k.x===-p.face&&!p.z&&!p.vz;
      if(k.x&&!this.duel)p.face=k.x;
      if(k.x&&!p.duck){
        p.x+=k.x*(p.guard?1.38:this.belt?2:2.24);
        p.walk=1;
      }
      if(this.belt&&k.y&&(!k.fire||k.y<0||p.cd)){p.y=fightClamp(p.y+k.y*1.38,140,224);p.walk=1}
      if(k.fire||(!this.belt&&k.jump)){
        let kind;
        if(p.z||p.vz)kind='fly';
        else if(this.belt)kind=k.y>0&&!p.cd?'spin':'slash';
        else if(this.duel&&p.duck)kind=k.fire&&!p.cd?'wave':'sweep';
        else if(k.jump){
          const grab=!this.duel&&k.x&&g.foes.some(e=>!e.dead&&Math.abs(e.x-p.x)<24&&sideOf(p,e)===p.face);
          kind=grab?'throw':'kick';
        }else kind=p.chain%3===2?'kick':p.chain%3===1?'cross':'jab';
        if(kind==='wave'||kind==='spin')p.cd=kind==='wave'?54:72;
        beginMove(p,kind);
        g.sound(kind==='spin'||kind==='slash'?kind:['kick','sweep','fly'].includes(kind)?'kick':'swing');
      }
    }else if(p.z)p.x+=k.x*1.85;
    else if(!this.duel&&p.move.kind!=='throw'){
      // Walk through a flurry, but keep facing fixed during the contact frames.
      if(k.x){
        p.x+=k.x*(this.belt?1.25:1.05);p.walk=1;
        if(p.move.t>p.move.wind+5)p.face=k.x;
      }
      if(this.belt&&k.y&&p.move.kind!=='spin')p.y=fightClamp(p.y+k.y*.93,140,224);
    }
    if(p.move?.kind==='sweep')p.duck=true;
  }
  bot(g,p,q){
    const d=Math.abs(p.x-q.x),dir=sideOf(p,q),cycle=(g.tick+this.round*37)%156;
    if(q.move&&cycle<30)return {x:-dir,y:0};
    if(d>94&&cycle>=118&&!p.cd)return {x:0,y:1,fire:true};
    if(d>43)return {x:dir,y:cycle===52?-1:0};
    return {x:0,y:0,fire:cycle>=43&&cycle<87,jump:cycle>=105&&cycle<137};
  }
  chase(g,e){
    if(e.stun||e.move)return;
    const live=g.players.filter(p=>p.hp);
    const p=live[e.slot%live.length];if(!p)return;
    const dx=p.x-e.x,dy=p.y-e.y;
    if(this.belt&&e.slot%2&&!e.cd&&Math.abs(dx)>61&&Math.abs(dx)<137&&Math.abs(dy)<13){
      e.face=sideOf(e,p);e.cd=135;
      beginMove(e,'fly');e.move.wind=22;e.move.total=46;
      return;
    }
    e.face=sideOf(e,p);
    if(Math.abs(dy)>6){
      e.y+=Math.sign(dy)*(e.boss?1.1:.78);e.walk=1;
    }
    if(Math.abs(dx)>32){
      e.x+=Math.sign(dx)*(e.boss?1.23:.85+(e.slot%3)*.12);e.walk=1;
    }else if(!e.cd&&Math.abs(dy)<15){
      beginMove(e,e.boss?'smash':e.slot%2?'kick':'jab');
      e.move.wind+=11;e.move.total+=11;
      e.cd=e.boss?55:88;
    }
    // Queue at different distances instead of standing on the same pixel.
    for(const a of g.foes)if(a!==e&&!a.dead&&Math.abs(a.y-e.y)<13&&Math.abs(a.x-e.x)<25){
      e.x+=(Math.sign(e.x-a.x)||Math.sign(e.slot-a.slot))*.84;
    }
  }
  hit(g,p,q,m){
    const dir=m.kind==='spin'?sideOf(p,q):p.face,block=q.guard&&q.face!==dir&&(m.kind!=='sweep'||q.duck);
    if(!this.duel&&q.i<2&&(q.inv||!q.hp))return;
    const power=m.damage,heavy=power>=15;
    if(block){
      q.vx=dir*1.85;g.sound('block');g.effect(q.x-dir*13,q.y-37,.65,'#79efff');
      return;
    }
    if(this.duel){
      q.life=Math.max(0,q.life-power);
      if(!q.i||g.count===2)g.hits++;
    }else if(q.i<2)g.damage(q);
    else{
      q.hp=Math.max(0,q.hp-power-(g.link?7:0));
      if(!q.hp){
        q.dead=true;g.kill(q.boss?1500:250);
        this.fallen.push({...q,ttl:25,dir});g.sound('down',+q.boss,(q.x-this.cam)/192-1);
      }
    }
    q.stun=heavy?16:11;q.move=null;q.vx=dir*(m.kind==='throw'?10:heavy?4.6:1.7);q.blink=7;
    if(m.kind==='throw'){
      q.vz=5;q.stun=q.thrown=22;q.vx=-dir*11;q.x=p.x-dir*10;
    }else if(heavy&&(!this.duel||!q.life))q.vz=3.2;
    if(p.i<2){p.chain++;p.chainTime=43}
    this.hold=heavy?4:2;g.shake=heavy?5:2;
    g.effect(q.x-dir*9,q.y-q.z-(m.kind==='sweep'?10:31),heavy?1.3:.8,'#ffdd48');
    g.sound(m.kind==='throw'?'throw':heavy?'impact':'jab',0,(q.x-this.cam)/192-1);
  }
  contacts(g,p,targets,pending){
    const m=p.move;
    if(!m||m.t<m.wind||m.t>m.wind+5)return;
    if(m.kind==='wave'){
      if(m.t===m.wind){
        g.shots.push({x:p.x+p.face*22,y:p.y-27,dx:p.face*3.95,i:p.i});g.sound('zap');
      }
      return;
    }
    for(const q of targets){
      if(m.hit.has(q)||q.dead||!this.duel&&!q.hp)continue;
      const dx=(q.x-p.x)*p.face;
      if(Math.abs(q.y-p.y)>(m.kind==='spin'?30:17)||Math.abs(dx)>m.reach||dx< -7&&m.kind!=='spin')continue;
      if(q.z-p.z>(m.kind==='sweep'?9:34)||p.z-q.z>(m.kind==='fly'?51:37))continue;
      if(q.duck&&['jab','cross','kick'].includes(m.kind))continue;
      m.hit.add(q);pending.push([p,q,m]);
    }
  }
  match(g,inputs){
    if(this.end){
      if(!--this.end){
        if(Math.max(...this.wins)<2){this.newRound(g);return}
        this.champion=this.wins[0]>this.wins[1]?0:1;
        if(g.count===1&&this.champion===1){g.state='lost';g.menu=0;g.sound('lost')}
        else g.finishLevel();
      }
      return;
    }
    if(this.intro){if(!--this.intro)g.sound('bell');return}
    const [a,b]=this.pair,pending=[];
    for(const p of this.pair){
      const q=this.pair[1-p.i];
      stepBody(p);
      if(!p.move&&!p.stun)p.face=sideOf(p,q);
      this.control(g,p,inputs[p.i]||this.bot(g,p,q));
      p.x=fightClamp(p.x,23,361);
    }
    if(Math.abs(a.x-b.x)<32&&Math.abs(a.z-b.z)<39){
      const left=a.x<=b.x?a:b,right=left===a?b:a;
      left.x=fightClamp((a.x+b.x)/2-16,23,329);right.x=left.x+32;
    }
    for(const p of this.pair){
      if(g.players[p.i])g.players[p.i].x=p.x;
      this.contacts(g,p,[this.pair[1-p.i]],pending);
    }
    for(const s of g.shots){
      s.x+=s.dx;const q=this.pair[1-s.i];
      if(Math.abs(q.x-s.x)<=18&&q.z<33){
        s.dead=true;pending.push([{face:Math.sign(s.dx),i:2},q,{kind:'wave',damage:12}]);
      }
    }
    g.shots=g.shots.filter(s=>!s.dead&&s.x>0&&s.x<384);
    for(const hit of pending)this.hit(g,...hit);
    this.time--;
    if(!this.time||!a.life||!b.life){
      this.result=a.life===b.life?-1:a.life>b.life?0:1;
      if(this.result>=0)this.wins[this.result]++;
      this.end=84;g.sound('ko');
    }
  }
  step(g,inputs){
    if(this.hold){this.hold--;return}
    if(this.duel){this.match(g,inputs);return}
    const pending=[];
    this.fallen=this.fallen.filter(f=>--f.ttl>0);
    for(const p of g.players)if(p.hp){
      stepBody(p);this.control(g,p,inputs[p.i]);
      p.x=fightClamp(p.x,this.cam+16,this.cam+366);
    }
    // Keep two allies distinguishable on the same lane.
    const [a,b]=g.players;
    if(b&&a.hp&&b.hp&&Math.abs(a.y-b.y)<13&&Math.abs(a.z-b.z)<22&&Math.abs(a.x-b.x)<25){
      const left=a.x<=b.x?a:b,right=left===a?b:a;
      left.x=fightClamp((a.x+b.x)/2-12.5,this.cam+16,this.cam+341);right.x=left.x+25;
    }
    for(const p of g.players)if(p.hp)this.contacts(g,p,g.foes,pending);
    for(const e of g.foes){
      stepBody(e);this.chase(g,e);
      if(e.move?.kind==='fly'){
        const t=e.move.t;
        if(t===13)e.vz=3.2;
        if(t>=13&&t<=28)e.x+=e.face*5.4;
      }
      e.x=fightClamp(e.x,this.cam+16,this.cam+368);
      this.contacts(g,e,g.players,pending);
    }
    for(const [p,q,m] of pending)if(!p.dead&&!q.dead&&!p.stun&&g.state==='play')this.hit(g,p,q,m);
    g.foes=g.foes.filter(e=>!e.dead);
    if(g.foes.length||g.state!=='play')return;
    if(this.wave===3){g.finishLevel();return}
    if(!this.belt){
      if(!this.fallen.length)this.spawn(g);return;
    }
    const lead=Math.max(...g.players.filter(p=>p.hp).map(p=>p.x));
    this.cam=Math.min(this.wave*245,Math.max(this.cam,lead-177));
    for(const p of g.players)p.x=Math.max(this.cam+17,p.x);
    if(this.cam>=this.wave*245)this.spawn(g);
  }
}
if(typeof module!=='undefined')module.exports=Fights;
