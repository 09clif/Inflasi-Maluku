// Data PWA tetap di perangkat. Hanya dashboard Apps Script yang membaca Google Sheets.
const liveApps=false;
const seriesList=['IHK','MtM','YtD','YoY','Bobot','NK','Andil MtM','Andil YtD','Andil YoY'];
let snapshot=null,installEvent=null;
window.seri=Object.create(null);
const pending=new Map();
function sheet(name){
 if(!seriesList.includes(name)&&name!=='fenomena'&&name!=='komponen')return Promise.reject(Error('Seri tidak tersedia.'));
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
  const dispatch=promise=>promise.then(done,fail);
  return {
   withSuccessHandler(callback){done=callback;return this},
   withFailureHandler(callback){fail=callback;return this},
   getSheetNames(){dispatch(Promise.resolve(seriesList.slice()))},
   getData(n){dispatch(sheet(n))},
   getFenomena(){dispatch(sheet('fenomena'))},
   getKomponen(){dispatch(sheet('komponen'))}
  }
 }
};
function storage(action,value){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('inflasi-maluku'+new URL('.',location.href).pathname,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('berkas');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('berkas',action==='read'?'readonly':'readwrite'),store=tx.objectStore('berkas');
   const op=action==='read'?store.get('data'):action==='save'?store.put(value,'data'):store.delete('data');
   tx.oncomplete=()=>{db.close();resolve(op.result)};
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
function validatePack(pack){
 const invalid=()=>{throw Error('Format tidak sesuai. Pilih berkas JSON hasil ekspor dari Dashboard Inflasi Maluku.')};
 const str=x=>typeof x==='string',num=x=>x===null||Number.isFinite(x);
 if(pack?.format!=='inflasi-maluku-1'||!pack.data||!Number.isFinite(Date.parse(pack.date)))invalid();
 for(const name of seriesList){
  const d=pack.data[name];
  if(!d||d.sheet!==name||!Array.isArray(d.months)||!d.months.length||!d.months.every(m=>str(m)&&/^\d{4}-(0[1-9]|1[012])$/.test(m)))invalid();
  if(!Array.isArray(d.rows)||!d.rows.length||!d.rows.every(r=>r&&[r.n,r.c,r.cn,r.k].every(str)&&Number.isInteger(r.f)&&num(r.d)&&Array.isArray(r.v)&&r.v.length===d.months.length&&r.v.every(num)))invalid()
 }
 const f=pack.fenomena;
 if(!Array.isArray(f?.periods)||!f.periods.length||!f.periods.every(p=>str(p.name)&&str(p.title)&&Array.isArray(p.cities)&&p.cities.every(c=>str(c.city)&&Array.isArray(c.rows)&&c.rows.every(r=>str(r.n)&&str(r.fen)&&num(r.inf)&&num(r.an)))))invalid();
 if(pack.komponen&&![pack.komponen.byName,pack.komponen.byCode].every(o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.values(o).every(k=>KOMP.includes(k))))invalid();
 return pack
}
function manageData(){
 const label=snapshot?'Berkas impor '+new Date(snapshot.date).toLocaleDateString('id-ID'):'Data bawaan hingga November 2026';
 modal('Kelola data',`<p><strong>${label}</strong><br>${snapshot?.komponen?'Pemetaan komponen dari berkas impor.':'Pemetaan komponen bawaan tersedia secara offline.'}</p>
 <p>Untuk memperbarui data, buka dashboard Apps Script, pilih <b>Kelola data</b>, lalu <b>Ekspor data PWA</b>. Impor berkas JSON tersebut di sini.</p>
 <input aria-label="Berkas data PWA" id="packfile" type="file" accept=".json,application/json">
 <button id="apply" class="btn pri" disabled>Gunakan data ini</button>
 ${snapshot?'<button class="btn" id="restore">Hapus impor dan gunakan data bawaan</button>':''}
 <div id="result" role="status"></div><p class="sub">Data impor disimpan di perangkat ini. Jangan gunakan perangkat bersama untuk data terbatas.</p>`);
 const file=$('#packfile'),go=$('#apply'),result=$('#result');
 file.onchange=()=>go.disabled=!file.files.length;
 go.onclick=async()=>{
  go.disabled=true;result.textContent='Memeriksa data…';
  try{
   const f=file.files[0];if(f.size>64*1024*1024)throw Error('Ukuran berkas melebihi 64 MB.');
   const pack=validatePack(JSON.parse(await f.text()));
   await storage('save',pack);location.reload()
  }catch(e){result.textContent=e instanceof SyntaxError?'Berkas JSON tidak terbaca.':e.message;go.disabled=false}
 };
 if($('#restore'))$('#restore').onclick=async()=>{try{await storage('clear');location.reload()}catch(e){result.textContent=e.message}}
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
 const status=$('#footstatus'),label=snapshot?'Data impor':'Data bawaan';
 if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&isSecureContext){
  status.textContent=label+' · Menyiapkan mode offline…';
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(reg=>{
   const render=()=>{status.textContent=label+' · Siap offline'};
   navigator.serviceWorker.ready.then(render);
   const worker=reg.installing;
   worker?.addEventListener('statechange',()=>{if(worker.state==='redundant'&&!reg.active)status.textContent='Mode offline belum siap. Muat ulang saat online.'});
   navigator.serviceWorker.addEventListener('controllerchange',render)
  }).catch(()=>status.textContent='Mode offline belum aktif')
 }else status.textContent=label+' · Pasang PWA melalui HTTPS'
}
