// A deterministic test pilot. It only reads live positions and presses normal controls.
function drive(g){
  const keys=new Set();
  for(const p of g.players){
    if(!p.hp)continue;
    const i=p.i;
    const pick=(a,b)=>keys.add(i?b:a);
    const pickup=g.drops.filter(a=>a.y<p.y+14).sort((a,b)=>b.y-a.y)[0];
    const target=g.boss||pickup||g.clouds[0]||g.foes.find(e=>e.kind!==3&&e.y>22&&e.y<p.y-20);
    const tx=target?target.x:120+i*70;
    const ty=g.boss?272:260;
    let risk=Infinity,action;
    for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
      let speed=dx&&dy?1.66:2.35;
      let vx=speed*dx,vy=speed*dy;
      let x=p.x+vx*12,y=p.y+vy*12;
      let cost=Math.abs(x-tx)+Math.abs(y-ty)*.50+(dx||dy?1:0);
      if(!p.inv){
        for(const bolt of g.beams)if(bolt.t<44&&Math.abs(bolt.x-x)<24)cost+=800;
        for(const f of [...g.bad,...g.foes]){
          if(f.kind===3||Math.abs(f.x-p.x)>105||Math.abs(f.y-p.y)>115)continue;
          const bullet=typeof f.dy==='number';
          for(let k of [4,10,16,23]){
            let a=f.x+(bullet?f.dx:f.kind===1?f.sign*1.6:0)*k;
            let b=f.y+(bullet?f.dy:1.16)*k;
            let d=Math.hypot(p.x+vx*k-a,p.y+vy*k-b);
            cost+=Math.max(0,(bullet?22:32)-d)**2*.72;
          }
        }
      }
      if(x<9||x>311||y<148||y>322)cost+=240;
      if(cost<risk){risk=cost;action=[dx,dy]}
    }
    const [dx,dy]=action;
    if(dx)pick(dx<0?'KeyA':'KeyD',dx<0?'ArrowLeft':'ArrowRight');
    if(dy)pick(dy<0?'KeyW':'KeyS',dy<0?'ArrowUp':'ArrowDown');
    if(!pickup||pickup.kind!==0||p.power===3)pick('KeyJ','KeyZ');
    pick('KeyK','KeyX');
  }
  return keys;
}
if(typeof module!=='undefined')module.exports=drive;
