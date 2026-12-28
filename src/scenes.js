// All chapter scenes use one pixel grid. The classic playfield keeps its portrait size.
const lime='#8ef45b',orange='#ff992d',rose='#ff6385',steel='#7198db',ice='#a7daff';
function word(str,cx,y,size=14,col=white,shadow=false){
  const advance=c=>c===' '?size*.46:ABC[c]?size*.65:size;
  let x=cx-[...str].reduce((n,c)=>n+advance(c),0)/2;
  for(const c of str){
    const w=advance(c);
    if(ABC[c])ascii(c,x+w/2,y+size*.16,size/10,col,'center',shadow);
    else if(c!==' ')han(c,x+w/2,y,size,col,0,shadow);
    x+=w;
  }
}
function goldCoin(x,y,s=1){
  center('coin',x,y,s);if((T+round(x))%83<8)starburst(x+4,y-5,2,white);
}
function pipe(x,y,h){
  rect(x+3,y,30,h,navy);rect(x+5,y,26,h,'#168639');rect(x+8,y,18,h,'#2ad548');
  rect(x+10,y,5,h,'#bcff50');rect(x+17,y,2,h,lime);rect(x+26,y,2,h,'#0b533f');
  cut(x,y,36,13,navy,1);rect(x+2,y+2,32,9,'#138e36');rect(x+4,y+2,23,9,'#40dc39');
  rect(x+7,y+2,6,9,'#c8ff72');rect(x+2,y+2,31,2,lime);rect(x+29,y+3,2,7,'#085f46');
}
function cloudSecret(g){
  const a=g.wall;
  if(a){
    if(a.open){
      if(g.stage)center('coin',a.x,a.y,1.5);
      else{pipe(a.x-18,a.y-10,26);ascii('v',a.x,a.y-24,2,gold,'center',true)}
    }else{
      center('cloud1',a.x,a.y,.49);tileBox(a.x-10,a.y-10,'fake');
    }
  }
}
function extraVfx(g){
  for(const p of g.players){
    if(!p.hp)continue;
    if(p.trail)for(let i=0;i<7;i++)rect(p.x+Math.sin(i+T*.3)*3-2,p.y+14+i*3,5,4,i%2?red:orange);
    if(p.rocket){
      const x=p.x+24,y=p.y-(60-p.rocket)*2;
      for(let i=0;i<7;i++)cut(x-3+Math.sin(i+T*.1)*3,y+9+i*4,5+i,4,'#fffdeb9c');
      cut(x-4,y-8,9,15,white);rect(x-1,y-12,3,6,red);rect(x-6,y+4,13,4,red);rect(x-1,y-3,3,4,sky);
    }
    if(p.bubble){
      cut(p.x+12,p.y-24,26,14,'#159444');rect(p.x+16,p.y-12,4,4,'#159444');
      for(let j=0;j<3;j++)rect(p.x+17+j*6,p.y-18,3,3,white);
    }
  }
}
function visitor(g,w,h){
  if(g.dog){
    const y=h+14-Math.min(28,g.dog,86-g.dog)*1.1;
    center('pup',w-28,y+Math.sin(T*.45)*2,2);ascii('HA!',w-29,y-23,1,gold,'center',true);
  }
}
function tileBox(x,y,type){
  if(type==='hidden'){if(T%105<12)starburst(x+10,y+9,3,white);return}
  const used=type==='used',fake=type==='fake',brick=type==='brick';
  cut(x,y,20,20,navy,1);
  rect(x+1,y+1,18,18,used?'#835646':brick?'#a63428':fake?'#6638ae':'#c75619');
  rect(x+2,y+2,16,14,used?'#c48054':brick?'#ea6534':fake?'#b555f8':gold);
  rect(x+2,y+2,16,2,used?'#f69e58':brick?'#ffb374':white);
  if(brick){
    rect(x+1,y+9,18,2,navy);rect(x+6,y,2,9,navy);rect(x+13,y+10,2,9,navy);
  }else if(!used){
    const c=fake?white:'#a44517';
    rect(x+7,y+5,7,2,c);rect(x+5,y+7,3,3,c);rect(x+12,y+6,3,4,c);
    rect(x+9,y+9,4,2,c);rect(x+9,y+10,3,2,c);rect(x+9,y+14,3,2,c);
    if(fake)starburst(x+18,y+1,2,white);
  }
}
function girder(x,y,w,dy=0,accent=orange){
  const h=10;
  for(let i=0;i<w;i+=2){
    const j=y+dy*i/w;
    rect(x+i,j,2,h+1,navy);rect(x+i,j+1,2,2,accent);rect(x+i,j+h-2,2,2,'#ae3552');
    rect(x+i,j+2+Math.abs(i%12-6)*.83,2,2,accent);
  }
}
// Scenery is intentionally restricted to a separate palette. Bright cap
// lines, metal girders, interactable clouds and sprites belong to roadScene.
function skyline(g,w){
  const c=w.cam;
  if(w.tower||w.bonus){
    rect(0,0,384,240,w.bonus?'#0b1531':'#07091c');
    for(let x=26;x<384;x+=112){
      rect(x,0,8,240,'#151834');rect(x+2,0,1,240,'#202446');
      for(let j=0;j<5;j++){
        const y=31+j*48;
        rect(x-3,y,14,6,'#202446');rect(x+2,y+2,2,2,'#34365c');
        rect(x+23,y-13,60,24,'#10132e');
        for(let i=0;i<5;i++)rect(x+25+12*i,y-10,8,15,'#1b2142');
      }
    }
    return;
  }
  if(w.run){
    rect(0,0,384,240,w.variant?'#10122b':'#482c54');
    if(!w.variant){
      rect(0,33,384,94,'#703551');rect(0,66,384,55,'#97465a');
      pixelSun(270,69,32,'#ce7662',true);
      rooftops(c*.2,113,'#392a50','#704362');
      rect(0,145,384,95,'#202c54');
      for(let i=0;i<38;i++)rect((i*67+400-(c*.28%400))%400,146+i*7%55,18,2,i%3?'#2c4167':'#70415b');
      for(let i=-1;i<4;i++){
        const x=i*176+65-c*.4%176;
        rect(x,76,8,87,'#201d3a');rect(x-20,72,91,5,'#201d3a');
        rect(x+50,76,2,24,'#201d3a');rect(x+40,99,20,13,'#502941');
        pixelLine(x+2,55,x+58,72,2,'#201d3a');rect(x,55,4,20,'#201d3a');
      }
    }else{
      for(let i=0;i<9;i++){
        const x=i*50-5;
        rect(x,0,15,240,'#1e2443');rect(x+3,0,3,240,'#2a3050');
        for(let j=0;j<4;j++)rect(x-2,28+j*50,19,6,'#35355a');
      }
    }
    rect(0,180,384,60,'#15152c76');return;
  }
  rect(0,0,384,240,'#5289df');
  for(let i=0;i<5;i++){
    const x=i*118-((c*.13+T*.07)%118),y=35+i%3*19;
    for(let j=0;j<3;j++)cut(x+j*19,y-(j%2)*7,34,14,'#a1c5ef',5);
  }
  for(let j=0;j<2;j++)for(let i=-1;i<8;i++){
    const x=i*72-round(c*(.18+.13*j)%72),y=154+30*j-Math.abs(i%3)*11,col=j?'#4399a7':'#65abe0';
    for(let k=-39;k<=39;k+=3){
      const h=round(k*k*.032);
      rect(x+k,y+h,3,100,col);
      if(k===-18||k===-12)rect(x+k,y+h+12,3,10,j?'#65acae':'#7bb6e4');
    }
  }
  rect(0,207,384,33,'#15365e');
}
function prize(a){
  const x=a.x,y=a.y+Math.sin(T*.085+a.x)*2;
  if(a.kind==='coin')return goldCoin(x,y);
  if(typeof a.kind==='string'&&a.kind.startsWith('medal')){
    const i=Number(a.kind.slice(5)),m=MEDALS[i];
    if(m){drawRing(x,y,13,T%16<8?m.color:white,1);center(m.art,x,y,.72);}
    return;
  }
  if(a.kind==='star'||a.kind==='time')return center(a.kind==='star'?'star0':'star1',x,y,.85);
  if(['grow','flower','spinach','vacuum'].includes(a.kind))return center(a.kind,x,y,1.45);
  const c={spread:rose,laser:cyan,seek:lime,rapid:orange,clone:lime,double:gold,shield:cyan,power:rose}[a.kind];
  cut(x-12,y-9,24,18,navy,5);cut(x-10,y-7,20,14,c,3);rect(x-7,y-5,14,10,deep);
  ascii(({seek:'H',shield:'S',spread:'S'})[a.kind]||a.kind[0].toUpperCase(),x,y-3,1,white);
}
function harborGuard(e){
  const id='raid'+e.raid+e.pose,h=images[id].height,top=e.feet-h;
  enemySprite(id,e.x,top+h/2,e.flash,1,e.face<0);
  if(e.muzzle)starburst(e.x+e.face*16,e.feet-(e.pose==='low0'?7:20),e.muzzle+2,gold);
  const c=e.raid?ice:'#ff916d';
  if(e.warning)ascii('!',e.x,top-16,1.6,gold,'center',true);
  else ascii(e.raid?'LANCE':'BILL',e.x,top-11,1,c,'center',true);
}
function harborBar(w){
  for(const e of w.blockade){
    const x=26+174*e.raid,y=7,c=e.raid?'#67baff':'#ff7455';
    cut(x,y,158,23,'#100f2e',3);
    rect(x+4,y+3,2,17,c);
    word(e.raid?'兰斯':'比尔',x+25,y+4,14,e.dead?steel:white);
    rect(x+46,y+7,105,9,'#52314b');
    if(e.dead)ascii('K.O.',x+98,y+8,1,gold);
    else{
      const n=round(105*e.hp/e.max);
      rect(x+46,y+7,n,9,e.flash?white:c);rect(x+46,y+7,n,2,white);
      for(let j=1;j<7;j++)rect(x+45+15*j,y+7,1,9,navy);
    }
  }
}
function groundHero(p,w){
  const step=p.walk&&T%16<8,air=!p.ground;
  let id,s=1,flip=p.face<0;
  if(p.duck)id='prone';
  else if(p.climb){id='climb';flip=(Math.floor(p.y/6)%2)===1}
  else if(p.big||w.run&&!air){
    id=(p.flower?'fire':'super')+(air?'Leap':step?'Stride':p.pose?'Reach':'');
    s=w.run?.91:.84;
  }else id=p.hurt?'hurt':air?'jump':p.pose?'attack':step?'walk':'idle';
  id+=p.i;
  const h=round(images[id].height*s);
  center(id,p.x,p.y-h/2,s,flip);
  if(w.run||w.tower&&p.pose){
    // Attach the weapon at the shot origin, including diagonal and prone fire.
    const aim=p.pose?p.aim:p.face<0?Math.PI:0;
    const x=round(p.x),y=round(p.y-p.height*.6);
    ctx.save();ctx.translate(x,y);ctx.rotate(aim);if(p.face<0)ctx.scale(1,-1);
    cut(1,-2,16,6,navy,1);rect(2,-1,13,3,steel);rect(3,-1,8,1,ice);
    rect(14,-2,3,5,navy);rect(15,-1,2,3,p.i?cyan:gold);
    rect(3,1,5,4,navy);rect(4,1,3,3,white);
    if(p.pose>=6)starburst(19,0,p.pose-3,gold);
    ctx.restore();
  }
  return h;
}
function roadScene(g,w){
  skyline(g,w);
  ctx.save();ctx.translate(-round(w.cam),0);
  if(!w.tower&&!w.bonus&&!w.run){
    const x=w.length-66;
    center('castle',x+40,174,.8);
    rect(x-1,77,4,130,navy);rect(x,77,2,130,white);center('star0',x,73,.65);
    for(let i=0;i<23;i++)rect(x-i,85+i*.35,1,24-i*.7,red);
    ascii('>',x-9,92,1,white);
  }
  if(w.mid){
    rect(w.mid,163,3,44,navy);rect(w.mid+2,164,25,15,w.check?lime:deep);ascii('CP',w.mid+15,168,1,w.check?navy:white);
  }
  for(const l of w.ladders){
    const a=floorAt(w.floor[l.to],l.x),b=floorAt(w.floor[l.from],l.x);
    for(const i of [-7,6]){rect(l.x+i-1,a,5,b-a,navy);rect(l.x+i,a,3,b-a,cyan)}
    for(let y=a+3;y<b;y+=7)rect(l.x-5,y,12,2,ice);
  }
  for(const s of w.floor){
    if(s.dead||s.x+s.w<w.cam||s.x>w.cam+384)continue;
    const {x,y,type}=s;
    if(type==='ground'){
      ctx.save();ctx.beginPath();ctx.rect(x,y,s.w,35);ctx.clip();
      const metal=w.run||w.bonus;
      rect(x,y,s.w,35,navy);
      for(let j=0;j<3;j++)for(let i=Math.max(0,Math.floor((w.cam-x)/20)-1);i<s.w/20&&x+i*20<w.cam+409;i++){
        const xx=x+i*20-(j%2?10:0),yy=y+7+j*12;
        rect(xx,yy,19,11,metal?'#405395':'#b53e29');rect(xx,yy,19,2,metal?steel:'#ffac49');
        rect(xx+1,yy+2,16,7,metal?'#304278':'#de6528');rect(xx+3,yy+4,3,3,metal?steel:'#ff9640');
      }
      rect(x,y+1,s.w,5,metal?steel:'#17964d');rect(x,y+1,s.w,2,metal?ice:lime);
      if(!metal)for(let i=0;i<s.w;i+=11)rect(x+i,y+4,6,5,'#37bb42');
      ctx.restore();
    }else if(type==='pipe'){
      pipe(x,y,207-y);if(s.open)ascii('v',x+18,y-14+Math.sin(T*.1)*2,1,gold,'center',true);
    }else if(type==='spring'){
      rect(x,y,24,9,navy);rect(x+1,y,22,3,red);rect(x+3,y+4,18,3,white);
    }else if(type==='girder'||type==='beam')girder(x,y,s.w,s.rise,w.bonus?lime:orange);
    else if(type==='cloud'){
      center('cloud0',x+34,y+10,.64);
      rect(x,y,68,4,navy);rect(x+1,y,66,2,white);
    }
    else tileBox(x,y,type);
  }
  if(w.blockade){
    rect(374,87,10,120,navy);rect(376,88,3,119,steel);
    for(let j=0;j<10;j++)rect(376,92+12*j,7,6,j%2?orange:gold);
    cut(369,81,15,15,navy,2);rect(372,84,9,9,T%45<27?red:'#932644');
  }else for(const gate of w.gates){
    const x=gate.x,y=gate.y;
    for(let i=0;i<3;i++)rect(x-10+i*2,y-4-i*4,21-i*4,2,i===((T%30)>>3)?white:cyan);
    ascii('v',x,y-26,1,cyan,'center',true);
  }
  for(const t of w.traps){
    let n=(g.tick+t.offset)%130;rect(t.x-8,t.y-4,16,4,red);
    if(n>94)center('podoboo',t.x,t.y-10,.86);else if(n>68)ascii('!',t.x,t.y-18,1,gold,'center',true);
  }
  if(w.bonus)center('fuse',191,66,2);
  if(w.tower){
    center(w.variant?'peach':'toad',w.goal,37,.9);
    if(w.variant)word('救援天台',333,7,12,white,true);
  }
  for(const a of w.items)if(a.x>w.cam-18&&a.x<w.cam+(w.blockade?374:401))prize(a);
  for(const a of w.crates)if(!a.dead)center('bomb',a.x,a.y,a.t?1.4:1);
  for(const e of g.foes){
    if(e.x>w.cam+410)continue;
    if(e.raid!==undefined){harborGuard(e);continue}
    if(w.blockade)continue;
    let id={turret:'foe3',hopper:'drone',soldier:'sentry',barrel:'barrel',beetle:'beetle',walker:'foe0'}[e.kind];
    if(e.kind==='soldier')enemySprite('patrol'+((T>>3)%4),e.x,e.y-3,e.flash,1,Math.cos(e.t*.029)<0);
    else enemySprite(id,e.x,e.y,e.flash);
    if(e.kind==='barrel')rect(e.x-1+5*Math.cos(T*.18),e.y+4*Math.sin(T*.18),3,3,gold);
    if(e.warning)ascii('!',e.x,e.y-22,1,red,'center',true);
  }
  const b=g.boss;
  if(b&&!b.dead){
    if(w.tower){
      enemySprite('bear',b.x,b.y,b.flash,2);
      if(b.warning)center('barrel',b.x+24,b.y-15,1.2);
    }else{
      const x=b.x,y=b.y;
      for(let i of [-1,1]){
        cut(x-25,y+i*28-11,65,19,navy,5);cut(x-21,y+i*28-9,58,14,steel,4);
        for(let j=0;j<5;j++)cut(x-18+11*j,y+i*28-5,8,8,deep);
      }
      cut(x-34,y-30,70,59,navy,7);cut(x-29,y-26,60,51,[steel,'#25805c','#8441c3'][w.variant],6);
      enemySprite('sentry',x+4,y,b.flash,2.5);
      for(const q of b.parts)if(q.hp>0){
        cut(x+q.x-14,y+q.y-8,27,17,navy,3);rect(x+q.x-11,y+q.y-5,19,10,b.warning?red:steel);
        rect(x+q.x-11,y+q.y-4,4,8,gold);
      }
    }
    if(b.warning)ascii('!',b.x+26,b.y-22,2,red,'center',true);
  }
  for(const p of g.players)if(p.hp){
    if(p.ally)center('sailor',p.x-22*p.face,p.y-22+Math.sin(T*.11)*3,1.4);
    if(p.inv&&(T>>2)%2)ctx.globalAlpha=.6;
    if(p.star)drawRing(p.x,p.y-11,16,T%12<6?gold:white,1);
    const h=groundHero(p,w);
    ctx.globalAlpha=1;
    if(g.count===2||w.run)ascii((p.i+1)+'P',p.x,p.y-h-11,1,p.i?cyan:gold,'center',true);
  }
  worldEffects(g);ctx.restore();
  if(w.blockade)harborBar(w);
}
function worldEffects(g){
  if(g.link){
    const [a,b]=g.players;
    pixelLine(a.x,a.y-5,b.x,b.y-5,2,cyan);starburst((a.x+b.x)/2,(a.y+b.y)/2-5,4,white);
  }
  for(const a of g.shots){
    if(a.laser||a.gun==='laser')rect(a.x-13,a.y-2,25,4,cyan);
    cut(a.x-4,a.y-4,9,9,navy);cut(a.x-3,a.y-3,7,7,a.i?cyan:a.gun==='fire'?red:gold);rect(a.x-1,a.y-1,3,3,white);
  }
  for(const a of g.bad){
    if(a.s){for(let i=0;i<5;i++)rect(a.x-i*3,a.y-6+i,2,11-i,orange)}
    if(a.track)rect(a.x,a.y-2,12,3,orange);
    cut(a.x-5,a.y-5,11,11,navy,3);cut(a.x-4,a.y-4,9,9,white,3);cut(a.x-3,a.y-3,7,7,red);
  }
  for(const a of g.fx)drawRing(a.x,a.y,a.r*(16-a.t)/10,a.color,2);
  for(const a of g.debris)rect(a.x,a.y,3,3,a.col);
}
function wingScene(g,w){
  rect(0,0,384,240,['#241549','#071d49','#260f34'][w.v]);
  for(let i=0;i<70;i++){
    const x=(i*79-w.cam*(.13+i%3*.08)%400+400)%400,y=i*43%240;
    if(i%21===0)starburst(x,y,2,ice);else rect(x,y,1+i%3,1,steel);
  }
  const col=[['#592051','#ac3267','#ed5878','#ffbc82'],['#203975','#325ca1','#5498d4',cyan],['#551b63','#923999','#db43ba',rose]][w.v];
  ctx.globalAlpha=.23;
  for(let i=0;i<6;i++){
    const x=i*100-(w.cam*.52)%100,y=129+42*Math.sin(i*19);
    if(w.v===0){
      // Organic tunnels for the first Salamander-like chapter.
      drawRing(x,y,32,col[0],6);drawRing(x,y,21,col[0],2);
      rect(x-44,y-4,88,8,col[1]);
    }else if(w.v===1){
      // Starship hull panels and window strips.
      rect(x,y-48,37,100,col[0]);rect(x+4,y-32,4,34,col[1]);rect(x,y+21,96,6,col[0]);
      for(let j=0;j<4;j++)rect(x+12+j*20,y-30,9,4,j%2?cyan:steel);
    }else{
      // Neural-core stage adds a repeating lattice of purple conduits.
      drawRing(x,y,38,col[0],4);drawRing(x,y,23,col[1],2);
      pixelLine(x-40,y-40,x+40,y+40,3,col[2]);pixelLine(x+40,y-40,x-40,y+40,3,col[2]);
    }
  }
  ctx.globalAlpha=1;rect(0,0,384,240,'#02082650');
  for(let x=-round(w.cam)%4;x<384;x+=4){
    const bounds=w.borders(x);
    for(let j of [0,1]){
      const y=bounds[j],d=j?1:-1,f=Math.abs(((x+round(w.cam))/4)%8-4);
      rect(x,j?y:0,4,j?240-y:y,col[0]);rect(x,y+(j?0:-12-f*3),4,12+f*3,col[1]);
      rect(x,y+(j?0:-7),4,7,col[2]);rect(x,y+(j?0:-2),4,2,col[3]);
      if(f<2)rect(x,y+(13+f)*d,4,4,col[2]);
    }
  }
  for(const a of w.items)prize(a);
  for(const e of g.foes){
    if(e.kind==='node'){
      rect(e.x-10,e.top,20,77,navy);rect(e.x-7,e.top,14,77,col[2]);
      for(let j=0;j<5;j++)rect(e.x-7,e.top+4+j*15,14,4,col[1]);
      enemySprite('orb',e.x,e.y,e.flash,1.5);if(e.secret)starburst(e.x,e.y-12,4,gold);
    }else{
      enemySprite(e.kind==='drone'?'drone':'orb',e.x,e.y,e.flash,e.kind==='roller'?1.8:1.2);
      if(e.kind==='roller')starburst(e.x+10*Math.sin(T*.12),e.y+10*Math.cos(T*.12),3,white);
      if(e.warning)ascii('!',e.x-14,e.y-5,1,gold,'center',true);
    }
  }
  const b=g.boss;
  if(b&&!b.dead){
    for(let i=0;i<8;i++){
      const a=b.t*.044+i*Math.PI/4,x=b.x+36*Math.cos(a),y=b.y+36*Math.sin(a);
      pixelLine(b.x,b.y,x,y,10,col[2]);enemySprite('orb',x,y,b.flash,i%2?1:1.5);
    }
    enemySprite('orb',b.x,b.y,b.flash,4.5);drawRing(b.x,b.y,18,col[3],3);
    cut(b.x-11,b.y-11,22,22,b.warning?white:rose,5);cut(b.x-8,b.y-7,10,14,navy,3);rect(b.x-7,b.y-6,4,5,white);
  }
  for(const p of g.players)if(p.hp){
    if(p.inv&&(T>>2)%2)ctx.globalAlpha=.6;
    if(p.shield)drawRing(p.x,p.y,18,cyan,1);
    if(p.clone||g.link)center('ship'+p.i,p.x-12,p.y+18,.66);
    rect(p.x-23+T%6,p.y,12,4,orange);rect(p.x-18,p.y+1,9,2,white);
    center('ship'+p.i,p.x,p.y);
    center('head'+p.i,p.x-1,p.y-6);
    rect(p.x-9,p.y,16,2,p.i?lime:red);rect(p.x-1,p.y-1,3,3,gold);ctx.globalAlpha=1;
  }
  worldEffects(g);
}
const lockColors={R:red,B:'#4ba8ff',E:lime,r:red,b:'#4ba8ff',k:lime,c:gold,'?':'#c278ff',Q:rose,g:orange};
function keySprite(kind,x,y,s){
  const c=lockColors[kind];
  if(kind==='k'||kind==='c'){
    cut(x-8*s,y-6*s,16*s,12*s,navy);rect(x-7*s,y-5*s,14*s,10*s,c);
    rect(x-7*s,y-2*s,14*s,3*s,navy);rect(x-2*s,y,4*s,3*s,white);
  }else{
    cut(x-7*s,y-8*s,14*s,13*s,navy);cut(x-6*s,y-7*s,12*s,11*s,c);
    rect(x-2*s,y-4*s,4*s,5*s,white);rect(x-2*s,y+3*s,4*s,10*s,c);rect(x,y+6*s,6*s,3*s,c);
  }
}
function mazeScene(g,w){
  const p=g.players[0],dx=Math.cos(w.angle),dy=Math.sin(w.angle),focal=222;
  for(let i=0;i<12;i++){
    rect(0,i*10,384,10,'rgb('+(39-i*2)+','+(50-i*3)+','+(86-i*5)+')');
    rect(0,230-i*10,384,10,'rgb('+(50-i*3)+','+(62-i*4)+','+(92-i*5)+')');
  }
  for(let j=-6;j<7;j++)pixelLine(192,120,192+j*100,240,1,'#222746');
  for(let i=1;i<=8;i++)rect(0,120+105/i,384,1,steel);
  const step=touchUI?3:2,depth=new Float32Array(384);
  for(let x=0;x<384;x+=step){
    const t=(x-192)/focal,a=w.cast(p.x,p.y,dx-dy*t,dy+dx*t);
    depth.fill(a.d,x,x+step);
    const h=Math.min(1500,round(focal/a.d)),y=120-h/2,u=Math.floor(a.u*32);
    const accent=lockColors[a.ch],dim=a.side;
    const wall=w.v?(dim?'#613451':'#915160'):(dim?'#273461':'#445688');
    rect(x,y,step,h,navy);
    if(u>0&&u<31){
      rect(x,y+h*.04,step,h*.89,wall);
      rect(x,y+h*.04,step,h*.038,dim?'#465785':'#7690bd');
      rect(x,y+h*.11,step,h*.018,deep);
      rect(x,y+h*.72,step,h*.18,dim?deep:'#324580');
      rect(x,y+h*.75,step,h*.03,dim?'#465785':'#7690bd');
      if(u<3||u>29)rect(x,y+h*.12,step,h*.6,deep);
      if((u===5||u===26))for(const m of [.2,.64])rect(x,y+h*m,step,h*.024,navy);
      if(accent){
        if(u>3&&u<28){
          rect(x,y+h*.14,step,h*.86,navy);
          if(u!==15&&u!==16)rect(x,y+h*.22,step,h*.73,accent);
          if(u>7&&u<24){
            rect(x,y+h*.42,step,h*.21,deep);
            if(Math.abs(u-16)<4){rect(x,y+h*.46,step,h*.07,white);if(Math.abs(u-16)<2)rect(x,y+h*.53,step,h*.06,white)}
          }
          if(u%6<3)rect(x,y+h*.83,step,h*.06,gold);
        }
      }else if((a.i+a.j)%3===1&&u>7&&u<24){
        rect(x,y+h*.065,step,h*.09,navy);rect(x,y+h*.08,step,h*.044,'#8475a0');
      }else if(u>9&&u<22)for(let j=0;j<3;j++)rect(x,y+h*(.27+j*.05),step,h*.022,deep);
    }
    ctx.globalAlpha=Math.min(.79,a.d*.108);rect(x,y,step,h,navy);ctx.globalAlpha=1;
  }
  const actors=[];
  for(const e of [...w.items,...g.foes])if(!e.dead){
    const rx=e.x-p.x,ry=e.y-p.y,d=rx*dx+ry*dy;
    if(d>.18)actors.push({e,d,x:192+focal*(ry*dx-rx*dy)/d});
  }
  for(const {e,d,x} of actors.sort((a,b)=>b.d-a.d)){
    const size=Math.min(178,focal/d*.71),enemy=e.hp!==undefined;
    let l=Math.max(0,Math.floor(x-size*.55)),r=Math.min(383,Math.ceil(x+size*.55));
    while(l<r&&depth[l]<d-.05)l++;
    while(r>l&&depth[r]<d-.05)r--;
    if(l>=r)continue;
    ctx.save();ctx.beginPath();ctx.rect(l,0,r-l+1,240);ctx.clip();
    if(enemy){
      enemySprite(e.kind==='g'?'sentry':'orb',x,120+size*.12,e.flash,size/17);
      if(e.warning)ascii('!',x,111-size*.42,2,red,'center',true);
    }else if(typeof e.kind==='string'&&e.kind.startsWith('medal')){
      const m=MEDALS[Number(e.kind.slice(5))];
      if(m){drawRing(x,122+size*.15,Math.max(7,size*.12),m.color,1);center(m.art,x,122+size*.15,.7*size/36)}
    }else keySprite(e.kind,x,122+size*.15+Math.sin(T*.08)*2,size/36);
    ctx.restore();
  }
  reticle(192,120,7,white);
  const y=194+w.fire*1.4;
  if(w.fire)starburst(192,y-16,17,gold);
  cut(170,y,44,64,navy,6);cut(175,y+3,34,50,steel,5);
  rect(181,y+5,22,19,deep);rect(184,y+8,16,3,cyan);rect(184,y+14,16,3,cyan);
  cut(156,y+29,72,34,navy,6);rect(162,y+34,60,9,red);rect(181,y+33,22,7,gold);
  for(const a of g.players)if(a.hp){
    const side=a.i?1:-1,px=192+side*44;
    const up=w.fire&&w.shooters?.includes(a.i);
    center((up?'attack':'idle')+a.i,px,222-(up?4:0),1.8,side>0);
    rect(px-13,237,26,3,a.i?lime:red);
  }
  if(w.alert)rect(0,0,384,240,'#ff392f54');
  const unit=5,ox=377-w.w*unit,oy=7;
  cut(ox-3,oy-3,w.w*unit+6,w.h*unit+6,'#0b1034e8');
  w.map.forEach((row,j)=>row.forEach((c,i)=>{
    if(c!=='.')rect(ox+i*unit,oy+j*unit,unit,unit,lockColors[c]||'#586c9d');
  }));
  for(const e of [...w.items,...g.foes])if(!e.dead){
    const col=typeof e.kind==='string'&&e.kind.startsWith('medal')?
      MEDALS[Number(e.kind.slice(5))]?.color:lockColors[e.kind];
    rect(ox+e.x*unit-2,oy+e.y*unit-2,4,4,col||steel);
  }
  const px=ox+p.x*unit,py=oy+p.y*unit;
  pixelLine(px,py,px+dx*7,py+dy*7,2,cyan);rect(px-2,py-2,5,5,white);
  const door=w.cast(p.x,p.y,dx,dy);
  if(door.d<1.4&&lockColors[door.ch])word(door.ch==='?'?'射击暗墙':'按开门',192,148,14,gold,true);
  if(g.boss&&!g.boss.dead&&w.keys.b)word('要塞核心',44,8,12,rose,true);
}
