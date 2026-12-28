'use strict';
const assert=require('node:assert/strict');
const Arcade=require('../src/arcade');
const runner=require('./runner');
const idle=new Set();
function check(name,fn){fn();console.log('ok',name)}
function harbor(count=1){
  const g=new Arcade();g.start(count,'practice',6);return g;
}
function until(g,condition,limit,input=runner){
  for(let t=0;t<limit&&!condition()&&g.state==='play';t++)g.update(input(g));
  assert(condition(),'timeout at tick '+g.tick+' in '+g.state);
}
for(const count of [1,2]){
  const heroes=['mario','luigi'].slice(0,count);
  check(count+'P roster across all starts, retries, rounds and bonus return',()=>{
    const g=new Arcade();
    const roster=()=>assert.deepEqual(g.players.map(p=>p.hero),heroes);
    for(let i=0;i<18;i++){
      g.start(count,'practice',i);roster();g.load(true);roster();
      if(g.world?.duel){
        g.world.newRound(g);
        assert.deepEqual(g.world.pair.map(f=>f.hero),[heroes[0],heroes[1]]);
        assert.equal(g.world.pair[1].look,count===2?'duel':'rival');
      }
    }
    g.start(count,'classic');const original=g.players;
    g.enterRoom();roster();g.advance();roster();assert.equal(g.players,original);
    for(let leg=0;leg<Arcade.lib.RUSH.length;leg++){
      g.book.rushNext=leg;g.start(count,'rush',0,true);roster();
      if(g.mode==='run')assert(g.boss&&!g.world.blockade);
    }
  });
  check(count+'P defeats both guards with normal inputs and clears the mecha',()=>{
    const g=harbor(count),w=g.world,guards=w.blockade;
    assert.deepEqual(guards.map(e=>e.kind),['bill','lance']);
    assert(guards.every(e=>g.foes.includes(e)&&!g.players.includes(e)));
    assert(g.book.metbill&&g.book.metlance&&!g.book.harborDuo);
    until(g,()=>guards.some(e=>e.dead),600);
    assert(w.blockade&&w.cam===0&&!g.book.harborDuo);
    until(g,()=>!w.blockade,600);
    assert(guards.every(e=>e.dead&&!e.hp));assert.equal(g.bad.length,0);
    assert(g.book.harborDuo&&g.score>=1200);
    until(g,()=>!!g.boss,1000);
    assert.equal(g.boss.kind,'mecha');assert(w.check>0);
    until(g,()=>g.state==='won',1400);
    assert(g.book.clear6&&g.boss.dead);
  });
}
check('Lance rolls and fires a fan, Bill fires a three-shot burst while prone',()=>{
  const g=harbor(),[bill,lance]=g.world.blockade;
  const rounds=[],volley=g.volley.bind(g);
  g.volley=(...args)=>{rounds.push([g.tick,args[2]]);volley(...args)};
  until(g,()=>lance.pose.startsWith('roll')&&lance.feet<170,60,()=>idle);
  const before=g.tick;g.pause();g.update(idle);assert.equal(g.tick,before);g.pause();
  until(g,()=>bill.pose==='low0'&&rounds.length===4,150,()=>idle);
  assert.deepEqual(rounds,[[77,3],[108,1],[120,1],[132,1]]);
  until(g,()=>g.players[0].shield===0,200,()=>idle);
  until(g,()=>g.state==='lost',2000,()=>idle);
  g.load(true);assert.equal(g.world.blockade.length,2);
  assert(g.world.blockade.every(e=>e.hp===e.max));
});
check('portal waits for victory, checkpoint retry skips the blockade',()=>{
  const g=harbor(),p=g.players[0],w=g.world,gate=w.gates[0];
  p.x=gate.x;g.update(new Set(['KeyS']));assert.equal(p.x,gate.x);
  for(let i=0;i<100;i++)g.update(new Set(['KeyD']));
  assert.equal(w.cam,0);assert(p.x<384);
  const h=harbor(),a=h.players[0];
  until(h,()=>!h.world.blockade,600);
  until(h,()=>Math.abs(a.x-gate.x)<6,100,()=>new Set(['KeyD']));
  h.update(new Set(['KeyS']));assert.equal(a.x,gate.to);
  until(h,()=>h.world.check>0,80);
  a.inv=a.shield=a.lives=0;a.hp=1;h.damage(a);assert.equal(h.state,'lost');
  h.load(true);assert(!h.world.blockade&&!h.foes.some(e=>e.raid!==undefined));
  assert.equal(h.players[0].x,h.world.check);
  until(h,()=>h.state==='won',2000);
});
