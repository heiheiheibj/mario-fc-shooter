// Run with Playwright installed, or set PLAYWRIGHT_PATH to a local playwright-core.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const root=path.join(__dirname,'..'),url=pathToFileURL(path.join(root,'index.html')).href;
const preview=path.join(root,'preview');
async function test(){
  const browser=await chromium.launch({headless:true});
  try{
    for(const [width,height,touch] of [[1280,720,false],[1024,768,false],[390,844,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true});
      const errors=[];
      page.on('pageerror',e=>{errors.push(e);console.error(e.message,e.stack?.split('\n')[1])});
      page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
      page.setDefaultTimeout(4000);
      const click=async name=>{
        const locator=page.getByRole('button',{name,exact:true});
        if(touch)await locator.tap();else await locator.click();
      };
      const snap=async name=>page.screenshot({path:path.join(preview,name+'.png')});
      const key=k=>page.keyboard.press(k);
      const state=()=>page.evaluate(()=>[game.state,game.mode,game.stage,game.paused]);
      await page.goto(url);
      await page.waitForFunction(()=>ready);
      assert.equal(await page.title(),'马里奥大战FC');
      assert.equal(await page.locator('#loading').textContent(),'马里奥大战FC');
      assert.equal(await page.getByRole('main',{name:/^马里奥大战FC/}).count(),1);
      if(width!==1024)await snap(touch?'mobile':'title');
      if(width===1280){
        await key('c');await key('Enter');await key('Enter');
        assert.deepEqual(await state(),['play','run',6,false]);
        assert.deepEqual(await page.evaluate(()=>[game.players.map(p=>p.hero),game.world.blockade.map(e=>e.kind)]),
          [['mario','luigi'],['bill','lance']]);
        await key('p');await click('返回标题');await click('单人出击');
      }
      await click('玩法说明');if(width!==1024)await snap(touch?'mobile-guide':'guide');await click('返回');
      await click('双人合作');await click('经典主线');
      assert.equal(await page.evaluate(()=>game.players.length),2);
      await key('p');await click('返回标题');await click('单人出击');
      await click('图鉴与彩蛋');
      for(let i=0;i<5;i++){if(!i&&width===1280)await snap('book');await click('下一页')}
      await click('返回标题');
      if(width===1280){
        for(const k of ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'])await key(k);
        await key('Enter');assert.equal(await page.evaluate(()=>game.players[0].lives),30);
        await key('p');await key('Escape');assert.equal((await state())[3],false);
        await key('p');await click('返回标题');await click('BOSS RUSH');
        assert.equal(await page.evaluate(()=>game.rush),true);await key('p');await click('返回标题');
      }
      await click('复古挑战');await click('章节连战');assert.deepEqual(await state(),['play','vertical',0,false]);
      await click('暂停 (P)');await click('返回标题');
      await click('格斗专区');
      if(width===1280)await snap('fightMenu');
      await click('擂台  1P VS 2P');
      assert.deepEqual(await state(),['play','duel',8,false]);
      assert.equal(await page.evaluate(()=>game.count),2);
      await page.waitForFunction(()=>game.world.intro===0);
      await page.keyboard.down('d');await page.keyboard.down('ArrowLeft');
      await page.waitForTimeout(245);
      await page.keyboard.up('d');await page.keyboard.up('ArrowLeft');
      assert(await page.evaluate(()=>game.players[0].x>99&&game.players[1].x<285));
      if(touch)await snap('mobile-duel');
      await key('p');await click('返回标题');
      await click('单人出击');await click('练习选关');await click('返回');
      assert.equal((await state())[0],'title');
      for(const [n,name,mode] of [[4,'砖块平原','platform'],[7,'海港突袭','run'],[10,'木桶工厂','tower'],[12,'红钥匙走廊','maze'],[14,'生物峡谷','wing'],[18,'奖励房','bonus']]){
        if(n===18)await click('奖励房');
        else{
          await click('复古挑战');await click('练习选关');
          if(width===1280&&n===4)await snap('select');
          await click(String(n).padStart(2,'0')+' '+name);
        }
        assert.deepEqual(await state(),['play',mode,n-1,false]);
        if(n===4&&width===1280){
          await key('f');await page.waitForTimeout(180);
          await page.waitForFunction(()=>!!document.fullscreenElement);
          await key('f');await page.waitForFunction(()=>!document.fullscreenElement);
          console.log('fullscreen enter + exit ok');
          await page.waitForTimeout(170);
        }
        if(touch){
          const cdp=await page.context().newCDPSession(page);
          const padPoints=await page.evaluate(()=>{
            const a=canvas.getBoundingClientRect(),b=pad.buttons[0];
            return [[pad.x+pad.r*.6,pad.y],[b.x,b.y]].map(([x,y],id)=>({x:a.left+x*a.width/W,y:a.top+y*a.height/H,id}));
          });
          const dispatch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
          await dispatch('touchStart',padPoints);await page.waitForTimeout(144);
          const progress=await page.evaluate(()=>[pointers.size,game.players[0].x,game.players[0].y,game.world.angle,game.players[0].bomb]);
          assert.equal(progress[0],2);
          if(mode==='maze')assert(progress[3]>0);
          else{assert(progress[1]>32);if(mode==='wing')assert(progress[4]>0);else assert(progress[2]<207)}
          await dispatch('touchEnd',[]);assert.equal(await page.evaluate(()=>pointers.size),0);
          if(n===4){
            await page.setViewportSize({width:844,height:390});await page.waitForTimeout(120);
            await snap('landscape-platform');
            await page.setViewportSize({width,height});await page.waitForTimeout(100);
          }
          await cdp.detach();
        }else{
          await page.keyboard.down('j');await page.waitForTimeout(270);await page.keyboard.up('j');
        }
        if(n===14)await page.waitForTimeout(1200);
        await snap((touch?'mobile-':width===1024?'standard-':'')+(mode==='bonus'?'room':mode));
        const bench=await page.evaluate(()=>{
          const start=performance.now();for(let i=0;i<40;i++)render();
          return ((performance.now()-start)/40).toFixed(2);
        });
        console.log(width,mode,'render ms',bench);
        await click('暂停 (P)');
        const tick=await page.evaluate(()=>game.tick);await page.waitForTimeout(90);assert.equal(await page.evaluate(()=>game.tick),tick);
        await key('m');await click('继续游戏');await click('暂停 (P)');await click('返回标题');
      }
      if(width===1280){
        await click('复古挑战');await click('无尽模式');
        assert.equal(await page.evaluate(()=>game.route),'endless');
        await key('p');await click('返回标题');
        await page.evaluate(()=>{game.mark('rushNext',3);game.mark('clean')});
      }
      await page.reload();await page.waitForFunction(()=>ready);
      assert(await page.evaluate(()=>game.book.stage3&&game.book.stage13&&game.book.fuse));
      if(width===1280){
        await click('BOSS RUSH');await click('继续连战');assert.equal(await page.evaluate(()=>game.leg),3);
        await key('p');await click('返回标题');
        await click('BOSS RUSH');await click('重新挑战');assert.equal(await page.evaluate(()=>game.leg),0);
        await key('p');await click('返回标题');
      }
      await page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'pilot.js'),'utf8')});
      await page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'runner.js'),'utf8')});
      // Inspect the playfield only. A correct portrait in the HUD must not
      // hide a wrong driver, fighter, or shooter in the game itself.
      const roster=await page.evaluate(()=>{
        const drawn=new Set(),names=new Map(Object.entries(images).map(([id,img])=>[img,id]));
        const raw=ctx.drawImage,failures=[];
        ctx.drawImage=function(img,...args){drawn.add(names.get(img));return raw.call(this,img,...args)};
        try{
          for(const count of [1,2])for(const stage of [...sequence(0,16),17]){
            game.start(count,'practice',stage);
            game.update(new Set());relayout();drawn.clear();
            const w=game.world;
            if(!w)for(const p of game.players)pilot(p,game);
            else if(w.fighting)fightScene(game,w);
            else if(w.mix)mixScene(game,w);
            else if(game.mode==='maze')mazeScene(game,w);
            else if(game.mode==='wing')wingScene(game,w);
            else roadScene(game,w);
            const body=['pilot','head','head','idle','head','head','super','head','head','idle','jump','idle','idle','head','idle','idle',null,'idle'][stage];
            if(!drawn.has(body+'0')||drawn.has(body+'1')!==(count===2))failures.push([count,stage,body,[...drawn]]);
            if(stage===6&&!['raid0stand0','raid1run3'].every(id=>drawn.has(id)))failures.push('harbor');
          }
        }finally{ctx.drawImage=raw}
        return failures;
      });
      assert.deepEqual(roster,[]);
      console.log(width,'both player rosters verified in all 16 playfields and bonus');
      const coverage=await page.evaluate(()=>{
        const modes=new Set(),views=new Set();
        for(const [count,route] of [[1,'classic'],[2,'adventure']]){
          game.start(count,route);
          for(let i=0;i<35000&&game.state==='play';i++){
            game.update(game.mode==='vertical'?drive(game):game.mode==='maze'?navigate(game):runner(game));
            if(prevMode!==mode())relayout();
            if(i%115===0||game.finish===1||game.state==='won'){
              render();modes.add(game.mode);views.add(game.stage);
              if(playX<0||playY<0||playY+(game.world?240:338)>H)throw Error('clipped game');
              for(const b of buttons)if(b.x<0||b.y<0||b.x+b.w>W||b.y+b.h>H)throw Error('clipped '+b.id);
            }
          }
          if(game.state!=='won')throw Error('stuck '+game.stage);
        }
        return [modes.size,views.size,game.secretEnd];
      });
      assert.deepEqual(coverage,[16,16,true]);
      if(width===1280)await snap('ending');
      assert.deepEqual(errors,[]);
      if(width===1280){
        for(const [params,file] of [['2,6,117,chapter','brothers'],['2,6,837,chapter','mecha'],['1,10,420,chapter','rescue'],['1,13,1500,chapter','core'],['1,4,185,chapter','street'],['2,5,255,chapter','belt'],['2,8,137,chapter','duel'],
          ['1,1,237,chapter','race'],['1,2,195,chapter','breaker'],['1,7,275,chapter','tank'],['1,12,159,chapter','bombs'],
          ['1,14,208,chapter','range'],['1,15,80,chapter','soccer'],['1,0,-455','classic'],['1,0,280','lakitu']]){
          await page.goto(pathToFileURL(path.join(preview,'replay.html')).href+'?'+params);
          await page.waitForFunction(()=>document.title.includes(' / '));await snap(file);
        }
      }
      assert.deepEqual(errors,[]);await page.close();
    }
  }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
