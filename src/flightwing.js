'use strict';
const wingLib=typeof module==='undefined'?{clamp}:require('./arcade.js').lib;
const modules=['power','double','laser','shield','clone'];
class Wing{
  constructor(g){
    this.v=g.stage-13;this.cam=0;this.end=g.rush?105:1390+220*this.v;
    this.speed=1.17+this.v*.13+Math.min(.4,g.lap*.04);
    this.nodes=[];this.items=[];this.wave=0;
    for(const p of g.players)Object.assign(p,{x:54,y:119+p.i*28,weapon:'basic',charge:0});
    if(g.stage>0){
      this.items.push({kind:'medal'+g.randomMedal(0),x:452,y:92+this.v*19});
      if(g.stage%2===0)this.items.push({kind:'medal'+g.randomMedal(1),x:786,y:178-this.v*14});
    }
  }
  borders(x){
    const a=x+this.cam;
    const mid=119+Math.sin(a*.009)*21+Math.cos(a*.017)*10;
    const gap=84-9*this.v+Math.sin(a*.022)*12+9*Math.cos(.012*a);
    return [Math.floor((mid-gap)/4)*4,Math.floor((mid+gap)/4)*4];
  }
  spawn(g){
    const t=g.tick;
    if(t===this.end){
      const hp=(64+24*this.v)*(g.count===2?1.75:1);
      g.foes=[];g.bad=[];this.nodes=[];
      g.boss={x:414,y:120,max:hp,hp,t:0,flash:0,phase:1,kind:'core'};g.sound('alert');
    }
    if(t>this.end-180)return;
    if(t%218===30){
      const k=(t-30)/218;
      this.items.push({kind:modules[k%5],x:390,y:112+19*Math.sin(k*2)});
    }
    if(t%155===13){
      const dir=this.wave++%2?1:-1;
      for(let i=0;i<4;i++)g.foes.push({x:405+30*i,y:120,hp:2,kind:'drone',dir,t:-i*11,flash:0});
    }
    if(t%415===120){
      const upper=(t+this.v)%2===0;
      g.foes.push({x:396,y:120,kind:'node',upper,hp:6,flash:0,t:0,secret:t===120});
    }
    if(t%329===78)g.foes.push({x:406,y:110,kind:'roller',hp:5,t:0,flash:0});
    if(t%446===311)for(const dir of [1,-1])g.foes.push({x:410,y:120,kind:'cannon',hp:4,dir,t:0,flash:0});
  }
  player(g,p,k){
    const speed=k.x&&k.y?1.72:2.43;
    p.x=wingLib.clamp(p.x+k.x*speed,15,361);p.y=wingLib.clamp(p.y+k.y*speed,13,227);
    p.lean=k.y;
    const [top,bottom]=this.borders(p.x);
    if(p.y<top+5||p.y>bottom-5){g.damage(p);p.y=wingLib.clamp(p.y,top+9,bottom-9)}
    if(!p.gun&&k.fire){
      p.gun=p.power>=2?5:7;
      const shoot=(x,y,dy,amount)=>g.shots.push({x,y,dy,dx:7,i:p.i,laser:p.weapon==='laser',amt:amount+(g.link?.55:0)});
      shoot(p.x+9,p.y,0,1+p.power*.34+(p.weapon==='laser'?.85:0));
      if(p.dual)shoot(p.x+8,p.y-8,-.12,.74);
      if(p.clone||g.link)shoot(p.x-12,p.y+18,0,.68);
      g.sound(p.weapon==='laser'?'laser':'zap',0,p.x/192-1);
    }
    if(k.jump&&!p.bomb){
      p.bomb=245;g.effect(p.x,p.y,3.6,'#69f7ff');g.sound('pulse');
      g.bad=[];for(const e of g.foes)if(e.x<384)this.hit(g,e,3);
    }
    for(const a of this.items)if(!a.dead&&Math.hypot(a.x-p.x,a.y-p.y)<20){
      if(typeof a.kind==='string'&&a.kind.startsWith('medal')){g.collect(p,a);continue}
      a.dead=true;g.mark(a.kind);g.sound('up');g.points(200);
      const name=['火力提升','双发','激光','护盾开启','分身'];
      g.label(p,name[modules.indexOf(a.kind)],'#69f7ff');
      if(a.kind==='power')p.power=Math.min(3,p.power+1);
      if(a.kind==='double')p.dual=true;
      if(a.kind==='laser')p.weapon='laser';
      if(a.kind==='shield')p.shield=Math.min(2,p.shield+1);
      if(a.kind==='clone')p.clone=true;
    }
  }
  hit(g,e,n){
    if(e.dead)return;
    e.hp-=n;e.flash=4;
    if(e.hp>0){if(e===g.boss||e.kind==='node')g.sound('hit');return}
    e.dead=true;g.sound(e===g.boss?'crash':'boom');g.effect(e.x,e.y,e===g.boss?3:1.4);
    if(e===g.boss){g.finishLevel();return}
    if(e.secret){g.discover();g.coin(g.players[0],8)}
    g.kill(e.kind==='node'?450:150);
  }
  step(g,inputs){
    this.cam+=this.speed;this.spawn(g);
    for(const a of this.items)a.x-=this.speed;
    for(const p of g.players)if(p.hp)this.player(g,p,inputs[p.i]);
    if(g.state!=='play')return;
    for(const e of g.foes){
      e.t++;if(e.flash)e.flash--;e.x-=e.kind==='drone'?2.12:this.speed;
      const [a,b]=this.borders(e.x);
      if(e.kind==='drone')e.y=120+e.dir*(27+33*Math.sin(e.t*.036));
      if(e.kind==='roller')e.y=(a+b)/2+Math.sin(e.t*.045)*(b-a-30)/2;
      if(e.kind==='node'){e.top=e.upper?a:b-77;e.bottom=e.top+77;e.y=e.upper?e.bottom-10:e.top+10}
      if(e.kind==='cannon')e.y=e.dir>0?b-9:a+9;
      const armed=e.kind==='cannon'||e.kind==='drone'&&e.dir>0;
      if(armed&&e.t%136===80)g.volley(e.x,e.y,1,g.aim(e.x,e.y),0,1.86);
      e.warning=armed&&e.t%136>=57&&e.t%136<80;
    }
    const b=g.boss;
    if(b){
      b.t++;if(b.flash)b.flash--;
      b.x=Math.max(311,b.x-1.6);b.y=120+Math.sin(b.t*.032)*(26+4*this.v);
      const phase=1+Number(b.hp<b.max*.66)+Number(b.hp<b.max*.33);
      if(b.phase!==phase){b.phase=phase;g.sound('alert');g.shake=6}
      b.warning=b.t%108>83;
      if(b.t%108===0)g.volley(b.x-22,b.y,2+phase,g.aim(b.x,b.y),.29,1.8);
      if(phase>=2&&b.t%49===0){
        const x=b.x+34*Math.cos(b.t*.044),y=b.y+34*Math.sin(b.t*.044);
        g.volley(x,y,1,g.aim(x,y),0,1.72);g.bad.at(-1).track=46;
      }
    }
    for(const a of g.shots){
      a.x+=a.dx;a.y+=a.dy;
      for(const e of g.foes)if(!e.dead&&e.x<395&&Math.abs(a.x-e.x)<13&&
          (e.kind==='node'?a.y>=e.top&&a.y<=e.bottom:Math.abs(a.y-e.y)<13)){
        a.dead=true;this.hit(g,e,a.amt);break;
      }
      if(!a.dead&&b&&b.x<366&&Math.hypot(a.x-b.x,a.y-b.y)<30){
        this.hit(g,b,a.amt);a.dead=true;if(g.finish)return;
      }
      if(!a.dead&&a.x>384&&++g.misses>=45){g.miss();g.misses=0}
    }
    for(const a of g.bad){
      if(a.track>0){a.track--;const r=g.aim(a.x,a.y);a.dx=a.dx*.96+.08*Math.cos(r);a.dy=a.dy*.96+.08*Math.sin(r)}
      a.x+=a.dx;a.y+=a.dy;
    }
    for(const p of g.players)if(p.hp){
      for(const a of g.bad)if(!a.dead&&Math.hypot(p.x-a.x,p.y-a.y)<8){a.dead=true;g.damage(p)}
      for(const e of g.foes)if(!e.dead&&Math.abs(p.x-e.x)<15&&
          (e.kind==='node'?p.y>=e.top-4&&p.y<=e.bottom+4:Math.abs(p.y-e.y)<14))g.damage(p);
      if(b&&Math.hypot(p.x-b.x,p.y-b.y)<34)g.damage(p);
    }
    const visible=a=>!a.dead&&a.x>-18&&a.x<510&&a.y>-20&&a.y<260;
    this.items=this.items.filter(visible);g.shots=g.shots.filter(a=>a.x<386&&visible(a));g.foes=g.foes.filter(visible);g.bad=g.bad.filter(visible);
  }
}
if(typeof module!=='undefined')module.exports=Wing;
