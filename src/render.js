const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
const images={},glyphs=new Map();
const navy='#10173e',deep='#1e3078',sky='#5eceff',cyan='#69f7ff',white='#fffdec',gold='#ffdf29',red='#ff4541';
let W=640,H=360,T=0,compact=false,touchUI=false,playX=0,playY=0;
const round=Math.round;
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(round(x),round(y),round(w),round(h))}
function sprite(id,x,y,scale=1,flip=false){
  const f=images[id],w=round(f.width*scale),h=round(f.height*scale);
  if(flip){ctx.save();ctx.translate(round(x)+w,round(y));ctx.scale(-1,1);ctx.drawImage(f,0,0,w,h);ctx.restore()}
  else ctx.drawImage(f,round(x),round(y),w,h);
}
function center(id,x,y,s=1,flip=false){sprite(id,x-images[id].width*s/2,y-images[id].height*s/2,s,flip)}
function pixelLine(x1,y1,x2,y2,width,c){
  let n=Math.ceil(Math.max(Math.abs(x2-x1),Math.abs(y2-y1)));
  for(let i=0;i<=n;i++){let k=i/(n||1);rect(x1+(x2-x1)*k-width/2,y1+(y2-y1)*k-width/2,width,width,c)}
}
function cut(x,y,w,h,c,b=2){
  rect(x+b,y,w-2*b,h,c);rect(x,y+b,w,h-2*b,c);
  if(b>1)rect(x+1,y+1,w-2,h-2,c);
}
function panel(x,y,w,h,col,shadow,border=navy){
  cut(x,y,w,h+3,border,4);cut(x+2,y+2,w-4,h-1,shadow,2);
  cut(x+2,y+2,w-4,h-5,col,2);rect(x+4,y+2,w-8,1,white);
}
function tinted(col){
  if(glyphs.has(col))return glyphs.get(col);
  let sheet=document.createElement('canvas'),raw=images.glyphs;
  sheet.width=raw.width;sheet.height=raw.height;
  const pen=sheet.getContext('2d');pen.drawImage(raw,0,0);
  pen.globalCompositeOperation='source-in';pen.fillStyle=col;pen.fillRect(0,0,sheet.width,sheet.height);
  glyphs.set(col,sheet);return sheet;
}
function han(str,cx,y,size=16,col=white,space=0,shadow=false){
  const left=cx-(str.length*(size+space)-space)/2;
  if(shadow)han(str,cx+1,y+1,size,navy,space);
  for(let i=0;i<str.length;i++){
    let k=HAN.indexOf(str[i]);
    if(k<0)continue;
    ctx.drawImage(tinted(col),(k%16)*18,Math.floor(k/16)*18,18,18,round(left+i*(size+space)),round(y),size,size);
  }
}
const ABC={
 '%':'19190204081313',A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',
 G:'0f10101711110f',H:'1111111f111111',I:'1f04040404041f',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
 M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',
 S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'111111110a0a04',W:'11111115151b11',X:'11110a040a1111',
 Y:'11110a04040404',Z:'1f01020408101f',0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010601011e',
 r:'00001619101010',u:'0000111111130d',o:'00000e1111110e',k:'10101214181412',p:'00001e111e1010',
 4:'02060a121f0202',5:'1f10101e01011e',6:'0710101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01011e',
 '-':'0000001f000000','+':'0004041f040400','.':'00000000000c0c','/':'01010204081010','!':'04040404040004','>':'10080402040810',
 '<':'01020408040201','^':'040e1504040404','v':'04040404150e04',':':'00040000000400'
};
const letterCache=new Map();
function ascii(str,x,y,sz=1,col=white,align='center',shadow=false,gap=1){
  str=String(str);let width=(str.length*(5+gap)-gap)*sz;
  if(align==='center')x-=width/2;else if(align==='right')x-=width;
  if(shadow)ascii(str,x+1,y+sz,sz,navy,'left',false,gap);
  for(let i=0;i<str.length;i++){
    let char=str[i],rows=ABC[char];if(!rows)continue;
    let key=char+col;
    if(!letterCache.has(key)){
      const img=document.createElement('canvas');img.width=5;img.height=7;
      let p=img.getContext('2d');p.fillStyle=col;
      for(let j=0;j<7;j++)for(let b=0;b<5;b++)if(parseInt(rows.slice(2*j,2*j+2),16)&(16>>b))p.fillRect(b,j,1,1);
      letterCache.set(key,img);
    }
    ctx.drawImage(letterCache.get(key),round(x+i*(5+gap)*sz),round(y),5*sz,7*sz);
  }
}
function starburst(x,y,r,c){
  rect(x-1,y-r,2,r*2+1,c);rect(x-r,y-1,r*2,2,c);
  rect(x-2,y-2,4,4,c);rect(x-1,y-1,2,2,white);
}
function cloudbank(y,time,scale=1){
  for(let i=-1;i<Math.ceil(W/(scale*93))+2;i++){
    let x=(i*93-time%93)*scale;
    sprite('cloud'+(i%2===0?2:0),x,y+Math.sin(i*17+time/80)*7*scale,(i%2===0?.99:1.13)*scale);
  }
}
function mill(x,y,s,frame){
  center('mill',x,y,s);
  let cx=x,cy=y-21*s;
  for(let i=0;i<4;i++){
    let a=frame*.012+Math.PI/2*i,dx=Math.cos(a)*s,dy=Math.sin(a)*s;
    const blade=(from,to,w,c,off=0)=>pixelLine(cx+dx*from-dy*off,cy+dy*from+dx*off,cx+dx*to-dy*off,cy+dy*to+dx*off,Math.max(1,round(w*s)),c);
    blade(0,27,3,navy);blade(9,26,6,deep,1);blade(9,26,4,white,1);blade(23,25,4,'#ff5936',1);
    blade(1,25,1,'#ae5730',-1);
  }
  cut(cx-4*s,cy-4*s,8*s,8*s,navy);cut(cx-2*s,cy-2*s,4*s,4*s,gold,1);
}
function skyBG(){
  const colors=['#1162df','#146be7','#1875ee','#1b7df4','#2086fa','#2591ff','#289dff','#29a9ff','#2eb5ff','#36bfff','#44c9ff','#59d4ff','#71dfff','#86e7ff','#94ebff','#a8f4ff'];
  for(let j=0;j<colors.length;j++){
    let sy=Math.floor(j*H/18);rect(0,sy,W,H-sy,colors[j]);
  }
  for(let i=0;i<12;i++){
    let y=34+(i*1237)%(H*.62),x=((i*159+T*.12)%(W+132))-122;
    ctx.globalAlpha=.21;rect(x,y,46+i%3*34,1,white);rect(x+15,y-2,23+i%3*28,2,white);ctx.globalAlpha=1;
  }
  for(let i=0;i<7;i++){
    const x=((i*239+T*.082)%(W+160))-115;
    ctx.globalAlpha=.8;center('cloud'+(i%2?1:3),x,H*(.19+(i*97%58)/100),.64+i%3*.18);ctx.globalAlpha=1;
  }
  for(let i=-1;i<=Math.ceil(W/256);i++)sprite('hill',i*256-T*.025%256,H-126);
  cloudbank(H-94,T*.037,1.27);
  rect(0,H-32,W,32,'#bbebff');
  cloudbank(H-48,T*.12,1.25);
}
function homeLayout(){
  const mid=W/2;
  if(compact)return {tx:mid,ty:78,ts:Math.min(W/270,1.08),hx:mid+4,hy:201+(H-510)*.54,hs:.64+(H-510)*.0022,mx:mid,my:H-175};
  const s=Math.min(1.17,W/525);
  return {tx:mid-Math.min(W*.202,128),ty:93,ts:s*1.06,hx:mid+Math.min(W*.216,149),hy:149,hs:s,mx:mid-Math.min(W*.202,127),my:165};
}
function titleArt(){
  skyBG();
  let {tx,ty,ts,hx,hy,hs}=homeLayout(),t=T;
  hy+=Math.sin(t*.055)*4;
  // Floating landscape
  if(!compact){
    center('islet',W*.533,65+Math.sin(t*.03)*3,.69);
    center('grove',W-14,H*.47+Math.sin(t*.02)*3,.82);
    center('islet',75,H*.50+Math.sin(t*.023)*2,.83);
    mill(W-90,H-61+Math.sin(t*.035)*2,1.25,t);
    mill(20,H-66+Math.cos(t*.034)*2,.98,t+61);
    center('islet',W*.574,H-50+Math.cos(t*.03)*2,.68);
    center('cloud1',W-16,68+Math.sin(t*.013)*4,1.23);
    center('cloud3',-2,111+Math.cos(t*.02)*4,1.34);
  }else{
    mill(14,H-152,.86,t);
    center('grove',W-13,H-235,.84);
    center('islet',W-24,124,.72);
  }
  for(let j=0;j<11;j++){
    let x=((j*147+23)%W),y=42+(j*87)%(H-141);
    if(Math.sin(t*.06+j)>.2)starburst(x,y,2+round(2*Math.sin(t*.06+j)),white);
  }
  const px=hx-48*hs,py=hy+57*hs;
  for(let i=0;i<3;i++){
    let len=[84,66,49][i]+5*Math.sin(t*.74),c=['#ff5925','#ffdc2f',white][i];
    for(let j=0;j<len;j++){
      let r=round((16-i*5)*(1-j/len)*hs+Math.sin((j+t)*.23)*1.7);
      if(r>0)rect(px-j*hs,py+j*.57*hs-r,2,r*2,c);
    }
  }
  for(let i=0;i<15;i++){
    let k=(t*1.4+17*i)%76+56;
    rect(px-k*hs,py+(k*.56+Math.sin(i*13)*16)*hs,4,2,i%2?gold:white);
  }
  center('hero',hx,hy,hs);
  for(let i=0;i<3;i++){
    let [dx,dy,size]=[[-87,-58,1.06],[89,62,1.06],[-7,-94,.82]][i];
    center('star0',hx+dx*hs,hy+dy*hs+Math.sin(t*.071+i*2)*5,size*hs);
  }
  center('title',tx,ty+Math.sin(t*.036)*1.6,ts);
  if(clock(Math.floor(t/45),2))starburst(tx+85*ts,ty-39*ts,5,white);
  starburst(tx-108*ts,ty+17*ts,4+round(Math.sin(t*.08)),gold);
}
function record(x,y){
  center('star0',x+10,y+10,1.08);
  ascii('HI-SCORE',x+26,y,1,white,'left',true,2);
  ascii(String(game.best).padStart(7,'0'),x+25,y+10,2,gold,'left',true);
}
function icon(type,x,y,col){
  if(type==='sound'){
    rect(x-7,y-2,4,6,col);
    for(let i=0;i<5;i++)rect(x-4+i,y-2-i,1,6+2*i,col);
    if(audio.enabled){
      for(let i=0;i<2;i++){
        let h=2+i*3;rect(x+3+i*4,y-h+1,1,h*2,col);rect(x+2+i*4,y-h,1,2,col);rect(x+2+i*4,y+h,1,2,col);
      }
    }else{
      pixelLine(x+3,y-2,x+8,y+3,2,col);pixelLine(x+3,y+3,x+8,y-2,2,col);
    }
  }else if(type==='full'){
    for(const i of [-1,1])for(const j of [-1,1]){
      const sx=x+(i<0?-7:5),sy=y+(j<0?-7:5);
      rect(sx,sy-(j>0?3:0),2,5,col);rect(sx-(i>0?3:0),sy,5,2,col);
    }
  }else if(type==='pause'){
    rect(x-5,y-6,4,12,col);rect(x+2,y-6,4,12,col);
  }else if(type==='book'){
    cut(x-10,y-6,21,14,col,1);rect(x-1,y-4,3,13,col);
    for(let z of [-8,2]){
      rect(x+z,y-5,7,11,white);rect(x+z+1,y-2,5,1,'#5283c1');rect(x+z+1,y+1,4,1,'#5283c1');
    }
  }
}
function keycap(x,y,key,w){
  cut(x,y,w,14,'#49629e',2);cut(x,y,w,12,'#fff8da',2);ascii(key,x+w/2,y+3,1,navy);
}
function medalCaption(m,x,y){
  const value=m.apply?'+1':'+'+m.points;
  han(m.label,x-3*value.length-2,y,13,m.color,0,true);
  ascii(value,x+15,y+3,1,m.color,'center',true);
}
function helpLayout(){
  // Use two rows on tall screens so all five portraits can stay at 2x.
  const cols=compact?3:MEDALS.length,scale=compact?2:1;
  const extra=(scale-1)*32+(Math.ceil(MEDALS.length/cols)-1)*104;
  const top=round(H/2)-158-extra/2;
  return {top,extra,cols,scale,backY:top+267+extra};
}
function help(){
  titleArt();rect(0,0,W,H,'#101637a8');
  const {top:y,extra,cols,scale}=helpLayout(),x=round(W/2);
  panel(x-153,y,306,313+extra,'#192d69','#101634');
  han('操作说明',x,y+9,20,gold,4,true);
  const row=(i,keys)=>{
    let yy=y+57+i*29;
    center('pilot'+i,x-130,yy);ascii((i+1)+'P',x-96,yy-10,1,i?cyan:gold);
    han(i?'路易吉':'马里奥',x-96,yy,12,white);
    keys.forEach((k,j)=>keycap(x-65+71*j,yy-8,k,51));
  };
  for(let j=0;j<3;j++)han(['移动','连射','投弹'][j],x-39+71*j,y+32,13,cyan);
  row(0,['WASD','J','K']);row(1,['<^v>','Z','X']);
  han(touchUI?'单人按住拖动，自动连射和投弹':'单人模式也可使用两套按键',x,y+103,14,touchUI?gold:white);
  rect(x-129,y+122,258,1,'#4e68a4');
  center('supply',x-114,y+136,.7);han('击中补给云掉落头像，再射击切换奖励',x+17,y+129,13);
  MEDALS.forEach((m,i)=>{
    const row=Math.floor(i/cols),n=Math.min(cols,MEDALS.length-row*cols);
    const cx=x+(i%cols-(n-1)/2)*(compact?92:57),top=y+150+row*104;
    center(m.art,cx,top+16*scale,scale);
    han(m.name,cx,top+32*scale+3,13,white);
    medalCaption(m,cx,top+32*scale+19);
  });
  center('foe3',x-110,y+229+extra,.7);han('炸弹命中准星处的地面炮台',x+14,y+222+extra,14);
  ['P','M','F'].forEach((k,i)=>{
    keycap(x-122+i*83,y+244+extra,k,18);han(['暂停','切换声音','全屏'][i],x-73+i*83,y+244+extra,13);
  });
}
function bandedSky(w,h,l){
  const bands=[
    ['#218cf1','#2f9ef7','#36aafb','#42b8fb','#4bc4fd','#5bceff','#79daff','#89e3ff'],
    ['#764499','#aa5397','#d45687','#e86375','#fc8064','#ff974f','#ffb958','#ffd683'],
    ['#16174f','#1c2363','#252873','#2d3586','#39419a','#434ba4','#4654b1','#546abe']][l];
  bands.forEach((c,i)=>rect(0,i*h/8,w,h-i*h/8+1,c));
}
function fightBackground(g){
  const l=g.stage,s=g.scroll;
  bandedSky(SW,SH,l);
  if(l===1){
    for(let i=0;i<34;i++){
      let r=round(Math.sqrt(34*34-i*i));rect(240-r,104-i,r*2,1,'#fff6a1');rect(240-r,104+i,r*2,1,'#ffe676');
    }
    rect(0,146,SW,SH,'#a95084');rect(0,147,SW,4,'#ffa449');
    for(let i=0;i<104;i++){
      let y=151+(i*31+s*.7)%190;
      let x=(i*157+Math.sin(y*.24)*14)%SW;
      rect(x,y,4+i%18,1,Math.abs(x-233)<(y-133)*.4?'#ffb66d':'#dc6486');
    }
  }
  if(l===2){
    for(let i=0;i<93;i++){
      let x=i*43%SW,y=(i*71+s*(i%2?.2:.4))%SH;
      if(i%19===0)starburst(x,y,2,'#99bdff');else rect(x,y,1,i%2+1,'#91bbff');
    }
    cut(222,35,47,47,'#ecfff1',12);cut(216,31,42,40,'#202568',11);
  }
  for(let i=0;i<10;i++){
    let y=(i*123+s*.43)%450-52;
    ctx.globalAlpha=l===0?.31:.15;
    center('cloud'+(i%2?1:3),i*103%356-18,y,.65+i%5*.17);
    ctx.globalAlpha=1;
  }
  for(let i=0;i<5;i++){
    let x=[11,296,21,323,20][i],y=(i*154+s*.78+80)%770-65;
    ctx.globalAlpha=l===0?.48:.34;
    if(i%2==0&&l===0)mill(x,y,.77,g.tick);
    else center(l===2?'castle':i%2?'grove':'islet',x,y,.91);
    ctx.globalAlpha=1;
  }
  rect(0,0,SW,SH,l===0?'#283c8040':'#11164147');
  for(const f of g.foes)if(f.kind===3){
    center('grove',f.x,f.y+8,.71);center('foe3',f.x,f.y-2);
  }
}
function drawRing(x,y,r,col,w=2){
  let steps=Math.max(16,round(7*r));
  for(let i=0;i<steps;i++)rect(x+r*Math.cos(6.283*i/steps)-w/2,y+r*Math.sin(6.283*i/steps)-w/2,w,w,col);
}
function reticle(x,y,r,c){
  for(let s of [-1,1]){
    for(let q of [-1,1]){
      rect(x+s*r-(s>0?4:0),y+q*r,5,1,c);rect(x+s*r,y+q*r-(q>0?4:0),1,5,c);
    }
  }
  rect(x-1,y-1,3,3,c);
}
function playerArt(p){
  if(!p.power)return 'pilot'+p.i;
  if(p.power>=2)return 'fire'+p.i;
  return 'super'+p.i;
}
function enemyArt(e,stage){
  const alt=(e.phase+e.idx)%2;
  if(e.kind===3)return 'foe3';
  if(stage===0){
    if(e.kind===0)return e.phase%3===1?'foe1':'foe0';
    if(e.kind===1)return alt?'redWing':'foe1';
    return 'foe2';
  }
  if(stage===1){
    if(e.kind===2)return 'redWing';
    return alt?'greyFish':'redFish';
  }
  if(e.kind===0)return alt?'spiny':'beetle';
  return e.kind===1?'bill':'foe2';
}
function pilot(p,g){
  if(!p.hp)return;
  const i=p.i,x=p.x,y=p.y,c=i?cyan:gold;
  if(!g.boss&&!g.finish){
    const ty=Math.max(9,y-72);
    reticle(x,ty,9,navy);reticle(x,ty,8,p.bomb?'#c0dbef':c);
    rect(x-9,ty+12,19,2,navy);rect(x-9,ty+12,19*(1-p.bomb/36),1,c);
  }
  if(p.shield){
    drawRing(x,y,19+Math.sin(g.tick*.1)*1.6,cyan);
    if(p.shield>1)drawRing(x,y,22,white,1);
    starburst(x+19*Math.sin(g.tick*.1),y+19*Math.cos(g.tick*.1),2,white);
  }
  if(p.inv>0&&(p.inv>>2)%2)ctx.globalAlpha=.52;
  const body=playerArt(p),foot=p.power?15:10;
  for(let side of [-1,1]){
    for(let j=0;j<3;j++){
      let len=round(7+Math.sin(g.tick*.75+side)*2-j*2);
      rect(x+side*5-2+j,y+foot,5-j*2,len,i?['#087835','#82fb63',white][j]:[red,gold,white][j]);
    }
  }
  center(body,x,y,1,p.lean<0);
  ctx.globalAlpha=1;
  rect(x-1,y-1,3,3,navy);rect(x,y,1,1,white);
  if(g.count===2||g.tick<190){
    const ly=y+foot+18<SH?y+foot+10:y-foot-14;
    ascii((i+1)+'P',x,ly,1,c,'center',true);
  }
}
function enemySprite(id,x,y,flash,scale=1,flip=false){
  center(id,x,y,scale,flip);
  if(flash>2){
    if(!images[id+'lit']){
      const s=images[id],c=document.createElement('canvas');c.width=s.width;c.height=s.height;
      const p=c.getContext('2d');p.drawImage(s,0,0);p.globalCompositeOperation='source-in';p.fillStyle=white;p.fillRect(0,0,s.width,s.height);images[id+'lit']=c;
    }
    ctx.globalAlpha=.55;center(id+'lit',x,y,scale,flip);ctx.globalAlpha=1;
  }
}
function rewardNotices(g){
  let y=g.boss?25:5;
  for(const {i,str,col} of g.labels.slice(-3)){
    // Chinese tiles and the 5x7 Latin font have different advances.
    const advance=ch=>ch===' '?8:ch in ABC?12:16;
    const width=[...str].reduce((w,ch)=>w+advance(ch),g.count===2?22:0);
    let x=round((SW-width)/2);
    cut(x-9,y,width+18,23,'#10173ef2',3);
    rect(x-7,y+4,2,15,col);
    if(g.count===2){
      ascii((i+1)+'P',x+2,y+8,1,i?cyan:gold,'left');
      rect(x+17,y+5,1,13,'#536594');x+=22;
    }
    for(const ch of str){
      if(ch in ABC)ascii(ch,x+1,y+5,2,col,'left');
      else if(ch!==' ')han(ch,x+8,y+3,16,white);
      x+=advance(ch);
    }
    y+=25;
  }
}
function drawField(g){
  fightBackground(g);cloudSecret(g);
  for(const c of g.clouds)center('supply',c.x,c.y);
  for(const e of g.foes){
    if(e.kind===3)continue;
    let y=e.y+Math.sin(g.tick*.16+e.idx)*1.5;
    const id=enemyArt(e,g.stage);
    const flip=e.kind===1?e.sign>0:e.kind===0?Math.cos(e.t*.038+e.phase)>0:e.x<SW/2;
    enemySprite(id,e.x,y,e.flash,1,flip);
  }
  if(g.boss){
    const b=g.boss;
    enemySprite('boss'+g.stage,b.x,b.y,b.flash,1,g.stage===2&&b.x<SW/2);
    if(b.phase===2)for(let s of [-1,1])starburst(b.x+34*s,b.y+21,4+round(2*Math.sin(T*.36)),red);
  }
  for(const a of g.shots){
    if(a.gpu)rect(a.x-2,a.y,5,21,orange);
    cut(a.x-2,a.y-6,5,13,navy);rect(a.x-1,a.y-5,3,10,a.i?cyan:gold);rect(a.x,a.y-4,1,8,white);
  }
  for(const a of g.bombs){
    const step=a.t/24,y=a.y+(a.target-a.y)*step;
    cut(a.x-4,y-5,9,10,navy);cut(a.x-2,y-3,5,5,red);rect(a.x-1,y-3,2,2,white);
    starburst(a.x,y+7,3,gold);
  }
  for(const a of g.drops){
    center(MEDALS[a.kind].art,a.x,a.y);
    starburst(a.x+14,a.y-13,3+round(Math.sin(a.t*.14)),white);
  }
  extraVfx(g);visitor(g,SW,SH);rewardNotices(g);
  for(const p of g.players)pilot(p,g);
  for(const a of g.beams){
    if(a.t>=18){
      rect(a.x-11,0,22,SH,'#ff335337');
      for(let i=0;i<SH;i+=18)rect(a.x-1,i+(T%18),2,8,red);
      for(let i of [28,226])ascii('!',a.x,i,2,gold,'center',true);
    }else{
      rect(a.x-11,0,22,SH,'#fc5fff');rect(a.x-8,0,16,SH,cyan);rect(a.x-4,0,8,SH,white);
      for(let i=0;i<SH;i+=3)rect(a.x+Math.sin(i*73+T)*12,i,3,4,white);
    }
  }
  for(const a of g.bad){
    let x=a.x,y=a.y;
    cut(x-4,y-4,9,9,navy,3);cut(x-3,y-3,7,7,white);cut(x-2,y-2,5,5,a.kind?'#ff3e19':'#f10e71',1);
    rect(x-1,y-1,2,2,a.kind?gold:'#ff87ba');
  }
  for(const a of g.fx){
    drawRing(a.x,a.y,a.r*(16-a.t)/10,a.color,a.t>5?3:1);
    if(a.t>7)starburst(a.x,a.y,round((a.t-5)*1.45),white);
  }
  for(const a of g.debris)rect(a.x,a.y,a.life>6?3:1,3,a.col);
  if(g.flash)rect(0,0,SW,SH,'#fffede47');
}
function health(p,x,y){
  center('icon'+p.i,x+12,y+(p.lives?10:14));
  if(p.lives)ascii('+'+p.lives,x+12,y+21,1,'#ffb44a');
  ascii((p.i+1)+'P',x+28,y+4,1,p.i?cyan:gold,'left');
  for(let i=0;i<5;i++){
    let col=i<p.hp?'#ff4d5d':'#485380',xx=x+44+i*10;
    rect(xx,y+4,3,2,col);rect(xx+4,y+4,3,2,col);rect(xx,y+6,7,2,col);rect(xx+1,y+8,5,1,col);rect(xx+2,y+9,3,1,col);rect(xx+3,y+10,1,1,col);
    if(i<p.hp)rect(xx+1,y+5,1,1,white);
  }
  ascii('LV'+(p.power+1),x+28,y+17,1,gold,'left');
  for(let i=0;i<4;i++)rect(x+50+i*5,y+17,4,7,i<=p.power?gold:'#49598a');
  if(p.shield)ascii('S'+p.shield,x+79,y+17,1,cyan,'left');
}
function banner(big,sub,c=gold){
  const top=SH/2-40;
  rect(0,top,SW,74,'#10173ee8');rect(0,top,SW,2,c);rect(0,top+72,SW,2,c);
  ascii(big,SW/2,top+14,2,c,'center',true,2);han(sub,SW/2,top+37,20,white,3);
}
function gameview(g){
  const x=playX,y=playY;
  if(W>SW+30){
    bandedSky(W,H,g.stage);
    for(let i=0;i<10;i++){
      let px=i*211%(W+85)-26,py=i*169%H;
      ctx.globalAlpha=.43;center('cloud'+(i%4),px,py,.96);ctx.globalAlpha=1;
    }
    if(x>=104){
      if(!g.stage)mill(W-x*.5,H-69,Math.min(1.3,x/110),g.tick);
      else center(g.stage===1?'grove':'castle',W-x*.5,H-60,1.18);
      center('hero',x*.47,H-80,Math.min(.83,x/193));
    }
    rect(0,0,W,H,'#0d184c83');
    if(x>=112){
      const c=x/2;
      record(c-54,16);
      ascii('STAGE 0'+(g.stage+1),c,72,1,gold,'center',true,2);
      han(STAGES[g.stage],c,91,16,white,2,true);
      center('boss'+g.stage,c,161,Math.min(.86,x/140));
      han(BOSSES[g.stage],c,206,13,gold,1,true);
      MEDALS.forEach((m,i)=>{
        const cy=62+i*38;
        center(m.art,W-c-33,cy);
        han(m.name,W-c+17,cy-15,13,white,0,true);
        medalCaption(m,W-c+17,cy+2);
      });
      const controls=g.count===2?['1P  WASD','J / K','2P  <^v>','Z / X']:['WASD / <^v>','J / Z','K / X'];
      controls.forEach((v,i)=>ascii(v,W-c,251+i*19,1,white,'center',true,2));
      if(g.count===1){
        han('连射',W-c-36,267,12,gold,0,true);han('投弹',W-c-36,286,12,gold,0,true);
      }
    }else if(x>=61){
      ascii('STAGE',x/2,60,1,gold,'center',true,2);
      ascii('0'+(g.stage+1),x/2,78,2,white,'center',true);
      center('boss'+g.stage,x/2,153,(x-6)/128);
      han(BOSSES[g.stage],x/2,202,12,gold,0,true);
      MEDALS.forEach((m,i)=>{
        const cy=92+i*52;
        center(m.art,W-x/2,cy);
        medalCaption(m,W-x/2,cy+17);
      });
    }
  }else rect(0,0,W,H,navy);
  rect(x-4,0,SW+8,H,navy);rect(x-2,y-2,SW+4,SH+4,'#638ac6');
  ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,SW,SH);ctx.clip();
  if(g.shake)ctx.translate(round(Math.sin(g.tick*13)*g.shake*.24),round(Math.cos(g.tick*4)*g.shake*.23));
  drawField(g);ctx.restore();
  ctx.save();ctx.translate(x,y);
  if(g.boss&&!g.finish){
    const b=g.boss;
    rect(0,0,SW,21,'#111b4bea');han(BOSSES[g.stage],36,3,13,gold);
    rect(70,7,242,7,'#4b466c');rect(70,7,242*b.hp/b.max,7,b.phase===1?'#ff7047':'#f63765');rect(70,7,242*b.hp/b.max,2,'#ffd387');
  }
  if(g.tick<97&&!g.rush)banner('STAGE  0'+(g.stage+1),STAGES[g.stage]);
  if(g.rush)ascii('RUSH '+(g.leg+1)+'/8',SW/2,SH-14,1,gold,'center',true);
  if(g.tick>g.bossTime-110&&g.tick<g.bossTime)banner('! WARNING !',BOSSES[g.stage],T%32<16?'#ff6a57':gold);
  if(g.finish>98)banner('+'+((g.stage+1)*5000+(g.award?.score||0)),g.rush?'首领击破':g.stage<2?'关卡通过':'全关制霸');
  ctx.restore();
  rect(x,y-34,SW,32,navy);health(g.players[0],x+4,y-33);
  if(y>=68){
    ascii('HI-SCORE',x+8,y-58,1,gold,'left');
    ascii(String(g.best).padStart(7,'0'),x+67,y-58,1,white,'left');
  }
  if(g.count===2)health(g.players[1],x+SW-100,y-33);
  else{ascii('STAGE 0'+(g.stage+1),x+SW-47,y-28,1,cyan);han(STAGES[g.stage],x+SW-47,y-18,13)}
  ascii('SCORE',W/2,y-30,1,gold);ascii(String(g.score).padStart(7,'0'),W/2,y-20,2,white);
  const spaceBelow=H-y-SH;
  if(touchUI&&spaceBelow>=28&&g.state==='play'&&!g.paused){
    const cy=y+SH+round(spaceBelow/2);
    if(g.count===1){
      han('按住拖动',W/2-60,cy-7,14,gold);
      rect(W/2-19,cy-7,1,14,'#5a77b1');
      han('自动连射和投弹',W/2+42,cy-7,14,white);
    }else han('双人共用一台键盘',W/2,cy-7,14,gold);
  }
  overlay(g);
}
