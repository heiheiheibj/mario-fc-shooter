// Sprite coordinates use a two-screen-pixel grid. All stances share the same feet.
const faces={
 punk:[
 '...##..##.##......',
 '..#hh##hh#hh###...',
 '..#hhlhhhlhhhhh#..',
 '..#hlhhhhhhhhhhh#.',
 '.#hhh###########..',
 '.#hh#ssssssssss#..',
 '.#hh#s###########.',
 '.#hh#ss#ll###ll#..',
 '.#hs#sss###ss###..',
 '..#ssssssssssss#..',
 '...##ddssswwwww#..',
 '.....#ddddssss#...',
 '......########....'],
 claw:[
 '.....######.......',
 '...##bbbbbb##.....',
 '..#bbblbbbbbb#....',
 '.#bbblbbbbbbbb#...',
 '.#bblbbbbbbbbbb#..',
 '.#bbb###########..',
 '..#bb#sww##sw##...',
 '..#cb#ss##ss##s#..',
 '..#cc##########...',
 '...#cccccllccc#...',
 '....#bccclccc#....',
 '.....########.....'],
 rival:[
 '......##...##....',
 '..##.#hh###hh#...',
 '.#hh#llhhhhll##..',
 '..#hllhlhhlllhh#.',
 '.#lhllhhlhlhhll#.',
 '..#hllhhhhhhhhh#.',
 '..#hhlh##sssss#..',
 '..#hh#ss#s##ss#..',
 '...#h#sssss#w##..',
 '....##ddsssssss#.',
 '.....#ddsssww#...',
 '......#ddssss#...',
 '.......######....']
};
const ink8='#09091c',skin8='#ffbb79',shade8='#c56144';
const suits=[
 ['#f33832','#96203c','#ffda54','#362146'],
 ['#25c64a','#087442','#b1ffff','#172241'],
 ['#9255ea','#422367','#d29dff','#ef7d29'],
 ['#5cc77e','#23566b','#d5f580','#2e254c'],
 ['#ff922e','#a02548','#ffef84','#482343']
];
function faceIcon(look){
  const icon=document.createElement('canvas'),head=faces[look];
  icon.width=18;icon.height=head.length;
  const brush=icon.getContext('2d'),[c,b,l,h]=suits[4];
  const colors={'#':ink8,h,l,c,b,s:skin8,d:shade8,w:'#ffffea'};
  head.forEach((row,y)=>[...row].forEach((v,x)=>{
    if(colors[v]){brush.fillStyle=colors[v];brush.fillRect(x,y,1,1)}
  }));
  return icon;
}
function fighterArt(f,scale=2){
  const pose=f.move,kind=pose?.kind,active=pose&&pose.t>=pose.wind-1&&pose.t<pose.wind+7;
  const rival=f.look==='rival',player=!!f.hero;
  const hurt=f.stun>0||f.life===0,long=rival||f.look==='duel',masked=['belt','claw'].includes(f.look);
  const fancy=long||masked,phase=(T>>3)%2;
  const [c,b,l,h]=rival?['#21bffa','#2044a4','#b1ffff','#172241']:suits[f.boss?4:f.i],white8='#ffffea';
  const colors={'#':ink8,h,l,c,b,s:skin8,d:shade8,w:white8};
  if(rival){colors.h='#ff9a13';colors.l='#fff18a';colors.s='#ee9569'}
  const head=faces[f.look],y=f.y-f.z;
  ctx.save();ctx.translate(round(f.x),round(y));ctx.scale(scale*f.face,scale);
  if(f.blink&&f.blink%4>=2)ctx.globalAlpha=.58;
  const box=(x,y,w,h,col)=>rect(x,y,w,h,col);
  function limb(x,y,a,d,n,base,hi){
    pixelLine(x,y,a,d,n+2,ink8);pixelLine(x,y,a,d,n,base);
    pixelLine(x,y-1,a,d-1,Math.max(n-2,1),hi);
  }
  const stride=f.walk?(phase?3:-3):0,hop=f.z>0;
  const kick=active&&['kick','sweep','fly'].includes(kind),punch=active&&!kick;
  const low=f.duck||kind==='sweep',hip=-(low?6:long?16:masked?12:9)+(hop?2:0);
  const back=hurt?-4:active?3:pose?-1:0;
  const shoulder=hip-(long?10:masked?8:6)+(!f.walk&&!pose&&!hop?phase:0);
  const pants=player?'#1b306f':rival?'#3b569c':b,shine=player?'#386bd1':rival?'#6f98ed':c;
  for(const i of [-1,1]){
    const fly=i>0&&kick,extend=fly?(kind==='sweep'?2:kind==='fly'?0:-4):0;
    const footX=fly?(long?23:21):i*(long?10:6)+stride*i+(low?i*2:0);
    const footY=fly?(kind==='sweep'?-2:shoulder+extend):hop?(i>0?-8:-5):-2;
    const kneeX=fly?10:round(footX*.67)+(i===1?3:1),kneeY=fly?footY+1:round((footY+hip)/2)-(i===1?2:0);
    limb(i*2,hip,kneeX,kneeY,5,pants,shine);limb(kneeX,kneeY,footX,footY,4,pants,shine);
    if(rival){
      limb(kneeX,kneeY,footX,footY,4,'#d0664e','#efa36f');
      box(kneeX-3,kneeY-2,6,3,ink8);box(kneeX-2,kneeY-1,4,1,white8);
    }
    box(footX-3,footY-2,8,4,ink8);box(footX-2,footY-2,5,3,player?'#a74a23':c);
    box(footX-2,footY,6,1,player?'#ffc06a':white8);
  }
  const arm=(front,x1,y1,x2,y2)=>{
    const xx=back+(front?-3:4);
    limb(xx,shoulder,x1,y1,4,b,rival?skin8:c);
    limb(x1,y1,x2,y2,3,masked||player?b:shade8,masked||player?c:skin8);
    if(player){
      cut(x2-3,y2-3,7,7,ink8,1);box(x2-2,y2-2,5,5,white8);
      box(x2-2,y2+1,5,2,'#92bbf3');box(x2-3,y2,2,2,white8);return;
    }
    cut(x2-3,y2-3,7,7,ink8,1);box(x2-2,y2-2,5,5,fancy?c:skin8);
    box(x2-1,y2-2,3,1,fancy?l:white8);box(x2-2,y2+1,4,2,fancy?b:shade8);
  };
  arm(false,back+9,shoulder+3,back+(f.guard?8:10),shoulder-(f.guard?6:1));
  limb(0,hip,back,shoulder,10,b,c);
  box(back-5,shoulder-2,10,3,f.boss?l:masked?b:c);
  if(player){
    box(back-4,shoulder+2,9,hip-shoulder,shine);
    for(const dx of [-4,3]){
      box(back+dx,shoulder-2,2,6,shine);box(back+dx,shoulder+2,2,2,gold);
    }
    box(-5,hip,10,3,pants);box(-4,hip-1,9,2,shine);
  }else if(rival){
    box(back-4,shoulder-3,8,9,'#2043a1');
    box(back-3,shoulder-3,6,3,colors.s);box(back-2,shoulder+2,5,2,white8);
  }else if(!masked){box(back+2,shoulder-2,2,6,white8);box(back,shoulder,2,2,l)}
  else{box(back,shoulder-1,5,6,l);box(back,shoulder+1,5,1,b)}
  if(!player){box(-5,hip,11,3,ink8);box(-4,hip,9,1,masked?l:white8);box(1,hip,3,2,l)}
  const hx=back-(player?9:7)+(hurt?-2:0),hy=shoulder-(player?14:head.length)+1;
  if(fancy&&!rival&&!player){
    const angle=f.walk||active?1:-1;
    for(let j=0;j<10;j++)box(hx-j,hy+5+round(Math.sin((j+phase*4)*.46)*2)+angle,2,2,masked?l:c);
  }
  if(player)sprite('head'+f.i,hx,hy);
  else head.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]!=='.')box(hx+i,hy+j,1,1,colors[row[i]])});
  if(hurt){
    box(hx+11,hy+9,4,1,ink8);
    if(f.blink)starburst(hx+14,hy+4,3,gold);
  }
  if(masked&&player){
    const swing=active||kind==='fly',spin=kind==='spin';
    const start=swing?(spin?-27:3):-5,top=swing?shoulder+4:shoulder+12;
    const end=swing?26:12,bot=swing?shoulder-3:shoulder-11;
    limb(start,top,end,bot,2,'#ed8748',l);
    box(end-1,bot-1,3,3,white8);
    if(swing){
      for(let j=0;j<12;j++)box(26-round(j*j*.09),bot+j-6,2,1,white8);
      if(spin)for(let j=0;j<24;j++)box(j*2-24,shoulder+round(Math.sin(j*.25)*6),3,1,l);
    }
  }
  if(punch){
    arm(true,back+7,shoulder+1,back+(kind==='wave'?14:16),shoulder-1);
    if(kind==='throw')arm(false,back+6,shoulder-3,back+12,shoulder-6);
    if(!masked){box(back+5,shoulder-5,9,1,l);box(back+4,shoulder+3,6,1,white8)}
  }
  else if(f.guard)arm(true,back+3,shoulder+1,back+6,shoulder-5);
  else if(masked&&player)arm(true,back-5,shoulder+5,back+2,shoulder+2);
  else arm(true,back-6,shoulder+5,back-1,shoulder+1);
  ctx.restore();
}
function pixelSun(x,y,r,color,striped=false){
  for(let j=-r;j<=r;j++){
    const w=round(Math.sqrt(r*r-j*j));
    if(!striped||j<2||j%6<4)rect(x-w,y+j,w*2,1,color);
  }
}
function rooftops(offset,base,fill,lights){
  for(let j=-1;j<19;j++){
    const x=j*24-round(offset%24),v=j+Math.floor(offset/24)+27,y=base-(v*v*17%41);
    rect(x,y,25,158,fill);rect(x+6,y-6,12,6,fill);
    if(v%2)rect(x+11,y-21,1,18,fill);
    for(let k=0;k<4;k++)for(let i=0;i<3;i++)if((v+i*7+k*3)%5<2)rect(x+i*7+3,y+5+k*10,3,4,lights);
  }
}
function fightStage(w){
  const c=w.cam;
  if(w.duel){
    rect(0,0,384,240,'#3a214f');
    for(const [j,color] of ['#672554','#9e3358','#cc4954','#ee654b','#ff9454'].entries())rect(0,16+j*17,384,133,color);
    pixelSun(191,85,39,'#ffdf85',true);
    for(let x=0;x<384;x+=3){
      const y=102+17*Math.sin(x*.032+1)+8*Math.sin(x*.105);
      rect(x,y,3,80,'#8e3856');rect(x,118+14*Math.sin(x*.047),3,64,'#52264d');
    }
    // Tiled pagoda eaves and distant pines frame the open fighting space.
    for(const dir of [-1,1]){
      ctx.save();ctx.translate(dir<0?384:0,0);ctx.scale(dir,1);
      rect(53,29,2,65,ink8);
      for(let j=0;j<4;j++){
        const y=47+20*j,x=54;
        rect(x-15-j*3,y+5,30+j*6,61,'#291535');
        for(let i=-2;i<3;i++)rect(x+i*6,y+8,3,7,'#ad4656');
        for(let i=0;i<=35+j*4;i+=2)for(const s of [-1,1]){
          const top=y+Math.floor(Math.min(i*.49,12))-Math.max(0,i-(30+j*4))*.7;
          rect(x+s*i,top,2,5,'#251333');rect(x+s*i,top,2,1,'#7a334c');
        }
      }
      for(let n=0;n<4;n++){
        const x=103+n*12,y=88+n%3*10;
        for(let j=0;j<28;j++){const r=round(j*.31+j%9*.42);rect(x-r,y+j,r*2,1,'#301a3b')}
        rect(x-2,y+22,4,29,'#301a3b');
      }
      ctx.restore();
    }
    rect(0,134,384,39,'#301935');
    for(let x=0;x<390;x+=24){
      rect(x,128,5,42,'#843349');rect(x,128,2,42,'#c45b4e');rect(x-1,125,7,4,'#dc7550');
    }
    for(const y of [136,154]){rect(0,y,384,6,'#922e44');rect(0,y,384,2,'#e26e4f')}
    rect(0,170,384,70,'#291630');
    for(let j=0;j<5;j++)for(let x=0;x<412;x+=49){
      const y=171+j*14,xx=x-(j%2)*25;
      rect(xx,y,48,13,j<2?'#aa5865':'#873d59');rect(xx,y,48,2,'#cd7369');
      rect(xx+8,y+6,13,1,'#85425c');
    }
  }else if(w.belt){
    rect(0,0,384,240,'#0b1033');pixelSun(299-round(c*.11),35,20,'#7aa6ce');
    rooftops(c*.23,73,'#192950','#365481');
    rect(0,89,384,42,'#20406a');
    for(let i=0;i<42;i++)rect((i*79+T*.13)%384,93+i*7%36,12,2,'#386694');
    for(let i=-1;i<5;i++){
      const x=i*134-round(c*.65%134);
      rect(x,51,9,74,'#0c1739');rect(x-11,47,98,5,'#101735');
      pixelLine(x+3,31,x+73,47,2,'#101735');rect(x+2,31,3,16,'#101735');
      rect(x+68,48,2,27,'#101735');rect(x+51,73,41,24,'#212343');
      for(let j=0;j<5;j++)rect(x+54+j*8,76,4,18,'#393058');
    }
    // The final berth comes into view as the second gate opens.
    const hull=793-round(c);
    if(hull<384){
      rect(hull-41,42,60,48,'#232945');rect(hull-48,42,74,4,'#404664');
      for(let i=0;i<6;i++)rect(hull-37+i*9,50,6,8,'#85726b');
      rect(hull-17,17,3,26,'#131831');rect(hull-19,16,7,4,'#984a58');
      for(let i=0;i<3;i++){
        const xx=hull-184+i*46;
        rect(xx,72,44,26,'#572842');rect(xx,72,44,2,'#8c4257');
        for(let j=0;j<5;j++)rect(xx+4+j*8,76,3,20,'#713450');
      }
      for(let j=0;j<34;j++)rect(hull-216+j*.62,89+j,337,1,j>25?'#762f49':'#151d37');
      ascii('07',hull-181,94,1.55,'#62718c');
    }
    rect(0,124,384,116,'#131330');rect(0,126,384,3,'#7895aa');
    for(let i=0;i<8;i++){
      const y=131+i*14;
      rect(0,y,384,13,i%2?'#374067':'#39466b');
      for(let x=-round((c+i%3*28)%80);x<384;x+=80){
        rect(x,y,2,13,'#242c53');rect(x+4,y+4,18,1,'#49537c');rect(x+3,y+9,2,2,'#1d2746');
      }
    }
    for(let x=-round(c%64);x<405;x+=64){rect(x,115,7,12,'#151536');rect(x-2,113,11,4,'#45648b')}
    rect(0,231,384,9,'#101029');
    for(let x=-round(c%20);x<384;x+=20)for(let j=0;j<6;j++)rect(x+j,231+j,9,1,'#ce7845');
  }else{
    rect(0,0,384,240,'#467ac3');
    for(let i=0;i<5;i++){rect(i*94-31,31+i%3*8,53,4,'#96c6da');rect(i*94-12,28+i%3*8,20,3,'#96c6da')}
    rooftops(0,90,'#43649c','#5476ab');
    for(let i=0;i<3;i++){
      const x=i*144-18,y=i===1?71:55;
      rect(x,y,132,104,'#703c51');rect(x+3,y+4,126,101,'#ab655a');
      for(let j=0;j<7;j++)for(let k=0;k<2;k++)if(i!==1||!k){
        const xx=x+6+j*17,yy=y+12+34*k;
        rect(xx,yy,13,22,'#482e4e');rect(xx+1,yy+2,10,18,'#435584');rect(xx+5,yy+1,1,19,'#302546');
        rect(xx-1,yy+22,15,2,'#dc8766');
      }
      rect(x-2,y,136,5,'#3c2742');rect(x,y+1,134,1,'#df8861');
      if(i===1){
        rect(x+4,82,124,31,'#241c40');rect(x+6,84,120,27,'#86324c');
        ascii('POWER GYM',x+66,90,2,'#ffb869','center',true);
      }
      for(let j=0;j<14;j++)rect(x+j*9+2,120,9,9,j%2?'#ae4350':'#eca768');
      rect(x+2,129,127,28,'#392741');
    }
    rect(0,153,384,87,'#302336');
    for(let i=0;i<20;i++)rect(20*i,155,19,9,'#927281');
    rect(0,166,384,74,'#51405f');rect(0,166,384,2,'#a78383');
    for(let i=0;i<9;i++)rect(i*48,218,30,4,'#bf956b');
    rect(0,235,384,5,'#22192f');
  }
}
function fightBar(g,w,x,y){
  const col=[gold,cyan];
  for(const p of w.pair){
    const i=p.i,left=x+(i?226:10);
    ascii(i?g.count===2?'2P / LUIGI':'CPU / BOLT':'1P / MARIO',left+74,y+3,1.25,col[i]);
    rect(left-1,y+16,150,12,white);rect(left,y+17,148,10,'#852345');
    const n=round(148*p.life/100),offset=i?148-n:0;
    rect(left+offset,y+17,n,10,col[i]);rect(left+offset,y+18,n,2,white);
    for(let j=1;j<10;j++)rect(left+j*14.8,y+17,1,10,navy);
    for(let j=0;j<2;j++)cut(left+(i?137-11*j:j*11),y+3,8,8,j<w.wins[i]?col[i]:'#3a4880');
  }
  ascii(String(Math.ceil(w.time/60)).padStart(2,'0'),x+192,y+8,2.6,w.time>600?white:red);
}
function fightScene(g,w){
  fightStage(w);
  ctx.save();ctx.translate(-round(w.cam),0);
  const actors=w.duel?w.pair:[...g.foes,...g.players.filter(p=>p.hp)];
  for(const f of actors){
    const x=f.x,y=f.y;
    rect(x-20,y-1,40,4,'#17112a');rect(x-14,y-3,28,8,'#17112a');
  }
  for(const f of w.fallen){
    const a=25-f.ttl;
    ctx.save();ctx.translate(round(f.x+f.dir*a*1.9),round(f.y-15-Math.sin(a*.126)*25));ctx.rotate(f.dir*Math.PI/2);
    fighterArt({...f,x:0,y:0,z:0,life:0});ctx.restore();
  }
  for(const f of [...actors].sort((a,b)=>a.y-b.y||b.i-a.i)){
    const h=w.duel?87:f.boss?77:w.belt?64:61,top=f.y-f.z-h;
    if(f.thrown){
      ctx.save();ctx.translate(round(f.x),round(f.y-f.z-27));ctx.rotate(f.face*Math.PI*.5);
      fighterArt({...f,x:0,y:27,z:0});ctx.restore();
    }else fighterArt(f,f.boss?2.4:2);
    if(!w.duel){
      if(f.i<2){
        const color=f.i?cyan:gold;
        ascii((f.i+1)+'P',f.x,top-13,1,color,'center',true);ascii('v',f.x,top-5,1,color,'center',true);
        if(f.inv>0&&f.inv<110&&T%10<5)rect(f.x-12,f.y+1,24,2,cyan);
      }else{
        if(!f.boss){rect(f.x-14,top-6,28,5,ink8);rect(f.x-13,top-5,26*f.hp/f.max,3,rose)}
        if(f.move&&f.move.t<f.move.wind)ascii('!',f.x,top-21,2,gold,'center',true);
      }
    }
    if(f.guard)ascii('GUARD',f.x,top-9,1,cyan,'center',true);
    if(f.chain>1&&f.chainTime>18&&f.i<2)ascii(f.chain+' HIT',f.x,Math.max(5,top-26),1.3,gold,'center',true);
  }
  for(const shot of g.shots){
    const x=shot.x,y=shot.y;
    pixelSun(x,y,10,shot.i?cyan:orange);pixelSun(x,y,6,white);
    for(let i=0;i<3;i++)rect(x-(shot.dx>0?23:0),y+6*i-6,23,2,i===1?white:shot.i?cyan:gold);
  }
  worldEffects(g);ctx.restore();
  if(w.duel&&(w.intro||w.end)){
    const str=w.intro?(w.intro>23?'ROUND '+w.round:'FIGHT!'):w.result<0?'DRAW':(w.time?'K.O.  ':'TIME  ')+(w.result?g.count===2?'2P':'CPU':'1P')+' WIN';
    ascii(str,192,64,2.6,gold,'center',true);
  }else if(w.belt&&!g.foes.length&&!g.finish&&T%42<32)ascii('GO >>',332,41,2,gold,'center',true);
}
