// Run after tools/build.py, with Playwright and ffmpeg/ffprobe available.
// Examples: node tests/capture.js adventure 1 | classic 1 | adventure 2 | demo
// Add --release for a separate, timestamped 1080p60 movie with the game's bundled MP3s.
// Uses a fresh offline tab, the shipped game loop and ordinary keyboard events.
// Only the animation/audio clocks and capture sinks are replaced in the test tab.
'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const release=process.argv.includes('--release');
const dest=path.join(root,release?'马里奥大战FC-全通关录像':'recordings');
const route=process.argv[2]||'adventure',count=Number(process.argv[3]||1);
assert(['adventure','classic','demo'].includes(route)&&[1,2].includes(count));
const demo=route==='demo';
assert(!(demo&&release),'The effects demo has no gameplay music');
const stamp=new Date().toLocaleString('sv-SE').replace(/[-:]/g,'').replace(' ','-');
const name=release?'马里奥大战FC-'+(route==='adventure'?'17关全通关':'经典三关')+'-'+count+'P-1080p60-'+stamp:demo?'effects':route+'-'+count+'P';
const size=release?'1920:1080':'1280:720';
const fps=60,rate=48000;
fs.mkdirSync(dest,{recursive:true});
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jetkid-'));
const file=x=>path.join(dir,x);
const ffmpeg=args=>execFileSync('ffmpeg',['-v','error','-y',...args],{windowsHide:true});
const pcm=['-f','f32le','-ar',String(rate),'-ac','2','-i',file('mix.raw')];

function setupCapture({fps,route,count,release}){
  const tones=[],chapters=[{start:0,title:'开始游戏'}],inputs=[],voices={},events={};
  let frameNo=0,ending=0,previous=new Set(),stageName='',time=0,peak=0;
  const epoch=clockAt;
  audio.ac={get currentTime(){return time},state:'running'};
  // The synthetic event clock doesn't have an audio device. Keep the game's
  // track changes and ducking on that clock, then render them with the effects.
  const cues=[],levels=[],buffers=new Map();
  if(release){
    let current=null,parent=null;
    audio.bgm={
      update(g,enabled,level){
        const key=enabled&&!g.paused?musicKey(g):'';
        if(key!==(current?.key||'')){
          if(current)current.end=frameNo;
          if(key==='bonus'&&g.stash)parent=current;
          const offset=key&&key===parent?.key?musicOffset(key,parent.offset+(parent.end-parent.start)/fps):0;
          current=key?{key,start:frameNo,offset}:null;
          if(current)cues.push(current);
          if(!g.stash||g.state!=='play')parent=null;
        }
        if(key&&level!==levels.at(-1)?.[1])levels.push([time,level]);
        return true;
      }
    };
  }
  async function mixMusic(synth,start,last){
    const bgm=synth.bgm,ac=synth.ac;
    // Use the release player's loop points and fade envelopes, seeking into
    // any clip which began in an earlier render block.
    bgm.ctx={currentTime:0,createGain:()=>ac.createGain(),createBufferSource:()=>ac.createBufferSource()};
    const gain=bgm.bus.gain;
    gain.setValueAtTime(.45*(levels.findLast(([at])=>at<start)?.[1]??.82),0);
    for(const [at,level] of levels)if(at>=start&&at<last)gain.setTargetAtTime(.45*level,at-start,.025);
    for(const cue of cues){
      const a=cue.start/fps,b=(cue.end??frameNo)/fps;
      if(b<=start||a>=last)continue;
      const key=cue.key;
      if(!buffers.has(key))buffers.set(key,await decodeMusic(ac,key));
      bgm.ctx.currentTime=Math.max(0,a-start);
      const offset=musicOffset(key,cue.offset+Math.max(0,start-a));
      bgm.play(bgm.track={key,offset,buffer:buffers.get(key)});
      if(b<last){
        bgm.ctx.currentTime=b-start;
        bgm.pause();
      }
    }
  }
  const sfx=audio.sfx.bind(audio);
  audio.sfx=(id,...args)=>{events[id]=(events[id]||0)+1;sfx(id,...args)};
  audio.tone=(f,e,d,a,type='square',delay=0,pan=0)=>{
    if(![f,e,d,a,delay,pan].every(Number.isFinite))throw Error('Invalid tone '+[f,e,d,a,type,delay,pan]);
    if(type.startsWith('@'))voices[type]=(voices[type]||0)+1;
    tones.push([time+delay,f,e,d,a,type,pan]);
  };
  const menu=new Map([[75,'ArrowDown'],[96,'ArrowRight'],[131,'Enter'],[201,'Enter']]);
  if(count===2)menu.set(51,'KeyC');
  if(route==='classic'){menu.delete(96);menu.delete(201)}
  const press=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}));
  const tick=()=>{
    time=frameNo/fps;
    if(menu.has(frameNo)){
      const code=menu.get(frameNo);press(code,true);press(code,false);
    }
    const held=game.state!=='play'?new Set():game.mode==='vertical'?drive(game):game.mode==='maze'?navigate(game):runner(game);
    const before=inputs.length;
    for(const code of previous)if(!held.has(code)){press(code,false);inputs.push([frameNo,code,0])}
    for(const code of held)if(!previous.has(code)||!keys.has(code)){press(code,true);inputs.push([frameNo,code,1])}
    if(before===inputs.length&&held.size!==keys.size)throw Error('Input drift');
    previous=held;
    window.frameCallback(epoch+(frameNo+1)*1000/fps+.001);
    if(T!==frameNo+1||game.paused)throw Error('Timing drift at frame '+frameNo);
    if(game.state==='lost'||frameNo>45000)throw Error('Failed at '+game.stage+' / '+game.tick);
    if(game.state==='play'){
      const n=String(game.index+1).padStart(2,'0');
      const title=(game.rush?'17-'+(game.leg+1)+' '+game.encounter[2]:n+' '+game.encounter[0]);
      if(stageName!==title){
        stageName=title;chapters.push({start:frameNo,title});
      }
    }else if(game.state==='won'){
      if(!ending)chapters.push({start:frameNo,title:game.secretEnd?'隐藏结算':'全关制霸'});
      ending++;
    }
    frameNo++;
  };
  window.captureBatch=n=>{
    const images=[];
    for(let i=0;i<n&&ending<fps*4;i++){
      tick();images.push(canvas.toDataURL().split(',')[1]);
    }
    return {images,frameNo,stageName,done:ending>=fps*4};
  };
  window.demoReel=()=>{
    for(const [start,id,arg] of [[.18,'rifle'],[.5,'reload'],[.94,'cannon'],[1.34,'blast'],[2.36,'crash'],
      [3.63,'hurt',4],[4.34,'hurt',1],[5.4,'rescue',3],[6.34,'goal',2],[7.44,'win'],
      [9.38,'jab'],[9.56,'kick'],[9.71,'impact'],[10,'ko'],[11.19,'freed']]){
      time=start;audio.sfx(id,arg);
    }
    frameNo=fps*13;
  };
  // A two-second overlap carries the tails across block boundaries.
  window.samples=async({first,last,rate})=>{
    const start=Math.max(0,first-2),len=last-start;
    const ac=new OfflineAudioContext(2,Math.round(rate*len),rate);
    const synth=new Synth(true);synth.connect(ac);
    if(release)await mixMusic(synth,start,last);
    for(const [at,f,e,d,a,type,pan] of tones){
      if(at>=start&&at<last)synth.tone(f,e,d,a,type,at-start,pan);
    }
    const mix=await ac.startRendering(),l=mix.getChannelData(0),r=mix.getChannelData(1);
    const skip=(first-start)*rate,out=new Float32Array(2*(mix.length-skip));
    for(let i=skip;i<mix.length;i++){
      peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
      out[(i-skip)*2]=l[i];out[(i-skip)*2+1]=r[i];
    }
    const bytes=new Uint8Array(out.buffer);let str='';
    for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));
    return btoa(str);
  };
  window.report=()=>({route,count,fps,frames:frameNo,state:game.state,score:game.score,secret:game.secretEnd,
    elapsed:game.elapsed,cheat:!!game.book.codeOn,chapters,inputs:inputs.length,voices,events,peak,
    ...(release?{music:cues,decoded:[...buffers.keys()]}:{}),
    clears:Array.from({length:17},(_,i)=>game.book['clear'+i]||false),rush:game.book.rushBest});
}

async function main(){
  const browser=await chromium.launch({headless:true});
  let encoder;
  const errors=[];
  try{
    const page=await browser.newPage({viewport:release?{width:1920,height:1080}:{width:1280,height:720},offline:true});
    page.on('pageerror',err=>{errors.push(err);console.error(err)});
    await page.addInitScript(()=>{window.requestAnimationFrame=fn=>{window.frameCallback=fn;return 1}});
    await page.goto(pathToFileURL(path.join(root,'index.html')).href);
    await page.waitForFunction(()=>ready&&!!window.frameCallback,undefined,{polling:30,timeout:8000});
    for(const file of ['pilot.js','runner.js'])await page.addScriptTag({path:path.join(root,'tests',file)});
    await page.evaluate(setupCapture,{fps,route,count,release});
    console.log('Capture:',file('video.mp4'),'->',path.join(dest,name+'.mp4'));
    if(demo)await page.evaluate(()=>demoReel());
    else{
      encoder=spawn('ffmpeg',['-v','error','-f','image2pipe','-framerate',String(fps),'-c:v','png','-i','pipe:0',
        '-vf','scale='+size+':flags=neighbor:out_color_matrix=bt709,setsar=1,format=yuv420p',
        '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-fps_mode','passthrough',
        '-c:v','libx264','-crf','16','-g','120','-preset','veryfast','-tune','animation','-threads',release?'12':'6',file('video.mp4')],
        {windowsHide:true,stdio:['pipe','ignore','inherit']});
      const finished=once(encoder,'close');
      let label='';
      for(;;){
        const {images,frameNo,stageName,done}=await page.evaluate(()=>captureBatch(24));
        assert.equal(errors.length,0);
        if(label!==stageName||frameNo%1200===0){console.log(name,frameNo,stageName);label=stageName}
        if(!encoder.stdin.write(Buffer.concat(images.map(s=>Buffer.from(s,'base64')))))await once(encoder.stdin,'drain');
        if(done)break;
      }
      encoder.stdin.end();assert.equal((await finished)[0],0);encoder=null;
    }
    const frames=await page.evaluate(()=>report().frames);
    if(!demo){
      const actual=Number(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',file('video.mp4')]));
      assert.equal(actual,frames,'Encoded frame count');
    }
    console.log(name,'rendering sound for',frames,'frames');
    for(let first=0;first<frames/fps;first+=10){
      const last=Math.min(first+10,frames/fps);
      const s=await page.evaluate(opts=>samples(opts),{first,last,rate});
      fs.appendFileSync(file('mix.raw'),Buffer.from(s,'base64'));
    }
    const report=await page.evaluate(()=>window.report());
    if(release){
      report.sourceSHA256=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'index.html'))).digest('hex');
      assert(report.music.length&&report.music.every(c=>report.decoded.includes(c.key)));
      if(route==='adventure')for(let i=1;i<=17;i++)assert(report.decoded.includes(String(i).padStart(2,'0')),'Missing stage music '+i);
      console.log('Bundled tracks:',report.decoded.join(', '));
    }
    assert.equal(errors.length,0);assert(report.peak>0&&report.peak<1,'Unmixed or clipped audio '+report.peak);
    assert.equal(fs.statSync(file('mix.raw')).size,frames*rate/fps*8);
    assert(report.voices['@laugh']);
    if(demo){
      assert.equal(Object.keys(report.voices).length,5);
      ffmpeg([...pcm,'-af','volume=1.5,alimiter=limit=0.88:level=false:latency=true','-c:a','pcm_s16le',file(name+'.wav')]);
    }else{
      assert.equal(report.state,'won');assert(!report.cheat);assert.equal(report.count,count);
      if(route==='adventure'){assert(report.clears.every(Boolean));assert(report.secret);assert.equal(report.rush,8);assert.equal(report.chapters.length,26)}
      else assert.equal(report.chapters.length,5);
      const meta=report.chapters.map(({start,title},i)=>['[CHAPTER]','TIMEBASE=1/60','START='+start,
        'END='+(report.chapters[i+1]?.start??frames),'title='+title].join('\n')).join('\n');
      fs.writeFileSync(file('chapters.txt'),';FFMETADATA1\n'+meta+'\n');
      ffmpeg(['-i',file('video.mp4'),...pcm,'-f','ffmetadata','-i',file('chapters.txt'),'-map','0:v','-map','1:a',
        '-map_chapters','2','-c:v','copy','-af','volume=1.5,alimiter=limit=0.88:level=false:latency=true',
        '-c:a','aac','-b:a',release?'256k':'192k','-movflags','+faststart',file(name+'.mp4')]);
    }
    const output=name+(demo?'.wav':'.mp4');
    fs.copyFileSync(file(output),path.join(dest,output));
    fs.writeFileSync(path.join(dest,name+'.json'),JSON.stringify(report,null,2));
    console.log(name,report.score,report.frames,report.voices,report.peak,output);
    for(const f of ['mix.raw','video.mp4','chapters.txt',output])if(fs.existsSync(file(f)))fs.unlinkSync(file(f));
    fs.rmdirSync(dir);
  }catch(err){console.error('Capture files:',dir);throw err}
  finally{if(encoder)encoder.kill();await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});
