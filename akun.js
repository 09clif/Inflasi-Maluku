'use strict';
const publicTabs=['IHK','MtM','YtD','YoY','Bobot','Andil MtM','Andil YtD','Andil YoY'];
const liveApps=GAS_WEB;
const appKey='maluku.v3.'+(GAS_WEB?'gas':new URL('.',location.href).pathname);
const configured=GAS_WEB || /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(API_URL);
const role={person:null,token:'',epoch:0,private:false,busy:false,checked:0,status:'',timeout:null,check:null};
let publicData=PUBLIC_BASE,versions={},lastPublic=0;
const state={
 series:0,events:0,error:'',time:0,offline:'',busy:false,storageWarning:false,warning:''
};
const errors={
 LOGIN:'Sesi berakhir. Silakan masuk kembali.',UNAUTHORIZED:'Akses lengkap belum tersedia untuk akun ini.',
 GOOGLE:'Google tidak dapat memverifikasi akun. Silakan ulangi proses masuk.',
 CONFIG:'Login Google belum dikonfigurasi oleh pengelola aplikasi.',CONFLICT:'Status telah berubah. Muat ulang daftar permintaan.',
 RETRY:'Layanan sedang sibuk. Coba lagi sebentar.',DATA:'Data belum dapat dibaca. Periksa akses server ke spreadsheet.',
 INVALID:'Permintaan tidak sesuai.',NETWORK:'Server belum dapat dihubungi. Periksa jaringan atau alamat aplikasi.',
 STATE:'Proses masuk kedaluwarsa atau dibuka di browser berbeda. Mulai lagi dari aplikasi ini.',
 STORAGE:'Browser memblokir penyimpanan sesi. Buka alamat PWA melalui browser biasa.',
 CANCEL:'Proses masuk dibatalkan.',APP:'Hubungkan aplikasi ke Apps Script melalui konfigurasi.js terlebih dahulu.'
};
function issue(key){return Object.assign(Error(errors[key]||errors.NETWORK),{key})}
function readSession(k){try{return sessionStorage.getItem(appKey+k)||''}catch{return ''}}
function writeSession(k,v){try{if(v)sessionStorage.setItem(appKey+k,v);else sessionStorage.removeItem(appKey+k)}catch{if(v)throw issue('STORAGE')}}
function withTimeout(p,ms){
 let timer;
 return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(issue('NETWORK')),ms)})]).finally(()=>clearTimeout(timer))
}
async function rpc(op,fields={},token=role.token){
 if(!configured)throw issue('APP');
 const q={op,...fields,token};
 let reply;
 try{
  if(GAS_WEB){
   reply=await withTimeout(new Promise((resolve,reject)=>google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).api(q)),115000)
  }else{
   const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),115000);
   try{
    const res=await fetch(API_URL,{method:'POST',body:JSON.stringify(q),headers:{'Content-Type':'text/plain;charset=UTF-8'},
     referrerPolicy:'no-referrer',signal:abort.signal,cache:'no-store',credentials:'omit',redirect:'follow'});
    if(!res.ok)throw issue('NETWORK');
    reply=await res.json()
   }finally{clearTimeout(timer)}
  }
 }catch{throw issue('NETWORK')}
 if(!reply?.ok)throw issue(reply?.error||'NETWORK');
 return reply.value
}
const bytes64=arr=>btoa(String.fromCharCode(...arr)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const randomKey=()=>bytes64(crypto.getRandomValues(new Uint8Array(32)));
const channel=GAS_WEB?'web':'pwa';
const userTitle={admin:'Administrator',approved:'Akses lengkap',new:'Akses publik',pending:'Menunggu persetujuan',denied:'Permintaan ditolak',revoked:'Akses dicabut'};
const elevated=()=>['admin','approved'].includes(role.person?.status);
async function makeLogin(){
 if(!isSecureContext||!crypto.subtle)throw issue('STORAGE');
 const conf=await rpc('config',{channel},'');
 const verifier=randomKey(),state=randomKey();
 const challenge=bytes64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 if(!GAS_WEB&&new URL(conf.redirect).origin!==location.origin)throw issue('CONFIG');
 const params=new URLSearchParams({client_id:conf.clientId,redirect_uri:conf.redirect,response_type:'code',scope:'openid email',
   state,code_challenge:challenge,code_challenge_method:'S256',prompt:'select_account'});
 writeSession('oauth',JSON.stringify({state,verifier,time:Date.now()}));
 return 'https://accounts.google.com/o/oauth2/v2/auth?'+params.toString()
}
async function callbackParams(){
 if(GAS_WEB){
  const r=await withTimeout(new Promise(ok=>google.script.url.getLocation(ok)),10000);
  const q=r.parameter||{};
  if(q.code||q.error)google.script.history.replace({}, {}, '');
  return q
 }
 const q=Object.fromEntries(new URLSearchParams(location.search));
 if(q.code||q.error)history.replaceState(null,'',location.pathname);
 return q
}
async function authInit(){
 const q=await callbackParams();
 if(q.code||q.error){
  const pre=JSON.parse(readSession('oauth')||'null');
  writeSession('oauth','');
  if(q.error)throw issue('CANCEL');
  if(!pre||!pre.state||q.state!==pre.state||Date.now()-pre.time>600000)throw issue('STATE');
  const res=await rpc('login',{code:q.code,verifier:pre.verifier,channel},'');
  writeSession('session',res.token);
  role.token=res.token;await applyProfile(res.profile,true);
  return true
 }
 role.token=readSession('session');
 if(role.token&&configured&&navigator.onLine)await checkRole(true);
 return false
}
const gMark='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5 5 0 0 1-2.2 3.33v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.1Z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.05-3.71 1.05-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88Z"/><path fill="#EA4335" d="M12 5.37c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.85 6.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37Z"/></svg>';
function showAccount(){
 const user=role.person,admin=user?.status==='admin';
 const btn=$('#account');
 btn.innerHTML=user?icon('user')+'<span>'+(admin?'Admin':'Akun')+'</span>':gMark+'<span>Masuk<span class="accountWide"> dengan Google</span></span>';
 btn.title=user?user.email:'Masuk dengan Google';btn.setAttribute('aria-label',btn.title);
 btn.onclick=accountDialog;
 const badge=$('#accessInfo');
 let title=user?userTitle[user.status]:'Akses publik';
 let note=role.private?'Semua level data':elevated()?'Menyiapkan data lengkap…':'Data hingga subkelompok';
 if(!navigator.onLine)note='Offline · Data hingga subkelompok';
 else if(elevated()&&!role.private&&!state.busy&&state.error)note='Rincian belum termuat';
 const action=admin?'Kelola akses':user&&['new','revoked','denied'].includes(user.status)?'Ajukan akses':user?.status==='pending'?'Cek status':'';
 badge.innerHTML=icon(role.private?'check':'lock')+'<strong>'+h(title)+'</strong><span>'+h(note)+'</span>'+(action?'<button id="accessAction">'+action+'</button>':'');
 if(action)$('#accessAction').onclick=admin?adminPanel:accountDialog;
 $('#notice').hidden=navigator.onLine||!role.status;
 $('#notice').textContent=role.status
}
async function accountDialog(){
 const u=role.person;
 if(!u){
  modal('Masuk ke dashboard',`<div class="accessHero">${icon('lock')}<b>Akses sampai subkelompok</b></div>
  <p>Untuk melihat komoditas dan fenomena, masuk dengan akun Google lalu ajukan akses kepada admin.</p>
  <a id="googleStart" class="googleStart" target="_top" aria-disabled="true">${gMark}<span>Menyiapkan login Google…</span></a>
  <div id="accMsg" role="status"></div><button class="btn" id="stayGuest">Lanjut sebagai tamu</button>`);
  $('#stayGuest').onclick=()=>$('#dialog').close();
  const link=$('#googleStart'),msg=$('#accMsg');
  try{
   if(!navigator.onLine)throw issue('NETWORK');
   const url=await makeLogin();
   link.href=url;link.setAttribute('aria-disabled','false');link.querySelector('span').textContent='Masuk dengan Google'
  }catch(e){link.hidden=true;msg.textContent=e.message}
  return
 }
 const next=['new','denied','revoked'].includes(u.status);
 const explain={new:'Ajukan akses lengkap untuk membuka data komoditas dan fenomena.',pending:'Admin belum memberikan persetujuan. Sambil menunggu, Anda bisa melihat data hingga subkelompok.',denied:'Admin menolak permintaan sebelumnya. Anda dapat mengajukan permintaan baru.',revoked:'Admin mencabut akses lengkap. Saat ini Anda bisa melihat hingga subkelompok.',approved:'Anda dapat melihat semua level selama tersambung ke internet.',admin:'Anda dapat meninjau permintaan dan mencabut akses pengguna.'};
 modal('Akun Google',`<div class="accountName">${icon('user')}<div><strong>${h(u.email)}</strong><small>${userTitle[u.status]}</small></div></div>
 <p>${explain[u.status]}</p>
 ${u.status==='admin'?'<button class="btn pri" id="manageUsers">Kelola akses</button>':next?'<button class="btn pri" id="ask">Ajukan akses</button>':'<button class="btn" id="checkAccess">Periksa status</button>'}
 <div id="accMsg" role="status"></div><button id="logout" class="btn">Keluar dari aplikasi</button>`);
 $('#logout').onclick=signOut;
 if($('#manageUsers'))$('#manageUsers').onclick=adminPanel;
 if($('#checkAccess'))$('#checkAccess').onclick=async()=>{await checkRole();if(role.person)accountDialog()};
 if($('#ask'))$('#ask').onclick=async e=>{
  const ticket=role.epoch,token=role.token;
  e.currentTarget.disabled=true;
  try{
   const person=await rpc('request');
   if(ticket!==role.epoch||role.token!==token)return;
   await applyProfile(person);if($('#ask'))accountDialog();
   toast('Permintaan dikirim ke admin')
  }catch(err){if($('#ask')){$('#ask').disabled=false;$('#accMsg').textContent=err.message}handleDenied(err,ticket)}
 }
}
async function adminPanel(){
 if(role.person?.status!=='admin')return;
 const epoch=role.epoch;
 modal('Kelola akses',`<div class="adminLine"><span>${h(role.person.email)}</span><button id="reloadUsers" title="Muat ulang" aria-label="Muat ulang">${icon('refresh')}</button></div>
 <div id="members" role="status" aria-live="polite"><div class="msg">Memuat pengguna…</div></div>
 <div id="accMsg" role="status"></div><button class="btn" id="backAccount">Kembali ke akun</button>`);
 $('#dialog').classList.add('adminDialog');
 $('#reloadUsers').onclick=adminPanel;$('#backAccount').onclick=accountDialog;
 const box=$('#members');
 try{
  const rows=await rpc('list');
  if(epoch!==role.epoch||!box.isConnected)return;
  const total=rows.filter(m=>m.status==='pending').length;
  box.innerHTML='<div class="adminSummary"><b>'+total+' menunggu persetujuan</b><span>'+rows.filter(m=>m.status==='approved').length+' disetujui</span></div>';
  if(!rows.length)box.innerHTML+='<p>Belum ada permintaan akses.</p>';
  for(const m of rows){
   const row=document.createElement('div');row.className='member';
   row.innerHTML=`<div><strong>${h(m.email)}</strong><small>${h(userTitle[m.status])} · ${syncDate(m.updated)}</small></div><div class="decisions"></div>`;
   const actions=m.status==='pending'?[['approved','Setujui'],['denied','Tolak']]:m.status==='approved'?[['revoked','Cabut akses']]:[];
   for(const [key,label] of actions){
    const b=document.createElement('button');b.textContent=label;b.className='decide '+key;
    b.onclick=async()=>{
     if(!b.dataset.ready){
      row.querySelectorAll('button').forEach(el=>{el.textContent=el.dataset.label||el.textContent;delete el.dataset.ready});
      b.dataset.label=label;b.dataset.ready='1';b.textContent='Konfirmasi '+label.toLowerCase();
      setTimeout(()=>{if(b.isConnected){b.textContent=label;delete b.dataset.ready}},7500);
      return
     }
     row.querySelectorAll('button').forEach(btn=>btn.disabled=true);
     try{
      await rpc('decide',{sub:m.sub,decision:key,revision:m.revision});
      if(epoch!==role.epoch||!box.isConnected)return;
      await adminPanel();toast('Status akses diperbarui')
     }catch(err){
      if(box.isConnected){$('#accMsg').textContent=err.message;row.querySelectorAll('button').forEach(btn=>btn.disabled=false)}
      handleDenied(err,epoch)
     }
    };
    row.querySelector('.decisions').append(b)
   }
   box.append(row)
  }
 }catch(err){box.textContent=err.message;handleDenied(err,epoch)}
}
function lockSession(drop,message=''){
 role.epoch++;role.check=null;role.person=null;
 clearTimeout(role.timeout);clearTimeout(role.lease);
 if(drop){role.token='';writeSession('session','');writeSession('oauth','')}
 if($('#dialog').open)$('#dialog').close();
 $('#bodyDialog').replaceChildren();$('#toast').hidden=true;
 versions={};state.busy=false;state.time=0;state.events=0;state.series=lastPublic;state.error='';
 if(role.private)mount(publicData,false);
 role.status=message;document.body.classList.remove('checkLock');showAccount();paintSync();
 if(message)toast(message)
}
function signOut(){
 const token=role.token;
 lockSession(true,'Anda telah keluar.');
 if(token)rpc('logout',{},token).catch(()=>{});
 try{new BroadcastChannel(appKey+'logout').postMessage('out')}catch{}
}
function handleDenied(err,epoch){
 if(epoch!==role.epoch)return;
 if(err.key==='LOGIN')lockSession(true,err.message);
 else if(err.key==='UNAUTHORIZED'){lockSession(false,err.message);checkRole()}
}
async function applyProfile(p,first=false){
 const was=elevated(),prev=role.person?.status;
 role.person=p;role.checked=Date.now();role.status='';document.body.classList.remove('checkLock');
 clearTimeout(role.timeout);clearTimeout(role.lease);
 role.timeout=setTimeout(()=>lockSession(true,errors.LOGIN),Math.max(0,p.until-Date.now()));
 role.lease=setTimeout(()=>{if(role.person)lockSession(false,'Periksa kembali akses Google Anda.')},105000);
 if(was&&!elevated()){
  const token=role.token;lockSession(false,'Akses lengkap telah berakhir.');role.token=token;return applyProfile(p,true)
 }
 if(prev!==p.status&&$('#dialog').open&&$('#accMsg')&&p.status!=='pending')$('#dialog').close();
 showAccount();
 if(!first&&elevated()&&!was){
  role.epoch++;state.busy=false;versions={};document.body.classList.remove('checkLock');syncAll(true);
  toast('Akses lengkap disetujui.')
 }
}
async function checkRole(first=false){
 if(!role.token||!navigator.onLine||document.hidden||role.check)return role.check;
 const epoch=role.epoch,token=role.token;
 const request=(async()=>{
  try{
   const p=await withTimeout(rpc('me'),25000);
   if(role.epoch===epoch&&role.token===token)await applyProfile(p,first)
  }catch(e){if(role.epoch===epoch)lockSession(e.key==='LOGIN',e.message)}
  finally{if(role.epoch===epoch)document.body.classList.remove('checkLock')}
 })();
 role.check=request;
 try{await request}finally{if(role.check===request)role.check=null}
}

// Hanya agregat publik yang boleh disimpan lintas sesi.
function publicRow(r){
 return (r.f===0 && r.k==='0' && r.n.toUpperCase()==='UMUM') ||
  (r.f===1 && /^\d{2}$/.test(r.k)) || (r.f===2 && /^\d{3}$/.test(r.k))
}
function forPublic(input){
 const data={};
 for(const name of publicTabs){
  const d=input[name];
  data[name]={sheet:name,months:[...d.months],rows:d.rows.filter(publicRow).map(r=>({c:r.c,cn:r.cn,k:r.k,n:r.n,f:r.f,d:null,v:[...r.v]}))};
  if(!data[name].rows.some(r=>r.f===0)||!data[name].rows.some(r=>r.f===2))throw issue('DATA')
 }
 return data
}
function aggregateStore(value){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('subkelompok-v3-'+appKey,1);
  request.onerror=()=>reject(request.error);
  request.onupgradeneeded=()=>request.result.createObjectStore('ringkasan');
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('ringkasan',value?'readwrite':'readonly'),store=tx.objectStore('ringkasan');
   const r=value?store.put(value,'publik'):store.get('publik');
   tx.oncomplete=()=>{db.close();resolve(r.result)};
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
function latestPeriod(d,city){
 const r=d?.rows.find(r=>r.f===0&&cn(r)===city);
 return r?d.months[r.v.findLastIndex(Number.isFinite)]:null
}
function syncDate(time){
 return time?new Date(time).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Belum diperiksa'
}
function checkTables(data,full){
 const names=full?[...publicTabs,'NK']:publicTabs;
 for(const name of names){
  const d=data[name];
  if(d?.sheet!==name||!d.months.length||d.months.some((m,i)=>!/^\d{4}-(0[1-9]|1[012])$/.test(m)||i&&m<=d.months[i-1])||
     !d.rows.every(r=>r.n&&r.cn&&Number.isInteger(r.f)&&r.v?.length===d.months.length&&r.v.every(n=>n===null||Number.isFinite(n))))throw issue('DATA');
  if(full&&!d.rows.some(r=>r.f===3))throw issue('DATA');
  for(const r of PUBLIC_BASE.IHK.rows.filter(r=>r.f===0)){
   const period=latestPeriod(d,r.cn),before=latestPeriod(publicData[name],r.cn);
   if(!period||before&&period<before)throw issue('DATA')
  }
 }
}
function paintSync(){
 const btn=$('#dataBtn'),off=!navigator.onLine;
 const note=off?'Offline':state.busy?'Memeriksa data…':state.error?'Pembaruan tertunda':state.series?'Diperiksa '+syncDate(state.series):'Data bawaan';
 if(btn){
  btn.title='Sinkronisasi data · '+note;
  btn.dataset.sync=off?'offline':state.busy?'waiting':state.error?'error':state.series?'ok':'local'
 }
 $('#footstatus').textContent=[note,state.offline].filter(Boolean).join(' · ');
 if(!$('#syncSummary'))return;
 const rows=[['Seri inflasi',state.series,S.d?lbl(latestPeriod(S.d,S.city)):'','detail']];
 if(role.private)rows.push(['Fenomena',state.events,S.fen?.periods?.filter(p=>p.cities.length).at(-1)?.name||'','fen']);
 $('#syncSummary').innerHTML=rows.map(([title,t,period,ic])=>'<div class="syncRow"><span class="syncTile">'+icon(ic)+'</span><div><strong>'+title+'</strong><small>'+h(syncDate(t))+'</small></div><b>'+h(period)+'</b></div>').join('');
 const btn2=$('#syncNow');btn2.disabled=state.busy||off||!configured;
 btn2.innerHTML=icon('refresh')+(state.busy?'Memperbarui…':'Perbarui sekarang');
 $('#syncMessage').textContent=!configured?errors.APP:off?'Hanya data publik tersedia saat offline.':state.error|| (state.storageWarning?'Perangkat tidak dapat menyimpan data publik secara offline.':state.busy?'Anda bisa menutup jendela ini.':state.series?'Pemeriksaan selesai.':'')
}
function manageData(){
 modal('Sinkronisasi data',`<div class="syncIntro">${icon('refresh')} Otomatis setiap 5 menit</div>
 <p>${elevated()?'Data lengkap tersedia selama sesi Anda aktif dan terhubung ke internet.':'Data publik tersedia sampai tingkat subkelompok.'} Hanya ringkasan publik yang disimpan untuk mode offline.</p>
 <div id="syncSummary"></div><button class="btn pri" id="syncNow"></button><div role="status" id="syncMessage"></div>`);
 $('#syncNow').onclick=()=>syncAll(true);paintSync()
}
function restorePage(data,full){
 if(!S.d||full!==role.private)return mount(data,full);
 const previous=S.d.months[S.end],follow=previous===latestPeriod(S.d,S.city);
 const priorNK=S.ac.NK;
 S.ac={...data};S.d=data.IHK;S.cities=[...new Set(S.d.rows.map(cn))];
 if(!S.cities.includes(S.city))S.city=S.cities[0];
 S.pick=S.pick.filter(c=>S.cities.includes(c));if(!S.pick.length)S.pick=[...S.cities];
 const general=S.d.rows[um()],j=S.d.months.indexOf(previous);
 S.end=follow||j<0||general.v[j]==null?general.v.findLastIndex(Number.isFinite):j;
 if(!S.d.rows.some(r=>cn(r)===S.city&&ck(r)===S.cmp))S.cmp=ck(general);
 S.K=S.I=S.A=S.B=S.kmodel=null;S.req={};S.bad={};
 $('#city').replaceChildren(...S.cities.map(c=>new Option(nice(c),c)));$('#city').value=S.city;
 $('#per').replaceChildren(...S.d.months.map((m,i)=>{const o=new Option(longMonth(m),String(i));o.disabled=general.v[i]==null;return o}).reverse());
 $('#per').value=S.end;S.resizeFilters();
 if(S.as.res&&priorNK!==S.ac.NK){S.as.res=null;toast('Periksa kembali perhitungan dengan NK terbaru.')}
 kpis();show()
}
async function syncAll(force=false){
 if(!navigator.onLine||!configured||state.busy||document.hidden)return;
 const epoch=role.epoch,full=elevated();
 const tasks=full?['base','detail','events','map']:['public'];
 const fresh=()=>role.epoch===epoch&&elevated()===full&&navigator.onLine;
 state.busy=true;state.time=Date.now();state.error='';paintSync();showAccount();
 const results=await Promise.all(tasks.map(async name=>{
  try{return await rpc(name,{version:force?'':versions[name]||''},full?role.token:'')}
  catch(e){if(fresh())handleDenied(e,epoch);return {failure:e}}
 }));
 if(!fresh())return;
 const [base,detail,events,map]=results;
 const issues=[];
 const replaceSeries=!!base.value||!!detail?.value;
 try{
  if(base.failure||detail?.failure)throw base.failure||detail.failure;
  const data={...S.ac,...base.value,...detail?.value};
  if(replaceSeries){
   checkTables(data,full);
   const aggregate=forPublic(data);
   if(!fresh())return;
   publicData=aggregate;
   restorePage(full?data:aggregate,full);
   if(!GAS_WEB)aggregateStore({time:Date.now(),data:aggregate}).catch(()=>{state.storageWarning=true;paintSync()})
  }
  versions[tasks[0]]=base.version;
  if(full)versions.detail=detail.version;
  state.series=lastPublic=Date.now()
 }catch(e){issues.push('Seri inflasi belum diperbarui.')}
 if(!fresh())return;
 if(full&&role.private){
  if(events.failure||events.value&&!events.value.periods?.some(p=>p.cities.length))issues.push('Fenomena belum diperbarui.');
  else{
   if(events.value){
    if(S.fp===S.fen?.periods?.filter(p=>p.cities.length).at(-1)?.name)S.fp=null;
    S.fen=events.value;if(S.view==='fen')fenRender()
   }
   versions.events=events.version;state.events=Date.now()
  }
  if(map.failure)issues.push('Pemetaan komponen belum diperbarui.');
  else{
   if(map.value){S.KM=map.value;S.kmodel=null;if(S.view==='komp')kompShow()}
   versions.map=map.version
  }
 }
 state.error=issues.join(' ');state.busy=false;paintSync();showAccount();
 if(issues.length&&!$('#dialog').open)toast(state.error+' Buka sinkronisasi untuk mencoba lagi.')
}
let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
function installSetup(){
 if(GAS_WEB)return;
 const btn=$('#install');
 btn.innerHTML=icon('phone')+'<span>Pasang aplikasi</span>';btn.title='Pasang aplikasi';btn.setAttribute('aria-label',btn.title);
 btn.hidden=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 window.addEventListener('appinstalled',()=>{btn.hidden=true;installPrompt=null});
 btn.onclick=async()=>{
  if(installPrompt){const evt=installPrompt;installPrompt=null;await evt.prompt();return}
  modal('Pasang aplikasi',`<p><b>Android</b><br>Buka situs di Chrome, ketuk menu ⋮ dan pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</p><p><b>iPhone</b><br>Buka situs di Safari, ketuk Bagikan lalu <b>Tambah ke Layar Utama</b>.</p><p>Hanya data publik tersedia saat offline.</p>`)
 };
 if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&isSecureContext){
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready)
   .then(()=>{state.offline='Siap offline';paintSync()}).catch(()=>{state.offline='Offline belum siap';paintSync()})
 }
 // Hapus basis lokal versi lama tanpa membukanya atau memuat data komoditas.
 try{indexedDB.deleteDatabase('inflasi-maluku'+new URL('.',location.href).pathname)}catch{}
}
async function boot(){
 installSetup();
 if(!GAS_WEB)try{
  const old=await withTimeout(aggregateStore(),3500);
  if(old?.data){const filtered=forPublic(old.data);checkTables(filtered,false);publicData=filtered;lastPublic=state.series=old.time}
 }catch{}
 mount(publicData,false);paintSync();
 let freshLogin=false;
 try{freshLogin=await authInit()}catch(e){toast(e.message)}
 showAccount();
 if(freshLogin&&!elevated())accountDialog();
 if(navigator.onLine)syncAll();
 window.addEventListener('offline',()=>lockSession(false,'Offline. Hanya data publik tersedia.'));
 const resume=async()=>{
  if(document.hidden||!navigator.onLine)return;
  if(role.token)await checkRole();
  if(!document.hidden&&Date.now()-state.time>60000)syncAll()
 };
 window.addEventListener('online',()=>{role.status='';showAccount();resume()});
 window.addEventListener('pageshow',e=>{if(e.persisted)resume()});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(role.private||role.person?.status==='admin')document.body.classList.add('checkLock')}
  else resume()
 });
 setInterval(()=>{
  if(document.hidden||!navigator.onLine)return;
  if(role.token&&Date.now()-role.checked>55000)checkRole();
  if(!state.busy&&Date.now()-state.time>=300000)syncAll()
 },10000);
 try{const channel=new BroadcastChannel(appKey+'logout');channel.onmessage=()=>lockSession(true,'Anda telah keluar.')}catch{}
}
