// Generated for one deployment directory. Keep separate sites on the same
// origin independent, and never replace a running game's assets mid-level.
const scope=self.registration.scope;
const prefix='fc-offline:'+scope+':';
const version=prefix+'23ace0db6ed6fbce';
const files=["index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];
const entries=new Set(files.map(path=>new URL(path,scope).href));
const home=new URL('index.html',scope).href;
const tracks=new Set([].map(path=>new URL(path,scope).href));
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
