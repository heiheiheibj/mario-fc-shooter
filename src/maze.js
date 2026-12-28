'use strict';
const MAZES=[
  [
    '###############',
    '#S...r.R....g.#',
    '###.####.####.#',
    '#c#....#.b..#.#',
    '#?####.######.#',
    '#....#.g......#',
    '##.#.#######B##',
    '#..#......#...#',
    '#.#######.#.###',
    '#E....k...g...#',
    '###############'
  ],[
    '#################',
    '#S...g..#..c#..E#',
    '###.###.#.#?#.###',
    '#...#r..#.#...k.#',
    '#.#######B#####.#',
    '#...R...#.....#.#',
    '###.###.#####.#.#',
    '#...#.#.....#.#.#',
    '#.###.#####.#.#.#',
    '#...#...b.#.#.Q.#',
    '###.#.###.#.###.#',
    '#c....#g....g...#',
    '#################'
  ]
];
const locked={R:'r',B:'b',E:'k'};
const keyNames={r:'红钥匙',b:'蓝钥匙',k:'出口卡',c:'宝箱 +500'};
class Maze{
  constructor(g){
    this.v=g.stage-11;this.map=MAZES[this.v].map(s=>s.split(''));this.angle=0;this.items=[];this.keys={};
    this.fire=0;this.alert=0;this.note=0;this.w=this.map[0].length;this.h=this.map.length;
    this.map.forEach((row,j)=>row.forEach((ch,i)=>{
      if('#RB?E.'.includes(ch))return;
      const x=i+.5,y=j+.5;
      if(ch==='S')for(const p of g.players)Object.assign(p,{x,y});
      else if('gQ'.includes(ch)){
        const e={x,y,kind:ch,t:0,hp:ch==='Q'?13:3,max:13,flash:0};
        if(ch==='Q')g.boss=e;g.foes.push(e);
      }else this.items.push({x,y,kind:ch});
      row[i]='.';
    }));
    if(g.stage>0){
      const cells=[];
      this.map.forEach((row,j)=>row.forEach((ch,i)=>{if(ch==='.'&&((i+j*3)%7===0))cells.push({x:i+.5,y:j+.5})}));
      cells.slice(0,g.stage%2?1:2).forEach((cell,i)=>this.items.push({x:cell.x,y:cell.y,kind:'medal'+g.randomMedal(i)}));
    }
  }
  tile(x,y){return this.map[Math.floor(y)]?.[Math.floor(x)]||'#'}
  // DDA returns camera-space depth when dx,dy lie on the camera plane.
  cast(x,y,dx,dy){
    let i=Math.floor(x),j=Math.floor(y),side,d;
    const sx=dx<0?-1:1,sy=dy<0?-1:1,ux=1/Math.max(Math.abs(dx),1e-8),uy=1/Math.max(Math.abs(dy),1e-8);
    let tx=(dx<0?x-i:i+1-x)*ux,ty=(dy<0?y-j:j+1-y)*uy;
    for(let step=0;step<40;step++){
      if(tx<ty){d=tx;tx+=ux;i+=sx;side=0}else{d=ty;ty+=uy;j+=sy;side=1}
      const ch=this.map[j]?.[i]||'#';
      if(ch!=='.'){
        const u=side?x+dx*d:y+dy*d;
        return {ch,i,j,side,d,u:u-Math.floor(u)};
      }
    }
    return {ch:'#',i,j,d:40,side:0,u:0};
  }
  say(g,p,msg){
    if(this.note)return;
    this.note=79;g.label(p,msg,'#69f7ff');g.labels.at(-1).t=78;
  }
  interact(g,p,dx,dy,fire){
    const a=this.cast(p.x,p.y,dx,dy);
    if(a.d>1.36)return;
    if(a.ch==='?'){
      if(fire){
        this.map[a.j][a.i]='.';g.discover();g.sound('crash');g.points(300);this.say(g,p,'隐藏房间');
      }
    }else if(locked[a.ch]){
      if(!this.keys[locked[a.ch]])this.say(g,p,'需要'+keyNames[locked[a.ch]]);
      else if(a.ch==='E'){
        if(!this.keys.r||!this.keys.b)this.say(g,p,'需要红蓝钥匙');
        else if(g.boss&&!g.boss.dead)this.say(g,p,'先摧毁要塞核心');
        else g.finishLevel();
      }else{
        this.map[a.j][a.i]='.';g.points(200);g.sound('door');this.say(g,p,'闸门开启');
      }
    }
  }
  step(g,inputs){
    if(this.alert)this.alert--;if(this.note)this.note--;if(this.fire)this.fire--;
    const p=g.players.find(p=>p.hp);if(!p)return;
    const k=inputs[p.i],q=inputs[1-p.i]||{};
    this.angle+=(k.x||q.x||0)*.045;
    const dx=Math.cos(this.angle),dy=Math.sin(this.angle),v=-(k.y||q.y||0)*.061;
    const allowed=(x,y)=>[-.17,.17].every(a=>[-.17,.17].every(b=>this.tile(x+a,y+b)==='.'));
    if(allowed(p.x+dx*v,p.y))p.x+=dx*v;
    if(allowed(p.x,p.y+dy*v))p.y+=dy*v;
    for(const ally of g.players){ally.x=p.x;ally.y=p.y}
    for(const a of this.items)if(!a.dead&&Math.hypot(a.x-p.x,a.y-p.y)<.52){
      if(typeof a.kind==='string'&&a.kind.startsWith('medal'))g.collect(p,a);
      else if(a.kind==='c'){g.points(500);g.coin(p,10);p.hp=Math.min(5,p.hp+1)}
      else {this.keys[a.kind]=true;g.points(350)}
      g.mark('key'+a.kind);a.dead=true;this.note=0;this.say(g,p,keyNames[a.kind]);g.sound(a.kind==='c'?'star':'key');
    }
    const firing=inputs.some((input,i)=>input.fire&&g.players[i].hp);
    if((k.jump||q.jump||firing)&&!p.gun){
      this.interact(g,p,dx,dy,firing);
      if(g.finish)return;
    }
    let target=null,dist=Infinity;
    for(const e of g.foes)if(!e.dead){
      if(e.flash)e.flash--;
      const x=e.x-p.x,y=e.y-p.y,d=Math.max(.01,Math.hypot(x,y));
      const visible=d<9&&this.cast(p.x,p.y,x/d,y/d).d>d-.05;
      e.warning=false;
      if(!visible)continue;
      if((x*dx+y*dy>0&&Math.abs(dx*y-dy*x)<.35+.055*d||d<.58)&&d<dist){target=e;dist=d}
      if(e.kind==='g'&&d>.78&&allowed(e.x-x/d*.014,e.y-y/d*.014)){e.x-=x/d*.014;e.y-=y/d*.014}
      e.t++;const rate=e.kind==='Q'?75:128;
      e.warning=e.t%rate>=rate-32;
      if(! (e.t%rate)){g.damage(p);this.alert=12;g.sound('enemy')}
    }
    if(firing&&!p.gun&&g.state==='play'){
      this.shooters=g.players.filter(a=>a.hp&&inputs[a.i].fire).map(a=>a.i);
      p.gun=11;this.fire=6;g.sound('echo');
      if(target){
        g.misses=0;target.flash=6;target.hp-=g.link?2:1;
        if(target.hp<=0){
          target.dead=true;g.kill(target===g.boss?1000:230);g.sound('boom');
          if(target===g.boss)this.say(g,p,'核心已击破');
        }
      }else if(++g.misses===18){g.miss();g.misses=0}
    }
  }
}
if(typeof module!=='undefined')module.exports=Maze;
