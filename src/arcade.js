'use strict';
const VIEW=384, FIELD=240;
const bearName=(typeof GUESTS!=='undefined'&&GUESTS.bear)||'铁臂熊';
const LEGACY=[
  ['风车群岛','vertical','拉基图'],['落日海港','vertical','大乌贼'],['星夜要塞','vertical','库巴'],
  ['砖块平原','platform'],['水管迷宫','platform'],['云上城堡','platform'],
  ['海港突袭','run','铆钉号'],['丛林雷区','run','藤甲兽'],['外星基地','run','星环机'],
  ['木桶工厂','tower',bearName],['梯子塔楼','tower',bearName],
  ['红钥匙走廊','maze'],['迷宫仓库','maze','要塞核心'],
  ['生物峡谷','wing','孢子心脏'],['星舰外壳','wing','风暴引擎'],['机械神经中枢','wing','脉冲之眼'],
  ['混合决战','rush'],['连锁奖励房','bonus']
];
// The gallery has one entry per game. Classic and boss rush keep their
// original encounter numbers so old saved rush checkpoints still work.
const LEVELS=[
  LEGACY[0],['海岸飞车','race'],['星城弹球','breaker'],
  LEGACY[3],['街头铁拳','street','铁头'],['夜港双侠','belt','钢爪'],
  LEGACY[6],['坦克防线','tank'],['巅峰对决','duel'],
  LEGACY[9],['气球救援','balloon'],LEGACY[11],
  ['爆破迷阵','bombs'],LEGACY[13],['湖畔飞靶','range'],['决胜点球','soccer'],
  LEGACY[16],LEGACY[17]
];
const MODES={
  race:['公路竞速','左右避车  冲过终点','加速','刹车'],
  breaker:['反弹破砖','左右接球  击碎全部砖块','发球','加宽'],
  street:['街头格斗','上跳  前加腿近身摔  空中飞踢','拳','腿'],
  belt:['卷轴清版','上下换线  下加攻击旋风斩','挥击','跳跃'],
  tank:['基地防守','守住军旗  击破八辆敌车','开炮','护墙'],
  duel:['擂台对决','上跳  后退防御  下加拳发波','拳','腿'],
  balloon:['空中救援','左右飘移  接住六名伞兵','升空','俯冲'],
  bombs:['爆破解谜','炸开三座电塔  躲开十字火焰','放弹','引爆'],
  range:['光枪射击','移动准星  限时命中十二靶','射击','装弹'],
  soccer:['点球挑战','方向瞄准  限时射进五球','劲射','吊射'],
  vertical:['经典主线','击破首领','拖动连射','投弹'],
  platform:['跳跃冒险','踩敌夺旗  管顶按下','火球','跳跃'],
  run:['突击战','八向射击  下键趴下','射击','跳跃'],
  tower:['高塔救援','上下爬梯  击破首领再救援','射击','跳跃'],
  maze:['要塞迷宫','左右转向  上下进退','射击','开门'],
  wing:['星际飞行','避开岩壁  击破红核','射击','脉冲'],
  bonus:['连锁奖励','引爆炸弹  收集金币','引爆','跳跃'],
  rush:['首领连战','跨模式连续挑战']
};
const RUSH=[0,6,9,1,14,8,2,15];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const sequence=(first,n)=>Array.from({length:n},(_,i)=>first+i);
function controls(keys,i,count){
  const get=(k,a)=>(!i&&keys.has('Key'+k))||((i||count===1)&&keys.has(a));
  return {x:+get('D','ArrowRight')-get('A','ArrowLeft'),y:+get('S','ArrowDown')-get('W','ArrowUp'),
    fire:get('J','KeyZ'),jump:get('K','KeyX')};
}
const baseFlight=typeof module==='undefined'?Flight:require('./game.js');
const medalSet=typeof MEDALS!=='undefined'?MEDALS:baseFlight.MEDALS;
const medalId=typeof medalIndex!=='undefined'?medalIndex:baseFlight.medalIndex;
class Arcade extends baseFlight{
  constructor(sound,best,record,data={},store=()=>{}){
    super(sound,best,record);
    this.store=store;this.book={};
    for(const [key,value] of Object.entries(data||{})){
      if(value===true||Number.isSafeInteger(value))this.book[key]=value;
    }
    if(!this.book.gallery2){
      LEVELS.forEach(([,m],i)=>{
        if(m!==LEGACY[i][1])for(const tag of ['stage','clear','secret','boss']){
          if(this.book[tag+i])this.book[tag+'legacy'+i]=this.book[tag+i];
          delete this.book[tag+i];
        }
      });
      this.book.gallery2=true;
    }
    this.party=1;this.practice=6;this.page=0;
  }
  mark(key,value=true){
    if(this.book[key]===value)return;
    this.book[key]=value;this.store(this.book);
  }
  home(){
    super.home();this.menu=6;this.practice=6;this.stash=null;this.world=null;this.mode='vertical';this.rush=false;this.secretEnd=false;
  }
  start(count=1,route='classic',level=0,resume=false){
    this.route=route;this.startAt=level;this.party=this.count=count;
    const plan={classic:[0,1,2],adventure:sequence(0,17),practice:[level],rush:[16],bonus:[17],endless:sequence(0,16)};
    this.course=plan[route];this.index=0;this.leg=resume?clamp(this.book.rushNext||0,0,RUSH.length-1):0;this.lap=0;this.coins=0;this.stash=null;
    this.score=0;this.players=[];this.secretEnd=false;this.chain=[];this.elapsed=0;this.rushStart=0;this.copiedGun=[];
    this._medalSeed=(0x9e3779b9^(count*0x45d9f3b))>>>0;
    this.resumed=resume;
    if(route==='rush'&&!resume)this.mark('rushNext',0);
    this.load(false);
  }
  load(retry){
    this.rush=this.course[this.index]===16;
    this.stage=this.rush?RUSH[this.leg]:this.course[this.index];
    if(this.rush&&!this.leg&&!retry)this.rushStart=this.score;
    const old=this.players,prev=this.world;
    super.load(retry);
    this.encounter=(this.rush||this.route==='classic'?LEGACY:LEVELS)[this.stage];
    this.mode=this.encounter[1];
    this.entryKey=this.mode!==LEVELS[this.stage][1]?'legacy'+this.stage:this.stage;
    if(!retry&&this.mode!=='run')this.copiedGun=[];
    this.hits=0;this.combo=0;this.lastKill=-200;this.maxCombo=0;this.award=null;
    this._medalSeed=(this._medalSeed^((this.stage+1)*0x85ebca6b)^(this.lap*0xc2b2ae35))>>>0;
    this.link=false;this.hidden=false;this.wall=null;this.dog=0;this.misses=0;
    this.mark('stage'+this.entryKey);if(this.rush)this.mark('stage16');
    this.players.forEach((p,i)=>{
      if(!retry&&!this.index&&!this.leg&&!this.lap&&this.book.code&&this.book.codeOn!==0)p.lives=30;
      if(retry&&this.mode!=='vertical'){
        p.lives=old[i]?.lives||0;p.power=Math.min(1,old[i]?.power||0);
      }
      if(this.rush){p.power=Math.max(1,p.power);p.shield=Math.max(p.shield,1)}
      this.mark('pilot'+i);
    });
    if(this.mode==='vertical'){
      this.world=null;
      if(this.rush)this.bossTime=130;
    }else{
      const type=['street','belt','duel'].includes(this.mode)?'fights':
        ['run','tower','platform','bonus'].includes(this.mode)?'ground':
        this.mode==='wing'?'flightwing':this.mode==='maze'?'maze':'mix';
      const World=typeof module!=='undefined'?require('./'+type+'.js'):
        ({ground:Ground,maze:Maze,flightwing:Wing,fights:Fights,mix:Mix})[type];
      this.world=new World(this,retry?prev:null);
    }
  }
  // The bonus room temporarily owns the simulation. Save the actual live arrays,
  // so returning preserves the exact wave, damage timers, score and input mode.
  enterRoom(){
    const stash={...this};this.stash=stash;
    this.course=[17];this.index=0;this.leg=0;this.load(false);
    this.players.forEach((p,i)=>p.lives=stash.players[i].lives);
  }
  advance(){
    if(this.stash){
      const {stash,score,best,coins,players,elapsed}=this;
      Object.assign(this,stash,{score,best,coins,elapsed,stash:null});
      for(const p of this.players){p.lives=players[p.i].lives;p.inv=130}
      this.label(this.players[0],'奖励房归来','#69f7ff');return;
    }
    if(this.rush){
      if(this.route==='rush')this.mark('rushNext',(this.leg+1)%RUSH.length);
      this.mark('rushBest',Math.max(this.leg+1,this.book.rushBest||0));
      if(this.leg+1<RUSH.length){this.leg++;this.load(false);return}
      this.mark('clear16');if(!this.resumed)this.mark('rushScore',Math.max(this.score-this.rushStart,this.book.rushScore||0));
      if(this.book.rescue){this.secretEnd=true;this.mark('ending')}
    }
    if(++this.index<this.course.length){this.load(false);return}
    if(this.route==='endless'){
      this.mark('rounds',Math.max(++this.lap,this.book.rounds||0));this.index=0;this.load(false);return;
    }
    this.state='won';this.menu=0;this.sound('win');this.mark('peach');this.mark('toad');
    this.comment=this.secretEnd?'星空救援成功':this.hidden?'隐藏路线发现':
      ['火力全开','继续挑战','漂亮过关','满载而归'][Math.floor(Math.random()*4)];
  }
  finishLevel(hidden=false){
    if(this.finish||this.state!=='play')return;
    this.finish=1;this.hidden=hidden;
    if(hidden)this.discover();
    this.points(this.mode==='bonus'?500:2500+this.stage*200);this.sound('clear');
    this.bad=[];this.shots=[];this.flash=5;
  }
  discover(){
    this.mark('secret'+this.entryKey);if(this.rush)this.mark('secret16');
  }
  awards(){
    if(!this.rush)this.mark('clear'+this.entryKey);
    if(this.encounter[2])this.mark('boss'+this.entryKey);
    const clean=!this.hits&&this.mode!=='bonus',fast=this.tick<(this.mode==='vertical'&&!this.rush?3300:1800);
    const score=(clean?1200:0)+(fast?800:0)+(this.hidden?1500:0);
    if(clean)this.mark('clean');if(fast)this.mark('fast');
    this.award={score,clean,fast};this.points(score);
  }
  coin(p,n=1){
    this.coins+=n;this.points(50*n);this.mark('coin');this.sound('coin');
    if(this.coins>=100){
      this.coins-=100;p.lives++;this.mark('hundred');this.label(p,'100枚金币 1UP','#ffdf29');this.sound('up');
    }
  }
  kill(score){
    this.misses=0;this.combo=this.tick-this.lastKill<105?this.combo+1:1;this.lastKill=this.tick;
    this.maxCombo=Math.max(this.maxCombo,this.combo);this.points(score);
    if(this.combo%5===0){
      this.points(500);this.mark('combo');this.sound('combo');this.label(this.players[0],this.combo+'连击 +500','#ffdf29');
    }
  }
  damage(p){
    if(!p.inv&&p.hp&&!this.finish){
      this.hits++;this.combo=0;p.hurt=20;
      if(!p.shield){p.big=false;p.flower=false}
    }
    super.damage(p);
    if(!p.hp&&['run','street','belt'].includes(this.mode)&&this.state==='play'&&!p.respawn)p.respawn=150;
  }
  collect(p,s){
    const kind=typeof s.kind==='string'?medalId(s.kind):s.kind;
    if(kind<0||kind>=medalSet.length)return false;
    s.kind=kind;super.collect(p,s);this.mark('medal'+kind);
    this.chain.push(s.kind);if(this.chain.length>5)this.chain.shift();
    if(new Set(this.chain).size===5){
      this.mark('set');this.label(p,'全套集齐 +2500','#ffdf29');this.points(2500);this.chain=[];
    }
    return true;
  }
  randomMedal(){
    this._medalSeed=(Math.imul(this._medalSeed,1664525)+1013904223)>>>0;
    return (this._medalSeed>>>28)%medalSet.length;
  }
  strike(e,amt){
    this.misses=0;super.strike(e,amt);
    if(e.dead&&e!==this.boss)this.kill(0);
  }
  classicSecrets(keys){
    if(this.tick===(this.rush?150:445))this.wall={x:this.stage===1?270:50,y:4,hp:3,open:false};
    const w=this.wall;
    if(w){
      w.y+=.67;
      for(const a of this.shots)if(!w.open&&Math.abs(a.x-w.x)<19&&Math.abs(a.y-w.y)<14){
        a.dead=true;
        if(--w.hp<=0){w.open=true;this.discover();this.sound('star');this.effect(w.x,w.y)}
      }
      this.shots=this.shots.filter(a=>!a.dead);
      if(w.open)for(const p of this.players){
        if(!p.hp||Math.hypot(p.x-w.x,p.y-w.y)>30)continue;
        if(this.stage===0&&controls(keys,p.i,this.count).y!==1)continue;
        this.wall=null;
        if(!this.stage){this.mark('room');this.enterRoom();return}
        this.coin(p,15);p.shield=Math.min(p.shield+1,2);break;
      }
      if(w.y>370)this.wall=null;
    }
    if(this.link&&!(this.tick%9)){
      this.shots.push({x:(this.players[0].x+this.players[1].x)/2,y:this.players[0].y,dx:0,dy:-6,i:0,amt:2,gpu:true});
    }
    if(this.shots.some(a=>a.y<-21)&&++this.misses>=18){this.miss();this.misses=0}
  }
  miss(){this.dog=86;this.mark('dog')}
  update(keys){
    if(this.paused||this.state!=='play')return;
    this.elapsed++;if(this.dog)this.dog--;
    const inputs=this.players.map(p=>controls(keys,p.i,this.count));
    const [a,b]=this.players;
    const linked=this.link;
    this.link=!!(this.mode!=='duel'&&!this.world?.mix&&b&&a.hp&&b.hp&&inputs.every(k=>k.fire)&&Math.hypot(a.x-b.x,a.y-b.y)<52);
    if(this.link&&!linked&&!this.finish)this.sound('link');
    if(this.link)this.mark('link');
    for(const p of this.players)for(const k of ['gpu','bubble','rocket','trail','hurt'])if(p[k])p[k]--;
    if(!this.world){
      if(!this.finish)this.classicSecrets(keys);
      if(this.world)return;
      super.update(keys);
    }else{
      this.tick++;
      if(this.flash)this.flash--;if(this.shake)this.shake--;
      if(this.finish){
        if(++this.finish>=122){this.advance();return}
      }else{
        for(const p of this.players){
          for(const k of ['inv','gun','bomb','portal','star','copy'])if(p[k])p[k]--;
          if(p.respawn&&!--p.respawn){
            const ally=this.players.find(q=>q.hp);
            if(ally)Object.assign(p,{x:ally.x,y:ally.y,vy:0,hp:3,inv:135});
          }
        }
        this.world.step(this,inputs);
      }
      this.effects();
    }
    if(this.boss)this.mark('boss'+this.entryKey);
    if(this.finish&&!this.award)this.awards();
  }
}
if(typeof module!=='undefined'){
  module.exports=Arcade;
  Arcade.lib={VIEW,FIELD,LEVELS,clamp,sequence,RUSH};
}
