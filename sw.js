// Ubah versi saat memperbarui berkas secara manual.
const prefix='maluku-'+self.registration.scope+'-';
const cacheID=prefix+'ef7219fb8bd0ae';
const files=[
  "./app.js",
  "./assets/apple-touch-icon.png",
  "./assets/chart.js",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon.svg",
  "./assets/jakarta.woff2",
  "./assets/jual-beli.webp",
  "./assets/maskable-512.png",
  "./assets/tim.png",
  "./assets/xlsx.js",
  "./data/andilmtm.js",
  "./data/andilyoy.js",
  "./data/andilytd.js",
  "./data/bobot.js",
  "./data/fenomena.js",
  "./data/ihk.js",
  "./data/komponen.js",
  "./data/mtm.js",
  "./data/nk.js",
  "./data/yoy.js",
  "./data/ytd.js",
  "./data.js",
  "./index.html",
  "./manifest.webmanifest",
  "./sinkron.js",
  "./style.css"
];
const href=path=>new URL(path,self.registration.scope).href;
const known=new Set(files.map(href));
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const store=await caches.open(cacheID);
  await store.addAll(files.map(path=>new Request(href(path),{cache:'reload'})))
 })())
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const old=(await caches.keys()).filter(key=>key.startsWith(prefix)&&key!==cacheID);
  await Promise.all(old.map(key=>caches.delete(key)));
  await self.clients.claim()
 })())
});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);
 url.hash='';url.search='';
 const key=url.href===self.registration.scope?href('./index.html'):url.href;
 if(!known.has(key))return;
 event.respondWith((async()=>{
  const store=await caches.open(cacheID);
  return await store.match(key)||fetch(event.request)
 })())
});
