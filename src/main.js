window.__gameScriptStarted=true;
const frame=document.querySelector('main'),box=document.querySelector('#buttons');
const keys=new Set();
const pref=(key,defaultVal)=>{try{return localStorage.getItem('jetkid.'+key)??defaultVal}catch{return defaultVal}};
function save(key,value){try{localStorage.setItem('jetkid.'+key,String(value))}catch{}}
const audio=new Synth(pref('sound','1')==='1');
let book;
try{book=JSON.parse(pref('book','{}'))}catch{book={}}
const game=new Arcade((...args)=>audio.sfx(...args),Number(pref('best','0'))||0,n=>save('best',n),book,b=>save('book',JSON.stringify(b)));
const pointers=new Map();
let pad=null,secretIndex=0;
const code=['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','KeyB','KeyA'];
let buttons=[],prevMode='',ready=false,scale=1,clockAt=0,remaining=0,drag=null,mouseFiring=false,vs=0;
function mode(){return game.state+game.mode+(game.paused?'-paused':'')}
function relayout(){
  if(!ready)return;
  const width=frame.clientWidth,height=frame.clientHeight;
  compact=width/height<1.29;
  touchUI=matchMedia('(pointer: coarse)').matches;
  // Reserve the extra bottom clearance only on touch devices. A narrow
  // desktop window still keeps the normal desktop position.
  vs=touchUI?20:0;
  const intro=['title','help','retro','practice','book','rushMenu','fightMenu'].includes(game.state);
  pad=null;pointers.clear();
  if(game.world&&!intro){
    H=width/height<1.16?clip(round(height/width*384),510,770):330;
    W=H>330?384:clip(round(width/height*H),384,650);
  }else{
  H=intro?(compact?clip(round(height/width*320),510,620):360):378;
  W=clip(round(width/height*H),intro?(compact?320:490):SW,intro?(compact?432:790):790);
  if(!intro&&W>SW&&W<SW+125)W=SW;
  if(!intro&&W===SW)H=clip(round(height/width*W),412,535);
  }
  canvas.width=W;canvas.height=H;ctx.imageSmoothingEnabled=false;
  scale=Math.min(width/W,height/H);
  canvas.style.width=round(scale*W)+'px';canvas.style.height=round(scale*H)+'px';
  playX=round((W-SW)/2);playY=H===378?36:Math.max(68,round((H-SH)/2)+33);
  if(playY+SH>H)playY=H-SH;
  if(game.world&&!intro){
    playX=round((W-384)/2);playY=H>330?round(114+(H-465)*.29):60;
    if(touchUI||H>=510)pad=padLayout();
  }
  rebuild();
}
function rebuild(){
  buttons=[];box.replaceChildren();prevMode=mode();
  const entries=items(),title=game.state==='title';
  const layout=homeLayout();
  function add(id,label,x,y,w,h){
    let b=document.createElement('button');
    b.type='button';b.setAttribute('aria-label',label);b.title=label;
    const r={x:round(x),y:round(y),w,h,id,label,el:b};buttons.push(r);
    let sx=canvas.clientWidth/W,sy=canvas.clientHeight/H;
    b.style.cssText='left:'+((frame.clientWidth-canvas.clientWidth)/2+r.x*sx)+'px;top:'+((frame.clientHeight-canvas.clientHeight)/2+(r.y-vs)*sy)+'px;width:'+w*sx+'px;height:'+(h+3)*sy+'px';
    const select=()=>{
      const t=game.state==='title';
      let i=null;
      if(id.startsWith('menu'))i=Number(id.slice(4))+(t?2:0);
      else if(t&&id==='party1')i=0;
      else if(t&&id==='party2')i=1;
      else if(t&&id==='start')i=items().length+2;
      if(i!==null&&i!==game.menu){game.menu=i;audio.sfx('move')}
      r.hover=true;
    };
    b.addEventListener('pointermove',select);b.addEventListener('focus',select);
    b.onpointerdown=()=>{select();r.pressed=true};
    b.onpointerup=()=>r.pressed=false;b.onpointerleave=()=>{r.pressed=false;r.hover=false};
    b.onclick=()=>{if(!b.isConnected)return;b.blur();activate(id)};
    box.appendChild(b);
  }
  const order=title?[6,7,0,1,2,3,4,5]:entries.map((_,i)=>i);
  for(const i of order)add('menu'+i,entries[i],...menuLayout(i));
  if(title){
    const x=Math.max(153,layout.mx);
    add('party1','单人出击',x-134,H-215,130,28);
    add('party2','双人合作',x+4,H-215,130,28);
    add('start','开始',...startButtonRect());
  }
  if(game.world){
    const y=H>330?9:2,size=H>330?32:22;
    if(game.state==='play'&&!game.paused)add('pause','暂停 (P)',W-3*size-21,y,size,size);
    add('sound',audio.enabled?'关闭声音 (M)':'开启声音 (M)',W-2*size-15,y,size,size);
    add('full',document.fullscreenElement?'退出全屏 (F)':'全屏 (F)',W-size-9,y,size,size);
    return;
  }
  if(['book','retro','practice','help','rushMenu','fightMenu'].includes(game.state))return;
  if(game.state!=='help'){
    let y=11,size=26,right=W-13,vertical=W>SW&&playX<112&&!title;
    if(vertical)right=W-playX/2+13;
    if(title&&hosted&&!installed)add('install','安装游戏',right-2*size-16-60,y,60,size);
    if(game.state==='play'&&!game.paused){
      if(W===SW){y=round((playY-34-26)/2)-1}
      if(vertical)add('pause','暂停 (P)',right-size,8,size,size);
      else add('pause','暂停 (P)',right-size*3-16,y,size,size);
    }
    add('sound',audio.enabled?'关闭声音 (M)':'开启声音 (M)',vertical?right-size:right-size*2-8,vertical?43:y,size,size);
    add('full',document.fullscreenElement?'退出全屏 (F)':'全屏 (F)',right-size,vertical?H-41:y,size,size);
  }
}
function toggleSound(){
  audio.set(!audio.enabled);save('sound',+audio.enabled);audio.sfx('move');rebuild();
}
async function full(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(frame.requestFullscreen)await frame.requestFullscreen();
    else throw Error('fullscreen');
  }catch{
    const msg=document.getElementById('loading');msg.textContent='此窗口限制全屏，可在浏览器中按 F11';msg.style.cssText='display:block;background:#111e54;padding:10px;bottom:8px;font-size:15px';
    setTimeout(()=>msg.style.display='none',1800);
  }
  relayout();
}
function clearInput(){keys.clear();pointers.clear();drag=null;mouseFiring=false}
function chooseParty(count,launch=false){
  game.party=count;
  audio.sfx('move');
  if(launch&&game.state==='title')game.start(count,'adventure');
}
function titleTarget(){
  return 'menu'+game.menu;
}
function activate(id){
  if(id==='install'){showInstall();return}
  audio.init();
  if(id==='full'){full();return}
  if(id==='sound'){toggleSound();return}
  clearInput();
  if(id==='pause')game.pause();
  else if(id==='start')chooseParty(game.party,true)
  else if(id.startsWith('party'))chooseParty(Number(id.at(-1)))
  else if(id.startsWith('menu')){
    const k=Number(id.slice(4));
    const show=(state,index=0)=>{game.state=state;game.menu=index;audio.sfx('star')};
    if(game.paused){if(k===0)game.pause();else game.home()}
    else if(game.state==='title'){
      if(k===7)show('fightMenu');
      else if(k===6){game.pickFrom='title';show('practice',game.practice)}
      else if(k===1)show('retro');
      else if(k===2&&game.book.rushNext)show('rushMenu');
      else if(k===4){game.page=0;show('book')}
      else if(k===5)show('help');
      else game.start(game.party,['classic','','rush','bonus'][k]);
    }else if(game.state==='fightMenu'){
      if(k===4)show('title',7);
      else{
        game.practice=[4,5,8,8][k];
        game.start(k===3?2:k===2?1:game.party,'practice',game.practice);
      }
    }else if(game.state==='rushMenu'){
      if(k===2)show('title',2);else game.start(game.party,'rush',0,k===0);
    }else if(game.state==='retro'){
      if(k===1){game.pickFrom='retro';show('practice',game.practice)}
      else if(k===3)show('title',1);
      else game.start(game.party,k===2?'endless':'adventure');
    }else if(game.state==='practice'){
      if(k===17)show(game.pickFrom,game.pickFrom==='title'?6:1);
      else{game.practice=k;game.start(game.party,'practice',k)}
    }else if(game.state==='book'){
      if(k===2)show('title',4);
      else{game.page=(game.page+(k?1:4))%5;audio.sfx('move')}
    }else if(game.state==='help')show('title',5);
    else if(game.state==='lost'||game.state==='won'){
      if(k===1)game.home();else if(game.state==='lost')game.load(true);else game.start(game.count,game.route,game.startAt);
    }
  }
  relayout();
}
const shortcuts=['KeyC','KeyB','Enter','Space','Escape','KeyP','KeyM','KeyF','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','KeyW','KeyS','KeyJ','KeyK','KeyZ','KeyX'];
window.addEventListener('keydown',e=>{
  if(installInfo.open)return;
  const k=e.code;
  if(!ready||!shortcuts.includes(k)||e.ctrlKey||e.altKey||e.metaKey)return;
  e.preventDefault();if(e.repeat)return;audio.init();
  if(game.state==='title'){
    if(k==='KeyC'){chooseParty(game.party===1?2:1);return}
    secretIndex=k===code[secretIndex]?secretIndex+1:k==='ArrowUp'?1:0;
    if(secretIndex===code.length){secretIndex=0;game.mark('code');game.mark('codeOn',game.book.codeOn?0:1);game.unlockTime=T+210;game.menu=0;audio.sfx('win');return}
  }
  if(k==='KeyM'){toggleSound();return}
  if(k==='KeyF'){full();return}
  if(k==='Escape'||k==='KeyP'){
    if(game.state==='play')activate('pause');
    else if(['help','book','practice','retro','rushMenu','fightMenu'].includes(game.state))activate('menu'+(items().length-1));
    else if(k==='Escape'&&game.state!=='title')activate('menu1');
    return;
  }
  const choices=items();
  if(choices.length){
    if(k==='Enter'||k==='Space'||k==='KeyJ'||k==='KeyZ'){
      if((k==='Enter'||k==='Space')&&e.target instanceof HTMLButtonElement){
        const focused=buttons.find(b=>b.el===e.target);if(focused){activate(focused.id);return}
      }
      activate(titleTarget());
    }else if(['ArrowUp','KeyW','ArrowDown','KeyS','ArrowLeft','KeyA','ArrowRight','KeyD'].includes(k)){
      const horizontal=['ArrowLeft','KeyA','ArrowRight','KeyD'].includes(k);
      const sign=['ArrowUp','KeyW','ArrowLeft','KeyA'].includes(k)?-1:1;
      const step=sign*(horizontal?1:game.state==='title'?2:game.state==='practice'?3:1);
      if(e.target instanceof HTMLButtonElement)e.target.blur();
      const total=choices.length;
      game.menu=(game.menu+step+total)%total;audio.sfx('move');
    }
  }else{
    if(k==='Enter'){activate('pause');return}
    keys.add(k);
  }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function inactive(){
  clearInput();
  audio.bgm?.pause();
  if(game.state==='play'&&!game.paused){game.pause();rebuild()}
}
window.addEventListener('blur',inactive);
document.addEventListener('visibilitychange',()=>{if(document.hidden)inactive()});
document.addEventListener('fullscreenchange',relayout);
window.addEventListener('resize',relayout);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
// On tall phones the bottom margin is also a drag surface, clear of the pilots.
frame.addEventListener('pointerdown',e=>{
  if(game.state!=='play'||game.paused)return;
  if(e.target!==canvas&&!(e.target===frame&&e.pointerType==='touch'))return;
  audio.init();canvas.setPointerCapture(e.pointerId);
  if(game.world&&(game.mode!=='wing'||pad)){
    pointerControl(e,true);return;
  }
  if(e.button===2||drag){mouseFiring=true;return}
  const p=game.players[0];drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:p.x,py:p.y,touch:e.pointerType!=='mouse'};
});
canvas.addEventListener('pointermove',e=>{
  if(pointers.has(e.pointerId)){pointerControl(e,false);return}
  if(!drag||e.pointerId!==drag.id)return;
  const side=!!game.world;
  drag.px=clip(drag.px+(e.clientX-drag.x)/scale*1.25,12,side?372:SW-12);
  drag.py=clip(drag.py+(e.clientY-drag.y)/scale*1.25,19,side?224:SH-16);
  drag.x=e.clientX;drag.y=e.clientY;
});
function release(e){pointers.delete(e.pointerId);if(drag&&e.pointerId===drag.id)drag=null;mouseFiring=false}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
canvas.addEventListener('lostpointercapture',release);
function loop(now){
  remaining+=Math.min(now-clockAt,100);clockAt=now;
  while(remaining>=1000/60){
    remaining-=1000/60;
    if(!game.paused)T++;
    let held=keys;
    if(drag||mouseFiring||pointers.size||keys.has('Space')){
      held=new Set(keys);
      for(const input of pointers.values())for(const key of input.keys)held.add(key);
      if(drag){
        let p=game.players[0],dx=drag.px-p.x,dy=drag.py-p.y;
        if(Math.abs(dx)>1.35)held.add(dx<0?'KeyA':'KeyD');
        if(Math.abs(dy)>1.35)held.add(dy<0?'KeyW':'KeyS');
        held.add('KeyJ');if(drag.touch)held.add('KeyK');
      }
      if(mouseFiring)held.add('KeyK');
      if(held.has('Space'))held.add(game.world&&['platform','run','tower','bonus','belt'].includes(game.mode)?'KeyK':'KeyJ');
    }
    game.update(held);
    if(prevMode!==mode()){clearInput();relayout()}
  }
  audio.music(game);render();requestAnimationFrame(loop);
}
Promise.all(Object.entries(FILES).map(([key,data])=>new Promise((resolve,reject)=>{
  let im=images[key]=new Image();im.onload=resolve;im.onerror=reject;im.src='data:image/png;base64,'+data;
}))).then(()=>{
  images.punkFace=faceIcon('punk');images.clawFace=faceIcon('claw');
  ready=true;window.__gameReady=true;window.__gameLoaderHide?.();document.querySelector('#loading').style.display='none';relayout();clockAt=performance.now();requestAnimationFrame(loop);
  if(hosted)requestAnimationFrame(()=>setTimeout(prepareOffline,0));
}).catch(()=>{
  document.querySelector('#loading').textContent='游戏画面加载失败';
  window.__gameLoaderFail?.('游戏画面加载失败，请点击重试。');
});
function padLayout(){
  const tall=H>330,r=tall?Math.min(68,(H-playY-296)/2):Math.min(57,W*.105);
  const y=tall?round((H+playY+251)/2)+8:H-80;
  return {x:tall?88:r+11,y,r,buttons:[
    {x:W-(tall?56:40),y:y-(tall?20:26),r:tall?37:31,k:'KeyK'},
    {x:W-(tall?142:105),y:y+17,r:tall?36:30,k:'KeyJ'}
  ]};
}
function drawPads(){
  if(!pad)return;
  const {x,y,r,buttons}=pad;
  const down=k=>keys.has(k)||[...pointers.values()].some(t=>t.keys.includes(k));
  ctx.globalAlpha=H>330?.98:.72;
  cut(x-r,y-r,2*r,2*r,'#0b1434',r*.32);
  for(const [dx,dy,k,s] of [[0,-1,'KeyW','^'],[1,0,'KeyD','>'],[0,1,'KeyS','v'],[-1,0,'KeyA','<']]){
    const cx=x+dx*r*.61,cy=y+dy*r*.61;
    cut(cx-r*.285,cy-r*.28,r*.57,r*.56,down(k)?gold:'#315797',4);ascii(s,cx,cy-7,2,down(k)?navy:white);
  }
  cut(x-8,y-8,16,16,steel,4);rect(x-3,y-3,6,6,deep);
  for(const a of buttons){
    const c=down(a.k)?white:a.k==='KeyJ'?gold:cyan;
    cut(a.x-a.r,a.y-a.r,2*a.r,2*a.r+4,navy,14);cut(a.x-a.r+3,a.y-a.r+3,2*a.r-6,2*a.r-6,c,12);
    word(a.k==='KeyJ'?actionLabel(game):MODES[game.mode][3],a.x,a.y-9,17,navy);
  }
  ctx.globalAlpha=1;
}
function pointerControl(e,first){
  const area=canvas.getBoundingClientRect(),x=(e.clientX-area.left)*W/area.width,y=(e.clientY-area.top)*H/area.height+vs;
  const old=pointers.get(e.pointerId),input={keys:[],kind:old?.kind};
  if(pad){
    const a=pad.buttons.find(b=>Math.hypot(x-b.x,y-b.y)<b.r+12);
    if(first){
      if(a)input.kind=a.k;
      else if(Math.hypot(x-pad.x,y-pad.y)<pad.r*1.5)input.kind='move';
      else if(e.pointerType==='touch'&&!['range','soccer'].includes(game.mode))return;
    }
    if(input.kind==='move'){
      const dx=x-pad.x,dy=y-pad.y;
      if(Math.abs(dx)>pad.r*.24)input.keys.push(dx<0?'KeyA':'KeyD');
      if(Math.abs(dy)>pad.r*.24)input.keys.push(dy<0?'KeyW':'KeyS');
    }else if(input.kind)input.keys.push(input.kind);
  }
  if(!input.kind){
    const p=game.players[0],mx=x-playX-(game.mode==='maze'?192:p.x-(game.world.cam||0));
    if(game.mode==='range'||game.mode==='soccer'){
      p.x=clip(x-playX,game.mode==='range'?5:70,game.mode==='range'?379:314);
      p.y=clip(y-playY,game.mode==='range'?8:56,game.mode==='range'?225:125);
      if(first&&e.button===2||e.buttons&2)input.keys.push('KeyK');else input.keys.push('KeyJ');
      pointers.set(e.pointerId,input);return;
    }
    input.keys.push(e.buttons&2?'KeyK':'KeyJ');
    if(Math.abs(mx)>15)input.keys.push(mx<0?'KeyA':'KeyD');
    if(['maze','tower','tank','bombs','belt','street','duel'].includes(game.mode)){
      const dy=y-playY-(game.mode==='maze'?120:p.y);
      if(Math.abs(dy)>25)input.keys.push(dy<0?'KeyW':'KeyS');
    }
  }
  pointers.set(e.pointerId,input);
}
