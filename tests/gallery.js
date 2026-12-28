'use strict';
const assert=require('node:assert/strict');
const Arcade=require('../src/arcade');
const runner=require('./runner');
const {LEVELS}=Arcade.lib;
let checks=0;
function check(name,run){run();console.log('ok',++checks,name)}
function play(stage,count=1){
  const g=new Arcade();g.start(count,'practice',stage-1);return g;
}
function step(g,t,...codes){
  const keys=new Set(codes);
  for(let j=0;j<t;j++)g.update(keys);
}
function versus(){
  const g=play(9,2);
  step(g,g.world.intro);
  return g;
}
check('one unique ruleset per gallery slot and separate legacy saves',()=>{
  assert.equal(new Set(LEVELS.slice(0,16).map(a=>a[1])).size,16);
  const g=new Arcade(undefined,0,undefined,{clear0:true,clear1:true,clear4:true,boss1:true,rushNext:5});
  assert(g.book.clear0&&!g.book.clear1&&!g.book.clear4&&g.book.clearlegacy4&&g.book.bosslegacy1);
  assert.equal(g.book.rushNext,5);
  g.start(1,'adventure');assert.deepEqual(g.course,Array.from({length:17},(_,i)=>i));
});
check('street combo, advancing throw and jump kick',()=>{
  const g=play(5),p=g.players[0],e=g.foes[0];
  e.x=p.x+33;step(g,26,'KeyJ');
  assert.equal(p.chain,2);assert(e.hp<e.max);
  const h=play(5),enemy=h.foes[0];enemy.x=h.players[0].x+19;
  step(h,5,'KeyD','KeyK');
  assert(enemy.thrown&&enemy.x<h.players[0].x);
  const f=play(5);step(f,6,'KeyW','KeyK');
  assert.equal(f.players[0].move.kind,'fly');assert(f.players[0].z>0);
});
check('belt depth, jumping, spin and gated scrolling',()=>{
  const g=play(6),p=g.players[0],e=g.foes[0];
  e.x=p.x+21;e.y=p.y+55;
  step(g,9,'KeyJ');assert.equal(e.hp,e.max);
  step(g,10);step(g,1,'KeyS','KeyJ');assert.equal(p.move.kind,'spin');
  step(g,39);step(g,10,'KeyK','KeyD');assert(p.z>0);
  assert.equal(g.world.cam,0);
  const h=play(6);
  for(let i=0;i<2000&&h.state==='play';i++)h.update(runner(h));
  assert.equal(h.state,'won');assert.equal(h.world.cam,490);assert.equal(h.world.wave,3);
});
check('facing, crossover, simultaneous blows and no co-op link in VS',()=>{
  const g=versus(),[a,b]=g.world.pair;
  a.x=164;b.x=197;step(g,8,'KeyJ','KeyZ');
  assert(!g.link&&!g.book.link);assert.equal(a.life,91);assert.equal(b.life,91);
  const h=versus(),[p,q]=h.world.pair;
  p.x=143;q.x=180;step(h,32,'KeyD','KeyW');
  assert(p.x>q.x&&p.face===-1&&q.face===1);
});
check('back blocks kicks, low guard blocks sweeps, crouch + punch launches a wave',()=>{
  const g=versus(),[p,q]=g.world.pair;
  p.x=325;q.x=360;
  step(g,16,'KeyK','ArrowRight');assert.equal(q.life,100);
  step(g,16);step(g,14,'KeyS','KeyK','ArrowDown','ArrowRight');assert.equal(q.life,100);
  step(g,32);step(g,12,'KeyS','KeyK');assert(q.life<100);
  const h=versus();step(h,13,'ArrowDown','KeyZ');
  assert.equal(h.shots.length,1);assert(h.shots[0].dx<0);
  step(h,55);assert.equal(h.world.pair[0].life,88);
});
check('draw replays, timer pauses and KO can award player two',()=>{
  const g=versus(),w=g.world;
  g.pause();step(g,90,'KeyJ');assert.equal(w.time,3600);g.pause();
  step(g,3600);assert.equal(w.result,-1);assert.deepEqual(w.wins,[0,0]);
  step(g,84);assert.equal(w.round,2);assert.deepEqual(w.pair.map(p=>p.life),[100,100]);
  for(let i=0;i<2200&&g.state==='play';i++){
    const [a,b]=w.pair;
    step(g,1,Math.abs(a.x-b.x)>47?'ArrowLeft':'KeyX');
  }
  assert.equal(g.state,'won');assert.equal(w.champion,1);assert.deepEqual(w.wins,[0,2]);
});
check('CPU can win and rematch restarts the set',()=>{
  const g=play(9);step(g,3700);
  assert.equal(g.state,'lost');assert.equal(g.world.champion,1);
  g.load(true);assert.deepEqual(g.world.wins,[0,0]);assert.equal(g.world.round,1);
});
check('bomb blast stops at solid walls and reaches destructible walls',()=>{
  const g=play(13),w=g.world;
  w.detonate(g,{x:3,y:3});
  assert.equal(w.grid[3][5],'.');assert.equal(w.grid[1][3],'.');
  assert(!w.blasts.some(a=>a.x===3&&a.y===0));
  assert.equal(w.value,1);
});
for(const n of [2,3,5,6,8,9,11,13,15,16])check('stage '+n+' pause, defeat, retry and clear',()=>{
  const g=play(n);
  g.pause();step(g,50,'KeyJ');assert.equal(g.tick,0);g.pause();
  if(n===3)step(g,7500,'KeyJ','KeyD');else step(g,7500);
  assert.equal(g.state,'lost');
  g.load(true);assert.equal(g.tick,0);
  for(let j=0;j<6800&&g.state==='play';j++)g.update(runner(g));
  assert.equal(g.state,'won');assert(g.book['clear'+(n-1)]);
});
