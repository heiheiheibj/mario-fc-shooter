// Generated for one deployment directory. Keep separate sites on the same
// origin independent, and never replace a running game's assets mid-level.
const scope=self.registration.scope;
const prefix='fc-offline:'+scope+':';
const version=prefix+'727378082bb33a10';
const files=["index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "game.js?v=2b16d26cc959046a"];
const entries=new Set(files.map(path=>new URL(path,scope).href));
const home=new URL('index.html',scope).href;
const tracks=new Set(["./music/01.mp3?v=8328df9c95a01abd", "./music/01-boss.mp3?v=1b1218851f0a6d00", "./music/02.mp3?v=7748920d41cf327c", "./music/03.mp3?v=186a2a97d31defd4", "./music/04.mp3?v=11113d6271a12f9d", "./music/05.mp3?v=c552445382d35b6b", "./music/06.mp3?v=50caaa826a6af7e4", "./music/06-boss.mp3?v=5ba292a9194f964f", "./music/07.mp3?v=0f8aafc353e6b372", "./music/07-boss.mp3?v=33c6c8257448f02f", "./music/08.mp3?v=f506705837745b4c", "./music/09.mp3?v=ca2b68be9d13601b", "./music/10.mp3?v=583882e062abb4c0", "./music/11.mp3?v=67d787571ef717c5", "./music/12.mp3?v=9b2076e926ca8e18", "./music/13.mp3?v=0b7c96b9cc6898d8", "./music/14.mp3?v=39fd691f2a2173b6", "./music/14-boss.mp3?v=ea2452d7bf8b574c", "./music/15.mp3?v=c98c47ea7438bbc2", "./music/16.mp3?v=c125207f86613974", "./music/17.mp3?v=3ba44026b0807cd5", "./music/17-boss.mp3?v=8fed08ec1e139acd", "./music/bonus.mp3?v=7b1630ebbe24099c"].map(path=>new URL(path,scope).href));
const musicStore='fc-music:'+scope;

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(version);
    // Only the game is required for offline play. The fingerprinted script
    // can reuse the browser's first download even on a cold installation.
    await cache.addAll([...entries].map(url=>new Request(url,{
      cache:url.includes('game.js?v=')?'force-cache':'reload'
    })));
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    if(tracks.size&&keys.includes(musicStore)){
      const music=await caches.open(musicStore);
      const stale=(await music.keys()).filter(req=>!tracks.has(req.url));
      await Promise.all(stale.map(req=>music.delete(req)));
    }
    await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  const path=url.origin+url.pathname;
  const key=path===scope||path===home?home:url.href;
  if(!entries.has(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    const response=await cache.match(key);
    return response||fetch(event.request);
  })());
});
