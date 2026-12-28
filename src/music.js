// A rush reuses legacy encounter numbers. Its music follows the eight fights
// as one sequence, independent of the playfield and of the individual bosses.
function musicKey(g){
  if(g.state!=='play'||(g.finish&&(!g.rush||g.leg===7)))return '';
  if(g.mode==='bonus')return 'bonus';
  if(g.rush)return g.leg<6?'17':'17-boss';
  const stage=g.route==='classic'?[1,7,17][g.stage]:g.stage+1;
  const key=String(stage).padStart(2,'0');
  return g.boss&&MUSIC[key+'-boss']?key+'-boss':key;
}

// Download once for both the player and the background queue. The page owns
// the queue so an incoming level can interrupt a speculative download even
// before the service worker controls the first visit.
class MusicDownloads{
  constructor(){
    this.keys=Object.keys(MUSIC).filter(k=>MUSIC[k].url);
    this.keys.sort((a,b)=>Number(b==='07')-Number(a==='07')||a.localeCompare(b));
    this.saved=new Set();
    this.deferred=new Set();
    this.store=this.openStore();
  }
  async openStore(){
    if(!this.keys.length||!window.isSecureContext)return null;
    try{
      const cache=await caches.open('fc-music:'+new URL('./',location.href).href);
      const urls=new Set((await cache.keys()).map(r=>r.url));
      for(const key of this.keys)if(urls.has(new URL(MUSIC[key].url,location.href).href))this.saved.add(key);
      return cache;
    }catch{return null}
  }
  async start(status){
    if(!this.keys.length){status(0,0);return}
    if(!await this.store){status(0,this.keys.length,true);return}
    this.status=status;
    const resume=()=>{
      if(!document.hidden&&navigator.onLine){
        this.deferred.clear();
        this.schedule(1200);
      }
    };
    window.addEventListener('online',resume);
    document.addEventListener('visibilitychange',resume);
    this.schedule(2200);
  }
  schedule(delay=550){
    if(!this.status)return;
    clearTimeout(this.timer);
    const next=this.keys.find(k=>!this.saved.has(k)&&!this.deferred.has(k));
    const paused=!navigator.onLine||document.hidden;
    this.status(this.saved.size,this.keys.length,paused||!next);
    if(this.pending||paused||!next)return;
    this.timer=setTimeout(()=>{
      const load=()=>{
        if(this.pending||document.hidden||!navigator.onLine||this.saved.has(next))return;
        this.get(next,true).catch(()=>{});
      };
      if(window.requestIdleCallback)requestIdleCallback(load,{timeout:1500});
      else load();
    },delay);
  }
  get(key,background=false){
    const current=this.pending;
    if(current?.key===key)return current.promise;
    if(current)current.controller.abort();
    const job={key,controller:new AbortController()};
    this.pending=job;
    job.promise=this.read(key,job.controller.signal,background).catch(err=>{
      if(!job.controller.signal.aborted)this.deferred.add(key);
      throw err;
    }).finally(()=>{
      if(this.pending===job){
        this.pending=null;
        this.schedule();
      }
    });
    return job.promise;
  }
  async read(key,signal,background){
    const {url,size}=MUSIC[key],cache=await this.store;
    if(cache){
      const hit=await cache.match(url).catch(()=>null);
      if(hit){this.saved.add(key);return hit.arrayBuffer()}
      this.saved.delete(key);
    }
    const response=await fetch(url,{signal,priority:background?'low':'high'});
    if(!response.ok)throw Error('Missing clip '+key);
    const bytes=await response.arrayBuffer();
    if(bytes.byteLength!==size)throw Error('Incomplete clip '+key);
    if(cache){
      try{
        await cache.put(url,new Response(bytes,{headers:{'Content-Type':'audio/mpeg'}}));
        this.saved.add(key);
      }catch{this.deferred.add(key)}
    }
    return bytes;
  }
}
const musicDownloads=new MusicDownloads();

async function decodeMusic(ctx,key){
  const track=MUSIC[key];
  let data;
  if(track.data){
    const raw=atob(track.data),bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    data=bytes.buffer;
  }else{
    data=(await musicDownloads.get(key)).slice(0);
  }
  const buffer=await ctx.decodeAudioData(data);
  if(!(track.start>=0&&track.start<track.end&&track.end<=buffer.duration))throw Error('Invalid loop '+key);
  return buffer;
}

function musicOffset(key,elapsed){
  const {start,end}=MUSIC[key];
  return elapsed<end?elapsed:start+(elapsed-end)%(end-start);
}

class Soundtrack{
  constructor(ctx,master){
    this.ctx=ctx;
    this.bus=ctx.createGain();
    this.bus.connect(master);
    this.track=null;
    this.source=null;
  }
  pause(){
    if(!this.source)return;
    const now=this.ctx.currentTime,track=this.track;
    track.offset=musicOffset(track.key,track.offset+now-this.started);
    this.fade.gain.setTargetAtTime(0,now,.007);
    this.source.stop(now+.04);
    this.source=null;
  }
  play(track){
    const ctx=this.ctx,source=this.source=ctx.createBufferSource();
    source.buffer=track.buffer;
    source.loop=true;
    source.loopStart=MUSIC[track.key].start;
    source.loopEnd=MUSIC[track.key].end;
    const fade=this.fade=ctx.createGain();
    source.connect(fade);fade.connect(this.bus);
    source.onended=()=>{source.disconnect();fade.disconnect()};
    this.started=ctx.currentTime;
    fade.gain.setValueAtTime(0,this.started);
    fade.gain.setTargetAtTime(1,this.started,.012);
    source.start(this.started,track.offset);
  }
  update(g,enabled,level){
    const key=musicKey(g);
    if(key!==(this.track?.key||'')){
      this.pause();
      // Entering the secret room suspends the parent encounter.
      if(key==='bonus'&&g.stash)this.parent=this.track;
      this.track=key?(this.parent?.key===key?this.parent:{key,offset:0}):null;
      // The bonus clear screen silences its own music before advance()
      // restores the original stage, so keep the saved cursor until then.
      if(!g.stash||g.state!=='play')this.parent=null;
    }
    const track=this.track;
    if(!track||!enabled||g.paused){
      this.pause();
      return true;
    }
    if(!MUSIC[key])return false;
    if(track.failed){
      if(!musicDownloads.saved.has(key))return false;
      track.failed=false;
      track.loading=null;
    }
    // Only the current game frame can start a source. A late decode cannot
    // unpause the game or play a cue from a level the player already left.
    if(!track.loading){
      track.waitUntil=this.ctx.currentTime+.4;
      track.loading=decodeMusic(this.ctx,key).then(buffer=>{track.buffer=buffer})
        .catch(err=>{
          if(err.name==='AbortError')track.loading=null;
          else track.failed=true;
        });
    }
    if(track.buffer&&!this.source)this.play(track);
    if(level!==this.level){
      this.level=level;
      this.bus.gain.setTargetAtTime(.45*level,this.ctx.currentTime,.025);
    }
    return !!track.buffer||this.ctx.currentTime<track.waitUntil;
  }
}
