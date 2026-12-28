'use strict';
const assert=require('node:assert/strict');
const Arcade=require('../src/arcade');
const drive=require('./pilot');
const runner=require('./runner');
const empty=new Set();
let cases=0;
function check(name,fn){fn();console.log('ok',++cases,name)}
function practice(s,count=1){
  const g=new Arcade();g.start(count,'practice',s);return g;
}
function controls(g){
  return g.mode==='vertical'?drive(g):g.mode==='maze'?runner.navigate(g):runner(g);
}
function step(g,n,input=empty){
  for(let i=0;i<n;i++)g.update(typeof input==='function'?input(g):input);
}
function play(g,limit=42000,until=()=>false){
  let t=0;
  while(g.state==='play'&&!until(g)&&++t<limit){
    g.update(controls(g));
    for(const p of g.players){
      assert(Number.isFinite(p.x)&&Number.isFinite(p.y));assert(p.hp>=0&&p.hp<=5);
    }
  }
  assert(t<limit,'timed out in '+g.mode+' '+g.stage);
}
for(const stage of [3,6,9,11,13]){
  check('pause, real defeat, retry and clear '+(stage+1),()=>{
    const g=practice(stage),p=g.players[0],mode=g.mode;
    g.pause();step(g,65,new Set(['KeyJ','KeyW','KeyD']));assert.equal(g.tick,0);g.pause();
    for(let t=0;t<3800&&g.state==='play';t++){
      const k=new Set();
      if(stage===3&&p.x<227||stage===9&&p.x<150)k.add('KeyD');
      if(stage===11&&p.x<9){k.add('KeyW');k.add('KeyK')}
      g.update(k);
    }
    assert.equal(g.state,'lost');assert.equal(p.hp,0);
    g.load(true);assert.equal(g.mode,mode);assert.equal(g.tick,0);assert.equal(g.players[0].hp,5);
    play(g,5200);assert.equal(g.state,'won');assert(g.score>0);assert(g.book['clear'+stage]);
    g.home();assert.equal(g.state,'title');assert.equal(g.world,null);
  });
}
for(const stage of [3])check('hidden pipe '+(stage+1),()=>{
  const g=practice(stage),w=g.world,p=g.players[0],pipe=w.floor.find(s=>s.open);
  for(let t=0;t<1900&&g.state==='play';t++){
    const keys=controls(g);
    if(p.x>=pipe.x+10){keys.delete('KeyD');keys.delete('KeyK');keys.add('KeyS')}
    g.update(keys);
  }
  assert.equal(g.state,'won');assert(g.hidden&&g.book['secret'+stage]);
});
check('checkpoint, collected items and power on retry',()=>{
  const g=practice(3);
  play(g,1200,g=>g.world.check>0);
  const w=g.world,p=g.players[0];
  w.take(g,p,{kind:'flower',id:'test'});
  assert(p.big&&p.flower);
  const coins=g.coins;
  assert(coins>0);const used=[...w.used];p.shield=0;p.inv=0;p.hp=1;g.damage(p);assert.equal(g.state,'lost');
  g.load(true);assert.equal(g.players[0].x,w.check);assert(g.players[0].big&&!g.players[0].flower);
  assert.equal(g.coins,coins);assert(!g.world.items.some(a=>used.includes(a.id)));
  play(g,2000);assert.equal(g.state,'won');
});
check('8-way shots, prone, supply capsules, partner respawn',()=>{
  const g=practice(6,2),[p,q]=g.players;
  step(g,1,new Set(['KeyD','KeyW','KeyJ','ArrowDown']));
  assert(g.shots[0].dx>0&&g.shots[0].dy<0);assert(q.duck);
  for(const kind of ['spread','laser','seek','rapid']){
    g.world.take(g,p,{kind,id:kind});assert.equal(p.weapon,kind);
  }
  p.hp=1;p.inv=p.shield=0;g.damage(p);assert.equal(p.hp,0);
  step(g,149);assert.equal(p.hp,0);step(g,1);assert(p.hp>0&&p.inv);
});
check('100 coins, unique portraits and co-op attack',()=>{
  const g=practice(0,2),[a,b]=g.players;
  g.coin(a,99);g.coin(b);assert.equal(b.lives,1);assert.equal(g.coins,0);
  for(let k=0;k<5;k++)g.collect(a,{kind:k});
  assert(g.book.set&&a.gpu&&a.bubble&&a.rocket&&a.trail&&a.lives);
  b.x=a.x+20;g.update(new Set(['KeyJ','KeyZ']));assert(g.link&&g.book.link);
});
check('break cloud wall, earn a chain, return to the same wave',()=>{
  const g=practice(0),p=g.players[0];
  step(g,446);
  const wall=g.wall;
  for(let i=0;i<3;i++)g.shots.push({x:wall.x,y:wall.y,dx:0,dy:0,i:0,amt:1});
  g.update(empty);assert(g.wall.open);
  p.x=g.wall.x;p.y=g.wall.y;const tick=g.tick,foes=g.foes;
  g.update(new Set(['KeyS']));assert.equal(g.mode,'bonus');assert(g.book.room);
  step(g,180,new Set(['KeyJ']));assert(g.world.crates.some(a=>a.dead));assert(g.combo>=5);
  while(g.mode==='bonus'&&g.tick<1980)g.update(empty);
  assert.equal(g.mode,'vertical');assert.equal(g.tick,tick);
  assert.equal(g.foes,foes);assert.equal(p,g.players[0]);assert(!g.wall);assert(g.coins>0);
});
check('maze gates block until authorized, secret walls and depth',()=>{
  const g=practice(11),m=g.world,p=g.players[0];
  p.x=6.6;p.y=1.5;
  assert.equal(m.cast(p.x,p.y,1,0).ch,'R');
  g.update(new Set(['KeyK']));assert.equal(m.tile(7,1),'R');
  m.keys.r=true;g.update(new Set(['KeyK']));assert.equal(m.tile(7,1),'.');
  p.x=1.5;p.y=5.5;m.angle=-Math.PI/2;g.update(new Set(['KeyJ']));
  assert.equal(m.tile(1,4),'.');assert(g.book.secret11);
});
check('flyer modules, clones, pulsed fire and breakable terrain',()=>{
  const g=practice(13,2),p=g.players[0];
  for(const kind of ['power','double','laser','shield','clone'])g.world.items.push({kind,x:p.x,y:p.y});
  g.update(empty);assert(p.power&&p.dual&&p.shield===2&&p.clone&&p.weapon==='laser');
  step(g,1,new Set(['KeyJ','KeyK','KeyZ']));assert(p.bomb>0);assert(g.shots.some(s=>s.laser));
  play(g,3800);assert.equal(g.state,'won');assert(g.book.secret13);
});
check('saved rush checkpoint resumes without overwriting full-run best',()=>{
  let data;
  const g=new Arcade(undefined,0,undefined,{},book=>{data=JSON.stringify(book)});
  g.start(1,'rush');play(g,5600,g=>g.leg===2);assert.equal(g.book.rushNext,2);
  const next=new Arcade(undefined,0,undefined,JSON.parse(data));next.start(1,'rush',0,true);
  assert.equal(next.leg,2);assert.equal(next.score,0);
  play(next);assert.equal(next.state,'won');assert.equal(next.book.rushNext,0);assert.equal(next.book.rushBest,8);
  assert(!next.book.rushScore);
});
for(const count of [1,2])for(const route of ['classic','adventure','rush','endless']){
  check(route+' '+count+'P full normal-input playthrough',()=>{
    const g=new Arcade();g.start(count,route);const seen=new Set();
    play(g,48000,g=>{seen.add(g.stage);return g.lap>0});
    assert(g.score===g.best&&g.best>0);
    if(route==='endless'){assert.equal(g.state,'play');assert.equal(g.lap,1);assert.equal(seen.size,16)}
    else assert.equal(g.state,'won');
    if(route==='classic')assert.equal(seen.size,3);
    if(route==='rush'){assert.equal(g.leg,7);assert.equal(g.book.rushBest,8);assert.equal(g.book.rushScore,g.score)}
    if(route==='adventure'){
      for(let j=0;j<=16;j++)assert(g.book['clear'+j]);
      assert(g.secretEnd&&g.book.ending&&g.book.rescue);
    }
    console.log('   ticks',g.elapsed,'score',g.score);
  });
}
