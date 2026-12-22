const scope=self.registration.scope, prefix='maluku-'+scope+'-', key=prefix+'akses-9ab596ba1e91ba2';
const files=["./akun.js","./app.js","./assets/apple-touch-icon.png","./assets/chart.js","./assets/icon-192.png","./assets/icon-512.png","./assets/icon.svg","./assets/jakarta.woff2","./assets/jual-beli.webp","./assets/maskable-512.png","./assets/tim.png","./assets/xlsx.js","./index.html","./konfigurasi.js","./manifest.webmanifest","./publik.js","./style.css"];
const local=new Set(files.map(path=>new URL(path,scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const store=await caches.open(key);
 await store.addAll(files.map(x=>new Request(new URL(x,scope),{cache:'reload'})));
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const old=(await caches.keys()).filter(name=>name.startsWith(prefix)&&name!==key);
 await Promise.all(old.map(name=>caches.delete(name)));
 if(self.indexedDB)indexedDB.deleteDatabase('inflasi-maluku'+new URL(scope).pathname);
 await self.clients.claim();
 const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 if(old.some(name=>!name.startsWith(prefix+'akses-'))){
  for(const tab of tabs)if(tab.url.startsWith(scope))await tab.navigate(new URL('index.html',scope).href).catch(()=>{})
 }
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(scope))return;
 const url=new URL(req.url);
 url.hash='';url.search='';
 const path=url.href===scope?new URL('index.html',scope).href:url.href;
 // Halaman dapat dibuka lewat URL callback Google. URL dengan kode tidak pernah disimpan.
 if(!local.has(path))return;
 event.respondWith((async()=>{
  const store=await caches.open(key);
  if(path===new URL('konfigurasi.js',scope).href){
   try{
    const fresh=await fetch(path,{cache:'no-store'});
    if(fresh.ok){await store.put(path,fresh.clone());return fresh}
   }catch{}
  }
  return await store.match(path)||fetch(path,{cache:'no-store'})
 })())
});
