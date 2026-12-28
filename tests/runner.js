// Test playthroughs consume the same keys as the desktop game.
function runner(g){
  const keys=new Set(),w=g.world;
  for(const p of g.players){
    if(!p.hp)continue;
    const add=(one,two)=>keys.add(p.i?two:one);
    const move=dx=>{if(Math.abs(dx)>2)dx<0?add('KeyA','ArrowLeft'):add('KeyD','ArrowRight')};
    const jump=()=>{if(!p.held&&p.ground)add('KeyK','KeyX')};
    const fire=()=>add('KeyJ','KeyZ');
    const vertical=dy=>{if(Math.abs(dy)>2)dy<0?add('KeyW','ArrowUp'):add('KeyS','ArrowDown')};
    const second=()=>add('KeyK','KeyX');
    if(w.duel){
      if(!p.i){
        const [a,b]=w.pair;
        if(Math.abs(a.x-b.x)>48)move(b.x-a.x);
        else second();
      }
    }else if(w.fighting){
      const dist=e=>Math.abs(e.x-p.x)+Math.abs(e.y-p.y);
      const q=g.foes.slice().sort((a,b)=>dist(a)-dist(b))[0];
      if(!q){move(10);continue}
      if(Math.abs(q.y-p.y)>9){vertical(q.y-p.y);continue}
      const dx=q.x-p.x;
      if(Math.abs(dx)>40||p.face*dx<0)move(dx);
      if(Math.abs(dx)<47){if(w.belt)fire();else second()}
    }else if(g.mode==='race'){
      const x=w.bend(p.y);
      let best=Infinity,goal=x;
      for(let i=-2;i<=2;i++){
        const lane=x+39*i;
        const cost=3*Math.abs(i)+Math.abs(p.x-lane)+500*g.foes.filter(a=>a.lane===i&&a.y<p.y+30&&a.y>p.y-106).length;
        if(cost<best){best=cost;goal=lane}
      }
      move(goal-p.x);fire();
    }else if(g.mode==='breaker'){
      const a=w.balls[p.i],b=w.bricks.slice().sort((c,d)=>Math.abs(c.x-a.x)-Math.abs(d.x-a.x))[0];
      let x=a.x;
      if(a.dy>0&&a.y>116&&b){
        const t=(209-a.y)/a.dy,impact=a.x+t*a.dx;
        const aim=Math.max(-3,Math.min(3,(b.x-impact)*3.65/(209-b.y)));
        x=impact-aim*(p.radius-2)/3.5;
      }
      move(x-p.x);fire();second();
    }else if(g.mode==='tank'){
      const risk=a=>a.y+(Math.abs(a.x-192)<5?155:0);
      const target=g.foes.slice().sort((a,b)=>risk(b)-risk(a))[0];
      if(target){
        if(Math.abs(target.x-p.x)>4&&p.y<165)vertical(10);
        else if(Math.abs(target.x-p.x)>4)move(target.x-p.x);
        else {vertical(target.y-p.y);fire()}

      }
      second();
    }else if(g.mode==='balloon'){
      const a=w.items.filter(a=>a.y<221).sort((a,b)=>b.y-a.y)[0];
      if(a){
        move(a.x-p.x-p.vx*9);
        const dy=a.y-p.y-p.vy*10;
        if(dy<0)fire();else if(dy>30)second();
      }else if(p.y>112)fire();
    }else if(g.mode==='bombs'){
      if(!p.i)demolition(w,p,move,vertical,fire,second);
    }else if(g.mode==='range'){
      const dist=e=>Math.abs(e.x-p.x)+Math.abs(e.y-p.y);
      const a=g.foes.slice().sort((a,b)=>dist(a)-dist(b))[0];
      if(a){
        move(a.x-p.x);vertical(a.y-p.y);
        if(dist(a)<17)fire();
      }
    }else if(g.mode==='soccer'){
      move((p.i?303:81)-p.x);vertical(65-p.y);
      if(Math.abs(192+101*Math.sin((g.tick+46)*.052)-p.x)>30)second();
    }else if(g.mode==='tower'){
      const level=Math.round((216-p.y)/54);
      const l=p.climb||w.ladders[level];
      if(l){if(Math.abs(p.x-l.x)<6)add('KeyW','ArrowUp');else move(l.x-p.x)}
      else if(g.boss.dead)move(350-p.x);
      else if(p.x>125)move(-9);
      fire();
    }else if(g.mode==='platform'||g.mode==='run'){
      if(w.blockade){
        // Approach the spread capsule and fire from the left of both guards.
        if(p.x<(g.count===1||p.i?103:72))move(8);
        fire();continue;
      }
      fire();move(8);
      const end=w.floor.find(s=>s.type==='ground'&&s.x<=p.x&&s.x+s.w>=p.x);
      const pipe=w.floor.find(s=>s.type==='pipe'&&s.x>=p.x&&s.x<p.x+35);
      if(pipe||end&&end.x+end.w-p.x<=22||g.mode==='platform'&&g.foes.some(e=>e.x>p.x&&e.x<p.x+40))jump();
    }else if(g.mode==='wing'){
      fire();add('KeyK','KeyX');
      const target=g.boss||g.foes.find(e=>e.x>p.x+28&&e.kind==='node')||{y:120};
      if(Math.abs(target.y-p.y)>2)add(target.y>p.y?'KeyS':'KeyW',target.y>p.y?'ArrowDown':'ArrowUp');
    }
  }
  return keys;
}
if(typeof module!=='undefined')module.exports=runner;
function navigate(g){
  const w=g.world,p=g.players[0],keys=new Set(['KeyJ']);
  const target=!w.keys.r?'r':!w.keys.b?'b':g.boss&&!g.boss.dead?'Q':!w.keys.k?'k':'E';
  const goal=target==='Q'?g.boss:w.items.find(a=>a.kind===target);
  const queue=[[Math.floor(p.x),Math.floor(p.y),[]]],seen=new Set();
  for(const [x,y,path] of queue){
    const ch=w.tile(x,y);
    if(seen.has(x+','+y))continue;
    seen.add(x+','+y);
    if(goal?x===Math.floor(goal.x)&&y===Math.floor(goal.y):ch==='E'){
      const [tx,ty]=path[0]||[x,y];
      const a=Math.atan2(ty+.5-p.y,tx+.5-p.x)-w.angle;
      const turn=Math.atan2(Math.sin(a),Math.cos(a));
      if(Math.abs(turn)>.034)keys.add(turn>0?'KeyD':'KeyA');
      if(Math.abs(turn)<.4)keys.add('KeyW');
      return keys;
    }
    if(ch!=='.'&&!(ch==='R'&&w.keys.r||ch==='B'&&w.keys.b))continue;
    for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])queue.push([x+i,y+j,[...path,[x+i,y+j]]]);
  }
  throw Error('No path to '+target);
}
if(typeof module!=='undefined')module.exports.navigate=navigate;

const lastMove=new WeakMap();
function demolition(w,p,move,vertical,fire,second){
  if(w.blasts.length)return;
  const bomb=w.charges[0];
  const safe=(x,y)=>!bomb||x!==bomb.x&&y!==bomb.y||Math.abs(x-bomb.x)+Math.abs(y-bomb.y)>3;
  const cx=(p.x-32)/20,cy=(p.y-20)/20;
  if(cx%1||cy%1){
    const [i,j]=lastMove.get(p);move(i*5);vertical(j*5);
    return;
  }
  for(const goal of ['T','+']){
    const q=[[cx,cy,[]]],seen=new Set();
    for(const [x,y,path] of q){
      if(seen.has(x+','+y))continue;
      seen.add(x+','+y);
      const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
      if(bomb?safe(x,y):dirs.some(([i,j])=>w.grid[y+j][x+i]===goal)){
        if(!path.length){if(bomb)second();else fire()}
        else{lastMove.set(p,path[0]);move(path[0][0]*5);vertical(path[0][1]*5)}
        return;
      }
      for(const [i,j] of dirs)if(w.grid[y+j][x+i]==='.')q.push([x+i,y+j,[...path,[i,j]]]);
    }
  }
}
