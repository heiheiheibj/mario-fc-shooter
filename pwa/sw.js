// Generated for one deployment directory. Keep separate sites on the same
// origin independent, and never replace a running game's assets mid-level.
const scope=self.registration.scope;
const prefix='fc-offline:'+scope+':';
const version=prefix+'16f9713ef7596357';
const files=["index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "game.js?v=7dc3d17160dfbe83"];
const entries=new Set(files.map(path=>new URL(path,scope).href));
const home=new URL('index.html',scope).href;
const tracks=new Set(["./music/01.mp3?v=b74f9cce0aef1e03", "./music/01-boss.mp3?v=3f58ab14fe814c81", "./music/02.mp3?v=3662e107a2516548", "./music/03.mp3?v=38e721c2876e2575", "./music/04.mp3?v=e9ad88a8479a3902", "./music/05.mp3?v=015e106b3b0dfe4a", "./music/06.mp3?v=13b8f8c271397dcb", "./music/06-boss.mp3?v=348cddcc312b96ed", "./music/07.mp3?v=4b11ec4bdcea70f4", "./music/07-boss.mp3?v=90fa8b560b1ea7ca", "./music/08.mp3?v=bad707f45cde07fb", "./music/09.mp3?v=7c3853fedcb4b773", "./music/10.mp3?v=3c39bea26a30f566", "./music/11.mp3?v=c7ee38b49474c05c", "./music/12.mp3?v=b88907ba99e091c0", "./music/13.mp3?v=a3878b5332c06b8e", "./music/14.mp3?v=9839e5ed225e9493", "./music/14-boss.mp3?v=e4d2d1beda8e460b", "./music/15.mp3?v=338f6f95b0d3c8b8", "./music/16.mp3?v=f5b147f0b062cfc3", "./music/17.mp3?v=9f1d4f9a157f1b97", "./music/17-boss.mp3?v=ff5f947fac42e417", "./music/bonus.mp3?v=d726952723f6b422"].map(path=>new URL(path,scope).href));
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
