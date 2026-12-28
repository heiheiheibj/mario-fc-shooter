'use strict';
const mixLimit=(v,a,b)=>Math.max(a,Math.min(b,v));
const closeXY=(a,b,w,h)=>Math.abs(a.x-b.x)<w&&Math.abs(a.y-b.y)<h;
const livePlayers=g=>g.players.filter(p=>p.hp);
function failStage(g){
  if(g.state==='play'&&!g.finish){g.state='lost';g.menu=0;g.sound('lost')}
}
function nextCell(a,k){
  const x=Math.round((a.x-32)/20),y=Math.round((a.y-20)/20);
  return k?{x:x+k.x,y:y+(k.x?0:k.y)}:{x,y};
}
class Mix{
  constructor(g){
    this.mix=true;this.cam=0;this.value=0;this.timer=0;this.items=[];
    const mode=g.mode;
    for(const p of g.players){
      Object.assign(p,{x:g.count===1?192:136+112*p.i,y:193,vx:0,vy:0,dir:[0,-1],ammo:5});
      if(mode==='tank'){p.x=p.i?256:128;p.y=192}
      if(mode==='bombs'){p.x=p.i?312:72;p.y=100}
      if(mode==='range')p.y=116;
      if(mode==='soccer')p.y=90;
      if(mode==='breaker')p.y=217;
    }
    if(mode==='race'){
      this.goal=3550;this.offset=0;this.speed=2;this.spawnAt=0;
      for(let i=0;i<3;i++)g.foes.push({lane:[-2,1,0][i],y:87-i*84,skin:i});
    }else if(mode==='breaker'){
      this.bricks=[];
      for(let j=0;j<4;j++)for(let i=0;i<10;i++){
        if((j===0||j===3)&&(i===0||i===9))continue;
        this.bricks.push({x:39+i*34,y:33+j*15,color:j});
      }
      this.balls=g.players.map(p=>({owner:p.i,x:p.x,y:205,dx:0,dy:0}));
    }else if(mode==='tank'){
      this.goal=8;this.base=5;this.wall=0;this.sent=0;this.blocks=[];
      for(const x of [48,96,160,224,288,336])for(const y of [64,80,128,144]){
        this.blocks.push({x,y,steel:(x===160||x===224)&&y===80});
      }
      for(const x of [64,80,176,192,208,304,320])this.blocks.push({x,y:112});
      for(let i=0;i<3;i++)this.deploy(g);
    }else if(mode==='balloon'){
      this.goal=6;this.timer=60*48;
      for(let j=0;j<3;j++)g.foes.push({x:82+134*j,y:52+j*62,dir:j%2?-1:1});
      this.items=[{x:117,y:53},{x:255,y:23}];this.sent=2;
    }else if(mode==='bombs'){
      this.goal=3;this.blasts=[];this.charges=[];
      this.grid=[
        '#################',
        '#..T..+...+..T..#',
        '#.#.#.#.#.#.#.#.#',
        '#....+..+..+....#',
        '#...#.#.#.#.#...#',
        '#...+.......+...#',
        '#.#.#.#.#.#.#.#.#',
        '#...+.......+...#',
        '#.#.#.#.#.#.#.#.#',
        '#..+...+.T...+..#',
        '#################'
      ].map(s=>s.split(''));
      this.timer=60*65;
    }else if(mode==='range'){
      this.goal=12;this.timer=60*43;this.sent=0;
      for(let j=0;j<3;j++)this.bird(g,50+j*108);
    }else if(mode==='soccer'){
      this.goal=5;this.timer=60*35;this.keeper=192;this.result=0;
    }
  }
  step(g,inputs){
    this[g.mode](g,inputs);
    if(this.goal&&this.value>=this.goal){
      if(g.mode==='balloon'){g.mark('rescue');g.mark('peach')}
      g.finishLevel();
    }
    if(this.timer&&!--this.timer)failStage(g);
    if(!g.finish&&this.timer>0&&this.timer<=300&&this.timer%60===0)g.sound('tick');
  }
  bend(y){
    return 192+Math.sin((this.offset-y)*.0036)*46+Math.sin((this.offset-y)*.0071)*16;
  }
  race(g,inputs){
    const team=livePlayers(g).map(p=>inputs[p.i]);
    const target=team.some(k=>k.jump)?1.36:team.some(k=>k.fire)?4.7:2.75;
    this.speed+=(target-this.speed)*.06;this.offset+=this.speed;this.value=Math.floor(this.offset);
    if(g.tick%6===1)g.sound('engine',this.speed);
    if(target<2&&this.speed>3.7)g.sound('skid');
    if(this.value>=this.spawnAt&&this.value<this.goal-250){
      this.spawnAt=this.value+146;
      const i=Math.floor(this.offset/146);
      g.foes.push({lane:[-1,2,-2,0,1,2,0,-2,1][i%9],y:-21,skin:i%3});
    }
    for(const a of g.foes){
      a.y+=Math.max(.75,this.speed-1.14);a.x=this.bend(a.y)+a.lane*39;
      if(a.y>259){a.dead=true;g.points(100);g.sound('pass',this.speed,a.lane*.45)}
    }
    for(const p of livePlayers(g)){
      const k=inputs[p.i];
      p.y=mixLimit(p.y+k.y*1.6,98,216);p.vx+=(k.x*3.4-p.vx)*.34;p.x+=p.vx;
      const x=this.bend(p.y);
      if(Math.abs(p.x-x)>97){
        g.damage(p);p.x=x+Math.sign(p.x-x)*85;p.vx=0;this.speed=1;
      }
      for(const a of g.foes)if(!a.dead&&closeXY(p,a,21,33)&&!p.inv){
        g.damage(p);g.effect(a.x,a.y);a.dead=true;this.speed=.9;
      }
    }
    g.foes=g.foes.filter(a=>!a.dead);
  }
  breaker(g,inputs){
    for(const p of livePlayers(g)){
      const k=inputs[p.i];
      if(p.wide)p.wide--;
      if(k.jump&&!p.bomb){p.wide=172;p.bomb=400;g.sound('up')}
      p.radius=p.wide?50:g.count===2?24:29;
      p.x=mixLimit(p.x+k.x*4.8,12+p.radius,372-p.radius);
    }
    for(const a of this.balls){
      const p=g.players[a.owner];
      if(!p.hp)continue;
      if(!a.dy){
        a.x=p.x;a.y=p.y-10;
        if(inputs[p.i].fire){a.dy=-3.6;a.dx=p.i?-1.6:1.6;g.sound('launch')}
        continue;
      }
      const oldY=a.y;
      a.x+=a.dx;a.y+=a.dy;
      if(a.x<16||a.x>368){a.dx*=-1;a.x=mixLimit(a.x,16,368);g.sound('rim',0,a.x/192-1)}
      if(a.y<12){a.dy=Math.abs(a.dy);a.y=12;g.sound('rim',1,a.x/192-1)}
      if(a.dy>0&&oldY<209&&a.y>=209){
        const bat=livePlayers(g).find(q=>Math.abs(q.x-a.x)<=q.radius+4);
        if(bat){
          a.dy=-3.65;a.dx=mixLimit((a.x-bat.x)*3.5/bat.radius,-3.9,3.9);
          if(Math.abs(a.dx)<.65)a.dx=a.dx<0?-.65:.65;
          a.y=208;g.sound('bat',Math.abs(a.dx),a.x/192-1);
        }
      }
      if(a.y>245){p.inv=0;g.damage(p);a.dx=a.dy=0;continue}
      const brick=this.bricks.find(q=>closeXY(q,a,20,10));
      if(brick){
        if(Math.abs(brick.y-oldY)>=9)a.dy*=-1;else a.dx*=-1;
        g.effect(brick.x,brick.y,.62);g.kill(120);g.sound('brick',brick.color,brick.x/192-1);
        this.bricks.splice(this.bricks.indexOf(brick),1);
        if(!this.bricks.length){g.finishLevel();return}
      }
    }
  }
  deploy(g){
    const j=this.sent++;
    g.foes.push({x:[192,64,320,192,320,64,192,64][j],y:20,dir:[0,1],gun:63+j*11,hp:j<4?1:2,flash:0});
  }
  tank(g,inputs){
    if(this.wall)this.wall--;
    if(this.sent<8&&g.foes.length<3&&g.tick%120===0)this.deploy(g);
    const move=(a,d,s)=>{
      const dest={x:mixLimit(a.x+d[0]*s,16,368),y:mixLimit(a.y+d[1]*s,15,224)};
      a.dir=d;
      if(this.blocks.some(q=>closeXY(dest,q,15,15)))return false;
      a.x=dest.x;a.y=dest.y;return true;
    };
    const shoot=(a,enemy)=>{
      const [dx,dy]=a.dir;
      (enemy?g.bad:g.shots).push({x:a.x+dx*9,y:a.y+dy*9,dx:dx*(enemy?1.65:4),dy:dy*(enemy?1.65:4),i:a.i});
    };
    for(const p of livePlayers(g)){
      const k=inputs[p.i];
      if(k.x||k.y)move(p,k.x?[k.x,0]:[0,k.y],1.65);
      if(k.fire&&!p.gun){p.gun=14;shoot(p,false);g.sound('cannon',0,p.x/192-1)}
      if(k.jump&&!p.bomb){this.wall=180;p.bomb=330;g.sound('shield')}
    }
    const baseHit=()=>{
      if(!this.wall){
        g.effect(192,215);this.base--;this.wall=68;g.shake=8;g.sound('hurt');
        if(!this.base)failStage(g);
      }
    };
    for(const e of g.foes){
      if(e.flash)e.flash--;
      const d=e.y<177||Math.abs(e.x-192)<1?[0,1]:[Math.sign(192-e.x),0];
      move(e,d,.44);
      if(--e.gun<=0){shoot(e,true);e.gun=132;g.sound('enemy',0,e.x/192-1)}
      for(const p of livePlayers(g))if(closeXY(p,e,15,15)){
        g.damage(p);e.y=Math.max(20,e.y-12);
      }
      if(e.y>201){baseHit();e.y=20}
    }
    for(const a of [...g.shots,...g.bad]){
      a.x+=a.dx;a.y+=a.dy;
      if(a.y<6||a.y>233||a.x<6||a.x>378){a.dead=true;continue}
      const block=this.blocks.find(q=>closeXY(a,q,10,10));
      if(block){
        g.sound(block.steel?'ricochet':'rubble',0,a.x/192-1);
        if(!block.steel)this.blocks.splice(this.blocks.indexOf(block),1);
        a.dead=true;g.effect(a.x,a.y,.4);continue;
      }
      if(a.i!==undefined){
        const e=g.foes.find(e=>!e.dead&&closeXY(e,a,12,12));
        if(e){
          a.dead=true;e.flash=6;
          if(!--e.hp){e.dead=true;this.value++;g.kill(350);g.effect(e.x,e.y);g.sound('boom')}
        }
      }else{
        if(Math.abs(a.x-192)<17&&a.y>192&&a.dy>0){a.dead=true;baseHit();continue}
        const p=livePlayers(g).find(p=>closeXY(a,p,10,10));
        if(p){g.damage(p);a.dead=true}
      }
    }
    g.foes=g.foes.filter(e=>!e.dead);g.shots=g.shots.filter(a=>!a.dead);g.bad=g.bad.filter(a=>!a.dead);
  }
  balloon(g,inputs){
    if(!(g.tick%143))this.items.push({x:[86,301,210,129,272][this.sent++%5],y:-12});
    for(const e of g.foes){e.x+=e.dir*1.18;if(e.x<14||e.x>370)e.dir*=-1}
    for(const a of this.items){a.y+=.56;a.x+=Math.sin(a.y*.056)*.35}
    for(const p of livePlayers(g)){
      const k=inputs[p.i];
      p.vx=mixLimit(p.vx*.956+k.x*.23,-3,3);
      if(k.fire&&g.tick%16===0)g.sound('flap');
      p.vy=mixLimit(p.vy+(k.jump?.27:k.fire?-.135:.081),-2.7,3.4);
      p.x=mixLimit(p.x+p.vx,13,371);p.y+=p.vy;
      if(p.y<36){p.y=36;p.vy=0}
      if(p.y>220){p.vy=-2.2;p.y=220;g.damage(p)}
      for(const e of g.foes)if(closeXY(e,p,18,17)){
        if(p.y<e.y-5&&p.vy>0){p.vy=-3;e.x=e.dir>0?13:371;g.kill(100);g.sound('stomp')}
        else g.damage(p);
      }
      for(const a of this.items)if(!a.dead&&closeXY(p,a,20,24)){
        a.dead=true;this.value++;g.kill(400);g.effect(a.x,a.y,.7,'#84ff70');g.sound('rescue',this.value);
      }
    }
    this.items=this.items.filter(a=>!a.dead&&a.y<245);
  }
  detonate(g,b){
    b.dead=true;g.sound('blast',0,(b.x-8)/8);g.shake=4;
    const flame=(x,y)=>{
      this.blasts.push({x,y,t:19});
      for(const a of this.charges)if(!a.dead&&a.x===x&&a.y===y)this.detonate(g,a);
    };
    flame(b.x,b.y);
    for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]])for(let i=1;i<=3;i++){
      const x=b.x+i*dx,y=b.y+i*dy,ch=this.grid[y][x];
      if(ch==='#')break;
      flame(x,y);
      if(ch!=='.'){
        if(ch==='T'){this.value++;g.kill(500);g.sound('up')}else g.points(60);
        this.grid[y][x]='.';break;
      }
    }
  }
  bombs(g,inputs){
    for(const p of livePlayers(g)){
      const k=inputs[p.i],cell=nextCell(p),dest=nextCell(p,k);
      p.walk=k.x||k.y;if(k.x)p.face=k.x;
      const cx=cell.x*20+32,cy=cell.y*20+20;
      if(k.x||k.y){
        if(k.x)p.y+=mixLimit(cy-p.y,-2,2);else p.x+=mixLimit(cx-p.x,-2,2);
        const open=this.grid[dest.y][dest.x]==='.';
        if(k.x&&p.y===cy&&(open||(p.x-cx)*k.x<0))p.x+=k.x*2;
        if(!k.x&&p.x===cx&&(open||(p.y-cy)*k.y<0))p.y+=k.y*2;
      }
      if(k.fire&&!p.gun&&this.charges.filter(a=>a.i===p.i).length<2&&!this.charges.some(a=>closeXY(a,cell,.5,.5))){
        this.charges.push({...cell,i:p.i,t:125});p.gun=21;g.sound('fuse');
      }
      const armed=this.charges.find(a=>a.i===p.i&&a.t<110);
      if(k.jump&&armed)armed.t=1;
    }
    for(const b of this.charges)if(!b.dead){
      if(!--b.t)this.detonate(g,b);
      else if([90,60,36,18,8].includes(b.t))g.sound('tick',125-b.t);
    }
    for(const a of this.blasts)for(const p of livePlayers(g))if(closeXY(nextCell(p),a,.5,.5))g.damage(p);
    this.blasts=this.blasts.filter(a=>--a.t);this.charges=this.charges.filter(a=>!a.dead);
  }
  bird(g,x){
    const j=this.sent++,dir=j%2?-1:1;
    g.foes.push({x:x??(dir>0?-12:396),y:48+j*43%111,dir,phase:j*1.43,dx:dir*(1+j%3*.3)});
  }
  range(g,inputs){
    for(const e of g.foes){
      e.x+=e.dx;e.y+=Math.sin(e.phase+g.tick*.045)*.83;
      if(e.x>411||e.x< -27)e.dead=true;
    }
    for(const p of livePlayers(g)){
      const k=inputs[p.i];
      p.x=mixLimit(p.x+3.65*k.x,5,379);p.y=mixLimit(p.y+3.65*k.y,8,225);
      if(p.reload){if(!--p.reload){p.ammo=5;g.sound('reload')}continue}
      if(k.jump&&!p.held&&p.ammo<5){p.reload=31;p.held=true;continue}
      p.held=k.jump;
      if(k.fire&&!p.gun){
        p.gun=14;g.sound('rifle',0,p.x/192-1);
        const e=g.foes.find(e=>!e.dead&&closeXY(p,e,20,19));
        if(e){e.dead=true;this.value++;g.effect(e.x,e.y);g.kill(250);g.sound('target')}
        else g.effect(p.x,p.y,.35);
        if(!--p.ammo)p.reload=55;
      }
    }
    g.foes=g.foes.filter(e=>!e.dead);
    if(g.foes.length<4&&g.tick%56===0)this.bird(g);
  }
  soccer(g,inputs){
    if(this.result)this.result--;
    this.keeper=192+Math.sin(g.tick*.052)*101;
    this.defender=192+Math.cos(g.tick*.043)*80;
    for(const p of livePlayers(g)){
      const k=inputs[p.i];
      p.x=mixLimit(p.x+k.x*3,70,314);p.y=mixLimit(p.y+k.y*2,56,125);
      if(!p.gun&&(k.fire||k.jump)){
        p.gun=61;g.sound('shoot',+k.jump);
        const x=g.count===1?192:p.i?237:147;
        this.items.push({start:x,x,y:208,tx:p.x,ty:p.y,i:p.i,t:0,loft:k.jump,duration:k.jump?45:28});
      }
    }
    for(const a of this.items){
      const u=++a.t/a.duration;
      a.x=a.start+(a.tx-a.start)*u;a.y=208+(a.ty-208)*u-(a.loft?60:12)*Math.sin(Math.PI*u);
      const block=!a.loft&&Math.abs(u-.5)<.018&&Math.abs(a.x-this.defender)<19;
      if(block||u>=1){
        a.dead=true;this.result=28;
        this.scored=!block&&Math.abs(a.x-this.keeper)>(a.ty<78?26:39);
        if(this.scored){this.value++;g.kill(450);g.sound('goal',this.value);g.effect(a.x,a.y,1.2)}
        else{g.sound('save');g.effect(a.x,a.y,.65,'#69f7ff')}
      }
    }
    this.items=this.items.filter(a=>!a.dead);
  }
}
if(typeof module!=='undefined')module.exports=Mix;
