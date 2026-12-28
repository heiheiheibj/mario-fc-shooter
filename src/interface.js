function items(){
  if(game.paused)return ['继续游戏','返回标题'];
  const screens={
    title:['经典主线','复古挑战','BOSS RUSH','奖励房','图鉴与彩蛋','玩法说明','练习选关','格斗专区'],
    fightMenu:['街头铁拳','夜港双侠','擂台  1P VS CPU','擂台  1P VS 2P','返回标题'],
    rushMenu:['继续连战','重新挑战','返回标题'],
    retro:['章节连战','练习选关','无尽模式','返回标题'],
    practice:[...LEVELS.slice(0,17).map(([name],i)=>String(i+1).padStart(2,'0')+' '+name),'返回'],
    book:['上一页','下一页','返回标题'],help:['返回'],
    lost:['重试本关','返回标题'],won:['再玩一次','返回标题']
  };
  return screens[game.state]||[];
}
function menuLayout(i){
  const x=W/2,y=round(H/2);
  switch(game.state){
    case 'title':{
      const m=Math.max(153,homeLayout().mx);
      return [m+(i%2?69:-69)-65,H-181+34*Math.floor(((i+2)%8)/2),130,29];
    }
    case 'fightMenu':return [x-108,y-77+43*i,216,33];
    case 'rushMenu':
    case 'retro':return [x-99,y-65+47*i,198,36];
    case 'practice':return [x-147+(i%3)*100,y-104+38*Math.floor(i/3),94,31];
    case 'book':return [x-144+i*98,y+115,92,30];
    case 'help':return [x-79,helpLayout().backY,158,34];
    default:return [x-79,y-12+48*i,158,34];
  }
}
function menuButton(r){
  const {x,w,h,id,label}=r,k=Number(id.slice(4)),sel=(game.state==='title'?game.menu-2:game.menu)===k,y=r.y+(r.pressed?2:0);
  const title=game.state==='title',small=game.state==='practice',book=game.state==='book';
  if(small){
    const type=LEVELS[k]?.[1],fight=['street','belt','duel'].includes(type);
    rect(x,y,w,h,sel?gold:game.book['clear'+k]?lime:fight?'#ef7761':'#5872aa');
    rect(x+1,y+1,w-2,h-2,sel?'#ffc620':'#0e193c');
    if(k===17)word(label,x+w/2,y+8,14,sel?navy:ice);
    else{
      const code=String(k+1).padStart(2,'0');
      ascii(code,x+12,y+11,1.25,sel?navy:game.book['clear'+k]?lime:fight?'#ff916d':cyan);
      const name=LEVELS[k][0],size=name.length>4?13:15;
      word(name,x+56,y+(h-size)/2,size,sel?navy:white);
      if(game.book['clear'+k])rect(x+5,y+23,14,2,sel?navy:lime);
    }
    return;
  }
  panel(x,y,w,h,sel?'#ffdf30':'#fffde9',sel?'#ee791e':'#78b8f0');
  if(sel){
    rect(x+4,y+4,w-8,2,'#fff779');rect(x+5,y+h-6,w-10,1,'#ffb223');
    if(!small&&!book&&!title)ascii('>',x-12,y+h/2-7,2,gold,'center',true);
  }
  if(title){
    const cx=x+18,cy=y+h/2-1;
    if(k===5)icon('book',cx,cy,deep);
    else if(k===6)ascii('17',cx,cy-5,1.5,navy);
    else if(k===7){cut(cx-12,cy-8,24,17,'#be263e');ascii('VS',cx,cy-5,1.5,white)}
    else center(['pilot0','grow','orb','coin','star1'][k],cx,cy,[.87,1.48,1.5,1.6,.95][k]);
    rect(x+34,y+6,1,h-13,sel?'#ed9a18':'#9bc5de');
    if(k===2)ascii(label,x+81,y+9,1.47,navy);
    else han(label,x+81,y+5,17,navy,k===4?0:2);
  }else{
    const size=book?15:18;
    word(label,x+w/2,y+(h-size)/2-1,size,navy);

  }
}
function startButtonRect(){
  const m=Math.max(153,homeLayout().mx);
  return [m-120,H-40,240,26];
}
function startButton(r){
  const {x,y,w,h}=r,on=r.hover||r.pressed,blink=Math.floor(T/22)%2===0;
  const sel=game.state==='title'&&game.menu===items().length+2;
  if(sel)cut(x-4,y-4,w+8,h+8,'#fffde9',5);
  cut(x,y,w,h,'#ee8126',4);
  cut(x+2,y+2,w-4,h-4,on?'#fff779':blink?'#ffcf16':'#eda419',3);
  word('开始',x+w/2,y+4,18,'#17285c');
}
function titleFooter(){
  const m=Math.max(153,homeLayout().mx);
  if(!compact){
    const rx=homeLayout().hx;
    cut(rx-76,H-56,152,22,'#15256a',4);
    word('马里奥大战FC / 17关',rx,H-52,13,gold);
  }
}
function partyButton(r){
  const {x,y,w,h}=r,on=game.party===Number(r.id.at(-1));
  const sel=game.state==='title'&&game.menu===Number(r.id.at(-1))-1;
  if(sel)cut(x-3,y-3,w+6,h+8,gold,4);
  cut(x,y,w,h+2,navy,3);cut(x+2,y+2,w-4,h-2,on?'#2558c6':'#18265e',2);
  const c=on?gold:ice;
  if(on){rect(x+6,y+h-2,w-12,2,gold);ascii('>',x+15,y+9,1,gold)}
  center('head'+(r.id==='party2'?1:0),x+32,y+14);
  word(r.label,x+w/2+15,y+5,15,c);
}
function hub(){
  const x=W/2,y=round(H/2),state=game.state;
  if(state==='fightMenu'){
    const sel=game.menu,duel=sel>=2,belt=sel===1;
    ctx.save();ctx.scale(W/384,H/240);fightStage({duel,belt,cam:0});ctx.restore();
    rect(0,0,W,H,'#070d2860');
    for(const i of [0,1]){
      const player=!i||sel===3||!duel&&game.party===2;
      const look=player?(duel?'duel':belt?'belt':'street'):duel?'rival':belt?'claw':'punk';
      const side=(W-310)/2;
      const px=compact?x+(i?59:-59):i?W-side*.5:side*.5;
      const feet=compact?y-174:y+89;
      const scale=compact?Math.min(2.5,(y-182)/44):Math.min(4.2,(side-6)/30);
      fighterArt({...fighter(px,feet,player||duel?i:2,look,player?(i?'luigi':'mario'):null),face:i?-1:1},scale);
    }
    if(compact)ascii(!duel&&game.party===2?'+':'VS',x,y-216,2,gold,'center',true);
  }else{titleArt();rect(0,0,W,H,'#06133999')}
  panel(x-155,y-157,310,312,state==='fightMenu'?'#101637':'#182f6c','#101634');
  if(state==='fightMenu'){
    han('格斗专区',x,y-139,22,gold,3,true);
    const tip=[game.party===2?'双人合作  拳脚连击':'单人闯关  拳脚连击',game.party===2?'双人合作  换线清版':'单人闯关  换线清版','单人挑战电脑  三局两胜','双人同屏对战  需要键盘','返回标题画面'][game.menu];
    word(tip,x,y-104,14,white);
    word('1P  WASD  J K      2P  方向键  Z X',x,y+133,13,cyan);
    return;
  }
  if(state==='rushMenu'){
    ascii('BOSS RUSH',x,y-131,2.5,gold,'center',true);
    word('上次到达第 '+(game.book.rushNext+1)+' 战    续战从零计分',x,y-96,13,white);
    word('连续打完八场可刷新最高分',x,y+99,13,cyan);
    return;
  }
  if(state==='retro'){
    han('复古挑战',x,y-139,24,gold,3,true);
    center('star0',x-89,y-127,.81);center('star0',x+89,y-127,.81);
    word(['从风车群岛连续挑战至终章','自由选择任意一关','全模式轮换  挑战最高分','回到标题画面'][game.menu],x,y-97,14,white);
    return;
  }
  if(state==='practice'){
    han('练习选关',x,y-142,21,gold,3,true);
    ascii(game.party+'P',x-119,y-135,1.4,cyan);
    const entry=LEVELS[game.menu],m=MODES[entry[1]];
    const tip=game.menu===17?'返回上级菜单':entry[1]==='run'?(game.party===2?'马里奥兄弟':'马里奥')+'  VS  比尔和兰斯':
      entry[1]==='duel'?(game.party===2?'马里奥  VS  路易吉':'马里奥  VS  CPU'):m[0]+'   '+m[1];
    word(tip,x,y+128,13,white);
    return;
  }
  const a=game.book;
  const pages=[
    ['角色图鉴',[['pilot0','马里奥','pilot0'],['pilot1','路易吉','pilot1'],['peach','碧琪','peach'],['toad','奇诺比奥','toad'],
      ['raid0stand0','比尔','metbill'],['raid1stand0','兰斯','metlance'],
      ['bear','铁臂熊','boss9'],['fuse','引线仔','fuse'],['sentry','镜甲兵','copy'],['pup','笑笑犬','dog'],['vacuum','吸力猫','vacuum'],['sailor','海獭船长','spinach']]],
    ['首领图鉴',[
      ...LEGACY.slice(0,16).map(([n,m,b],i)=>b&&(RUSH.includes(i)||LEVELS[i][1]===m)?
        [m==='vertical'?'boss'+i:m==='run'?'sentry':m==='tower'?'bear':'orb',b,'boss'+(m===LEVELS[i][1]?i:'legacy'+i)]:null).filter(Boolean),
      ['punkFace','铁头','boss4'],['clawFace','钢爪','boss5']
    ]],
    ['道具图鉴',[...MEDALS.map((m,i)=>[m.art,m.name,'medal'+i]),['coin','金币','coin'],['flower','火焰花','flower'],['grow','长大菇','grow'],['spinach','菠菜','spinach'],['star0','无敌星','star'],['orb','激光','laser'],['ship1','分身','clone']]],
    ['关卡记录',[]],['彩蛋记录',[]]
  ];
  const [name,list]=pages[game.page];
  han(name,x,y-143,20,gold,2,true);ascii((game.page+1)+' / 5',x+111,y-135,1,cyan);
  if(game.page<=2){
    const step=list.length>9?48:60;
    list.forEach(([id,title,key],i)=>{
      const cx=x+(i%3-1)*94,cy=y-89+step*Math.floor(i/3);
      const s=Math.min(1.5,29/images[id].height,49/images[id].width);
      ctx.globalAlpha=a[key]?1:.38;center(id,cx,cy,s);ctx.globalAlpha=1;
      word(game.page===0&&GUESTS[id]?GUESTS[id]:title,cx,cy+15,13,a[key]?gold:steel);
    });
    word(game.page===2?'头像为戏仿称号  金色表示已获得':'遇到角色后点亮图鉴',x,y+91,12,cyan);
  }else if(game.page===3){
    LEVELS.slice(0,17).forEach(([n],i)=>{
      const left=x-74+(i%2)*147,top=y-108+Math.floor(i/2)*21;
      word(String(i+1).padStart(2,'0')+' '+n,left,top,13,a['clear'+i]?gold:a['stage'+i]?white:steel);
      if(a['secret'+i])center('star0',left+62,top+7,.52);
    });
    word('金色为通过   星星为发现隐藏区域',x,y+89,12,cyan);
  }else{
    const flags={room:'云中管道',set:'全套集齐',hundred:'百币续命',link:'合体攻击',code:'三十条命',combo:'连击高手',fast:'快速通关',clean:'无伤通关',rescue:'天台救援',ending:'隐藏结算'};
    Object.entries(flags).forEach(([key,n],i)=>{
      const l=x-72+(i%2)*145,t=y-107+30*Math.floor(i/2);
      center(a[key]?'star0':'star1',l-43,t+7,.7);word(n,l+7,t,14,a[key]?gold:steel);
    });
    ascii('BOSS RUSH    '+(a.rushBest||0)+' / 8',x,y+56,1.5,gold);
    word('最高分  '+String(a.rushScore||0).padStart(7,'0'),x,y+82,14,cyan);
  }
}
function overlay(g){
  if(!g.paused&&g.state!=='lost'&&g.state!=='won')return;
  rect(0,0,W,H,'#081128aa');const x=W/2,top=round(H/2)-112,won=g.state==='won';
  panel(x-123,top,246,221,'#1c326c','#0d1941');
  const result=g.world?.duel&&!g.paused;
  const title=result?(g.world.champion?g.count===2?'路易吉胜利':'电脑胜利':'马里奥胜利'):g.paused?'游戏暂停':won?g.secretEnd?'隐藏结算':g.route==='practice'?'关卡通过':g.route==='bonus'?'奖励结算':'全关制霸':'挑战失败';
  if(result)word(title,x,top+16,22,gold,true);else han(title,x,top+16,22,gold,3,true);
  ascii('SCORE  '+String(g.score).padStart(7,'0'),x,top+52,1,white,'center',true,2);
  if(won&&!result){
    center('pilot0',x-89,top+33,1.47);center(g.count===2?'pilot1':'peach',x+89,top+33,1.47,true);
    if(g.secretEnd)for(let i of [-1,1])starburst(x+i*63,top+21,5,cyan);
  }
  word(result?'1P   '+g.world.wins.join(' - ')+'   '+(g.count===2?'2P':'CPU'):won?g.comment:g.paused?MODES[g.mode][1]:g.world?.check?'从检查点继续':'保留此前关卡得分',x,top+72,13,cyan);
}
function worldBar(g,x,y){
  const p=g.players[0],w=g.world;
  if(w.duel){fightBar(g,w,x,y);return}
  if(w.mix||w.fighting){
    for(const p of g.players){
      const xx=x+24+99*p.i,c=p.i?cyan:gold;
      center('icon'+p.i,xx-12,y+15,1.2);
      ascii((p.i+1)+'P',xx,y+6,1,c,'left');
      if(w.timer&&['range','soccer'].includes(g.mode)){
        ascii(g.mode==='range'?p.ammo+'/5':p.gun?'WAIT':'OK',xx+23,y+6,1.25,white,'left');
      }else{
        for(let i=0;i<5;i++)rect(xx+17+i*10,y+5,8,8,i<p.hp?red:'#3b4064');
        if(p.shield)ascii('S'+p.shield,xx+67,y+6,1,cyan,'left');
      }
      const left=g.mode==='tank'||g.mode==='breaker'?p.bomb:w.belt?p.cd:null;
      ascii(left!=null?(left?'CD '+Math.ceil(left/60):'READY'):p.lives?'1UP +'+p.lives:'',xx+17,y+19,1,c,'left');
    }
    const info=w.fighting?'WAVE '+w.wave+'/3':g.mode==='breaker'?'LEFT '+w.bricks.length:g.mode==='race'?Math.floor(w.value*100/w.goal)+'%':w.value+'/'+w.goal;
    const xx=x+239;
    ascii(w.timer?'TIME':'SCORE',xx,y+4,1,ice);
    ascii(w.timer?Math.ceil(w.timer/60)+' S':String(g.score).padStart(7,'0'),xx,y+16,1.6,w.timer&&w.timer<600?red:white);
    ascii(info,x+333,y+10,1.55,cyan);
    return;
  }
  health(p,x+2,y+1);
  if(g.count===2)health(g.players[1],x+102,y+1);
  else{
    goldCoin(x+119,y+16);ascii(String(g.coins).padStart(2,'0'),x+143,y+10,1.65,gold);
  }
  ascii('SCORE',x+239,y+4,1,ice);ascii(String(g.score).padStart(7,'0'),x+239,y+16,1.6,white);
  let info='';
  if(g.mode==='maze'){
    for(const [i,k] of ['r','b','k'].entries()){
      ctx.globalAlpha=w.keys[k]?1:.36;keySprite(k,x+310+i*26,y+14,.95);ctx.globalAlpha=1;
    }
  }else{
    if(g.mode==='bonus')info=Math.ceil((1800-g.tick)/60)+' S';
    else if(g.mode==='wing')info='EMP '+(p.bomb?Math.ceil(p.bomb/60):'OK');
    else if(g.mode==='run')info=(p.copy?p.copied:p.weapon).toUpperCase();
    else if(g.mode==='tower')info='F '+clamp(1+Math.round((216-p.y)/54),1,4);
    else info=p.star?'STAR':p.flower?'FIRE':w.check?'CP':'FLAG';
    ascii(info,x+335,y+11,1.55,cyan);
  }
}
function actionLabel(g){
  if(g.mode==='platform'&&!g.players[0].flower&&!g.players[0].star&&!g.link)return '近击';
  return MODES[g.mode][2];
}
function chapterView(g){
  const x=playX,y=playY,w=g.world,m=MODES[g.mode],extra=x>=86;
  const n=g.rush?'17':String(g.stage+1).padStart(2,'0');
  const name=g.rush?'首领连战 '+(g.leg+1)+'/8':LEVELS[g.stage][0];
  rect(0,0,W,H,'#080e23');
  for(const sx of [x-7,x+389])rect(sx,y-33,2,274,'#273a62');
  if(extra){
    const l=x/2,r=W-l;
    ascii('STAGE',l,y+21,1.5,ice);ascii(n,l,y+43,3,gold);
    word(name,l,y+85,Math.min(15,Math.floor((x-6)/name.length)),white,true);
    if(w.fighting){
      ctx.save();ctx.translate(round(l),y+171);
      fighterArt(fighter(0,0,0,g.mode,g.players[0].hero),1.4);
      ctx.restore();
    }else if(w.mix){
      if(g.mode==='race')raceCar(l,y+146,red,false,0);
      if(g.mode==='breaker')center('orb',l,y+151,2.2);
      if(g.mode==='tank'){ctx.save();ctx.translate(l,y+146);ctx.scale(2,2);tankArt(0,0,[0,-1],gold,0);ctx.restore()}
      if(g.mode==='balloon')center('jump0',l,y+150,1.8);
      if(g.mode==='bombs')center('bomb',l,y+150,2);
      if(g.mode==='range')center('marsh0',l,y+150,1.3);
      if(g.mode==='soccer'){ctx.save();ctx.translate(l,y+146);ctx.scale(2,2);ballArt(0,0);ctx.restore()}
    }else if(g.mode==='run'){
      for(const p of g.players)center('super'+p.i,l+(g.count===1?0:p.i?15:-15),y+151,1.75);
      if(w.blockade)word('解除封锁',l,y+197,14,gold);
    }else center(g.mode==='wing'?'ship0':g.mode==='maze'?'sentry':g.mode==='tower'?'bear':g.mode==='bonus'?'bomb':'grow',l,y+153,1.9);
    if(!touchUI){
      ascii('1P',r,y+24,2,gold);ascii('WASD',r,y+52,1.5,white);
      ascii('J / K',r,y+73,1.5,white);
      ascii(g.count===2?'2P':'OR',r,y+124,2,cyan);ascii('<^v>',r,y+152,1.5,white);ascii('Z / X',r,y+173,1.5,white);
    }
  }
  if(y>=108){
    word('STAGE '+n+'   '+name,W/2,y-92,19,gold,true);
    word(m[1],W/2,y-62,15,white,true);
  }else if(!extra){
    word(n+' '+name,W/2-45,5,13,gold,true);
  }
  rect(x-3,y-35,390,278,steel);rect(x-2,y-34,388,276,navy);
  worldBar(g,x,y-33);
  ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,384,240);ctx.clip();
  if(g.shake)ctx.translate(round(Math.sin(T*2)*2),round(Math.cos(T*3)*2));
  if(w.fighting)fightScene(g,w);
  else if(w.mix)mixScene(g,w);
  else if(g.mode==='wing')wingScene(g,w);
  else if(g.mode==='maze')mazeScene(g,w);
  else roadScene(g,w);
  visitor(g,384,240);
  if(g.flash)rect(0,0,384,240,'#ffffeb45');
  if(g.boss&&!g.boss.dead&&g.mode!=='maze'){
    const b=g.boss;
    cut(97,4,190,16,navy,2);word(g.encounter[2],139,6,12,gold);
    rect(181,9,99,6,'#664168');rect(181,9,99*b.hp/b.max,6,rose);rect(181,9,99*b.hp/b.max,2,'#ffa37c');
  }
  if(g.labels.length&&!g.finish&&!w.duel){
    const label=g.labels.at(-1),t=w.blockade?35:g.boss?24:7;
    const msg=(g.count>1?label.i+1+'P ':'')+label.str;
    cut(192-msg.length*7-7,t,msg.length*14+14,21,'#0c1639eb',3);word(msg,192,t+3,14,label.col);
  }
  if(g.finish){
    const award=g.award;
    rect(0,75,384,82,'#10173eea');rect(0,75,384,2,gold);rect(0,155,384,2,gold);
    word(w.duel?(w.champion?'路易吉胜利':'马里奥胜利'):g.hidden?'隐藏出口发现':'关卡通过',192,90,23,gold);
    if(g.mode==='run')word('复制'+['激光','追踪弹','快速射击'][w.variant],192,161,14,cyan,true);
    word((award?.clean?'无伤  ':'')+(award?.fast?'限时  ':'')+'奖励 +'+(award?.score||0),192,125,15,white);
  }
  ctx.restore();
  if(!g.paused&&g.state==='play'){
    if(y<108){
      const line=touchUI?m[1]:m[1]+'    J '+actionLabel(g)+'    K '+m[3];
      word(line,W/2,y+248,13,white,true);
    }else if(g.mode==='maze'){
      const clue=!w.keys.r?'寻找红钥匙':!w.keys.b?'寻找蓝钥匙':g.boss&&!g.boss.dead?'摧毁要塞核心':!w.keys.k?'寻找出口卡':'前往绿色出口';
      word(clue,W/2,y+257,16,cyan,true);
    }else word(w.blockade?'击败比尔和兰斯  解除封锁':g.link?'合体攻击':m[0],W/2,y+257,15,cyan,true);
    drawPads();
  }
  overlay(g);
}
function render(){
  if(vs)skyBG();
  ctx.save();if(vs)ctx.translate(0,-vs);
  if(game.state==='title'){titleArt();record(13,12);titleFooter()}
  else if(game.state==='help')help();
  else if(['retro','practice','book','rushMenu','fightMenu'].includes(game.state))hub();
  else if(game.world)chapterView(game);
  else gameview(game);
  for(const r of buttons){
    if(r.id.startsWith('menu'))menuButton(r);
    else if(r.id.startsWith('party'))partyButton(r);
    else if(r.id==='start')startButton(r);
    else if(r.id==='install'){
      const x=r.x,y=r.y+(r.pressed?2:0);
      panel(x,y,r.w,r.h,r.hover?'#fff779':gold,'#ee8126');
      rect(x+13,y+5,3,9,navy);
      for(let j=0;j<5;j++)rect(x+9+j,y+10+j,11-2*j,1,navy);
      rect(x+8,y+17,13,2,navy);
      ctx.save();ctx.fillStyle=navy;ctx.font='bold 14px "Microsoft YaHei",sans-serif';
      ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText('安装',x+39,y+13);ctx.restore();
    }
    else if(!r.id.startsWith('pad')){
      const active=r.hover||r.pressed;
      panel(r.x,r.y,r.w,r.h,active?gold:'#223f8e',active?'#ee8126':'#17275f');
      icon(r.id,r.x+r.w/2,r.y+r.h/2,active?navy:white);
    }
  }
  ctx.restore();
}
