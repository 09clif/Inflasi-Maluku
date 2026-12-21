// Google Sheets dibaca langsung di worker. Simpan salinan terakhir di IndexedDB.
const liveApps=false;
const seriesList=['IHK','MtM','YtD','YoY','Bobot','NK','Andil MtM','Andil YtD','Andil YoY'];
let snapshot=null,installEvent=null;
window.seri=Object.create(null);
const pending=new Map();
function sheet(name){
 if(!seriesList.includes(name)&&name!=='fenomena'&&name!=='komponen')return Promise.reject(Error('Seri tidak tersedia.'));
 if(name==='fenomena'&&localSources.events)return Promise.resolve(localSources.events.value);
 if(seriesList.includes(name)&&localSources.series)return Promise.resolve(localSources.series.value[name]);
 if(name==='komponen'&&snapshot?.komponen)return Promise.resolve(snapshot.komponen);
 if(snapshot&&name!=='komponen')return Promise.resolve(name==='fenomena'?snapshot.fenomena:snapshot.data[name]);
 if(seri[name])return Promise.resolve(seri[name]);
 if(!pending.has(name))pending.set(name,new Promise((ok,bad)=>{
  const s=document.createElement('script');
  s.src='./data/'+name.replaceAll(' ','').toLowerCase()+'.js';
  s.onload=()=>{s.remove();if(seri[name])ok(seri[name]);else bad(Error('Seri '+name+' kosong.'))};
  s.onerror=()=>{pending.delete(name);s.remove();bad(Error('Data '+name+' belum termuat. Periksa kelengkapan folder data.'))};
  document.head.append(s)
 }));
 return pending.get(name)
}
const backend={
 get run(){
  let done,fail;
  const dispatch=(promise,name)=>promise.then(result=>done(name?(localSources.series?.value[name]||result):result),fail);
  return {
   withSuccessHandler(callback){done=callback;return this},
   withFailureHandler(callback){fail=callback;return this},
   getSheetNames(){dispatch(Promise.resolve(seriesList.slice()))},
   getData(n){dispatch(sheet(n),n)},
   getFenomena(){dispatch(sheet('fenomena'))},
   getKomponen(){dispatch(sheet('komponen'))}
  }
 }
};
function storage(action,value,key='data'){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('inflasi-maluku'+new URL('.',location.href).pathname,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('berkas');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('berkas',action==='read'?'readonly':'readwrite'),store=tx.objectStore('berkas');
   const op=action==='read'?store.get(key):action==='save'?store.put(value,key):store.delete(key);
   tx.oncomplete=()=>{db.close();resolve(op.result)};
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
const localSources={series:null,events:null};
function requestSource(type,previous){
 return new Promise((resolve,reject)=>{
  const worker=new Worker('./sinkron.js');
  const finish=(fn,result)=>{clearTimeout(timer);worker.terminate();fn(result)};
  const timer=setTimeout(()=>finish(reject,Error('timeout')),95000);
  worker.onmessage=({data})=>data.error?finish(reject,Error(data.error)):finish(resolve,data.result);
  worker.onerror=()=>finish(reject,Error('worker'));
  worker.postMessage({type,previous,stamp:Date.now()})
 })
}
async function refreshSource(type,force){
 const old=localSources[type],now=Date.now();
 const full=force||!old?.full||now-old.full>=6*3600000;
 const result=await requestSource(type,full?{}:old?.versions||{});
 let value,changed,versions=null;
 if(type==='series'){
  value={...old?.value,...result.updates};
  if(!seriesList.every(name=>value[name]))throw Error('seri');
  versions=result.versions;
  verifySeries(value,old?.value||snapshot?.data);
  changed=!old||Object.keys(result.updates).some(n=>!versions[n]||versions[n]!==old.versions[n]||JSON.stringify(old.value[n])!==JSON.stringify(value[n]))
 }else{
  value=result;verifyEvents(value,old?.value||snapshot?.fenomena||S.fen);
  changed=!old||JSON.stringify(value)!==JSON.stringify(old.value)
 }
 const record={value,versions,checked:now,full:full?now:old.full};
 localSources[type]=record;
 try{
  if(changed||full||old.unsaved)await storage('save',record,type);
  await storage('save',now,type+'Checked')
 }catch{record.unsaved=true;syncState.storageError=true}
 if(changed){
  if(type==='series')useSeries(value);
  else useEvents(value)
 }
 return changed
}
function manageData(){
 syncPanel('<details><summary>Tentang data offline</summary><p>Aplikasi ini membaca seri inflasi dan fenomena langsung dari Google Sheets. Anda tidak perlu mengunggah JSON. Data yang berhasil diperiksa disimpan di perangkat untuk dibuka tanpa internet.</p><p>Pemetaan komponen berasal dari '+(snapshot?.komponen?'impor sebelumnya':'paket aplikasi')+'. Gunakan perangkat yang hanya diakses oleh pengguna berwenang.</p></details>')
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e});
window.addEventListener('appinstalled',()=>{$('#install').hidden=true;installEvent=null;toast('Aplikasi terpasang')});
function connection(){
 const offline=!navigator.onLine;
 $('#notice').hidden=!offline;
 $('#notice').textContent='Mode offline. Dashboard menggunakan data yang tersimpan di perangkat ini.'
}
async function prepareSource(){
 const btn=$('#install');
 btn.innerHTML=icon('phone')+'<span>Pasang Aplikasi</span>';btn.title='Pasang aplikasi';btn.setAttribute('aria-label','Pasang aplikasi');
 btn.hidden=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 btn.onclick=async()=>{
  if(installEvent){const evt=installEvent;installEvent=null;await evt.prompt();await evt.userChoice;return}
  modal('Pasang di layar utama',`${!window.isSecureContext||location.protocol==='file:'?'<p><b>Buka situs melalui HTTPS untuk memasang PWA.</b> Berkas lokal dapat digunakan untuk meninjau tampilan.</p>':''}
  <p><b>Android</b><br>Buka situs di Chrome. Ketuk menu ⋮ lalu pilih <b>Tambahkan ke layar utama</b> atau <b>Instal aplikasi</b>.</p>
  <p><b>iPhone atau iPad</b><br>Buka situs di Safari. Ketuk <b>Bagikan</b>, pilih <b>Tambah ke Layar Utama</b>, lalu <b>Tambah</b>.</p>
  <p class="sub">Sebelum memutus koneksi, buka aplikasi sekali dan tunggu sampai status “Siap offline” muncul di bagian bawah.</p>`)
 };
 connection();window.addEventListener('online',connection);window.addEventListener('offline',connection);
 try{snapshot=await storage('read')||null}catch{toast('Penyimpanan lokal tidak tersedia. Menggunakan data bawaan.')}
 await Promise.all(['series','events'].map(async type=>{
  try{
   const record=await storage('read',null,type);
   if(!record?.value)return;
   if(type==='series'&&!seriesList.every(n=>record.value[n]?.rows?.length))return;
   if(type==='events'&&!record.value.periods?.length)return;
   localSources[type]=record;
   syncState[type].checked=await storage('read',null,type+'Checked')||record.checked;
   if(type==='events')syncState.events.period=lastEvent(record.value)
  }catch{}
 }));
 const showReady=text=>{syncState.offlineLabel=text;paintSync()};
 if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&isSecureContext){
  showReady('Menyiapkan mode offline…');
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(reg=>{
   const render=()=>{showReady('Siap offline')};
   navigator.serviceWorker.ready.then(render);
   const worker=reg.installing;
   worker?.addEventListener('statechange',()=>{if(worker.state==='redundant'&&!reg.active)showReady('Mode offline belum siap. Muat ulang saat online.')});
   navigator.serviceWorker.addEventListener('controllerchange',render)
  }).catch(()=>showReady('Mode offline belum aktif'))
 }else showReady('Pasang PWA melalui HTTPS')
}
