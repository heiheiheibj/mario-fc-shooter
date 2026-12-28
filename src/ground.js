'use strict';
// World x, feet y. Slabs may have a signed rise from their left to right edge.
const groundLib=typeof module==='undefined'?{VIEW,FIELD,clamp}:require('./arcade.js').lib;
const floorAt=(s,x)=>s.y+(s.rise||0)*groundLib.clamp((x-s.x)/s.w,0,1);
const inside=(s,x,r=0)=>x+r>=s.x&&x-r<=s.x+s.w;
const near=(p,e,w,h)=>Math.abs(p.x-e.x)<w&&Math.abs(p.y-e.y)<h;
const weapons=['spread','laser','seek','rapid'];
class Ground{
  constructor(g,prev){
    this.floor=[];this.items=[];this.ladders=[];this.gates=[];this.traps=[];this.crates=[];this.cam=0;
    this.tower=g.mode==='tower';this.run=g.mode==='run';this.bonus=g.mode==='bonus';
    this.variant=g.stage-(this.tower?9:this.run?6:3);
    this.length=384;this.check=prev?.check||0;this.used=prev?.used||new Set();
    if(this.tower)this.factory(g);
    else if(this.bonus)this.room(g);
    else this.road(g);
    this.items=this.items.filter(a=>!this.used.has(a.id));
    for(const s of this.floor)if(this.used.has('box'+s.x))s.type='used';
    g.players.forEach((p,i)=>{
      const x=(this.check||32)+i*(this.run?32:20);
      Object.assign(p,{x,y:this.tower?floorAt(this.floor[0],x):207,face:1,vy:0,ground:true,
        big:!!prev?.grown?.[i],weapon:prev?.gear?.[i]||g.copiedGun[i]||'basic'});
    });
    this.grown=g.players.map(p=>p.big);this.gear=g.players.map(p=>p.weapon);
    this.cam=groundLib.clamp(this.check-72,0,this.length-384);
  }
  slab(x,y,w,type='ground',rise=0,extra={}){
    const s={x,y,w,type,rise,...extra};this.floor.push(s);return s;
  }
  item(x,y,kind,time=0){this.items.push({x,y,kind,time,id:x+','+y+','+kind})}
  enemy(g,x,y,kind,hp=1){
    g.foes.push({x,y,base:y,ox:x,kind,hp,t:0,flash:0,dx:-1});
  }
  road(g){
    const v=this.variant;
    if(g.rush){this.slab(0,207,384);this.mecha(g);this.item(100,193,'spread');this.fake=this.slab(170,143,20,'fake');this.guestMedals(g,1);return}
    // Each row defines a different pattern of gaps, raised pipes and patrols.
    const plans=[
      [1536,[420,910,1280],[290,690,1120],[232,518,806,1040,1360]],
      [1664,[360,808,1212],[204,536,670,926,1064,1410],[294,459,743,993,1166,1340,1520]],
      [1856,[324,631,965,1260,1596],[240,504,835,1140,1468],[189,409,567,743,1048,1341,1551,1700]],
      [1490,[440,972],[],[401,513,566,695,831,1043]],
      [1640,[375,753,1100],[],[222,312,493,607,908,1035,1186]],
      [1780,[490,891,1194],[],[185,335,441,590,761,970,1090,1301]]
    ];
    const [length,holes,pipes,foes]=plans[v+(this.run?3:0)];
    this.length=length;this.mid=[590,711,894,625,821,936][v+(this.run?3:0)];
    let left=0;
    for(const x of holes){
      this.slab(left,207,x-left);left=x+36+v*4;
      for(let j=-2;j<=2;j++)this.item(x+21+j*17,135+j*j*7,'coin');
      if(!this.run)this.slab(x-85,198,24,'spring');
    }
    this.slab(left,207,length-left);
    foes.forEach((x,i)=>this.enemy(g,x,195,this.run?['soldier','turret','hopper'][(i+v)%3]:i%2?'beetle':'walker',this.run?3+v:1));
    if(this.run){
      if(!v&&!this.check)this.harbor(g);
      [104,v?340:386,606,855,length-330].forEach((x,i)=>this.item(x,187,weapons[(i+v)%4]));
      for(let i=0;i<4;i++){
        const x=187+i*(253+v*23);
        const top=!v&&!i?140:151;
        this.slab(x,top,88,'beam');this.item(x+35,top-24,i%2?'vacuum':'spinach');
        if(v)this.traps.push({x:x+92,y:204,offset:35*i});
      }
      this.gates.push({x:260,y:207,to:552,ty:207});
      this.fake=this.slab(length-520,190,20,'fake');
    }else{
      pipes.forEach((x,i)=>{
        const open=i===Math.floor(pipes.length/2);
        this.slab(x,207-(i%2?44:32),36,'pipe',0,{open});
      });
      [108,this.mid+(v?68:-40),length-(v===1?156:256)].forEach((x,i)=>{
        const y=143;
        for(let k=-1;k<=1;k++)this.slab(x+20*k,y,20,k?'brick':'box',0,{gift:['grow','flower','star'][i]});
        this.item(x+10,115,'coin');
      });
      this.slab(170,148,20,'hidden',0,{gift:'star'});
      for(const x of [355,735,length-333])this.slab(x,98,68,'cloud');
      this.fake=this.slab(57,143,20,'fake');
      for(let j=0;j<7;j++)this.item(65+j*20,180,'coin');
    }
    this.guestMedals(g,2);
  }
  harbor(g){
    // The two sentries share the opening screen, before the first checkpoint.
    // Keep them in the regular foe list so all weapons can target them.
    this.blockade=['bill','lance'].map((kind,i)=>{
      const x=i?310:215,hp=(i?14:16)*(g.count===2?3:1);
      const e={kind,raid:i,x,ox:x,y:191,feet:207,hp,max:hp,t:0,flash:0,face:-1,
        pose:'stand0',lastHit:[-10,-10]};
      g.foes.push(e);g.mark('met'+kind);return e;
    });
  }
  guard(g,e){
    const lance=e.raid===1,t=(e.t+(lance?36:0))%156;
    const roll=lance&&t>=45&&t<93,low=!lance&&t>=100&&t<150;
    const resting=t>=96||t<12;
    e.x=e.ox+(lance?1:-1)*Math.sin((t-12)*Math.PI/42)*(resting?0:32);
    e.feet=207-(roll?Math.round(68*Math.sin((t-45)*Math.PI/48)):0);
    e.y=e.feet-(low?8:roll?10:16);
    e.pose=roll?'roll'+((t>>2)%4):low?'low0':resting?'stand0':'run'+((t>>2)%6);
    e.halfHeight=low?8:roll?10:16;
    const [a,b]=g.players;
    const target=b?.hp&&(!a.hp||Math.abs(b.x-e.x)<Math.abs(a.x-e.x))?b:a;
    if(!target.hp)return;
    e.face=target.x<e.x?-1:1;
    e.warning=lance?t>=88&&t<113:t>=86&&t<108;
    if(lance?t===113:[108,120,132].includes(t)){
      const y=e.feet-(low?7:20),x=e.x+e.face*14;
      const angle=Math.atan2(target.y-target.height/2-y,target.x-x);
      g.volley(x,y,lance?3:1,angle,lance?.24:0,lance?2:2.45);
      e.muzzle=5;if(!lance)g.sound('enemy',0,e.x/192-1);
    }else if(e.muzzle)e.muzzle--;
  }
  hitGuard(g,e,i,amount){
    if(e.dead||e.t-e.lastHit[i]<5)return;
    e.lastHit[i]=e.t;e.flash=6;e.hp=Math.max(0,e.hp-amount);
    if(e.hp){g.sound('hit');return}
    e.dead=true;g.kill(600);g.effect(e.x,e.y,1.7);g.sound('down',1,e.x/192-1);
    if(this.blockade.every(a=>a.dead)){
      this.blockade=null;g.bad=[];g.mark('harborDuo');
      g.label(g.players[i],'封锁解除  向右前进','#8ef45b');g.sound('freed');
    }
  }
  guestMedals(g,count=1){
    if(g.stage===0)return;
    const slots=[];
    if(this.bonus){
      slots.push([191,118]);
    }else if(this.tower){
      const ys=[floorAt(this.floor[0],86)-24,floorAt(this.floor[1],250)-24,floorAt(this.floor[2],112)-24];
      slots.push([86,ys[0]],[250,ys[1]],[112,ys[2]]);
    }else{
      [this.length*.28,this.length*.62].forEach(x=>{
        const s=this.floor.find(a=>a.type==='ground'&&x>=a.x&&x<=a.x+a.w);
        slots.push([x,s?floorAt(s,x)-30:170]);
      });
    }
    slots.slice(0,count).forEach(([x,y],i)=>this.item(x,y,'medal'+g.randomMedal(i)));
  }
  factory(g){
    for(let i=0;i<4;i++){
      const sign=i%2?1:-1,s=this.slab(6,216-54*i-4*sign,372,'girder',8*sign);
      const x=[307,58,285][i]+(this.variant?(i===1?45:-52):0);
      if(i<3){
        this.ladders.push({x,from:i,to:i+1});
        const tx=[108,252,125][i];
        this.gates.push({x:tx,y:floorAt(s,tx),to:tx,ty:0,layer:i+1});
        this.traps.push({x:tx+18,y:floorAt(s,tx+18),offset:i*43});
      }
      const bx=[215,145,220,195][i];
      this.item(bx,floorAt(s,bx)-13,'time',600+360*i);
    }
    this.gates.push({x:156,y:floorAt(this.floor[3],156),to:308,ty:floorAt(this.floor[3],308)});
    this.fake=this.slab(189,197,18,'fake');
    this.goal=347;
    const hp=(g.count===2?22:14)+this.variant*4;
    g.boss={x:51,y:33,hp,max:hp,t:0,flash:0,kind:'bear'};
    this.item(345,189,'spinach');
    this.guestMedals(g,2);
  }
  room(g){
    this.slab(0,207,384);this.slab(18,151,150,'beam');this.slab(216,151,150,'beam');this.slab(108,98,168,'beam');
    for(const s of this.floor)for(let x=s.x+22;x<s.x+s.w-10;x+=30){
      this.crates.push({x,y:s.y-11,t:0});
      this.item(x,s.y-38,'coin');
    }
    g.mark('fuse');
    this.guestMedals(g,1);
  }
  mecha(g){
    const hp=(32+this.variant*9)*(g.count===2?1.6:1);
    g.boss={kind:'mecha',x:this.length-64,y:172,t:0,hp,max:hp,flash:0,
      lastImpact:[-8,-8],parts:[{x:-31,y:20,hp:8},{x:-31,y:-18,hp:6}]};
    g.sound('alert');
  }
  take(g,p,a){
    a.dead=true;this.used.add(a.id);
    if(typeof a.kind==='string'&&a.kind.startsWith('medal')){g.collect(p,a);return}
    if(a.kind==='coin'){g.coin(p);return}
    g.mark(a.kind);g.sound('up');g.points(150);
    const names={grow:'长大',flower:'火焰花',star:'无敌星',time:'限时奖励 +500',spread:'散弹',laser:'激光',
      seek:'追踪弹',rapid:'快速射击',spinach:'菠菜强化',vacuum:'吸入复制'};
    g.label(p,names[a.kind],'#ffdf29');
    if(a.kind==='grow'||a.kind==='flower'){p.big=this.grown[p.i]=true;if(a.kind==='flower')p.flower=true}
    if(a.kind==='star'||a.kind==='spinach'){
      p.star=370;p.inv=Math.max(p.inv,370);
      if(a.kind==='spinach')p.ally=130;
    }
    if(a.kind==='time')g.points(500);
    if(weapons.includes(a.kind))p.weapon=this.gear[p.i]=a.kind;
    if(a.kind==='vacuum'){
      const foe=g.foes.filter(e=>!e.dead&&e.raid===undefined).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
      if(foe){foe.dead=true;g.effect(foe.x,foe.y);p.copy=400;p.copied=foe.kind==='turret'?'laser':foe.kind==='hopper'?'spread':'rapid'}
    }
  }
  break(g,p,s){
    if(s.type==='fake'){
      s.dead=true;g.discover();g.coin(p,10);g.effect(s.x+9,s.y);g.label(p,'暗墙发现 +10','#69f7ff');
    }else if(s.type==='brick'&&p.big){s.dead=true;g.effect(s.x+10,s.y);g.points(50);g.sound('rubble')}
    else if(s.type==='box'||s.type==='hidden'){
      s.type='used';this.take(g,p,{kind:s.gift,id:'box'+s.x});g.effect(s.x+10,s.y,.7,'#ffdf29');
    }else if(s.type==='brick'&&!s.bump){g.coin(p);s.bump=true}
  }
  move(g,p,k){
    const pressed=k.jump&&!p.held;p.held=k.jump;
    const ladder=this.ladders.find(l=>Math.abs(l.x-p.x)<11&&p.y<=floorAt(this.floor[l.from],l.x)+4&&p.y>=floorAt(this.floor[l.to],l.x)-4);
    if(k.y&&ladder&&!p.climb&&Math.abs(p.vy)<2){
      const top=floorAt(this.floor[ladder.to],ladder.x),bottom=floorAt(this.floor[ladder.from],ladder.x);
      if(k.y<0&&p.y>top+1||k.y>0&&p.y<bottom-1)p.climb=ladder;
    }
    if(p.climb){
      const l=p.climb,top=floorAt(this.floor[l.to],l.x),bottom=floorAt(this.floor[l.from],l.x);
      p.x=l.x;p.y+=k.y*1.6;p.vy=0;p.ground=false;
      if(k.y&&g.tick%10===0)g.sound('rung');
      if(p.y<=top||p.y>=bottom){p.y=groundLib.clamp(p.y,top,bottom);p.climb=null;p.ground=true}
      if(pressed)p.climb=null;
    }
    p.duck=this.run&&k.y>0&&!k.x&&p.ground;
    p.height=p.duck?14:this.run&&p.ground?30:p.big?27:18;
    if(!p.climb){
      if(k.x)p.face=k.x;
      p.walk=k.x;
      if(pressed)p.buffer=7;
      if(p.ground)p.grace=5;
      if(p.buffer&&p.grace){
        p.vy=this.tower?-5:-6.95;p.buffer=p.grace=0;p.ground=false;g.sound('jump');
      }
      if(p.buffer)p.buffer--;if(p.grace)p.grace--;
      let x=p.x+k.x*(this.run?2.32:2.12);
      for(const s of this.floor)if(s.type==='pipe'&&p.y>s.y+1&&inside(s,x,7)){
        x=p.x<s.x?s.x-7:s.x+s.w+7;
      }
      p.x=groundLib.clamp(x,this.cam+9,this.blockade?368:this.length-(this.run?120:10));
      p.vy=Math.min(8,p.vy+.32);
      let y=p.y+p.vy,land=null;
      for(const s of this.floor){
        if(s.dead||!inside(s,p.x,6))continue;
        const top=floorAt(s,p.x);
        if(p.vy<0&&['brick','hidden','box','used','fake'].includes(s.type)&&p.y-p.height>=top+19&&y-p.height<top+19){
          this.break(g,p,s);y=top+19+p.height;p.vy=.2;continue;
        }
        if(s.type==='hidden'||s.dead)continue;
        if(p.vy>=0&&p.y<=top+1&&y>=top){land=s;y=top}
      }
      p.y=y;p.ground=!!land;
      if(land){
        if(p.vy>2.8&&land.type!=='spring')g.sound('land');
        p.vy=0;
        if(land.type==='spring'){p.vy=-8.9;p.ground=false;g.sound('spring')}
        if(land.open&&k.y>0){g.finishLevel(true);return}
      }
      if(p.y>270){
        p.inv=0;g.damage(p);
        let safe=this.floor.find(s=>s.type==='ground'&&s.x>p.x-70);
        p.x=safe?safe.x+15:Math.max(this.cam+16,this.check||28);p.y=166;p.vy=0;
      }
    }
    if(k.y>0&&!p.portal&&!this.blockade)for(const gate of this.gates)if(near(p,gate,13,8)){
      p.x=gate.to;p.y=gate.layer?floorAt(this.floor[gate.layer],gate.to):gate.ty;
      p.portal=50;p.climb=null;p.vy=0;p.ground=true;g.sound('portal');break;
    }
    for(const a of this.items)if(!a.dead&&Math.abs(a.x-p.x)<14&&a.y>p.y-p.height-10&&a.y<p.y+7)this.take(g,p,a);
    for(const trap of this.traps)if((g.tick+trap.offset)%130>94&&near(p,trap,11,10))g.damage(p);
    if(k.fire&&!p.gun)this.fire(g,p,k);
    if(this.tower&&p.y<72&&p.x>=this.goal-10&&g.boss.dead){
      if(this.variant){g.mark('rescue');g.mark('peach')}
      g.finishLevel();
    }
    if(!this.run&&!this.tower&&!this.bonus&&p.x>=this.length-72)g.finishLevel();
  }
  fire(g,p,k){
    const gun=p.copy?p.copied:p.weapon;
    const long=this.run||this.tower||p.flower||p.star||g.link;
    p.gun=gun==='rapid'?5:long?10:14;p.pose=8;
    if(this.bonus){
      const box=this.crates.find(c=>!c.t&&!c.dead&&near(p,c,44,24));
      if(box){box.t=6;g.sound('bomb')}return;
    }
    const aim=this.run&&!p.duck&&(k.x||k.y)?Math.atan2(k.y,k.x):p.face<0?Math.PI:0;
    p.aim=aim;
    for(const d of gun==='spread'?[-.25,0,.25]:[0]){
      const speed=gun==='laser'?7:4.7;
      g.shots.push({x:p.x,y:p.y-p.height*.6,dx:Math.cos(aim+d)*speed,dy:Math.sin(aim+d)*speed,
        i:p.i,ttl:long?90:6,amt:g.link||gun==='laser'||p.star?2:1,gun:long?p.flower?'fire':gun:'punch'});
    }
    g.sound(!long?'swing':p.flower?'fireball':weapons.includes(gun)?gun:'pop',0,(p.x-this.cam)/192-1);
  }
  boss(g){
    const b=g.boss;
    if(!b||b.dead)return;
    b.t++;if(b.flash)b.flash--;
    const rate=this.tower?130-25*this.variant:96-12*this.variant;
    const cycle=this.tower?b.t%rate:(b.t+rate-49)%rate;
    b.warning=cycle>=rate-25;
    if(this.tower){
      if(!(b.t%rate)){
        const high=b.t%(rate*3)!==0;
        if(high){this.enemy(g,79,0,'barrel');Object.assign(g.foes.at(-1),{layer:3,dx:1,y:43});g.sound('barrel')}
        else{
          g.shake=9;g.sound('quake');
          for(const s of this.floor)g.bad.push({x:64,y:floorAt(s,64)-4,dx:2.3,dy:0,s});
        }
      }
    }else if(!cycle){
      g.volley(b.x-18,b.y+17,3,Math.PI,.28,1.85);
      for(const part of b.parts)if(part.hp>0)g.volley(b.x+part.x,b.y+part.y,1,g.aim(b.x,b.y),0,2.1);
    }
  }
  foe(g,e){
    if(e.dead||e.x>this.cam+408)return;
    if(this.blockade&&e.raid===undefined)return;
    e.t++;if(e.flash)e.flash--;
    if(e.raid!==undefined)this.guard(g,e);
    else if(e.kind==='barrel'){
      e.x+=e.dx*(1.53+this.variant*.22);e.y=floorAt(this.floor[e.layer],e.x)-9;
      if(e.x<12||e.x>372){
        if(--e.layer<0){e.dead=true;return}
        e.dx*=-1;e.x=groundLib.clamp(e.x,13,371);
      }
      for(const t of this.traps)if((g.tick+t.offset)%130>94&&near(t,e,10,16)){
        e.dead=true;g.kill(120);g.effect(e.x,e.y);return;
      }
    }else{
      if(e.kind!=='turret')e.x=e.ox+Math.sin(e.t*.029)*31;
      if(e.kind==='hopper')e.y=e.base-Math.max(0,Math.sin(e.t*.047))*55;
      if(this.run){
        e.warning=e.t%124>99;
        if(e.t%124===0)g.volley(e.x,e.y-4,1,e.kind==='turret'?Math.PI:g.aim(e.x,e.y),0,1.84);
      }
    }
    for(const p of g.players)if(p.hp&&Math.abs(e.x-p.x)<15&&p.y>e.y-(e.halfHeight||11)&&p.y-p.height<e.y+(e.halfHeight||10)){
      if(e.raid!==undefined&&p.star){this.hitGuard(g,e,p.i,2);continue}
      if(p.star||!this.run&&p.vy>0&&p.y<=e.y+1){
        e.dead=true;g.kill(160);g.effect(e.x,e.y);g.sound(p.star?'boom':'stomp');if(!p.star)p.vy=-4.4;
      }else g.damage(p);
    }
  }
  shots(g){
    const b=g.boss;
    for(const a of g.shots){
      if(a.gun==='seek'){
        const e=g.foes.find(e=>!e.dead&&e.x>a.x)||b;
        if(e)a.dy=groundLib.clamp((e.y-a.y)*.11,-3,3);
      }
      a.x+=a.dx;a.y+=a.dy;
      if(this.fake&&!this.fake.dead&&near(a,{x:this.fake.x+9,y:this.fake.y+10},12,13)){
        this.break(g,g.players[a.i],this.fake);a.dead=true;continue;
      }
      for(const e of g.foes)if(!e.dead&&(!this.blockade||e.raid!==undefined)&&near(a,e,13,e.halfHeight?e.halfHeight+3:13)){
        if(e.raid!==undefined){this.hitGuard(g,e,a.i,a.amt);a.dead=true;break}
        e.flash=4;a.dead=true;
        if((e.hp-=a.amt)<=0){e.dead=true;g.kill(180);g.effect(e.x,e.y);g.sound('boom');g.misses=0}
        break;
      }
      if(!a.dead&&b&&!b.dead&&near(a,b,this.tower?22:41,this.tower?21:36)){
        a.dead=true;b.flash=4;
        const part=b.parts?.find(q=>q.hp>0&&near(a,{x:b.x+q.x,y:b.y+q.y},17,16));
        if(part){
          if((part.hp-=a.amt)<=0){g.effect(a.x,a.y,1.6);g.points(300);g.sound('boom')}
        }else if(!this.run||b.t-b.lastImpact[a.i]>=8){
          if(this.run)b.lastImpact[a.i]=b.t;
          b.hp-=a.amt;
          if(b.hp>0){g.sound('hit');continue}
          b.dead=true;g.effect(b.x,b.y,2.7);g.sound('crash');g.bad=[];g.foes=[];g.points(1000);
          if(this.run){
            const copy=['laser','seek','rapid'][this.variant];
            g.mark('copy');g.copiedGun[a.i]=copy;g.players[a.i].weapon=copy;
            g.finishLevel();
          }
          else g.label(g.players[a.i],'前往右侧救援','#69f7ff');
        }
      }
      if(!a.dead&&(--a.ttl<=0||a.x<this.cam||a.x>this.cam+384||a.y<0||a.y>240)){
        a.dead=true;if(this.run&&++g.misses>=15){g.miss();g.misses=0}
      }
    }
    for(const a of g.bad){
      a.x+=a.dx;a.y+=a.dy;if(a.s)a.y=floorAt(a.s,a.x)-4;
      for(const p of g.players)if(p.hp&&Math.abs(a.x-p.x)<8&&a.y>=p.y-p.height&&a.y<p.y+2){g.damage(p);a.dead=true;break}
    }
    g.shots=g.shots.filter(a=>!a.dead);
    g.bad=g.bad.filter(a=>!a.dead&&a.x>=this.cam&&a.x<=this.cam+384&&a.y>0&&a.y<240);
  }
  step(g,inputs){
    for(const p of g.players)if(p.hp){
      if(p.pose)p.pose--;if(p.ally)p.ally--;this.move(g,p,inputs[p.i]);if(g.finish||g.state!=='play')return;
    }
    const lead=Math.max(...g.players.filter(p=>p.hp).map(p=>p.x));
    if(this.mid&&!this.check&&lead>=this.mid){
      this.check=this.mid;g.sound('checkpoint');g.label(g.players[0],'检查点','#69f7ff');
    }
    if(!this.blockade)this.cam=groundLib.clamp(lead-140,this.cam,this.length-384);
    for(const p of g.players)if(p.x<this.cam+8){p.x=this.cam+15;p.y=160;p.vy=0}
    if(this.run&&!g.boss&&this.cam>=this.length-385)this.mecha(g);
    if(this.bonus){
      for(const a of this.crates)if(a.t&&!--a.t){
        a.dead=true;g.effect(a.x,a.y,1.4);g.sound('boom');g.kill(100);g.coin(g.players[0],3);
        for(const b of this.crates)if(!b.dead&&!b.t&&near(a,b,36,18))b.t=7;
      }
      if(this.crates.every(a=>a.dead)||g.tick>=1800)g.finishLevel();
    }
    this.boss(g);
    for(const e of g.foes)this.foe(g,e);
    this.shots(g);
    g.foes=g.foes.filter(a=>!a.dead&&a.x>this.cam-40);
    this.items=this.items.filter(a=>!a.dead&&(!a.time||a.time>g.tick));
  }
}
if(typeof module!=='undefined')module.exports=Ground;
