'use strict';
const assert=require('node:assert/strict');
const Flight=require('../src/game.js');
const drive=require('./pilot.js');
const empty=new Set();
function play(count=1){
  const game=new Flight();game.start(count);return game;
}
function step(g,n,k=empty){for(let i=0;i<n;i++)g.update(k)}
function test(title,func){func();console.log('ok  '+title)}
test('two pilots, separate input, cooldown and pause',()=>{
  const g=play(2),[r,b]=g.players;
  step(g,16,new Set(['KeyJ','KeyD','ArrowLeft','KeyX']));
  assert(Math.abs(r.x-149.6)<1e-6);assert(Math.abs(b.x-170.4)<1e-6);
  assert.equal(g.shots.length,3);assert(g.shots.every(a=>a.i===0));assert.equal(g.bombs[0].i,1);
  g.pause();let tick=g.tick;step(g,50);assert.equal(g.tick,tick);
  g.pause();step(g,1);assert.equal(g.tick,tick+1);
});
test('both single-player layouts, edges and diagonal speed',()=>{
  for(const [right,down,shot,bomb] of [['KeyD','KeyS','KeyJ','KeyK'],['ArrowRight','ArrowDown','KeyZ','KeyX']]){
    const g=play(),p=g.players[0],keys=new Set([right,down,shot,bomb]);g.update(keys);
    assert(Math.abs(Math.hypot(p.x-160,p.y-285)-2.35)<.01);assert(p.gun&&p.bomb);
    step(g,100,keys);assert.equal(p.x,308);assert.equal(p.y,322);
  }
});
test('ground targets ignore air bullets, bomb at the reticle scores',()=>{
  const g=play();g.foes.push({x:160,y:213,kind:3,t:0,hp:1});
  step(g,14,new Set(['KeyJ']));assert.equal(g.foes.length,1);assert.equal(g.score,0);
  step(g,24,new Set(['KeyK']));assert.equal(g.foes.length,0);assert.equal(g.score,600);
});
test('cloud -> Trump -> Musk -> Huang -> Zuckerberg -> Lei Jun -> Trump, all rewards',()=>{
  const g=play(),p=g.players[0];g.clouds.push({x:160,y:237,t:0});step(g,5,new Set(['KeyJ']));
  const s=g.drops[0];assert.equal(s.kind,0);assert(!g.clouds.length);
  for(let k of [1,2,3,4,0]){
    s.lock=0;
    for(let i=0;i<2;i++)g.shots.push({x:s.x+15,y:s.y,dx:0,dy:0,amt:1});
    g.collisions();assert.equal(s.kind,k);assert(s.lock>0);
    g.shots=[];
  }
  p.hp=3;p.shield=0;g.drops=[];
  const phrases=['懂五 火力+1','火星马 星舰护盾+1','皮衣黄 GPU超频 生命+1',
    '小扎 +1000分','雷布斯 r u ok 1UP'];
  for(const [kind,expected] of [[1,0,3,250],[1,1,3,500],[1,1,4,750],[1,1,4,1750],[1,1,4,2000]].entries()){
    g.drops.push({x:p.x+28,y:p.y,kind,t:0,vy:0,lock:0});
    g.collisions();assert.deepEqual([p.power,p.shield,p.hp,g.score],expected);
    assert.equal(g.labels.at(-1).str,phrases[kind]);
    assert.equal(g.drops.length,0);
  }
  assert.equal(p.lives,1);
});
test('1UP stacks at full health, carries between stages and only revives its owner',()=>{
  const g=play(2),q=g.players[1];
  g.collect(q,{kind:4});g.collect(q,{kind:4});
  assert.equal(q.hp,5);assert.equal(q.lives,2);assert.equal(g.players[0].lives,0);
  g.stage++;g.load(false);
  const [a,b]=g.players;
  assert.equal(b.lives,2);
  for(const p of [a,b]){p.inv=0;p.shield=0;p.hp=1;g.damage(p)}
  assert.equal(a.hp,0);assert.equal(b.hp,5);assert.equal(b.lives,1);
  assert.equal(g.state,'play');assert(b.inv>0);g.damage(b);assert.equal(b.hp,5);
  assert.equal(g.labels.at(-1).str,'1UP 满血复活');
  b.inv=0;b.hp=1;g.damage(b);assert.equal(b.lives,0);assert.equal(b.hp,5);
  b.inv=0;b.hp=1;g.damage(b);assert.equal(g.state,'lost');
  g.load(true);assert(g.players.every(p=>p.lives===0));
});
test('simultaneous notices identify each pilot, freeze on pause and expire after two seconds',()=>{
  const g=play(2);
  g.collect(g.players[0],{kind:3});g.collect(g.players[1],{kind:4});
  assert.deepEqual(g.labels.map(a=>a.i),[0,1]);
  g.pause();step(g,120);g.pause();step(g,119);
  assert.equal(g.labels.length,2);step(g,1);assert.equal(g.labels.length,0);
});
test('medals stay in view, respect caps and can only be claimed once',()=>{
  const g=play(2),[p,q]=g.players;
  g.drops.push({x:1,y:2,kind:0,t:0,vy:-.3,lock:0});g.collisions();
  assert.equal(g.drops[0].x,16);assert.equal(g.drops[0].y,16);
  p.power=3;p.shield=2;q.x=p.x;
  g.drops=[0,1,2,3].map(kind=>({x:p.x,y:p.y,kind,t:0,vy:0,lock:0}));
  g.collisions();
  assert.deepEqual([p.power,p.shield,p.hp],[3,2,5]);
  assert.deepEqual([q.power,q.shield,q.hp],[0,1,5]);
  assert.equal(g.score,1750);
});
test('fire held down does not pin the pickup to the top edge',()=>{
  const g=play();
  g.clouds.push({x:160,y:50,t:0});
  for(let i=0;i<330&&g.drops.length+g.clouds.length;i++){
    if(i%7===0)g.shots.push({x:160,y:271,dx:0,dy:-6,amt:1}); g.clouds.forEach(c=>c.y++);g.collisions();
  }
  assert.equal(g.score,250);
});
test('shield absorption, invulnerability, losing a partner, retry and home',()=>{
  const g=play(2),[p,q]=g.players;p.inv=0;g.damage(p);g.damage(p);assert.equal(p.hp,5);assert.equal(p.shield,0);
  p.inv=0;g.damage(p);g.damage(p);assert.equal(p.hp,4);
  p.inv=0;p.hp=1;g.damage(p);assert.equal(p.hp,0);assert.equal(g.state,'play');
  g.points(750);q.inv=0;q.hp=1;q.shield=0;g.damage(q);assert.equal(g.state,'lost');
  g.load(true);assert.equal(g.score,0);assert.equal(g.best,750);assert.equal(g.players.length,2);
  g.home();assert.equal(g.state,'title');
});
test('stage retries keep earlier scores and best',()=>{
  const g=play();g.points(4000);g.stage=1;g.load(false);g.points(700);g.load(true);
  assert.equal(g.score,4000);assert.equal(g.best,4700);assert.equal(g.stage,1);
});
for(let n of [1,2])test('full normal-input run '+n+'P',()=>{
  let best=0,warnings=0,count=0;
  const g=new Flight(id=>{if(id==='alert')warnings++},0,s=>best=s);
  g.start(n);
  const rounds=new Set(),bossShots=new Set();let beams=false,lightning=false;
  while(g.state==='play'&&++count<18000){
    g.update(drive(g));
    if(g.boss&&!g.finish){
      rounds.add(g.stage+'-'+g.boss.phase);
      if(g.bad.length)bossShots.add(g.stage);
      if(g.beams.length)beams=true;
      if(g.beams.some(b=>b.t<18))lightning=true;
    }
    assert(g.players.every(p=>p.x>=12&&p.x<=308&&p.y>=19&&p.y<=322));
  }
  assert.equal(g.state,'won');assert.equal(rounds.size,6);assert.equal(bossShots.size,3);
  assert(warnings>=6&&beams&&lightning);assert(best>=30000&&best===g.score);
  console.log('   '+count+' ticks, score '+g.score+', all three bosses both phases');
  g.start(n);assert.equal(g.score,0);assert.equal(g.best,best);assert.equal(g.stage,0);
});



