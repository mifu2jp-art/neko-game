/* オフラインで遊ぶための仕組み。最初に開いたとき、下のファイルをすべて端末に保存する。
   VERSION が変わると新しい版として扱われる。値は tools/export.py がファイルの中身から自動で決める。 */
const VERSION='53d3c30021',NAME='neko-'+VERSION,FONT='neko-font';
const FILES=['./','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','js/three.min.js','js/bird.js','js/cat.js','js/shapes.js','js/cage.js','js/game.js','js/sound.js','js/dream.js','js/walk.js','js/walk-view.js','js/bean.js','js/bean-view.js','js/tant.js','js/tant-view.js','js/tant-games.js','js/race.js','js/race-view.js','js/show.js','js/film.js','js/cleanup.js','js/ui.js','js/app.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('neko-')&&k!==NAME&&k!==FONT)await caches.delete(k);await clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='swap')self.skipWaiting()});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){                       // 文字の形は、一度使ったものを残しておく
    e.respondWith(caches.open(FONT).then(async c=>{const h=await c.match(r);if(h)return h;const n=await fetch(r);if(n.ok||n.type==='opaque')c.put(r,n.clone());return n}));return}
  if(u.origin!==location.origin||!u.href.startsWith(registration.scope))return;
  e.respondWith(caches.open(NAME).then(async c=>await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true})||fetch(r)))});
