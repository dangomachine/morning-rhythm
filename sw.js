const CACHE='mr-v2';
const SHELL=['./','./index.html','./app.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png','./icons/apple-touch-icon.png'];

self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!=='mr-settings').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});

/* app shell: cache first, then network; fonts: network, fall back to cache */
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match('./index.html'))));
  }else if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r)));
  }
});

const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};

/* periodic background sync (Chrome on Android, installed only). The browser decides when it runs,
   so this only fires a reminder if it happens to wake within 3 hours after the set wake time. */
self.addEventListener('periodicsync',e=>{
  if(e.tag!=='morning-check')return;
  e.waitUntil((async()=>{
    const c=await caches.open('mr-settings');
    const s=await c.match('./__settings').then(r=>r?r.json():{}).catch(()=>({}));
    const last=await c.match('./__notified').then(r=>r?r.text():'').catch(()=>'');
    const [h,m]=(s.wake||'06:30').split(':').map(Number);
    const now=new Date(),w=new Date(now.getFullYear(),now.getMonth(),now.getDate(),h,m);
    const diff=(now-w)/60000;
    if(diff>=0&&diff<=180&&last!==today()){
      await c.put('./__notified',new Response(today()));
      await self.registration.showNotification('おはよう。朝のリズム習慣',{body:'タップして60秒サンライズ→窓辺へ',icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'morning-rhythm',data:{url:'./#sunrise'}});
    }
  })());
});

self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if('focus' in c){c.navigate(url).catch(()=>{});return c.focus()}}
    return self.clients.openWindow(url);
  }));
});
