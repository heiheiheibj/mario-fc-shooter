function fieldMark(p,y=p.y-22){
  ascii((p.i+1)+'P',p.x,y,1,p.i?cyan:gold,'center',true);
}
function raceCar(x,y,color,boost,driver){
  cut(x-12,y-18,24,37,ink8,4);cut(x-9,y-17,18,33,color,4);
  for(const s of [-1,1]){
    rect(x+s*9-1,y-11,2,22,ink8);rect(x+s*6-2,y-15,4,3,white);
    rect(x+s*6-2,y+13,4,2,orange);
    rect(x+s*11-1,y-7,3,3,color);
    if(boost)rect(x+s*5-2,y+18,3,T%4<2?6:3,orange);
  }
  rect(x-2,y-17,4,32,white);cut(x-8,y-8,16,18,ink8);
  rect(x-6,y-7,12,4,'#5979a9');rect(x-5,y-7,5,1,ice);
  rect(x-6,y-2,12,8,color);rect(x-2,y-2,4,8,white);
  if(driver!==undefined)center('head'+driver,x,y+1);
}
function tankArt(x,y,d,color,driver){
  ctx.save();ctx.translate(round(x),round(y));ctx.rotate(Math.atan2(d[0],-d[1]));
  rect(-10,-9,20,19,ink8);
  for(const s of [-1,1]){
    rect(s*7-2,-8,5,17,color);
    for(let i=0;i<4;i++)rect(s*7-2,-8+i*4+(T>>3)%2,5,2,'#594552');
  }
  cut(-6,-7,13,14,color,2);rect(-5,-6,10,2,white);
  rect(-4,-4,8,9,ink8);rect(-3,-2,6,6,color);
  rect(-2,-13,4,11,ink8);rect(-1,-13,2,13,white);
  ctx.restore();
  if(driver!==undefined)center('head'+driver,x-d[0]*2,y-d[1]*2,.89,d[0]<0);
}
function crosshair(p){
  const color=p.i?cyan:gold;
  drawRing(p.x,p.y,12,ink8,4);drawRing(p.x,p.y,12,color,2);
  rect(p.x-17,p.y-1,35,3,ink8);rect(p.x-1,p.y-17,3,35,ink8);
  rect(p.x-17,p.y,35,1,white);rect(p.x,p.y-17,1,35,white);rect(p.x-1,p.y-1,3,3,red);
  fieldMark(p,p.y<28?p.y+17:p.y-26);
}
function ballArt(x,y){
  pixelSun(x,y,8,ink8);pixelSun(x,y,7,white);
  for(let j=0;j<5;j++)rect(x-1+6*Math.cos(j*1.257+T*.1),y-1+6*Math.sin(j*1.257+T*.1),3,3,ink8);
  cut(x-2,y-2,5,5,ink8,1);
}
function airBackdrop(marsh){
  rect(0,0,384,240,marsh?'#579cd2':'#31519a');
  for(let i=0;i<9;i++){
    const x=i*57-(T*.13%64)-16,y=31+i*53%108;
    for(let j=0;j<3;j++)cut(x+j*9,y-j%2*5,18,10,marsh?'#99c5da':'#577ec2',4);
  }
  if(marsh){
    for(let j=0;j<2;j++)for(let x=-8;x<398;x+=8){
      const y=129+j*24+Math.sin(x*.059+j)*13;
      cut(x-5,y,21,68,j?'#276052':'#3d7780',6);
    }
    rect(0,184,384,56,'#275487');rect(0,181,384,4,'#62ad6b');
    for(let j=0;j<60;j++)rect((j*73+T*.17)%384,188+j*13%51,14,1,'#497fb4');
    for(let i=0;i<38;i++){
      const x=i*13%384,y=225+(i*7)%15;
      rect(x,y,4,22,'#103e3b');rect(x+1,y-5,2,11,'#55ab51');
    }
  }else{
    rooftops(0,195,'#263975','#425a99');
    rect(0,231,384,9,'#143268');
    for(let i=0;i<38;i++)rect((i*11+T*.4)%384,230+(i%2)*2,6,2,cyan);
  }
}
function mixScene(g,w){
  const players=livePlayers(g);
  if(g.mode==='race'){
    rect(0,0,384,240,'#29724c');
    for(let y=0;y<240;y+=2){
      const x=w.bend(y),i=Math.floor((y-w.offset)/20);
      rect(0,y,x-138,2,'#2d86bc');rect(x-146,y,10,2,'#dcb065');
      rect(x-111,y,222,2,ink8);rect(x-109,y,218,2,i%2?'#eb5540':'#ffecc2');
      rect(x-101,y,202,2,'#353448');
      if(i%2)for(let j=-2;j<2;j++)rect(x+j*40+19,y,2,2,'#9995a0');
    }
    for(let i=0;i<5;i++){
      const y=i*66+w.offset%66-45,x=w.bend(y)+135;
      rect(x-3,y,6,24,'#562f32');pixelSun(x,y,15,'#124335');pixelSun(x-2,y-4,12,'#39983d');
      rect(9,y+17,23,2,'#62b5d2');
    }
    const finish=196+w.offset-w.goal;
    if(finish> -10)for(let i=0;i<20;i++)for(let j=0;j<2;j++)rect(w.bend(finish)-100+10*i,finish+j*10,10,10,(i+j)%2?white:ink8);
    for(const a of g.foes)raceCar(a.x??w.bend(a.y)+a.lane*39,a.y,['#83a7dc','#ad6fca','#ff9243'][a.skin],false);
    for(const p of players){
      if(p.inv&&T%10>=7)ctx.globalAlpha=.7;
      raceCar(p.x,p.y,p.i?'#20cc60':red,w.speed>3.6,p.i);
      ctx.globalAlpha=1;
      fieldMark(p,p.y-29);
    }
  }else if(g.mode==='breaker'){
    rect(0,0,384,240,'#060729');
    for(let i=0;i<70;i++)rect(i*79%384,i*59%240,1,1,'#543783');
    for(const x of [0,373])for(let y=0;y<241;y+=24){
      rect(x,y,11,23,'#463896');rect(x+2,y,6,19,'#8356cf');rect(x+3,y+2,4,4,ice);
    }
    rect(8,0,368,7,steel);rect(8,7,368,2,cyan);
    for(const a of w.bricks){
      const x=a.x-16,y=a.y-6;
      rect(x,y,32,13,['#eb3d5c','#f78f2c','#31b568','#248beb'][a.color]);
      rect(x+1,y+1,30,2,'#ffffb9');rect(x+1,y+1,2,10,'#ffffb9');
      rect(x,y+11,32,2,'#692654');rect(x+30,y+2,2,9,'#692654');
    }
    for(const p of players){
      const n=p.radius||29,c=p.i?cyan:gold;
      cut(p.x-n,p.y-4,n*2,11,c,3);rect(p.x-n+4,p.y-3,n*2-8,2,white);
      rect(p.x-12,p.y-3,24,9,p.i?'#285bc1':'#ce204c');
      center('head'+p.i,p.x,p.y+10);
      for(const side of [-1,1])cut(p.x+side*12-3,p.y+3,7,6,white,1);
      ascii((p.i+1)+'P',p.x+16,229,1,c,'center',true);
    }
    if(!g.finish&&w.balls.every(a=>!a.dy||!g.players[a.owner].hp))word(touchUI?'按发球开始':'按 J 发球',192,146,16,gold,true);
    for(const a of w.balls)if(g.players[a.owner].hp){pixelSun(a.x,a.y,5,a.owner?cyan:gold);pixelSun(a.x,a.y,3,white)}
  }else if(g.mode==='tank'){
    rect(0,0,384,240,'#080810');rect(0,0,384,5,'#605870');
    for(let j=0;j<24;j++)for(let i=0;i<15;i++)rect(j*16,i*16,2,2,'#242333');
    for(const q of w.blocks){
      const x=q.x-8,y=q.y-8;
      if(q.steel){
        rect(x,y,16,16,steel);rect(x+1,y+1,13,13,white);rect(x+3,y+3,11,11,'#73729c');
      }else for(let i=0;i<4;i++)for(let j=0;j<2;j++){
        const xx=x+j*8,yy=y+i*4;rect(xx,yy,7,3,'#9d3c25');rect(xx,yy,7,1,'#df8742');
      }
    }
    rect(175,230,34,6,'#934731');rect(182,202,3,28,white);rect(185,202,19,13,red);
    starburst(194,208,4,gold);
    if(w.wall){rect(155,193,74,4,cyan);rect(155,197,4,39,cyan);rect(225,197,4,39,cyan)}
    for(let i=0;i<w.base;i++)rect(188+i*5,221,3,6,lime);
    for(const e of g.foes)tankArt(e.x,e.y,e.dir,e.flash?white:e.hp>1?rose:orange);
    for(const p of players){tankArt(p.x,p.y,p.dir,p.i?cyan:gold,p.i);fieldMark(p,p.y>26?p.y-22:p.y+13)}
  }else if(g.mode==='balloon'){
    airBackdrop(false);
    for(const a of w.items){
      const {x,y}=a;
      for(let j=-1;j<2;j++)cut(x-5+j*9,y-20+Math.abs(j)*3,11,10,j?lime:white,3);
      for(const j of [-1,1])pixelLine(x+11*j,y-9,x+3*j,y,1,white);
      center('toad',x,y+4,.79);
    }
    for(const e of g.foes){
      center('beetle',e.x,e.y);
      for(const i of [-1,1])cut(e.x+i*10-4,e.y+(T%20<10?-9:0),8,6,'#ec504d',1);
    }
    for(const p of players){
      for(const i of [-1,1]){
        const x=p.x+i*8;
        pixelLine(x,p.y-21,p.x,p.y,1,ink8);pixelSun(x,p.y-22,9,ink8);pixelSun(x,p.y-22,8,p.i?cyan:red);rect(x-5,p.y-26,3,4,white);
      }
      center('jump'+p.i,p.x,p.y,1,p.vx<0);fieldMark(p,p.y+12);
    }
  }else if(g.mode==='bombs'){
    rect(0,0,384,240,'#080d20');rect(21,9,342,222,'#19453c');
    w.grid.forEach((row,j)=>row.forEach((v,i)=>{
      const x=22+i*20,y=10+j*20;
      if(v==='#'){
        rect(x,y,20,20,ink8);rect(x+1,y+1,18,18,'#536487');rect(x+1,y+1,18,3,'#98adc2');
        rect(x+1,y+2,3,16,'#7a93ac');rect(x+16,y+4,3,15,'#424469');
      }else if(v==='+')tileBox(x,y,'brick');
      else if(v==='T'){
        cut(x,y,20,20,ink8);rect(x+3,y+3,14,14,'#be2863');ascii('!',x+10,y+4,1.6,white);
        if(T%30<13)starburst(x+17,y+1,3,gold);
      }else rect(x+7,y+7,3,3,'#1d5247');
    }));
    for(const b of w.charges)center('bomb',32+b.x*20,20+b.y*20,b.t%20<10?1:1.25);
    for(const p of players){
      if(p.inv&&T%12>=8)ctx.globalAlpha=.65;
      center((p.gun>14?'attack':p.walk&&T%12<6?'walk':'idle')+p.i,p.x,p.y,1,p.face<0);
      ctx.globalAlpha=1;
      if(w.charges.some(a=>closeXY(a,nextCell(p),.5,.5)))starburst(p.x+7,p.y-6,3,orange);
      fieldMark(p,p.y-20);
    }
    for(const a of w.blasts){const x=32+a.x*20,y=20+a.y*20;cut(x-10,y-10,20,20,red,5);starburst(x,y,10,gold)}
  }else if(g.mode==='range'){
    airBackdrop(true);
    for(const e of g.foes)center('marsh'+[0,1,2,1][(T>>3)%4],e.x,e.y,1,e.dir<0);
    for(const p of players){
      const x=14+280*p.i,px=p.i?264:111;
      const fire=p.gun>9,flip=p.x<px;
      center((fire?'attack':p.reload?'walk':'idle')+p.i,px,215,1.85,flip);
      if(!p.reload){
        const side=flip?-1:1;
        pixelLine(px+side*6,217,px+side*22,205,5,ink8);
        pixelLine(px+side*6,216,px+side*22,204,2,ice);
        if(fire)starburst(px+side*24,202,6,gold);
      }
      cut(x-5,204,82,23,ink8);ascii(p.i?'2P':'1P',x,212,1,p.i?cyan:gold,'left');
      if(p.reload)ascii('LOAD',x+47,211,1,white);
      else for(let i=0;i<5;i++)cut(x+20+i*11,209,7,13,p.ammo>i?orange:'#424873',1);
    }
    for(const p of players)crosshair(p);
  }else if(g.mode==='soccer'){
    rect(0,0,384,240,'#242a58');
    for(let j=0;j<7;j++)for(let i=0;i<55;i++){
      const x=i*7,y=j*7;
      rect(x,y,4,4,['#884b6f','#635888','#3365a1','#444d75'][(i*j+i+j*j)%4]);
    }
    for(let i=0;i<6;i++)rect(0,48+i*32,384,32,i%2?'#236849':'#297453');
    rect(0,132,384,3,white);
    for(let i=0;i<2;i++)pixelLine(i?348:36,132,i?383:0,220,2,white);
    rect(55,42,274,90,'#183751');
    for(let i=0;i<27;i++)rect(58+i*10,42,1,90,'#42617a');
    for(let j=0;j<10;j++)rect(55,43+j*9,275,1,'#42617a');
    rect(51,39,282,6,white);rect(51,40,6,95,white);rect(327,40,6,95,white);
    const x=w.keeper;
    rect(x-21,109,42,4,ink8);
    for(const s of [-1,1]){pixelLine(x,91,x+s*25,80,6,orange);cut(x+s*25-5,73,11,12,white)}
    center('bear',x,94,1.55);center('sentry',w.defender,156,1.66);
    for(const p of players){
      const bx=g.count===1?192:p.i?237:147;
      const kick=p.gun>50;
      center((kick?'kick':p.gun>37?'walk':'idle')+p.i,bx+(p.i?16:-16),kick?201:203,1.65,!!p.i);
      if(!p.gun)ballArt(bx,209);
      crosshair(p);
    }
    for(const a of w.items)ballArt(a.x,a.y);
    if(w.result)ascii(w.scored?'GOAL!':'SAVE!',192,11,2.3,w.scored?gold:ice,'center',true);
  }
  worldEffects(g);
}
