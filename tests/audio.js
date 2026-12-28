// Exercise every cue through the shipping Web Audio code. Optionally export
// stereo WAVs, including five dry cartoon voices, with --export.
'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const cues={
  move:'菜单',go:'出击',star:'发现',clear:'过关',shield:'护盾',coin:'金币',lost:'失败',up:'强化',
  win:'通关大笑',combo:'五连击',checkpoint:'检查点',link:'双人合体',freed:'解除封锁',key:'拿到钥匙',
  pop:'普通射击',rapid:'高速连射',spread:'散弹',laser:'激光',seek:'追踪弹',fireball:'火球',
  zap:'飞行射击',echo:'走廊回声',volley:'扇形弹',enemy:'敌方开火',hit:'装甲命中',charge:'蓄力',
  alert:'首领警报',bomb:'投弹',cannon:'坦克开炮',rifle:'猎枪',target:'击中飞靶',reload:'换弹',
  rung:'爬梯',block:'格挡',ricochet:'钢墙跳弹',boom:'小型爆炸',blast:'炸弹爆破',crash:'首领炸裂',
  thunder:'雷击',quake:'震地',pulse:'清弹脉冲',fuse:'点燃引线',tick:'倒计时',rubble:'碎砖',
  hurt:'受伤',down:'击飞',land:'落地',jump:'起跳',spring:'弹簧',stomp:'踩踏',barrel:'木桶',
  door:'闸门开启',portal:'传送',flap:'气球上升',rescue:'救援成功',engine:'赛车引擎',pass:'超车',
  skid:'刹车',launch:'发球',rim:'弹球撞墙',bat:'挡板接球',brick:'击碎彩砖',swing:'挥拳',
  kick:'踢腿',slash:'挥棍',spin:'旋风斩',throw:'背摔',jab:'轻拳命中',impact:'重击',bell:'开赛铃',
  ko:'擂台击倒',shoot:'射门',save:'扑救',goal:'进球欢呼',
  '@ow':'受伤短叫','@fall':'拖长惨叫','@yay':'开心欢呼','@woo':'兴奋呼喊','@laugh':'开怀大笑'
};
const values={hurt:3,rescue:3,goal:1,engine:4.5,brick:2,bat:2.4,shoot:1};
const exporting=process.argv.includes('--export');
async function run(){
  const browser=await chromium.launch({headless:true});
  const dir=exporting?fs.mkdtempSync(path.join(os.tmpdir(),'jetkid-wav-')):null;
  try{
    const page=await browser.newPage({offline:true});
    await page.goto(pathToFileURL(path.join(root,'index.html')).href);
    await page.waitForFunction(()=>ready);
    const src=fs.readFileSync(path.join(root,'src','sound.js'),'utf8');
    const ids=await page.evaluate(()=>[...Object.keys(cueNotes),...Object.keys(gestures).map(k=>'@'+k)]);
    for(const [,id] of src.matchAll(/case '([a-z]+)'/g))ids.push(id);
    assert.deepEqual(ids.sort(),Object.keys(cues).sort());
    const guards=await page.evaluate(()=>{
      const synth=new Synth(true),events=[];
      synth.ac={currentTime:0};synth.tone=(...args)=>events.push(args);
      synth.sfx('boom');const once=events.length;synth.sfx('boom');
      const repeated=events.length;
      synth.set(false);synth.sfx('win');
      const muted=events.length;
      const g={state:'play',stage:0,mode:'vertical'};
      synth.enabled=true;synth.music({...g,paused:true});synth.music({...g,finish:1});
      const paused=events.length;
      synth.ac.currentTime=.15;synth.sfx('boom');synth.music(g);
      return {once,repeated,muted,paused,total:events.length};
    });
    assert(guards.once>0&&guards.once===guards.repeated&&guards.once===guards.muted&&guards.muted===guards.paused&&guards.total>2*guards.once);
    let max=0;
    for(const [id,label] of Object.entries(cues)){
      const result=await page.evaluate(async({id,value,exporting})=>{
        const ac=new OfflineAudioContext(2,96000,48000),s=new Synth(true);s.connect(ac);
        if(id.startsWith('@'))s.tone(1,1,1,.48,id);else s.sfx(id,value);
        const buf=await ac.startRendering(),l=buf.getChannelData(0),r=buf.getChannelData(1);
        let peak=0,last=0;
        for(let i=0;i<buf.length;i++){
          const level=Math.max(Math.abs(l[i]),Math.abs(r[i]));
          if(level>.0001)last=i;
          peak=Math.max(peak,level);
        }
        if(!exporting)return {peak,last};
        const data=new Int16Array(Math.min(last+1200,buf.length)*2);
        const gain=Math.min(4,.73/peak)*32767;
        for(let i=0;i<data.length/2;i++){data[2*i]=Math.round(l[i]*gain);data[2*i+1]=Math.round(r[i]*gain)}
        const raw=new Uint8Array(data.buffer);let pcm='';
        for(let i=0;i<raw.length;i+=16384)pcm+=String.fromCharCode(...raw.subarray(i,i+16384));
        return {peak,last,data:btoa(pcm)};
      },{id,value:values[id]??0,exporting});
      assert(result.peak>.008&&result.peak<1&&result.last>480&&result.last<94000,id+' peak '+result.peak+' length '+result.last);
      max=Math.max(max,result.peak);
      if(exporting)fs.writeFileSync(path.join(dir,label+'_'+id+'.pcm'),Buffer.from(result.data,'base64'));
    }
    console.log('Passed',ids.length,'cues and voices, peak',max,'including mute, pause, cooldown');
    if(exporting){
      fs.mkdirSync(path.join(root,'recordings'),{recursive:true});
      execFileSync('python',['-c',`
import io,sys,wave,zipfile,pathlib
with zipfile.ZipFile(sys.argv[2],'w',zipfile.ZIP_DEFLATED) as z:
    for src in sorted(pathlib.Path(sys.argv[1]).glob('*.pcm')):
        out=io.BytesIO()
        with wave.open(out,'wb') as w:
            w.setparams((2,2,48000,0,'NONE',''))
            w.writeframes(src.read_bytes())
        human,tag=src.stem.split('_')
        folder='单独人声' if tag.startswith('@') else '游戏音效'
        z.writestr(folder+'/'+human+'_'+tag.lstrip('@')+'.wav',out.getvalue())
        src.unlink()
`,dir,path.join(root,'recordings','马里奥大战FC-音效.zip')],{windowsHide:true});
      fs.rmdirSync(dir);
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
