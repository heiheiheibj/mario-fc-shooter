// Run with Playwright. The server and headless browser are local and temporary.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {createServer}=require('node:http');
const {gzipSync}=require('node:zlib');
const {performance}=require('node:perf_hooks');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const types={'.js':'text/javascript','.html':'text/html;charset=utf-8','.webmanifest':'application/manifest+json',
  '.png':'image/png','.mp3':'audio/mpeg'};
let slow=true,gameRequests=0,scriptBytes=0;
const requested=[],completed=new Set(),blocked=new Map();
const server=createServer(async(req,res)=>{
  const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
  if(!/^([\w-]+\/)?[\w-]+\.\w+$/.test(file))return res.writeHead(404).end();
  try{
    const payload=await readFile(path.join(root,'pwa',file));
    if(file==='game.js'){
      gameRequests++;
      const data=gzipSync(payload);
      scriptBytes=data.length;
      res.writeHead(200,{'Content-Encoding':'gzip','Content-Type':types['.js'],'Cache-Control':'public,max-age=3600'});
      // 64 KiB/s for the game. Hold back all music until after player input.
      for(let i=0;i<data.length;i+=4096){
        if(slow)await new Promise(r=>setTimeout(r,62));
        res.write(data.subarray(i,i+4096));
      }
      return res.end();
    }
    if(file.endsWith('.mp3')){
      requested.push(file);
      if(slow){
        await new Promise(resolve=>{
          blocked.set(file,resolve);
          res.once('close',resolve);
        });
        blocked.delete(file);
        if(res.destroyed)return;
      }
      completed.add(file);
    }
    res.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-store'}).end(payload);
  }catch{res.writeHead(404).end()}
});

async function check(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({headless:true,args:['--mute-audio']});
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const errors=[];
    context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    const first=await context.newPage();
    const cdp=await context.newCDPSession(first);
    await cdp.send('Page.enable');
    const start=performance.now();
    await first.goto(url);
    await first.waitForFunction(()=>ready);
    const readyMs=Math.round(performance.now()-start);
    assert.equal(requested.length,0);
    await first.keyboard.press('Enter');await first.keyboard.press('Enter');
    await first.waitForFunction(()=>game.mode==='run'&&game.tick>3);
    const x=await first.evaluate(()=>game.players[0].x);
    await first.keyboard.down('d');
    await first.waitForFunction(x=>game.players[0].x>x+8,x);
    await first.keyboard.up('d');
    await first.waitForFunction(()=>audio.step>0&&game.tick>25);
    assert.equal(completed.size,0);
    assert.deepEqual(requested,['music/07.mp3']);
    console.log('PASS at 64 KiB/s, compressed game bytes',scriptBytes,'ready ms',readyMs,'player moved without music');
    await first.waitForFunction(()=>ready&&navigator.serviceWorker.controller);
    assert.equal(gameRequests,1,'game downloaded twice');
    assert.equal(await first.evaluate(()=>audio.bgm.source),null);
    await first.keyboard.press('p');
    await first.getByRole('button',{name:'返回标题'}).tap();
    await first.getByRole('button',{name:'安装游戏'}).tap();
    await first.waitForFunction(()=>installInfo.open&&offlineStatus.textContent.includes('0 / 23'));
    await first.getByRole('button',{name:'关闭',exact:true}).tap();
    await first.getByRole('button',{name:'练习选关'}).tap();
    await first.getByRole('button',{name:'12 红钥匙走廊'}).tap();
    await first.waitForFunction(()=>audio.bgm.track?.key==='12'&&game.tick>8);
    assert.equal(requested[1],'music/12.mp3');
    assert(!blocked.has('music/07.mp3'),'stale transfer still running');
    blocked.get('music/12.mp3')();
    await first.waitForFunction(()=>audio.bgm.source&&audio.bgm.track.key==='12');
    await first.keyboard.press('p');
    await first.getByRole('button',{name:'返回标题'}).tap();
    await first.waitForFunction(()=>musicDownloads.pending?.key==='07');
    await first.waitForTimeout(300);
    assert.equal(blocked.size,1,'background queue must be serial');
    assert.equal(completed.size,1);
    await first.keyboard.press('Enter');await first.keyboard.press('Enter');
    await first.waitForFunction(()=>audio.bgm.track?.key==='07'&&game.tick>8);
    assert.equal(requested.filter(p=>p==='music/07.mp3').length,2,'reuse in-flight request');
    slow=false;
    for(const resolve of blocked.values())resolve();
    await first.waitForFunction(()=>audio.bgm.source&&audio.bgm.track.key==='07');
    await first.keyboard.press('p');
    await first.getByRole('button',{name:'返回标题'}).tap();
    console.log('PASS priority, fallback, active transfer reuse, progress and single background request');
    const manifest=await cdp.send('Page.getAppManifest');
    assert.deepEqual(manifest.errors,[]);
    assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors,[]);
    const app=JSON.parse(manifest.data);
    assert.equal(app.display,'standalone');
    await first.getByRole('button',{name:'安装游戏'}).tap();
    await first.waitForFunction(()=>installInfo.open&&offlineStatus.textContent.includes('游戏与配乐已缓存'));
    const cacheInfo=await first.evaluate(async()=>{
      const names=await caches.keys();
      const count=async prefix=>(await (await caches.open(names.find(n=>n.startsWith(prefix)))).keys()).length;
      return [await count('fc-offline:'),await count('fc-music:'),Object.keys(MUSIC).length];
    });
    assert.deepEqual(cacheInfo,[7,23,23]);
    assert.equal(completed.size,23);
    assert.equal(requested.length,24);
    await first.getByRole('button',{name:'关闭',exact:true}).tap();
    await first.keyboard.press('m');
    await first.close();
    await context.setOffline(true);
    server.close();
    const page=await context.newPage();
    const res=await page.goto(new URL(app.start_url,url).href);
    assert(res.fromServiceWorker());
    await page.waitForFunction(()=>ready);
    assert.equal(await page.evaluate(()=>audio.enabled),false);
    await page.keyboard.press('m');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>audio.bgm?.source&&audio.bgm.track.key==='07');
    await page.waitForTimeout(220);
    await page.keyboard.press('p');
    await page.waitForFunction(()=>!audio.bgm.source);
    const offset=await page.evaluate(()=>audio.bgm.track.offset);
    assert(offset>.05);
    await page.keyboard.press('p');
    await page.waitForFunction(()=>audio.bgm.source);
    assert.equal(await page.evaluate(()=>audio.bgm.track.offset),offset);
    await page.keyboard.press('m');
    assert(await page.evaluate(()=>!audio.enabled&&!audio.bgm.source));
    await page.keyboard.press('m');
    await page.waitForFunction(()=>audio.bgm.source);
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    assert(await page.evaluate(()=>game.paused&&!audio.bgm.source));
    await page.getByRole('button',{name:'返回标题'}).tap();
    await page.waitForFunction(()=>audio.bgm.track===null);
    console.log('PASS installability, cache, offline cold start, mute preference, pause/resume, focus');

    const report=await page.evaluate(async()=>{
      const ctx=new OfflineAudioContext(1,48000,48000),used=new Set();
      const g=new Arcade(),bgm=new Soundtrack(ctx,ctx.destination);
      function expect(expected){
        const name=musicKey(g);
        if(name!==expected)throw Error('wrong music '+name+' expected '+expected);
        if(name)used.add(name);
      }
      for(let i=0;i<16;i++){
        g.start(1,'practice',i);
        const key=String(i+1).padStart(2,'0');
        expect(key);
        if([1,6,7,14].includes(i+1)){g.boss={};expect(key+'-boss')}
        g.finish=1;expect('');
      }
      g.start(2,'classic');
      for(const key of ['01','07','17']){
        expect(key);g.boss={};expect(key+'-boss');g.advance();
      }
      expect('');
      for(const route of ['rush','practice']){
        g.start(1,route,16);
        for(let i=0;i<8;i++){expect(i<6?'17':'17-boss');g.advance()}
        expect('');
      }
      g.start(1,'adventure');expect('01');
      bgm.update(g,true,.82);
      const parent=bgm.track;
      g.enterRoom();expect('bonus');bgm.update(g,true,.82);
      g.finishLevel();expect('');bgm.update(g,true,.82);
      g.advance();expect('01');bgm.update(g,true,.82);
      if(bgm.track!==parent)throw Error('lost room parent');
      g.home();bgm.update(g,true,.82);await parent.loading;
      if(bgm.source||bgm.track)throw Error('late decoder restarted music');
      if(used.size!==Object.keys(MUSIC).length)throw Error('unreachable clip');
      let worstJump=0,peak=0,dc=0;
      for(const key of used){
        const {start,end}=MUSIC[key],buffer=await decodeMusic(ctx,key);
        const data=buffer.getChannelData(0),a=Math.round(start*ctx.sampleRate),b=Math.round(end*ctx.sampleRate);
        let sum=0,squares=0;
        for(const sample of data){
          sum+=sample;squares+=sample*sample;peak=Math.max(peak,Math.abs(sample));
        }
        dc=Math.max(dc,Math.abs(sum/data.length));
        worstJump=Math.max(worstJump,Math.abs(data[a]-data[b-1]));
        if(squares/data.length<.0002||a>=b||b>=buffer.length)throw Error('invalid audio '+key);
        if(Math.abs(musicOffset(key,end+.25)-(start+.25))>.00001)throw Error('loop '+key);
        if(['03','08','15'].includes(key)&&start<3.5)throw Error('intro repeats '+key);
      }
      return {tracks:used.size,peak,dc,worstJump};
    });
    console.log('Decoded offline',report);
    assert(report.peak<1&&report.dc<.01&&report.worstJump<.09);
    assert((await page.goto(url+'?home=1')).fromServiceWorker());
    await page.waitForFunction(()=>ready);
    const local=await context.newPage();
    await local.goto(pathToFileURL(path.join(root,'index.html')).href);
    await local.waitForFunction(()=>ready);
    assert.equal(await local.evaluate(()=>hosted),false);
    await local.keyboard.press('Enter');
    await local.keyboard.press('Enter');
    await local.waitForFunction(()=>audio.bgm?.source&&audio.bgm.track.key==='07');
    assert.deepEqual(errors,[]);
    console.log('PASS 17 levels, bonus, bosses, loop markers, standalone file');
  }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{if(server.listening)server.close()});
