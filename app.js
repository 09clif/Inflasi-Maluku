const COLORS=['#078df0','#103d93','#00a894','#e78a16','#7956cf','#d63e73'];
const LV=['Umum','Kelompok','Subkelompok','Komoditas'];
const MN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const S={sheets:[],cur:null,d:null,end:0,city:null,cities:[],view:'ihk',cmp:'',pick:null,am:'mtm',ac:{},amode:'one',at:['mtm'],pm:null,py:[],hl:null,graph:'line',range:12,level:'all',q:'',as:{sheets:null,fname:'',res:null},kc:'all',kl:'all',KM:null,K:null,fen:null,fm:'wil',fp:null,fc:null,fpc:null,fy:null,fmn:null,fhl:null,sk:[],il:'1',cm:'ihk',cs:{k:'c',dir:1},it:'mtm',I:null,A:null,tabs:[],sort:{k:'o',dir:1},chart:null,pctMode:false};
const $=s=>document.querySelector(s);
const TT={mtm:'MtM',ytd:'YtD',yoy:'YoY'},MEAS={ihk:'IHK',mtm:'MtM',ytd:'YtD',yoy:'YoY'},IL=[['0','Umum'],['1','Kelompok'],['2','Subkelompok'],['3','Komoditas']];
const inm=k=>S.sheets.find(n=>n.trim().toLowerCase()===k)||S.sheets.find(n=>n.toLowerCase().includes(k)&&!/andil/i.test(n));
const jk=r=>r.k||r.n.toLowerCase();
const getS=(n,ok,bad)=>{const c=S.ac[n];if(c&&!c.error)return ok(c);backend.run.withSuccessHandler(a=>{if(a.error)return bad(a.error);S.ac[n]=a;ok(a)}).withFailureHandler(e=>bad(e.message||e)).getData(n)};
const SPIN='<div class="msg"><div class="spin"></div>Memuat…</div>';
const lbl=m=>{const[y,mo]=m.split('-');return MN[+mo-1]+' '+y};
const fmt=x=>x==null?'–':(S.pctMode||Math.abs(x)<1e4)?x.toLocaleString('id-ID',{maximumFractionDigits:2}):Intl.NumberFormat('id-ID',{notation:'compact',maximumFractionDigits:2}).format(x);
const cn=r=>r.cn||'Semua',ck=r=>r.k+'|'+r.n,um=(c=S.city)=>Math.max(0,S.d.rows.findIndex(r=>r.f==0&&cn(r)===c));
const chg=(a,b)=>a==null||b==null?null:S.pctMode?a-b:(b?(a/b-1)*100:null);
const chipH=c=>c==null?'<span class="chip">–</span>':`<span class="chip ${c>0?'up':c<0?'down':''}">${c>0?'▲':c<0?'▼':''} ${Math.abs(c).toLocaleString('id-ID',{maximumFractionDigits:2})}${S.pctMode?' poin':'%'}</span>`;

function init(){
  backend.run.withSuccessHandler(n=>{S.sheets=n;
    const w=['ihk','bobot'],t=n.filter(x=>w.includes(x.trim().toLowerCase())).sort((a,b)=>w.indexOf(a.trim().toLowerCase())-w.indexOf(b.trim().toLowerCase()));
    S.cur=inm('ihk')||n[0];load()}).withFailureHandler(err).getSheetNames();
}
function err(e){$('#app').innerHTML=`<div class="card msg">Data belum bisa dimuat. ${h(e.message||e)} ${liveApps?'Periksa akses spreadsheet.':'Periksa folder data.'}<button class="btn" onclick="location.reload()">Muat ulang</button></div>`}
function load(){
  $('#app').innerHTML='<div class="card msg"><div class="spin"></div>Memuat sheet '+h(S.cur)+'…</div>';
  backend.run.withSuccessHandler(d=>{
    if(d.error){$('#app').innerHTML=`<div class="card msg">${h(d.error)}</div>`;return}
    if(d.plain){plain(d);return}
    if(!d.rows?.length||!d.months?.length)return err('Seri IHK belum tersedia.');S.d=d;S.ac[d.sheet]=d;S.pctMode=/mtm|ytd|yoy|andil/i.test(d.sheet);S.cities=[...new Set(d.rows.map(cn))];S.city=S.cities.includes(S.city)?S.city:S.cities[0];S.sk=[];S.cmp=d.rows.some(r=>ck(r)===S.cmp)?S.cmp:ck(d.rows[um()]);S.pick=(S.pick||S.cities).filter(c=>S.cities.includes(c));if(!S.pick.length)S.pick=[...S.cities];
    S.end=d.months.reduce((a,_,i)=>d.rows[um()].v[i]!=null?i:a,0);
    build();startSync();
  }).withFailureHandler(err).getData(S.cur);
}

const ICONS={
 bars:'<path d="M4 19V11M10 19V4m6 15V8m5 11H2"/>',
 ihk:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
 detail:'<path d="m2 17 7-7 4 4 9-9m-6 0h6v6"/>',
 komp:'<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 cmp:'<path d="M3 21h18M5 21V9h6v12m0-16 8-2v18M8 12h.1M8 16h.1M15 8h.1m-.1 4h.1m-.1 4h.1"/>',
 andil:'<path d="M10 3a9 9 0 1 0 11 11H10Zm4-1v8h8a9 9 0 0 0-8-8Z"/>',
 fen:'<path d="M4 5a2 2 0 0 1 2-2h12v16a2 2 0 0 0 4 0V8h-4M4 5v14a2 2 0 0 0 2 2h14M8 8h6m-6 4h6m-6 4h4"/>',
 asem:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 7h8M8 12h.1m4 0h.1m4 0h.1M8 16h.1m4 0h.1m4 0h.1"/>',
 pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18m-13 5h.1m4 0h.1m4 0h.1"/>',
 line:'<path d="M3 3v17h18M6 14l4-5 4 3 6-7"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
 grid:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M10 9v11"/>',
 search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
 sort:'<path d="M8 20V4L4 8m12-4v16l4-4"/>',
 up:'<path d="M12 20V4m-6 6 6-6 6 6"/>',
 down:'<path d="M12 4v16m-6-6 6 6 6-6"/>',
 info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-4m0-4h.01"/>',
 phone:'<rect x="5" y="2" width="14" height="20" rx="2.5"/><path d="M10 18h4M12 6v8m-3-3 3 3 3-3"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 data:'<ellipse cx="12" cy="5" rx="8.5" ry="3"/><path d="M3.5 5v14c0 4 17 4 17 0V5M3.5 12c0 4 17 4 17 0"/>',
 refresh:'<path d="M20.5 10A8.5 8.5 0 1 0 20 16M21 4v6h-6"/>',
 pic:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.6"/><path d="m4 18 5-5 3 3 5-6 4 5"/>',
 check:'<path d="m4 12 5 5L20 6"/>'
};
const icon=key=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[key]}</svg>`;
const names={ihk:'IHK',detail:'Inflasi',komp:'Inflasi Komponen',cmp:'Bandingkan Kota',andil:'Andil Komoditas',fen:'Fenomena',asem:'Hitung Asem'};
const titles={...names,ihk:'Indeks Harga Konsumen',detail:'Inflasi',cmp:'Perbandingan Wilayah',asem:'Hitung Angka Sementara'};
const nice=s=>String(s).toLowerCase().replace(/^prov /,'provinsi ').replace(/^kab /,'kab. ').replace(/\b[a-z]/g,t=>t.toUpperCase()).replace(/\b(Dan|Atau|Di|Yang|Untuk|Dari|Pada|Dengan)\b/g,s=>s.toLowerCase()).replace(/\b(Sd|Smp|Sma|Tk|Lpg|Bbm|Ac|Dvd|Hp|Pdam|Tv|Rs|Kpr|Pns|Ka)\b/g,s=>s.toUpperCase());
const longMonth=m=>BLN[+m.slice(5)-1]+' '+m.slice(0,4);
const shortMonth=m=>MN[+m.slice(5)-1]+' '+m.slice(0,4);
const graphModes=`<div class="type" role="group" aria-label="Jenis grafik">${['line','bars'].map((t,i)=>`<button title="Grafik ${i?'batang':'garis'}" aria-label="Grafik ${i?'batang':'garis'}" data-graph="${t}" aria-pressed="${!i}">${icon(t)}</button>`).join('')}</div>`;
function exportControl(compare=false){
 const ch=compare?'S.chart2':'S.chart',name=compare?'perbandingan-wilayah':'tren',title=compare?'ctitle':'ttl';
 return `<div class="export"><button class="square" title="Unduh grafik" aria-label="Unduh grafik" aria-expanded="false" onclick="toggleExport(this)">${icon('download')}</button>
 <div class="exportmenu" hidden><button onclick="dlChart(${ch},'${name}')">${icon('pic')} Gambar PNG</button>
 <button onclick="dlChartXlsx(${ch},'${name}','#${title}')">${icon('grid')} Data Excel</button></div></div>`
}
function toggleExport(el){
 const opened=el.getAttribute('aria-expanded')==='true';closeMenus();
 el.nextElementSibling.hidden=opened;el.setAttribute('aria-expanded',!opened)
}
function closeMenus(){document.querySelectorAll('.export .square').forEach(b=>{b.nextElementSibling.hidden=true;b.setAttribute('aria-expanded',false)})}
document.addEventListener('click',e=>{if(!e.target.closest('.export .square'))closeMenus()});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')closeMenus();
 if(['Enter',' '].includes(e.key)&&e.target.matches('th[data-k],tr.row')){
  e.preventDefault();const row=e.target,scope=row.closest('.tbl'),key=row.dataset.k,tag=row.tagName;
  row.click();Array.from(scope.querySelectorAll(tag+'[data-k]')).find(t=>t.dataset.k===key)?.focus({preventScroll:true})
 }
});
function build(){
 $('#app').innerHTML=`
 <div class="pagehead">
  <div class="hr"><h2 id="pageTitle">Indeks Harga Konsumen</h2><span class="base" id="base">2022 = 100</span></div>
  <div class="hr filters">
   <label class="combo" id="area">${icon('pin')}<select id="city" aria-label="Wilayah">${S.cities.map(c=>`<option value="${h(c)}">${h(nice(c))}</option>`).join('')}</select></label>
   <label class="combo" id="month">${icon('calendar')}<select id="per" aria-label="Periode">${S.d.months.map((m,i)=>`<option value="${i}" ${S.d.rows[um()].v[i]==null?'disabled':''}>${longMonth(m)}</option>`).reverse().join('')}</select></label>
   <button class="square" id="dataBtn" aria-label="Kelola data" title="Kelola data" onclick="manageData()">${icon('refresh')}</button>
  </div>
 </div>
 <div class="kpis" id="kpis" aria-label="Indikator wilayah terpilih"></div>
 <div class="grid" id="primary">
  <section class="card" id="trend">
   <div class="head"><h3>${icon('line')}<span id="trendTitle">Tren IHK</span></h3><div class="hr">${graphModes}${exportControl()}</div></div>
   <div class="tools"><div class="seg" id="rg" role="group" aria-label="Rentang grafik">${[12,24,36,0].map(r=>`<button data-r="${r}" aria-pressed="${r===S.range}">${r?r+' bln':'Semua'}</button>`).join('')}</div><div id="csub"></div></div>
   <div class="chartbox"><canvas id="ch" role="img" aria-label="Grafik tren"></canvas></div>
   <div class="legend" id="legend"></div>
  </section>
  <section class="card" id="detail">
   <div class="head"><h3>${icon('grid')}<span id="ttl"></span></h3><button class="btn" onclick="dlXlsx('detail')">${icon('download')} Excel</button></div>
   <div class="tools">
    <div class="seg" id="it" role="group" aria-label="Jenis inflasi">${Object.keys(TT).map(k=>`<button data-t="${k}" aria-pressed="${S.it===k}">${TT[k]}</button>`).join('')}</div>
    <select id="kc" aria-label="Komponen" hidden><option value="all">Semua komponen</option>${KOMP.map(k=>`<option>${k}</option>`).join('')}</select>
    <label class="grow combo">${icon('search')}<input id="q" type="search" placeholder="Cari kelompok…" aria-label="Cari nama atau kode"></label>
    <select id="il" aria-label="Tingkat IHK">${IL.map(([i,n])=>`<option value="${i}">${n}</option>`).join('')}</select>
    <select id="lv" aria-label="Level"></select>
   </div>
   <div class="tbl" id="tb"></div>
   <div class="note">${icon('info')}<span id="tsub"></span></div>
  </section>
 </div>
 <div id="cmpv"></div><div id="anv"></div><div id="fenv"></div><div id="asemv"></div>`;
 $('#per').value=S.end;$('#city').value=S.city;$('#il').value=S.il;
 function compactFilters(){
  const compact=innerWidth<530;
  Array.from($('#city').options).forEach(o=>o.textContent=compact?nice(o.value).replace(/^Kab\. /,''):nice(o.value));
  Array.from($('#per').options).forEach(o=>o.textContent=(innerWidth<366?lbl:longMonth)(S.d.months[o.value]))
 }
 S.resizeFilters=compactFilters;compactFilters();window.addEventListener('resize',compactFilters);

 $('#il').onchange=e=>{S.il=e.target.value;$('#q').value=S.q='';updatePlaceholder();tableIhk();$('#tb').scrollTop=0};
 $('#kc').onchange=e=>{S.kc=e.target.value;S.sk=[];$('#tb').scrollTop=0;kompShow()};
 $('#q').oninput=e=>{S.q=e.target.value.trim().toLowerCase();table();$('#tb').scrollTop=0};
 $('#lv').onchange=e=>{if(S.view==='komp')S.kl=e.target.value;else S.level=e.target.value;table();$('#tb').scrollTop=0};
 $('#per').onchange=e=>{S.end=+e.target.value;kpis();show()};
 $('#city').onchange=e=>{S.city=e.target.value;S.sk=[];
  const general=S.d.rows[um()];
  [...$('#per').options].forEach(o=>o.disabled=general.v[+o.value]==null);
  if(general.v[S.end]==null){S.end=general.v.findLastIndex(v=>v!=null);if(S.end<0)S.end=0;$('#per').value=S.end}
  if(!S.d.rows.some(r=>cn(r)===S.city&&ck(r)===S.cmp))S.cmp=ck(general);
  kpis();show()};
 document.querySelectorAll('#it button').forEach(b=>b.onclick=()=>{S.it=b.dataset.t;press('#it',b);show()});
 document.querySelectorAll('#rg button').forEach(b=>b.onclick=()=>{S.range=+b.dataset.r;press('#rg',b);show()});
 document.querySelectorAll('[data-graph]').forEach(b=>b.onclick=()=>{S.graph=b.dataset.graph;press('.type',b);chart()});
 document.querySelectorAll('#vw button').forEach(b=>b.onclick=()=>{
  if(S.view!==b.dataset.v){
   $('#legend').innerHTML='';$('#csub').textContent='';$('#tsub').textContent='';
   if(S.chart){S.chart.destroy();S.chart=null} S.view=b.dataset.v;S.sk=[];S.q=$('#q').value='';S.sort={k:'o',dir:1};$('#tb').scrollTop=0}
  press('#vw',b);b.scrollIntoView({block:'nearest',inline:'center'});show()
 });
 kpis();show()
}
function press(parent,b){if(parent==='#vw')$('#vw').dataset.view=b.dataset.v;document.querySelectorAll(parent+' button').forEach(x=>x.setAttribute('aria-pressed',x===b))}
function updatePlaceholder(){$('#q').placeholder='Cari '+(S.view==='ihk'?LV[+S.il].toLowerCase():S.view==='komp'?'komponen':'komoditas')+'…'}
function ctl(){
 const normal=['ihk','detail','komp'].includes(S.view),aux=['fen','asem'].includes(S.view),compare=S.view==='cmp',an=S.view==='andil',kp=S.view==='komp';
 $('#trend').hidden=false;$('#primary').style.gridTemplateColumns='';
 $('#detail .tools').hidden=false;$('#detail .btn').hidden=false;$('#detail .btn').disabled=false;$('#detail .note').hidden=false;
 $('#primary').classList.toggle('components',kp);$('#pageTitle').textContent=titles[S.view];$('#base').hidden=S.view!=='ihk';
 $('#area').hidden=aux||compare;$('#month').hidden=aux||(an&&S.amode==='cmp');
 $('#kpis').hidden=aux||compare||(an&&S.amode==='cmp');
 $('#primary').hidden=!normal;$('#cmpv').hidden=!compare;$('#anv').hidden=!an;$('#fenv').hidden=S.view!=='fen';$('#asemv').hidden=S.view!=='asem';
 const lv=$('#lv'),want=kp?'k':'n';
 if(lv.dataset.m!==want){lv.innerHTML=kp?'<option value="all">Semua level</option><option value="komp">Komponen</option><option value="kom">Komoditas</option>':'<option value="all">Semua level</option>'+LV.map((l,i)=>`<option value="${i}">${l}</option>`).join('');lv.dataset.m=want}
 lv.value=kp?S.kl:S.level;lv.hidden=S.view==='ihk';$('#il').hidden=S.view!=='ihk';$('#it').hidden=S.view==='ihk';$('#kc').hidden=!kp;
 updatePlaceholder()
}
function show(){
 ctl();
 if(['ihk','detail','komp'].includes(S.view)){
  const ih=S.view==='ihk',kp=S.view==='komp';
  $('#ttl').textContent=ih?'Rincian IHK':kp?'Rincian Komponen':'Rincian Inflasi';
  $('#trendTitle').textContent=ih?'Tren IHK':'Tren Inflasi '+TT[S.it];
  if(kp)kompShow();
  else if(ih){const nb=inm('bobot'),go=B=>{if(S.view!=='ihk'||!$('#tb'))return;S.B=B;chart();tableIhk()};if(!nb)go(null);else getS(nb,go,()=>go(null))}
  else detail()
 }else if(S.view==='cmp')cmpRender();else if(S.view==='fen')fenRender();else if(S.view==='asem')asemRender();else andilRender()
}
function kpis(){
 const u=S.d.rows[um()],p=S.end;
 const val=(key,i)=>{
  if(i<0)return null;
  if(key==='ihk')return u.v[i];
  const data=S.ac[inm(key)];
  if(data?.months){
   const r=data.rows.find(r=>cn(r)===S.city&&r.f==0),mi=data.months.indexOf(S.d.months[i]);
   if(r?.v[mi]!=null)return r.v[mi]
  }
  const j=key==='mtm'?i-1:key==='ytd'?S.d.months.indexOf((+S.d.months[i].slice(0,4)-1)+'-12'):i-12;
  return chg(u.v[i],u.v[j])
 };
 const defs=[['ihk','IHK Umum','bars','#5bdbff'],['mtm','Inflasi Bulanan','detail','#008bef'],['ytd','Inflasi Kalender','calendar','#0870db'],['yoy','Inflasi Tahunan','andil','#00a5cf']];
 $('#kpis').innerHTML=defs.map(([key,t,ic,col],i)=>{
  const x=val(key,p),prev=val(key,p-1),diff=x==null||prev==null?null:Math.round((x-prev)*100)/100;
  const series=Array.from({length:Math.min(p+1,12)},(_,k)=>val(key,Math.max(0,p-11)+k));
  const month=p?MN[Number(S.d.months[p-1].slice(5))-1]:'';
  const hint=diff==null?'Tanpa pembanding':`Perubahan ${fx(diff)} ${i?'poin persentase':'poin indeks'} dari ${lbl(S.d.months[p-1])}`;
  return `<article class="card kpi ${i?'':'main'}" style="--accent:${col}"><div class="lbl" title="${['Indeks Harga Konsumen (2022 = 100)','Perubahan dari bulan sebelumnya (MtM)','Inflasi tahun kalender sejak Desember tahun lalu (YtD)','Perubahan dari bulan yang sama tahun lalu (YoY)'][i]}"><span class="labelIcon">${icon(ic)}</span><span>${t} ${i?`<small>(${TT[key]})</small>`:''}</span></div>
   <div class="num">${fx(x)}${i&&x!=null?'<small>%</small>':''}</div>
   <div class="delta" aria-label="${hint}" title="${hint}">${diff==null?'Tanpa pembanding':`<span class="chip ${diff>0?'up':diff<0?'down':''}">${diff?icon(diff>0?'up':'down'):''}${fx(Math.abs(diff))}</span> vs ${month}`}</div>
   ${miniChart(series,col,key)}</article>`
 }).join('');
 S.req=S.req||{};
 ['mtm','ytd','yoy'].forEach(t=>{const n=inm(t);if(n&&!S.ac[n]&&!S.req[n]){S.req[n]=1;getS(n,()=>kpis(),()=>{delete S.req[n]})}})
}
function miniChart(series,c,key){
 const values=series.filter(x=>x!=null);
 if(values.length<2)return '';
 const min=Math.min(...values),range=Math.max(...values)-min||1;
 let line='',area='',last=null,first=0;
 series.forEach((v,i)=>{
  if(v==null){if(last)area+=`L${last.x},58H${first}Z`;last=null;return}
  const x=Math.round(i*110/(series.length-1)),y=46-Math.round(39*(v-min)/range);
  if(!last)first=x;
  const step=last?`C${(last.x+x)/2} ${last.y} ${(last.x+x)/2} ${y} ${x} ${y}`:`M${x} ${y}`;
  line+=step;area+=step;last={x,y}
 });
 if(last)area+=`L${last.x},58H${first}Z`;
 return `<svg class="mini" viewBox="0 0 110 58" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="mini${key}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${c}" stop-opacity=".26"/><stop offset="1" stop-color="${c}" stop-opacity=".005"/></linearGradient></defs><path d="${area}" fill="url(#mini${key})"/><path d="${line}" fill="none" stroke="${c}" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>`
}
function chart(){
 const ih=S.view==='ihk',I=ih?S.d:S.I;if(!I)return;
 const m=I.months,p=S.d.months[S.end],ei=m.indexOf(p);
 if(S.chart){S.chart.destroy();S.chart=null}
 $('#legend').innerHTML='';
 if(ei<0){$('#csub').textContent='Periode tidak tersedia';return}
 const from=S.range?Math.max(0,ei-S.range+1):0,labels=m.slice(from,ei+1).map(lbl);
 const byK=new Map();I.rows.filter(r=>cn(r)===S.city).forEach(r=>byK.set(jk(r),r));
 S.sk=S.sk.filter(k=>byK.has(k));
 if(!S.sk.length&&S.view==='komp')S.sk=I.rows.filter(r=>r.f===1).map(jk);
 if(!S.sk.length){const u=I.rows.find(r=>cn(r)===S.city&&r.f==0)||I.rows.find(r=>cn(r)===S.city);if(u)S.sk=[jk(u)]}
 $('#csub').innerHTML=icon('calendar')+lbl(m[from])+' – '+lbl(m[ei]);
 const bars=S.graph==='bars',single=S.sk.length===1,canvas=$('#ch');
 const ds=S.sk.map((k,i)=>{
  const r=byK.get(k),c=COLORS[i];
  return {label:(ih?'IHK ':'')+(r.f===0?'Umum':nice(r.n)),data:r.v.slice(from,ei+1),borderColor:c,backgroundColor:bars?c:ctx=>{
   const {ctx:brush,chartArea:a}=ctx.chart;if(!a||!single)return c+'18';
   const grad=brush.createLinearGradient(0,a.top,0,a.bottom);
   grad.addColorStop(0,'rgba(24,164,255,.33)');grad.addColorStop(1,'rgba(95,201,255,.025)');return grad
  },borderRadius:bars?5:0,borderWidth:bars?0:2.9,cubicInterpolationMode:'monotone',pointRadius:labels.length<=14?3.8:labels.length>30?0:2.7,pointHoverRadius:5,pointBorderWidth:2,pointBackgroundColor:'#fff',pointBorderColor:c,fill:single&&!bars?'start':false,spanGaps:false}
 });
 const suf=ih?'':'%';
 canvas.setAttribute('aria-label',`${ds.map(d=>d.label).join(', ')}, ${nice(S.city)}, ${labels[0]} sampai ${labels.at(-1)}`);
 S.chart=new Chart(canvas,{type:bars?'bar':'line',data:{labels,datasets:ds},options:{
  responsive:true,maintainAspectRatio:false,animation:false,locale:'id-ID',interaction:{mode:'index',intersect:false},layout:{padding:{right:6,top:8}},
  plugins:{legend:{display:false},tooltip:{backgroundColor:'#082958',padding:12,cornerRadius:9,boxPadding:4,callbacks:{label:q=>' '+q.dataset.label+'   '+fx(q.parsed.y)+suf}}},
  scales:{x:{grid:{display:false},border:{display:false},ticks:{maxRotation:0,padding:9,autoSkip:false,callback(i){const total=labels.length;const slots=Math.max(4,Math.floor((this.chart.width-24)/(total<=12?34:67)));const step=Math.ceil(total/slots);if((total-1-i)%step)return '';return total<=12?labels[i].split(' ')[0]:labels[i].replace(' 20',' ’')}}},
  y:{beginAtZero:bars,grace:'7%',ticks:{maxTicksLimit:6,padding:9,callback:v=>fmt(v)+suf},border:{display:false,dash:[4,4]},grid:{drawTicks:false,color:q=>q.tick.value===0?'#b4cbe0':'#dce6f2'}}}
 }});
 $('#legend').innerHTML=ds.map((d,i)=>`<button data-index="${i}" aria-pressed="true" title="Tampilkan atau sembunyikan seri"><span style="color:${COLORS[i]}" class="key"></span>${h(d.label)}</button>`).join('');
 document.querySelectorAll('#legend button').forEach(b=>b.onclick=()=>{const i=+b.dataset.index,on=!S.chart.isDatasetVisible(i);S.chart.setDatasetVisibility(i,on);b.setAttribute('aria-pressed',on);S.chart.update()})
}
function rowTitle(x){return h(nice(x.r.n))}
function tableHead(k,t,c=''){
 const active=S.sort.k===k,dir=S.sort.dir>0;
 return `<th tabindex="0" class="${c}" data-k="${k}" aria-sort="${active?dir?'ascending':'descending':'none'}">${t}${icon(active?dir?'up':'down':'sort')}</th>`
}


const okS=n=>n&&S.ac[n]&&!S.ac[n].error;
function cmpRender(){
  const c=$('#cmpv');
  if(S.cities.length<2){c.innerHTML='<div class="card msg">Sheet ini hanya berisi satu wilayah ('+h(S.cities[0])+'), jadi belum ada kota untuk dibandingkan. Tambahkan baris kota lain dengan format kolom yang sama.</div>';return}
  S.bad=S.bad||{};
  const need=['mtm','ytd','yoy'].map(inm).filter(n=>n&&!okS(n)&&!S.bad[n]),tok=S.ctok=(S.ctok||0)+1;
  const go=()=>{if(tok===S.ctok&&S.view==='cmp')cmpDraw()};
  if(!need.length)return go();
  c.innerHTML='<div class="card">'+SPIN+'</div>';
  let pend=need.length;const fin=()=>{if(--pend===0)go()};
  need.forEach(n=>getS(n,fin,()=>{S.bad[n]=1;fin()}));
}
function cmpVal(r,t,i){
  const m=S.d.months,v=r.v;
  if(t==='ihk')return v[i];
  const n=inm(t),d=okS(n)?S.ac[n]:null;
  if(d){
    const mi=d.months.indexOf(m[i]);if(mi<0)return null;
    const x=d.rows.find(q=>cn(q)===cn(r)&&(r.k?nk(q.k)===nk(r.k):q.n.toLowerCase()===r.n.toLowerCase()));
    return x?x.v[mi]:null;
  }
  if(t==='mtm')return chg(v[i],v[i-1]);
  if(t==='ytd'){const dec=m.indexOf((+m[i].slice(0,4)-1)+'-12');return dec<0?null:chg(v[i],v[dec])}
  return chg(v[i],v[i-12]);
}
function cmpDraw(){
  const c=$('#cmpv'),esc=s=>h(s).replace(/"/g,'&quot;'),base=S.d.rows.filter(r=>cn(r)===S.city),m=S.d.months;
  c.innerHTML=`<div class="card" style="margin-bottom:12px"><div class="bar" style="margin:0"><label for="ck" class="sub" style="margin:0">Komoditas</label><select id="ck" style="max-width:100%">${base.map(r=>`<option value="${esc(ck(r))}">${h(nice(r.n))}</option>`).join('')}</select><span class="sub" style="margin:0 0 0 8px">Indikator</span><div class="seg" id="cm" role="group" aria-label="Yang dibandingkan">${Object.keys(MEAS).map(k=>`<button data-m="${k}" aria-pressed="${S.cm===k}">${MEAS[k]}</button>`).join('')}</div></div><div class="pick" id="pk" role="group" aria-label="Pilih kota">${S.cities.map((c,i)=>`<button class="ch" data-c="${esc(c)}" aria-pressed="${S.pick.includes(c)}"><span class="dot" style="background:${COLORS[i%6]}"></span>${h(nice(c))}</button>`).join('')}<button class="ch" id="pkall">Pilih semua</button></div></div>
  <div class="grid"><div class="card"><div class="head"><div><h2 id="ctitle"></h2><p class="sub" id="csub2"></p></div><div class="hr">${exportControl(true)}</div></div><div class="chartbox"><canvas id="ch2"></canvas></div></div><div class="card"><div class="head"><div><h2 id="rtitle"></h2><p class="sub" id="rsub"></p></div><button class="btn" onclick="dlXlsx('cmp')">Unduh Excel</button></div><div class="tbl" id="rk"></div></div></div>`;
  $('#pk').insertAdjacentHTML('afterend',`<div class="seg" id="cmpRange" style="margin-top:12px" role="group" aria-label="Rentang grafik">${[12,24,36,0].map(r=>`<button data-r="${r}" aria-pressed="${r===S.range}">${r?r+' bln':'Semua'}</button>`).join('')}</div>`);
  document.querySelectorAll('#cmpRange button').forEach(b=>b.onclick=()=>{S.range=+b.dataset.r;press('#rg',$('#rg [data-r="'+S.range+'"]'));cmpDraw()});
  $('#ck').value=S.cmp;$('#ck').onchange=e=>{S.cmp=e.target.value;cmpDraw()};
  document.querySelectorAll('#cm button').forEach(b=>b.onclick=()=>{S.cm=b.dataset.m;cmpDraw()});
  document.querySelectorAll('#pk .ch[data-c]').forEach(b=>b.onclick=()=>{const c=b.dataset.c,i=S.pick.indexOf(c);if(i>=0){if(S.pick.length>1)S.pick.splice(i,1)}else S.pick.push(c);cmpDraw()});
  $('#pkall').onclick=()=>{S.pick=[...S.cities];cmpDraw()};
  const from=S.range?Math.max(0,S.end-S.range+1):0,labels=m.slice(from,S.end+1);
  const items=S.d.rows.filter(r=>ck(r)===S.cmp&&S.pick.includes(cn(r))).map(r=>({r,c:COLORS[S.cities.indexOf(cn(r))%6],ihk:cmpVal(r,'ihk',S.end),mtm:cmpVal(r,'mtm',S.end),ytd:cmpVal(r,'ytd',S.end),yoy:cmpVal(r,'yoy',S.end),ser:labels.map((_,j)=>cmpVal(r,S.cm,from+j))}));
  const ttl=items[0]?items[0].r.n:'Data tidak tersedia untuk pilihan ini',kd=items[0]?items[0].r.k:'',names=items.map(x=>cn(x.r));
  $('#ctitle').textContent=MEAS[S.cm]+' '+(names.length<=3?names.join(', '):names.length+' wilayah');
  $('#csub2').textContent=ttl+' · '+lbl(labels[0])+' – '+lbl(labels[labels.length-1]);
  $('#rtitle').textContent=ttl;$('#rsub').textContent=(kd?'Kode '+kd+' · ':'')+lbl(m[S.end])+' · IHK 2022=100, inflasi dalam persen';
  const k=S.cs.k,val=x=>k==='c'?x.r.c:k==='w'?cn(x.r):x[k];
  items.sort((a,b)=>{const x=val(a),y=val(b);if(x==null)return 1;if(y==null)return-1;return(typeof x==='string'?x.localeCompare(y,'id',{numeric:true}):x>y?1:x<y?-1:0)*S.cs.dir});
  S.cmpShown=items;S.cmpLabels=labels;
  const th=(key,t,cl='')=>`<th tabindex="0" class="${cl}" data-k="${key}">${t}${k===key?(S.cs.dir>0?' ↑':' ↓'):''}</th>`;
  $('#rk').innerHTML=`<table><thead><tr>${th('c','Kode Wilayah')}${th('w','Wilayah')}${th('ihk','IHK','n')}${th('mtm','MtM','n')}${th('ytd','YtD','n')}${th('yoy','YoY','n')}</tr></thead><tbody>${items.map(x=>`<tr><td>${h(x.r.c)}</td><td class="nm"><span class="dot" style="background:${x.c}"></span>${h(cn(x.r))}</td><td class="n">${x.ihk==null?'–':x.ihk.toLocaleString('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2})}</td><td class="n">${chipH(x.mtm)}</td><td class="n">${chipH(x.ytd)}</td><td class="n">${chipH(x.yoy)}</td></tr>`).join('')}</tbody></table>`;
  document.querySelectorAll('#rk th[data-k]').forEach(t=>t.onclick=()=>{const q=t.dataset.k;S.cs=S.cs.k===q?{k:q,dir:-S.cs.dir}:{k:q,dir:(q==='c'||q==='w')?1:-1};cmpDraw()});
  if(S.chart2)S.chart2.destroy();
  const tc='#506b86',suf=S.cm==='ihk'?'':'%',f=v=>v==null?'–':v.toLocaleString('id-ID',{maximumFractionDigits:2});
  S.chart2=new Chart($('#ch2'),{type:'line',data:{labels:labels.map(lbl),datasets:items.map(x=>({label:nice(cn(x.r)),data:x.ser,borderColor:x.c,backgroundColor:x.c+'22',borderWidth:2.2,cubicInterpolationMode:'monotone',pointRadius:labels.length>30?0:3,spanGaps:false}))},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{legend:{position:'bottom',labels:{color:tc,boxWidth:10,usePointStyle:true}},tooltip:{callbacks:{label:q=>' '+q.dataset.label+': '+f(q.parsed.y)+suf}}},scales:{x:{ticks:{color:tc,maxTicksLimit:7,maxRotation:0},grid:{display:false}},y:{ticks:{color:tc,callback:v=>f(v)},grid:{color:'#e0eaf5'}}}}});
}
function detail(){
  const tok=S.dtok=(S.dtok||0)+1,ni=inm(S.it),na=anm(S.it),box=$('#tb'),ok=n=>S.ac[n]&&!S.ac[n].error;
  if(!ni){S.I=null;if(S.chart){S.chart.destroy();S.chart=null}box.innerHTML='<div class="msg">Sheet inflasi '+TT[S.it]+' tidak ditemukan. Nama sheet harus "'+TT[S.it]+'".</div>';return}
  if(!ok(ni)||(na&&!ok(na)))box.innerHTML=SPIN;
  const live=()=>tok===S.dtok&&S.view==='detail'&&$('#tb');
  getS(ni,I=>{
    const opt=(n,cb)=>n?getS(n,cb,()=>cb(null)):cb(null);
    opt(na,A=>{if(!live())return;S.I=I;S.A=A;chart();table()});
  },e=>{if(live()){S.I=null;box.innerHTML='<div class="msg">'+h(e)+'</div>'}});
}
const nk=x=>String(x).trim().replace(/^0+(?=\d)/,'');
function bobotMap(){
  const m={k:new Map(),n:new Map()},B=S.B;if(!B)return m;
  const num=x=>typeof x==='number'&&isFinite(x)?x:null;
  if(B.plain){
    const H=B.headers.map(x=>x.toLowerCase()),ix=re=>H.findIndex(x=>re.test(x));
    let kc=ix(/kode/),nc=ix(/nama|komoditas|kelompok/),wc=ix(/bobot|weight/);
    if(wc<0)wc=H.length-1;if(kc<0)kc=0;if(nc<0||nc===kc)nc=kc===0?1:0;
    B.rows.forEach(r=>{const w=num(r[wc]);if(w==null)return;if(String(r[kc]).trim())m.k.set(nk(r[kc]),w);m.n.set(String(r[nc]).toLowerCase(),w)});
  }else{
    const p=S.d.months[S.end];let mi=B.months.indexOf(p);
    B.rows.filter(r=>cn(r)===S.city).forEach(r=>{let w=mi>=0?r.v[mi]:null;
      if(w==null)return;if(r.k)m.k.set(nk(r.k),w);m.n.set(r.n.toLowerCase(),w)});
  }
  return m;
}
function infRows(){
  const I=S.I,A=S.A,p=S.d.months[S.end],mi=I.months.indexOf(p),ai=A?A.months.indexOf(p):-1;
  const ak=new Map(),an=new Map();
  if(A)A.rows.filter(r=>cn(r)===S.city).forEach(r=>{if(r.k)ak.set(r.k,r);an.set(r.n.toLowerCase(),r)});
  return I.rows.map((r,i)=>{const a=(r.k&&ak.get(r.k))||an.get(r.n.toLowerCase());return{r,o:i,key:jk(r),inf:mi<0?null:r.v[mi],an:a&&ai>=0?a.v[ai]:null}}).filter(x=>cn(x.r)===S.city);
}
function table(){
  if(S.view==='ihk')return tableIhk();
  if(S.view==='komp')return tableKomp();
  if(!S.I)return;
  const p=S.d.months[S.end],na=anm(S.it);
  let rows=infRows();
  if(S.level!=='all')rows=rows.filter(x=>x.r.f==+S.level);
  if(S.q)rows=rows.filter(x=>(x.r.n+' '+x.r.k).toLowerCase().includes(S.q));
  const key=S.sort.k,val=x=>key==='k'?x.r.k:key==='n'?x.r.n:key==='inf'?x.inf:key==='an'?x.an:x.o;
  rows.sort((a,b)=>{const x=val(a),y=val(b);if(x==null)return 1;if(y==null)return-1;return(typeof x==='string'?x.localeCompare(y,'id',{numeric:true}):x>y?1:x<y?-1:0)*S.sort.dir});
  S.shown=rows;
  $('#tsub').textContent=TT[S.it]+' · '+lbl(p)+' · dalam persen'+(na?'':' · sheet Andil '+TT[S.it]+' tidak ditemukan')+'. Pilih hingga 6 baris untuk membandingkan tren.';
  const th=tableHead;
  const vc=(x,d)=>x==null?'–':`<span style="color:${x>0?'var(--up)':x<0?'var(--down)':'inherit'}">${x.toLocaleString('id-ID',{minimumFractionDigits:2,maximumFractionDigits:d})}</span>`;
  $('#tb').innerHTML=rows.length?`<table><thead><tr>${th('k','Kode')}${th('n',S.view==='ihk'?IL[+S.il][1]:'Nama')}${th('inf','Inflasi','n')}${th('an','Andil','n')}</tr></thead><tbody>${rows.map(x=>{
    const pos=S.sk.indexOf(x.key),c=pos>=0?COLORS[pos]:'#8aa',f=+x.r.f||0;
    return`<tr tabindex="0" class="row ${pos>=0?'on':''}" data-k="${encodeURIComponent(x.key)}"><td>${h(x.r.k)}</td><td class="nm" >${pos>=0?`<span class="dot" style="background:${c}"></span>`:''}${rowTitle(x)}${S.view==='ihk'?'':`<span class="lv">${LV[f]||''}</span>`}</td><td class="n">${vc(x.inf,2)}</td><td class="n">${vc(x.an,4)}</td></tr>`}).join('')}</tbody></table>`:'<div class="msg">Tidak ada data yang cocok. Coba ubah kata kunci atau level.</div>';
  document.querySelectorAll('#tb th[data-k]').forEach(t=>t.onclick=()=>{const k=t.dataset.k;S.sort=S.sort.k===k?{k,dir:-S.sort.dir}:{k,dir:(k==='k'||k==='n')?1:-1};table()});
  document.querySelectorAll('#tb tr.row').forEach(t=>t.onclick=()=>{
    const k=decodeURIComponent(t.dataset.k),i=S.sk.indexOf(k);
    if(i>=0)S.sk.splice(i,1);else{S.sk.push(k);if(S.sk.length>6){S.sk.shift();toast('Maksimal 6 seri. Pilihan paling awal diganti.')}}
    chart();table();
  });
}
function tableIhk(){
  const p=S.d.months[S.end];
  let rows=S.d.rows.map((r,i)=>({r,o:i,key:jk(r),v:r.v[S.end]})).filter(x=>cn(x.r)===S.city);
  rows=rows.filter(x=>x.r.f==+S.il);
  const bw=bobotMap();rows.forEach(x=>{const b=bw.k.get(nk(x.r.k));x.bb=b!=null?b:(bw.n.get(x.r.n.toLowerCase())??null)});
  if(S.q)rows=rows.filter(x=>(x.r.n+' '+x.r.k).toLowerCase().includes(S.q));
  const key=S.sort.k,val=x=>key==='k'?x.r.k:key==='n'?x.r.n:key==='inf'?x.v:key==='bb'?x.bb:x.o;
  rows.sort((a,b)=>{const x=val(a),y=val(b);if(x==null)return 1;if(y==null)return-1;return(typeof x==='string'?x.localeCompare(y,'id',{numeric:true}):x>y?1:x<y?-1:0)*S.sort.dir});
  S.shown=rows;
  $('#tsub').textContent='Pilih hingga 6 baris untuk membandingkan tren di grafik.';
  const th=tableHead;
  $('#tb').innerHTML=rows.length?`<table><thead><tr>${th('k','Kode')}${th('n',S.view==='ihk'?IL[+S.il][1]:'Nama')}${th('inf','IHK','n')}${th('bb','Bobot (%)','n')}</tr></thead><tbody>${rows.map(x=>{
    const pos=S.sk.indexOf(x.key),c=pos>=0?COLORS[pos]:'#8aa',f=+x.r.f||0;
    return`<tr tabindex="0" class="row ${pos>=0?'on':''}" data-k="${encodeURIComponent(x.key)}"><td>${h(x.r.k)}</td><td class="nm" >${pos>=0?`<span class="dot" style="background:${c}"></span>`:''}${rowTitle(x)}${S.view==='ihk'?'':`<span class="lv">${LV[f]||''}</span>`}</td><td class="n ihk">${x.v==null?'–':x.v.toLocaleString('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2})}</td><td class="n">${x.bb==null?'–':x.bb.toLocaleString('id-ID',{minimumFractionDigits:2,maximumFractionDigits:4})}</td></tr>`}).join('')}</tbody></table>`:'<div class="msg">Tidak ada data yang cocok. Coba ubah kata kunci.</div>';
  document.querySelectorAll('#tb th[data-k]').forEach(t=>t.onclick=()=>{const k=t.dataset.k;S.sort=S.sort.k===k?{k,dir:-S.sort.dir}:{k,dir:(k==='k'||k==='n')?1:-1};tableIhk()});
  document.querySelectorAll('#tb tr.row').forEach(t=>t.onclick=()=>{
    const k=decodeURIComponent(t.dataset.k),i=S.sk.indexOf(k);
    if(i>=0)S.sk.splice(i,1);else{S.sk.push(k);if(S.sk.length>6){S.sk.shift();toast('Maksimal 6 seri. Pilihan paling awal diganti.')}}
    chart();tableIhk();
  });
}
function plain(d){
  S.pctMode=false;
  $('#app').innerHTML=`<div class="card"><div class="head"><div><h2>${h(d.sheet)}</h2><p class="sub" id="psub"></p></div><div style="min-width:220px"><input id="pq" type="search" placeholder="Cari…" aria-label="Cari"></div></div><div class="tbl" id="ptb"></div></div>`;
  const draw=()=>{
    const q=$('#pq').value.toLowerCase(),rows=d.rows.filter(r=>!q||r.join(' ').toLowerCase().includes(q));
    $('#psub').textContent=rows.length+' baris';
    $('#ptb').innerHTML=`<table><thead><tr>${d.headers.map(x=>`<th>${h(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>typeof c==='number'?`<td class="n">${c.toLocaleString('id-ID',{maximumFractionDigits:4})}</td>`:`<td>${h(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  };
  $('#pq').oninput=draw;draw();
}
const anm=k=>S.sheets.find(n=>new RegExp('andil.*'+k,'i').test(n));
const h=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MAXCOL=8;
function andilRender(){
  ctl();
  const el=$('#anv'),keys=[['mtm','MtM'],['ytd','YtD'],['yoy','YoY']],cm=S.amode==='cmp',nm=anm;
  const on=k=>cm?S.at.includes(k):S.am===k;
  el.innerHTML=`<div class="card"><div class="head"><div><h2>Kontribusi terhadap inflasi</h2><p class="sub" id="asub"></p></div><div class="hr"><div class="seg" id="amd" role="group" aria-label="Mode"><button data-m="one" aria-pressed="${S.amode==='one'}">Satu periode</button><button data-m="cmp" aria-pressed="${S.amode==='cmp'}">Bandingkan periode</button></div><div class="seg" id="am" role="group" aria-label="Jenis andil" title="${cm?'Pilih satu atau lebih jenis andil':'Pilih jenis andil'}">${keys.map(([k,t])=>`<button data-k="${k}" aria-pressed="${on(k)}">${t}</button>`).join('')}</div><button class="btn" onclick="dlAndil()">Unduh Excel</button></div></div></div><div class="g2" id="abody"><div class="card msg" style="grid-column:1/-1"><div class="spin"></div>Memuat…</div></div>`;
  document.querySelectorAll('#am button').forEach(b=>b.onclick=()=>{
    const k=b.dataset.k;
    if(cm){const i=S.at.indexOf(k);if(i>=0){if(S.at.length>1)S.at.splice(i,1)}else S.at.push(k)}else S.am=k;
    andilRender();
  });
  document.querySelectorAll('#amd button').forEach(b=>b.onclick=()=>{
    if(b.dataset.m==='cmp'&&S.at.length===1)S.at=[S.am];
    S.amode=b.dataset.m;andilRender();
  });
  const msg=t=>{S.andilShown=null;S.andilCmp=null;$('#abody').innerHTML='<div class="card msg" style="grid-column:1/-1">'+t+'</div>'};
  if(cm){andilCmpLoad(msg);return}
  const n=nm(S.am);
  if(!n){msg('Sheet andil '+S.am.toUpperCase()+' tidak ditemukan. Nama sheet harus memuat kata "Andil" dan "'+S.am.toUpperCase()+'".');return}
  const draw=a=>{
    if(S.view!=='andil'||S.amode!=='one'||nm(S.am)!==n)return;
    if(a.error){msg(h(a.error));return}
    const p=S.d.months[S.end],mi=a.months.indexOf(p);
    $('#asub').textContent='Periode '+lbl(p)+(S.cities.length>1?' · '+nice(S.city):'')+' · '+TT[S.am];
    const list=mi<0?[]:a.rows.filter(r=>r.f===3&&cn(r)===S.city&&r.v[mi]!=null).map(r=>({r,x:r.v[mi]}));
    if(!list.length){msg('Belum ada data andil untuk periode '+lbl(p)+'. Pilih periode lain di bagian atas.');return}
    list.sort((u,v)=>v.x-u.x);
    const top=list.slice(0,10),bot=list.slice(-10).reverse();S.andilShown={top,bot};
    const mx=Math.max(...top.concat(bot).map(o=>Math.abs(o.x)))||1;
    const t=(it,ttl,sub)=>`<div class="card"><h2>${ttl}</h2><p class="sub">${sub}</p><div class="tbl"><table><thead><tr><th>#</th><th>Komoditas</th><th class="n">Andil (poin)</th></tr></thead><tbody>${it.map((o,i)=>`<tr><td>${i+1}</td><td class="nm">${h(nice(o.r.n))}<span class="lv">${h(o.r.k)}</span></td><td class="n"><span class="abar" style="width:${Math.max(2,Math.abs(o.x)/mx*70)}px;background:${o.x>=0?'var(--up)':'var(--down)'}"></span>${o.x.toLocaleString('id-ID',{maximumFractionDigits:4})}</td></tr>`).join('')}</tbody></table></div></div>`;
    $('#abody').innerHTML=t(top,'10 andil terbesar','Komoditas yang paling mendorong kenaikan harga.')+t(bot,'10 andil terkecil','Komoditas yang paling menahan atau menurunkan inflasi.');
  };
  if(S.ac[n])draw(S.ac[n]);
  else backend.run.withSuccessHandler(a=>{S.ac[n]=a;draw(a)}).withFailureHandler(e=>msg('Data andil belum bisa dimuat: '+h(e.message||e))).getData(n);
}
/* Mode bandingkan: muat semua sheet andil yang dipilih, lalu gambar */
function andilCmpLoad(msg){
  const tk=S.at.filter(anm),miss=S.at.filter(t=>!anm(t)),tok=S.tok=(S.tok||0)+1,got={},errs=[];let pend=0;
  if(!tk.length){msg('Sheet andil '+S.at.map(t=>t.toUpperCase()).join('/')+' tidak ditemukan. Nama sheet harus memuat kata "Andil" dan jenisnya (MtM, YtD atau YoY).');return}
  const done=()=>{
    if(pend||tok!==S.tok||S.view!=='andil'||S.amode!=='cmp')return;
    if(!Object.keys(got).length){msg(errs.map(h).join('<br>')||'Data andil belum bisa dimuat.');return}
    S.cmpGot=got;S.cmpNotes=miss.map(t=>'Sheet andil '+t.toUpperCase()+' tidak ditemukan.').concat(errs);
    andilCmp();
  };
  tk.forEach(t=>{
    const n=anm(t);
    if(S.ac[n]&&!S.ac[n].error){got[t]=S.ac[n];return}
    pend++;
    backend.run
      .withSuccessHandler(a=>{if(a.error)errs.push(t.toUpperCase()+': '+a.error);else{S.ac[n]=a;got[t]=a}pend--;done()})
      .withFailureHandler(e=>{errs.push('Andil '+t.toUpperCase()+' belum bisa dimuat: '+(e.message||e));pend--;done()})
      .getData(n);
  });
  done();
}
function andilCmp(){
  const got=S.cmpGot,notes=S.cmpNotes||[],ts=['mtm','ytd','yoy'].filter(t=>got[t]),TT={mtm:'MtM',ytd:'YtD',yoy:'YoY'};
  const all=[...new Set(ts.flatMap(t=>got[t].months))].sort(),years=[...new Set(all.map(m=>m.slice(0,4)))];
  const cur=S.d.months[S.end];
  S.py=S.py.filter(y=>years.includes(y));
  if(!S.pm||!S.pm.length||!S.py.length){
    const cy=cur.slice(0,4);
    S.pm=[+cur.slice(5)];
    S.py=[cy,String(+cy-1)].filter(y=>years.includes(y));
    if(!S.py.length)S.py=years.slice(-2);
  }
  let periods=all.filter(m=>S.py.includes(m.slice(0,4))&&S.pm.includes(+m.slice(5)));
  const maxP=Math.max(1,Math.floor(MAXCOL/ts.length)),trimmed=periods.length>maxP,nAll=periods.length;
  periods=periods.slice(-maxP);
  const cols=periods.flatMap(p=>ts.map((t,j)=>{
    const a=got[t],mi=a.months.indexOf(p);
    const l=mi<0?[]:a.rows.filter(r=>r.f===3&&cn(r)===S.city&&r.v[mi]!=null).map(r=>({r,x:r.v[mi]})).sort((u,v)=>v.x-u.x);
    return{p,t,first:j===0,all:l,top:l.slice(0,10),bot:l.slice(-10).reverse()};
  }));
  S.andilCmp=cols;
  $('#asub').textContent='Perbandingan '+ts.map(t=>TT[t]).join(' · ')+(S.cities.length>1?' · '+nice(S.city):'');
  const chips=(arr,sel,attr,txt)=>arr.map(x=>`<button class="ch" ${attr}="${x}" aria-pressed="${sel.includes(x)}">${txt(x)}</button>`).join('');
  const note=[];
  if(!periods.length)note.push('Tidak ada data untuk kombinasi bulan dan tahun ini. Ubah pilihan di atas.');
  if(trimmed)note.push('Dipilih '+nAll+' periode, tetapi hanya '+periods.length+' periode terbaru yang ditampilkan (maks. '+MAXCOL+' kolom). Kurangi bulan, tahun, atau jenis andil untuk melihat yang lain.');
  notes.forEach(n=>note.push(n));
  const ctlH=`<div class="card" style="grid-column:1/-1"><div class="sub" style="margin:0 0 6px">Bulan</div><div class="pick" id="pmo" style="margin:0 0 10px" role="group" aria-label="Pilih bulan">${chips(MN.map((_,i)=>i+1),S.pm,'data-m',i=>MN[i-1])}<button class="ch" id="pmall">Semua bulan</button></div><div class="sub" style="margin:0 0 6px">Tahun</div><div class="pick" id="pyr" style="margin:0 0 10px" role="group" aria-label="Pilih tahun">${chips(years,S.py,'data-y',y=>y)}<button class="ch" id="pyall">Semua tahun</button></div><div class="hr"><button class="btn" id="preset">Atur ulang</button><span class="sub" style="margin:0">${periods.length} periode × ${ts.length} jenis = ${cols.length} kolom (maks. ${MAXCOL}). Klik nama komoditas untuk menyorotnya di semua kolom.</span></div>${note.length?'<p class="sub" style="margin:8px 0 0;color:var(--nutmeg)">'+note.map(h).join('<br>')+'</p>':''}</div>`;
  const grp=periods.map(p=>`<th colspan="${ts.length*2}" class="sep">${lbl(p)}</th>`).join('');
  const sub=ts.length>1?`<tr class="h2"><th></th>${cols.map(c=>`<th colspan="2" class="${c.first?'sep':''}">${TT[c.t]}</th>`).join('')}</tr>`:'';
  const cell=(o,mx,first)=>{
    if(!o)return`<td class="${first?'sep':''}"></td><td></td>`;
    const key=ck(o.r),on=S.hl===key?'on':'';
    return`<td class="nm hl ${on} ${first?'sep':''}" data-ck="${encodeURIComponent(key)}">${h(nice(o.r.n))}</td><td class="n ${on}" style="color:${o.x>=0?'var(--up)':'var(--down)'}"><span class="abar" style="width:${Math.max(2,Math.abs(o.x)/mx*36)}px;background:${o.x>=0?'var(--up)':'var(--down)'}"></span>${o.x.toLocaleString('id-ID',{maximumFractionDigits:3})}</td>`;
  };
  const mx=Math.max(1e-9,...cols.flatMap(c=>c.top.concat(c.bot)).map(o=>Math.abs(o.x)));
  const tb=(k,ttl,s)=>`<div class="card" style="grid-column:1/-1"><h2>${ttl}</h2><p class="sub">${s}</p><div class="tbl"><table><thead><tr><th rowspan="${ts.length>1?2:1}">#</th>${grp}</tr>${sub}</thead><tbody>${Array.from({length:10},(_,i)=>`<tr><td>${i+1}</td>${cols.map(c=>cell(c[k][i],mx,c.first)).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  let trace='';
  if(S.hl){
    const nameOf=cols.map(c=>c.all.find(o=>ck(o.r)===S.hl)).find(Boolean),title=nameOf?nameOf.r.n:S.hl.split('|')[1];
    trace=`<div class="card" style="grid-column:1/-1"><h2>Jejak: ${h(title)}</h2><p class="sub">Peringkat andil (1 = terbesar) dan nilainya di tiap kolom.</p><div class="hr">${cols.map(c=>{const i=c.all.findIndex(o=>ck(o.r)===S.hl),o=c.all[i];return`<span class="chip">${lbl(c.p)}${ts.length>1?' '+TT[c.t]:''}: ${o?'#'+(i+1)+' dari '+c.all.length+' · '+o.x.toLocaleString('id-ID',{maximumFractionDigits:3}):'–'}</span>`}).join('')}<button class="btn" id="hlx">Hapus sorotan</button></div></div>`;
  }
  $('#abody').innerHTML=ctlH+(cols.length?trace+tb('top','10 andil terbesar','Komoditas yang paling mendorong kenaikan harga di tiap kolom.')+tb('bot','10 andil terkecil','Komoditas yang paling menahan atau menurunkan inflasi di tiap kolom.'):'');
  const tog=(arr,v)=>{const i=arr.indexOf(v);if(i>=0){if(arr.length>1)arr.splice(i,1)}else arr.push(v)};
  document.querySelectorAll('#pmo .ch[data-m]').forEach(b=>b.onclick=()=>{tog(S.pm,+b.dataset.m);andilCmp()});
  document.querySelectorAll('#pyr .ch[data-y]').forEach(b=>b.onclick=()=>{tog(S.py,b.dataset.y);andilCmp()});
  $('#pmall').onclick=()=>{S.pm=MN.map((_,i)=>i+1);andilCmp()};
  $('#pyall').onclick=()=>{S.py=[...years];andilCmp()};
  $('#preset').onclick=()=>{S.pm=null;S.hl=null;andilCmp()};
  if($('#hlx'))$('#hlx').onclick=()=>{S.hl=null;andilCmp()};
  document.querySelectorAll('td.hl').forEach(t=>t.onclick=()=>{const k=decodeURIComponent(t.dataset.ck);S.hl=S.hl===k?null:k;andilCmp()});
}
function dlAndilCmp(){
  const c=S.andilCmp;if(!c||!c.length)return;
  if(typeof XLSX==='undefined'){alert('Pustaka Excel belum termuat. Muat ulang halaman lalu coba lagi.');return}
  const TT={mtm:'MtM',ytd:'YtD',yoy:'YoY'},nmc=x=>lbl(x.p)+' '+TT[x.t];
  const aoa=[['Kelompok','Peringkat',...c.flatMap(x=>[nmc(x)+' komoditas',nmc(x)+' andil'])]];
  [['Terbesar','top'],['Terkecil','bot']].forEach(([g,k])=>{for(let i=0;i<10;i++)aoa.push([g,i+1,...c.flatMap(x=>{const o=x[k][i];return o?[o.r.n,o.x]:['','']})])});
  const long=[['Jenis','Periode','Kelompok','Peringkat','Kode','Komoditas','Andil (poin)']];
  c.forEach(x=>[['Terbesar','top'],['Terkecil','bot']].forEach(([g,k])=>x[k].forEach((o,i)=>long.push([TT[x.t],x.p,g,i+1,o.r.k,o.r.n,o.x]))));
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),'Andil per periode');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(long),'Data panjang');
  XLSX.writeFile(wb,'andil-perbandingan-'+[...new Set(c.map(x=>x.t))].join('-')+'.xlsx');
}
function dlAndil(){
  if(S.amode==='cmp')return dlAndilCmp();const a=S.andilShown;if(!a)return;
  if(typeof XLSX==='undefined'){alert('Pustaka Excel belum termuat. Muat ulang halaman lalu coba lagi.');return}
  const aoa=[['Kelompok','Kode','Komoditas','Andil '+S.am.toUpperCase()+' (poin)'],...a.top.map(o=>['Terbesar',o.r.k,o.r.n,o.x]),...a.bot.map(o=>['Terkecil',o.r.k,o.r.n,o.x])];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),'Andil');
  XLSX.writeFile(wb,'andil-'+S.am+'-'+S.d.months[S.end]+'.xlsx');
}

/* ===== Tab Inflasi Komponen: Volatile Food, Core Inflation, Administered Price ===== */
const KOMP=['Volatile Food','Core Inflation','Administered Price'];
const descr={'Volatile Food':'Pangan bergejolak','Core Inflation':'Inflasi inti','Administered Price':'Harga diatur pemerintah'};
const KCODE={'Volatile Food':'VF','Core Inflation':'CORE','Administered Price':'AP'};
const ratioPct=(a,b)=>a==null||b==null||!b?null:(a/b-1)*100;

/* Model per wilayah: NK per komponen = jumlah NK komoditas anggota; Dasar komponen = jumlah Dasar komoditas anggota. */
function kompModel(NKD,KM,city){
  const nz=x=>String(x||'').trim().toLowerCase().replace(/\s+/g,' '),rows=NKD.rows.filter(r=>nz(cn(r))===nz(city)),U=rows.find(r=>r.f===0);
  if(!U)return{error:'Baris UMUM untuk '+city+' tidak ditemukan di sheet NK.'};
  const months=NKD.months,idx=new Map(months.map((m,i)=>[m,i])),n=months.length;
  const ents=[],members={},unmapped=[];KOMP.forEach(k=>members[k]=[]);
  rows.filter(r=>r.f===3).forEach(r=>{
    const c=KM.byCode[nk(r.k)]||KM.byCode[r.k]||KM.byName[r.n.toLowerCase()];
    if(!KOMP.includes(c)){unmapped.push(r.k+' '+r.n);return}
    members[c].push(r);
  });
  KOMP.forEach(c=>{
    const s=new Array(n).fill(null);let d=0,dn=0;
    members[c].forEach(r=>{r.v.forEach((x,i)=>{if(x!=null)s[i]=(s[i]||0)+x});if(r.d!=null){d+=r.d;dn++}});
    ents.push({key:'komp:'+KCODE[c],k:KCODE[c],n:c,lv:'Komponen',comp:c,s,d:dn?d:null,cnt:members[c].length});
  });
  KOMP.forEach(c=>members[c].forEach(r=>ents.push({key:jk(r),k:r.k,n:r.n,lv:'Komoditas',comp:c,s:r.v,d:r.d})));
  return{months,idx,U:U.v,ents,unmapped,city};
}
/* Semua indikator satu entitas pada bulan ke-i. Bobot bulan t = NK_t / NK umum_t x 100. */
function kompCalc(K,e,i){
  const m=K.months[i],y=+m.slice(0,4),mm=m.slice(5,7),s=e.s;
  const pm=i>0?i-1:-1,dec=K.idx.has((y-1)+'-12')?K.idx.get((y-1)+'-12'):-1,ya=K.idx.has((y-1)+'-'+mm)?K.idx.get((y-1)+'-'+mm):-1;
  const at=j=>j<0?null:s[j],w=j=>j<0||s[j]==null||K.U[j]==null||!K.U[j]?null:s[j]/K.U[j]*100;
  const mtm=ratioPct(s[i],at(pm)),ytd=ratioPct(s[i],at(dec)),yoy=ratioPct(s[i],at(ya));
  const an=(wt,inf)=>wt==null||inf==null?null:wt*inf/100;
  return{ihk:s[i]==null||!e.d?null:s[i]/e.d*100,mtm,ytd,yoy,amtm:an(w(pm),mtm),aytd:an(w(dec),ytd),ayoy:an(w(ya),yoy)};
}
function kompSeries(K,e,t){
  return K.months.map((m,i)=>{
    const y=+m.slice(0,4),mm=m.slice(5,7),s=e.s;
    if(t==='mtm')return i>0?ratioPct(s[i],s[i-1]):null;
    const j=t==='ytd'?K.idx.get((y-1)+'-12'):K.idx.get((y-1)+'-'+mm);
    return j==null?null:ratioPct(s[i],s[j]);
  });
}
function kompEnts(){   // entitas sesuai pilihan dropdown komponen
  return S.K.ents.filter(e=>S.kc==='all'||e.comp===S.kc);
}
function kompShow(){
  const tok=S.ktok=(S.ktok||0)+1,box=$('#tb'),nkn=S.sheets.find(x=>x.trim().toLowerCase()==='nk');
  const live=()=>tok===S.ktok&&S.view==='komp'&&$('#tb');
  const fail=t=>{if(!live())return;$('#legend').innerHTML='';$('#csub').textContent='';$('#tsub').textContent='';S.K=null;S.I=null;if(S.chart){S.chart.destroy();S.chart=null}box.innerHTML='<div class="msg">'+h(t)+'</div>'};
  if(!nkn)return fail('Sheet NK tidak ditemukan di file series inflasi.');
  if(!S.KM||!okS(nkn)){box.innerHTML=SPIN;S.I=null;S.K=null;$('#detail .btn').disabled=true}
  const go=()=>{
    if(!live())return;
    S.kmodel=S.kmodel||{};
    const key=S.city;if(!S.kmodel[key])S.kmodel[key]=kompModel(S.ac[nkn],S.KM,S.city);
    const K=S.kmodel[key];if(K.error)return fail(K.error);
    $('#detail .btn').disabled=false;S.K=K;S.I={months:K.months,rows:kompEnts().map(e=>({cn:S.city,k:e.key,n:e.n,f:e.lv==='Komponen'?1:3,v:kompSeries(K,e,S.it)}))};
    chart();tableKomp();
  };
  const withNK=()=>getS(nkn,go,e=>fail(e));
  if(S.KM)return withNK();
  backend.run.withSuccessHandler(d=>{if(d.error)return fail(d.error);S.KM=d;withNK()}).withFailureHandler(e=>fail('Pemetaan komponen belum bisa dimuat. '+(e.message||e)+(liveApps?' Periksa akses file disagregasi.':' Periksa berkas data/komponen.js.'))).getKomponen();
}
function tableKomp(){
  const K=S.K;if(!K)return;
  const mi=K.months.indexOf(S.d.months[S.end]),p=S.d.months[S.end];
  if(mi<0){$('#tb').innerHTML='<div class="msg">Periode '+lbl(p)+' belum ada di sheet NK.</div>';return}
  let rows=kompEnts().map((e,o)=>({e,o,key:e.key,c:kompCalc(K,e,mi)}));
  if(S.kl==='komp')rows=rows.filter(x=>x.e.lv==='Komponen');else if(S.kl==='kom')rows=rows.filter(x=>x.e.lv==='Komoditas');
  if(S.q)rows=rows.filter(x=>(x.e.n+' '+x.e.k+' '+descr[x.e.comp]).toLowerCase().includes(S.q));
  const A={mtm:'amtm',ytd:'aytd',yoy:'ayoy'}[S.it],key=S.sort.k;
  const val=x=>key==='k'?x.e.k:key==='n'?x.e.n:key==='ihk'?x.c.ihk:key==='inf'?x.c[S.it]:key==='an'?x.c[A]:x.o;
  rows.sort((a,b)=>{const x=val(a),y=val(b);if(x==null)return 1;if(y==null)return-1;return(typeof x==='string'?x.localeCompare(y,'id',{numeric:true}):x>y?1:x<y?-1:0)*S.sort.dir});
  S.kshown=rows;
  const count=kompEnts().filter(e=>e.lv==='Komoditas').length;
  $('#tsub').textContent=count+' komoditas · '+lbl(p)+' · '+TT[S.it]+'. '+(K.unmapped.length?K.unmapped.length+' komoditas belum terpetakan dan tidak dihitung. ':'')+'Inflasi dan andil dihitung dari nilai konsumsi (NK).';
  const th=tableHead;
  const vc=(x,d)=>x==null?'–':`<span style="color:${x>0?'var(--up)':x<0?'var(--down)':'inherit'}">${x.toLocaleString('id-ID',{minimumFractionDigits:2,maximumFractionDigits:d})}</span>`;
  $('#tb').innerHTML=rows.length?`<table><thead><tr>${th('k','Kode')}${th('n','Nama')}${th('ihk','IHK','n')}${th('inf','Inflasi (%)','n')}${th('an','Andil (poin)','n')}</tr></thead><tbody>${rows.map(x=>{
    const pos=S.sk.indexOf(x.key),c=pos>=0?COLORS[pos]:'#8aa',f=x.e.lv==='Komponen'?0:1;
    return`<tr tabindex="0" class="row ${pos>=0?'on':''}" data-k="${encodeURIComponent(x.key)}"><td>${h(x.e.k)}</td><td class="nm" style="padding-left:${8+f*10}px;${f?'':'font-weight:600'}">${pos>=0?`<span class="dot" style="background:${c}"></span>`:''}${h(f?nice(x.e.n):x.e.n)}<span class="lv">${f?h(x.e.comp):descr[x.e.comp]+' · '+x.e.cnt+' komoditas'}</span></td><td class="n">${x.c.ihk==null?'–':x.c.ihk.toLocaleString('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2})}</td><td class="n">${vc(x.c[S.it],2)}</td><td class="n">${vc(x.c[A],4)}</td></tr>`}).join('')}</tbody></table>`:'<div class="msg">Tidak ada data yang cocok. Coba ubah kata kunci atau level.</div>';
  document.querySelectorAll('#tb th[data-k]').forEach(t=>t.onclick=()=>{const k=t.dataset.k;S.sort=S.sort.k===k?{k,dir:-S.sort.dir}:{k,dir:(k==='k'||k==='n')?1:-1};tableKomp()});
  document.querySelectorAll('#tb tr.row').forEach(t=>t.onclick=()=>{
    const k=decodeURIComponent(t.dataset.k),i=S.sk.indexOf(k);
    if(i>=0)S.sk.splice(i,1);else{S.sk.push(k);if(S.sk.length>6){S.sk.shift();toast('Maksimal 6 seri. Pilihan paling awal diganti.')}}
    chart();tableKomp();
  });
}
function dlKomp(){
  const K=S.K,rows=S.kshown||[];if(!K)return;
  const m=S.d.months,p=lbl(m[S.end]),wb=XLSX.utils.book_new();
  const a=[['Kode','Komponen / Komoditas','Level','Komponen','Wilayah','IHK '+p,'MtM (%)','YtD (%)','YoY (%)','Andil MtM (poin)','Andil YtD (poin)','Andil YoY (poin)'],
    ...rows.map(x=>[x.e.k,x.e.n,x.e.lv,x.e.comp,S.city,x.c.ihk,x.c.mtm,x.c.ytd,x.c.yoy,x.c.amtm,x.c.aytd,x.c.ayoy])];
  const b=[['Kode','Komponen / Komoditas','Wilayah',...K.months.map(lbl)],...rows.map(x=>[x.e.k,x.e.n,S.city,...kompSeries(K,x.e,S.it)])];
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),'Inflasi komponen');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(b),'Seri '+TT[S.it]);
  if(K.unmapped.length)XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Komoditas belum terpetakan'],...K.unmapped.map(x=>[x])]),'Belum terpetakan');
  XLSX.writeFile(wb,'inflasi-komponen-'+S.city.replace(/[^\w]+/g,'-')+'-'+m[S.end]+'.xlsx');
}
/* ===== akhir Inflasi Komponen ===== */

/* ===== Hitung Asem: angka sementara inflasi umum dari file RH ===== */
const REG=[{k:'maluku tengah',t:'Kab. Maluku Tengah'},{k:'ambon',t:'Kota Ambon'},{k:'tual',t:'Kota Tual'}];
const BLN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const pad2=n=>String(n).padStart(2,'0');
const parseNum=x=>{
  if(typeof x==='number')return isFinite(x)?x:null;
  let t=String(x).replace(/[%\s ]/g,'');if(!t||!/\d/.test(t))return null;
  if(t.includes(',')&&t.includes('.'))t=t.replace(/\./g,'').replace(',','.');else if(t.includes(','))t=t.replace(',','.');
  const n=Number(t);return isFinite(n)?n:null;
};
const fx=(x,d=2)=>x==null||!isFinite(x)?'–':x.toLocaleString('id-ID',{minimumFractionDigits:d,maximumFractionDigits:d});

/* Baca RH dari berkas Excel. sheets = [{name, rows:[[...]]}]. Mengembalikan {byCode,byName,info,warns} atau {error}. */
function rhFromSheets(sheets,reg,cityCode){
  const kw=reg?reg.k:'',byCode=new Map(),byName=new Map(),info=[],warns=[];
  const regKeys=REG.map(r=>r.k),T=x=>String(x==null?'':x).trim().toLowerCase();
  const RHRE=/(^|[^a-z])rh([^a-z]|$)|relatif/;
  const multi=sheets.length>1,anySheetIsRegion=sheets.some(s=>regKeys.some(k=>T(s.name).includes(k)));
  let used=0,month=null,noRegion=false;
  sheets.forEach(sh=>{
    const rows=sh.rows,lab=(r,c)=>[rows[r-2]&&rows[r-2][c],rows[r-1]&&rows[r-1][c],rows[r][c]].map(T).filter(Boolean).join(' ');
    let hr=-1,codeCol=-1,rhCols=[];
    for(let r=0;r<Math.min(rows.length,40)&&hr<0;r++){
      const w=rows[r].length;let cc=-1;const rc=[];
      for(let c=0;c<w;c++){
        const h=T(rows[r][c]);
        if(cc<0&&/kode/.test(h)&&!/kota|wilayah|prov|kab/.test(h))cc=c;
        if(RHRE.test(h)&&!/kode/.test(h))rc.push(c);
      }
      if(cc>=0&&rc.length){hr=r;codeCol=cc;rhCols=rc}
    }
    if(hr<0)return;
    if(reg&&multi&&anySheetIsRegion&&!T(sh.name).includes(kw)&&regKeys.some(k=>T(sh.name).includes(k)))return;   // sheet wilayah lain
    const hd=rows[hr].map(T);
    const nameCol=hd.findIndex((h,c)=>c!==codeCol&&/nama|komoditas|uraian|jenis/.test(h)&&!/kota|wilayah|kab/.test(h));
    const cityCol=hd.findIndex(h=>/(nama\s*)?(kota|wilayah|kabupaten|daerah)/.test(h)&&!/kode/.test(h));
    const cityCodeCol=hd.findIndex(h=>/kode\s*(kota|wilayah|kab)/.test(h));
    let rc=rhCols.filter(c=>c!==codeCol&&c!==nameCol);
    if(rc.length>1){
      const m=kw?rc.filter(c=>lab(hr,c).includes(kw)):[];
      if(m.length)rc=[m[0]];else{warns.push('Sheet "'+sh.name+'": ada beberapa kolom RH ('+rc.map(c=>'"'+lab(hr,c)+'"').join(', ')+') dan tidak ada yang memuat nama wilayah, kolom pertama dipakai.');rc=[rc[0]]}
    }
    if(!rc.length)return;
    const rhCol=rc[0],wide=!!kw&&lab(hr,rhCol).includes(kw);
    hd.forEach(h=>{const i=BLN.findIndex(b=>b.toLowerCase()===h);if(i>=0)month=i+1});
    let last='',lastCode='',n=0;const vals=[];
    for(let r=hr+1;r<rows.length;r++){
      const row=rows[r];
      if(reg&&(cityCol>=0||cityCodeCol>=0)){
        if(cityCol>=0&&T(row[cityCol]))last=T(row[cityCol]);
        if(cityCodeCol>=0&&T(row[cityCodeCol]))lastCode=T(row[cityCodeCol]);
        const ok=(last&&last.includes(kw))||(cityCode&&lastCode&&nk(lastCode)===nk(cityCode));
        if(!ok)continue;
      }
      const code=String(row[codeCol]==null?'':row[codeCol]).trim(),name=nameCol>=0?T(row[nameCol]):'';
      const v=parseNum(row[rhCol]);
      if(v==null||(!code&&!name))continue;
      if(code)byCode.set(nk(code),v);if(name)byName.set(name,v);vals.push(v);n++;
    }
    if(reg&&cityCol<0&&cityCodeCol<0&&!wide)noRegion=true;
    if(n){used++;info.push('Sheet "'+sh.name+'": '+n+' baris RH terbaca'+(reg&&(cityCol>=0||cityCodeCol>=0)?' untuk '+reg.t:wide?' (kolom '+reg.t+')':'')+(month?' · kolom bulan: '+BLN[month-1]:''))}
  });
  if(!byCode.size&&!byName.size)return{error:'Tidak ada data RH'+(reg?' untuk '+reg.t:'')+' yang bisa dibaca. Pastikan file memiliki kolom "Kode Komoditas" dan "RH" (dan kolom kota/wilayah atau sheet per wilayah bila berisi beberapa wilayah).'};
  if(used>1&&!anySheetIsRegion)warns.push('Beberapa sheet terbaca dan tidak memuat nama wilayah; data sheet yang terakhir menimpa yang sebelumnya bila kodenya sama.');
  if(!(multi||sheets.length===1)){}
  const all=[...byCode.values(),...byName.values()].filter(x=>x>0).sort((a,b)=>a-b),med=all[Math.floor(all.length/2)];
  if(med<5){for(const[k,v]of byCode)byCode.set(k,v*100);for(const[k,v]of byName)byName.set(k,v*100);warns.push('Nilai RH tampak berupa rasio (median '+fx(med,4)+'), sehingga dikalikan 100.')}
  let zero=0;
  for(const[k,v]of byCode)if(v===0){byCode.set(k,100);zero++}
  for(const[k,v]of byName)if(v===0)byName.set(k,100);
  if(zero)warns.push(zero+' komoditas bernilai RH 0 (.000000) di file RH, diubah menjadi 100.');
  if(noRegion)info.push('File RH tidak memuat kolom wilayah, sehingga dianggap data '+reg.t+' (sesuai pilihan Anda).');
  return{byCode,byName,info,warns,month};
}

/* Hitung. NKD = hasil getData('NK'); rh = hasil rhFromSheets; reg = REG[i]; M bulan 1..12; Y tahun. */
function asemCompute(NKD,rh,reg,M,Y){
  const rows=NKD.rows.filter(r=>T0(r.cn).includes(reg.k));
  if(!rows.length)return{error:'Wilayah '+reg.t+' tidak ditemukan di sheet NK.'};
  const U=rows.find(r=>r.f===0);
  if(!U)return{error:'Baris UMUM untuk '+reg.t+' tidak ditemukan di sheet NK.'};
  const mi=(y,m)=>NKD.months.indexOf(y+'-'+pad2(m));
  const pm=M===1?12:M-1,py=M===1?Y-1:Y;
  const iP=mi(py,pm),iD=mi(Y-1,12),iA=mi(Y-1,M),iN=mi(Y,M);
  if(iN<0)return{error:'Kolom '+BLN[M-1]+' '+Y+' belum ada di sheet NK.'};
  const need=[[iP,BLN[pm-1]+' '+py],[iD,'Desember '+(Y-1)],[iA,BLN[M-1]+' '+(Y-1)]];
  for(const[i,t]of need){if(i<0||U.v[i]==null)return{error:'NK umum '+t+' belum tersedia di sheet NK (diperlukan untuk perhitungan).'}}
  const dasar=U.d;if(!(dasar>0))return{error:'Nilai NK Dasar untuk '+reg.t+' tidak ditemukan di sheet NK (kolom "Dasar").'};
  const warns=[],out=[],missing=[],noPrev=[];let sum=0,sumPrev=0;const seen=new Set();
  rows.filter(r=>r.f===3).forEach(r=>{
    const prev=r.v[iP];
    if(prev==null){noPrev.push(r.n);return}
    const key=nk(r.k);seen.add(key);
    let v=rh.byCode.get(key);if(v==null)v=rh.byName.get(r.n.toLowerCase());
    const has=v!=null;if(!has){v=100;missing.push(r.k+' '+r.n)}
    const now=prev*v/100;sum+=now;sumPrev+=prev;
    out.push({k:r.k,n:r.n,prev,rh:v,now,note:has?'':'RH tidak ada di file (dianggap 100)'});
  });
  if(!out.length)return{error:'Tidak ada komoditas dengan NK '+BLN[pm-1]+' '+py+' di sheet NK untuk '+reg.t+'.'};
  const unused=[...rh.byCode.keys()].filter(k=>!seen.has(k));
  const diff=Math.abs(sumPrev-U.v[iP])/U.v[iP];
  if(diff>0.0005)warns.push('Jumlah NK komoditas '+BLN[pm-1]+' '+py+' ('+fx(sumPrev,0)+') berbeda '+fx(diff*100,3)+'% dari NK umum di sheet ('+fx(U.v[iP],0)+').');
  if(noPrev.length)warns.push(noPrev.length+' komoditas tidak punya NK bulan sebelumnya sehingga tidak ikut dijumlahkan.');
  if(missing.length)warns.push(missing.length+' komoditas tidak ditemukan di file RH dan dihitung dengan RH = 100 (NK tetap).');
  if(unused.length)warns.push(unused.length+' kode di file RH tidak cocok dengan komoditas di sheet NK (diabaikan).');
  if(U.v[iN]!=null)warns.push('Sheet NK sudah memuat NK umum '+BLN[M-1]+' '+Y+'; hasil di bawah tetap dihitung dari file RH yang diunggah.');
  const ihk=sum/dasar*100,ihkP=U.v[iP]/dasar*100,ihkD=U.v[iD]/dasar*100,ihkA=U.v[iA]/dasar*100;
  const pc=(a,b)=>(a-b)/b*100;
  return{reg,M,Y,pm,py,nkUmum:sum,dasar,ihk,ihkP,ihkD,ihkA,mtm:pc(ihk,ihkP),ytd:pc(ihk,ihkD),yoy:pc(ihk,ihkA),rows:out,missing,unused,warns,info:rh.info,rhWarns:rh.warns};
}
/* Deteksi dari file RH: bulan = nama bulan di judul kolom (kolom E); wilayah = wilayah di sheet NK yang jumlah
   komoditasnya sama dengan jumlah baris komoditas file RH; tahun = tahun terbaru yang NK bulan sebelumnya sudah terisi. */
function asemDetect(NKD,sheets){
  const rh=rhFromSheets(sheets,null,null);
  if(rh.error)return{error:rh.error};
  const M=rh.month;
  if(!M)return{error:'Nama bulan pada kolom E file RH tidak ditemukan.'};
  const cnt=Math.max(rh.byCode.size,rh.byName.size);
  const cand=REG.map(reg=>{
    const rows=NKD.rows.filter(r=>T0(r.cn).includes(reg.k)&&r.f===3);
    return{reg,n:rows.length,ov:rows.filter(r=>rh.byCode.has(nk(r.k))||rh.byName.has(r.n.toLowerCase())).length};
  }).filter(c=>c.n===cnt).sort((a,b)=>b.ov-a.ov);
  if(!cand.length)return{error:'Wilayah tidak dapat ditentukan: jumlah baris komoditas file RH ('+cnt+') tidak sama dengan jumlah komoditas wilayah mana pun di sheet NK.'};
  if(cand.length>1&&cand[0].ov===cand[1].ov)return{error:'Wilayah tidak dapat ditentukan: jumlah baris komoditas file RH ('+cnt+') sama untuk lebih dari satu wilayah ('+cand.map(c=>c.reg.t).join(', ')+') dan kodenya tidak membedakan.'};
  const reg=cand[0].reg,U=NKD.rows.find(r=>T0(r.cn).includes(reg.k)&&r.f===0);
  if(!U)return{error:'Baris UMUM untuk '+reg.t+' tidak ditemukan di sheet NK.'};
  let Y=null;
  NKD.months.forEach(mm=>{
    const y=+mm.slice(0,4),m=+mm.slice(5,7);if(m!==M)return;
    const pi=NKD.months.indexOf((M===1?y-1:y)+'-'+pad2(M===1?12:M-1));
    if(pi>=0&&U.v[pi]!=null&&(Y==null||y>Y))Y=y;
  });
  if(Y==null)return{error:'NK bulan sebelum '+BLN[M-1]+' belum tersedia di sheet NK, sehingga tahun perhitungan tidak dapat ditentukan.'};
  return{rh,reg,M,Y};
}
const T0=x=>String(x==null?'':x).toLowerCase();

function asemRender(){
  const el=$('#asemv'),n=S.sheets.find(x=>x.trim().toLowerCase()==='nk');
  if(!n){el.innerHTML='<div class="card msg">Sheet NK tidak ditemukan di file series inflasi.</div>';return}
  if(!okS(n)){
    el.innerHTML='<div class="card">'+SPIN+'</div>';
    getS(n,()=>{if(S.view==='asem')asemRender()},e=>{if(S.view==='asem')el.innerHTML='<div class="card msg">'+h(e)+'</div>'});
    return;
  }
  asemDraw(S.ac[n]);
}
function asemDraw(NKD){
  const el=$('#asemv'),A=S.as;
  el.innerHTML=`<div class="card"><h2>Hitung Asem</h2><p class="sub">Hitung angka sementara inflasi umum dari file RH per komoditas dan data NK pada file series inflasi. Wilayah dan bulan dibaca otomatis dari file RH.</p>
  <div class="steps">
   <div class="st"><span class="no">1</span><div><b>Unggah file RH</b> (Microsoft Excel)<div style="margin-top:8px"><input type="file" id="rhf" accept=".xlsx,.xls,.xlsm"></div><div class="sub" id="rhi" style="margin-top:6px">${A.fname?h('Berkas: '+A.fname):'Belum ada berkas.'}</div></div></div>
   <div class="st"><span class="no">2</span><div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" id="ashit">Hitung</button><button class="btn" id="asclr" style="padding:9px 18px;font-size:14px">Bersihkan LK</button></div></div></div>
  </div></div><div id="asres"></div>`;
  $('#rhf').onchange=e=>{
    const f=e.target.files[0];if(!f)return;
    if(typeof XLSX==='undefined'){alert('Pustaka Excel belum termuat. Muat ulang halaman lalu coba lagi.');return}
    $('#rhi').textContent='Membaca '+f.name+'…';
    const rd=new FileReader();
    rd.onload=ev=>{try{
      const wb=XLSX.read(new Uint8Array(ev.target.result),{type:'array'});
      A.sheets=wb.SheetNames.map(name=>({name,rows:XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,raw:true,defval:''})}));
      A.fname=f.name;A.res=null;$('#asres').innerHTML='';const d=asemDetect(NKD,A.sheets);$('#rhi').textContent='Berkas: '+f.name+' · '+(d.error?d.error:'terdeteksi '+d.reg.t+', '+BLN[d.M-1]+' '+d.Y);
    }catch(err){A.sheets=null;A.fname='';$('#rhi').textContent='File tidak bisa dibaca: '+(err.message||err)}};
    rd.onerror=()=>{$('#rhi').textContent='File tidak bisa dibaca.'};
    rd.readAsArrayBuffer(f);
  };
  $('#asclr').onclick=()=>{S.as={sheets:null,fname:'',res:null};asemDraw(NKD);window.scrollTo({top:0,behavior:'smooth'})};
  $('#ashit').onclick=()=>{
    const box=$('#asres');
    if(!A.sheets){box.innerHTML='<div class="card msg">Unggah file RH (Excel) terlebih dahulu.</div>';return}
    const d=asemDetect(NKD,A.sheets);
    if(d.error){A.res=null;box.innerHTML='<div class="card msg" style="color:var(--up);font-weight:600">⚠ '+h(d.error)+'</div>';return}
    const r=asemCompute(NKD,d.rh,d.reg,d.M,d.Y);
    if(r.error){A.res=null;box.innerHTML='<div class="card msg">'+h(r.error)+'</div>';return}
    A.res=r;asemResult();
  };
  if(A.res)asemResult();
}
function asemResult(){
  const r=S.as.res,box=$('#asres');if(!r)return;
  const sg=x=>x==null?'–':`<span style="color:${x>0?'var(--up)':x<0?'var(--down)':'inherit'};font-weight:600">${x>0?'▲ ':x<0?'▼ ':''}${fx(x,2)}</span>`;
  const per=BLN[r.M-1]+' '+r.Y,warns=[...r.rhWarns,...r.warns];
  box.innerHTML=`<div class="card" style="margin-top:12px"><div class="head"><div><h2>Angka Sementara Inflasi Umum ${h(r.reg.t)} ${per}</h2><p class="sub">Dihitung dari NK ${BLN[r.pm-1]} ${r.py} dan RH per komoditas.</p></div><button class="btn" id="asdl">Unduh Excel</button></div>
  <div class="tbl"><table><thead><tr><th>Wilayah</th><th>Periode</th><th class="n">IHK Umum</th><th class="n">MtM (%)</th><th class="n">YtD (%)</th><th class="n">YoY (%)</th></tr></thead><tbody><tr><td class="nm">${h(r.reg.t)}</td><td>${per}</td><td class="n"><b>${fx(r.ihk,2)}</b></td><td class="n">${sg(r.mtm)}</td><td class="n">${sg(r.ytd)}</td><td class="n">${sg(r.yoy)}</td></tr></tbody></table></div>
  <div class="sec" style="margin-top:16px">Rincian perhitungan</div>
  <div class="tbl"><table><tbody>
   <tr><td>NK Umum ${per} (jumlah NK komoditas)</td><td class="n">${fx(r.nkUmum,0)}</td></tr>
   <tr><td>NK Umum Dasar</td><td class="n">${fx(r.dasar,0)}</td></tr>
   <tr><td>IHK Umum ${BLN[r.pm-1]} ${r.py}</td><td class="n">${fx(r.ihkP,2)}</td></tr>
   <tr><td>IHK Umum Desember ${r.Y-1}</td><td class="n">${fx(r.ihkD,2)}</td></tr>
   <tr><td>IHK Umum ${BLN[r.M-1]} ${r.Y-1}</td><td class="n">${fx(r.ihkA,2)}</td></tr>
   <tr><td>Jumlah komoditas dihitung</td><td class="n">${r.rows.length}</td></tr>
  </tbody></table></div>
  ${r.info.length?`<p class="sub" style="margin-top:10px">${r.info.map(h).join('<br>')}</p>`:''}
  ${warns.length?`<div class="sec up" style="margin-top:12px">Catatan</div><ul class="sub" style="margin:4px 0 0 18px">${warns.map(w=>`<li>${h(w)}</li>`).join('')}</ul>`:''}
  ${r.missing.length?`<details style="margin-top:8px"><summary class="sub" style="cursor:pointer">Komoditas tanpa RH di file (${r.missing.length})</summary><p class="sub">${r.missing.map(h).join('<br>')}</p></details>`:''}</div>`;
  $('#asdl').onclick=dlAsem;
}
function dlAsem(){
  const r=S.as.res;if(!r)return;
  if(typeof XLSX==='undefined'){alert('Pustaka Excel belum termuat. Muat ulang halaman lalu coba lagi.');return}
  const per=BLN[r.M-1]+' '+r.Y;
  const a=[['Angka Sementara Inflasi Umum '+r.reg.t+' '+per],[],['Wilayah','Periode','IHK Umum','MtM (%)','YtD (%)','YoY (%)'],[r.reg.t,per,r.ihk,r.mtm,r.ytd,r.yoy],[],
    ['NK Umum '+per,r.nkUmum],['NK Umum Dasar',r.dasar],['IHK Umum '+BLN[r.pm-1]+' '+r.py,r.ihkP],['IHK Umum Desember '+(r.Y-1),r.ihkD],['IHK Umum '+BLN[r.M-1]+' '+(r.Y-1),r.ihkA]];
  const b=[['Kode','Komoditas','NK '+BLN[r.pm-1]+' '+r.py,'RH','NK '+per,'Keterangan'],...r.rows.map(x=>[x.k,x.n,x.prev,x.rh,x.now,x.note])];
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),'Ringkasan');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(b),'Per komoditas');
  XLSX.writeFile(wb,'hitung-asem-'+r.reg.t.replace(/[^\w]+/g,'-')+'-'+r.Y+'-'+pad2(r.M)+'.xlsx');
}
/* ===== akhir Hitung Asem ===== */

/* ===== Tab Fenomena: pemicu & penghambat inflasi, dibanding antarwilayah dan antarwaktu ===== */
function fenRender(){
  const el=$('#fenv');
  if(!S.fen){
    el.innerHTML='<div class="card">'+SPIN+'</div>';
    backend.run.withSuccessHandler(d=>{S.fen=d;if(S.view==='fen')fenRender()}).withFailureHandler(e=>{S.fen={error:'Data fenomena belum bisa dimuat: '+(e.message||e)+'. Pastikan skrip punya akses ke spreadsheet fenomena.'};if(S.view==='fen')fenRender()}).getFenomena();
    return;
  }
  if(S.fen.error){el.innerHTML='<div class="card msg">'+h(S.fen.error)+'</div>';return}
  fenDraw();
}
function fenYM(n){
  const m=String(n).trim().toLowerCase().match(/^([a-z]{3,})[a-z]*[\s'\-\/]*(\d{2}|\d{4})$/);if(!m)return null;
  const mo={jan:1,feb:2,mar:3,apr:4,mei:5,may:5,jun:6,jul:7,agu:8,agt:8,aug:8,sep:9,okt:10,oct:10,nov:11,des:12,dec:12}[m[1].slice(0,3)];
  if(!mo)return null;return{y:m[2].length===2?2000+ +m[2]:+m[2],m:mo};
}
function fenDraw(){
  const el=$('#fenv'),P=S.fen.periods.map(p=>({...p,ym:fenYM(p.name)})),names=P.map(p=>p.name),cities=[...new Set(P.flatMap(p=>p.cities.map(c=>c.city)))];

  const withData=P.filter(p=>p.cities.length),lastD=withData[withData.length-1]||P[P.length-1];
  if(!names.includes(S.fp))S.fp=lastD.name;
  if(!cities.includes(S.fc))S.fc=cities[0];
  S.fpc=(S.fpc||cities).filter(c=>cities.includes(c));if(!S.fpc.length)S.fpc=[...cities];
  const yrs=[...new Set(P.filter(p=>p.ym).map(p=>String(p.ym.y)))].sort();
  if(!S.fy||!S.fmn){if(lastD.ym){S.fmn=[lastD.ym.m];S.fy=yrs.filter(y=>+y<=lastD.ym.y).slice(-2)}else{S.fmn=[1];S.fy=yrs.slice(-1)}}
  S.fy=S.fy.filter(y=>yrs.includes(y));if(!S.fy.length)S.fy=yrs.slice(-1);
  const wil=S.fm==='wil',esc=x=>h(x).replace(/'/g,'&#39;');
  const chips=(arr,sel,attr)=>arr.map(x=>`<button class="ch" ${attr}="${esc(x)}" aria-pressed="${sel.includes(x)}">${h(x)}</button>`).join('');
  let per=P.filter(p=>p.ym&&S.fy.includes(String(p.ym.y))&&S.fmn.includes(p.ym.m)),fnote='';
  if(per.length>6){fnote=`<p class="sub" style="margin:8px 0 0;color:var(--nutmeg)">Dipilih ${per.length} periode, hanya 6 periode terbaru yang ditampilkan. Kurangi tahun atau bulan untuk melihat yang lain.</p>`;per=per.slice(-6)}
  if(!wil&&!per.length)fnote=`<p class="sub" style="margin:8px 0 0;color:var(--nutmeg)">Tidak ada sheet untuk kombinasi tahun dan bulan ini.</p>`;
  const ctlH=`<div class="card"><div class="bar" style="margin:0"><div class="seg" id="fm" role="group" aria-label="Jenis perbandingan"><button data-m="wil" aria-pressed="${wil}">Antarwilayah</button><button data-m="waktu" aria-pressed="${!wil}">Antarwaktu</button></div>
    ${wil?`<label class="sub" for="fp" style="margin:0">Waktu</label><select id="fp">${P.map(p=>`<option value="${esc(p.name)}">${h(p.name)}${p.cities.length?'':' (belum ada data)'}</option>`).join('')}</select>`
         :`<label class="sub" for="fc" style="margin:0">Kabupaten/Kota</label><select id="fc">${cities.map(n=>`<option value="${esc(n)}">${h(n)}</option>`).join('')}</select>`}
    <div class="grow"></div><button class="btn" id="fdl">Unduh Excel</button></div>
    ${wil?`<div class="sub" style="margin:10px 0 6px">Kabupaten/Kota yang dibandingkan</div><div class="pick" id="fpk" role="group">${chips(cities,S.fpc,'data-c')}<button class="ch" id="fall">Pilih semua</button></div>`
    :`<div class="sub" style="margin:10px 0 6px">Tahun</div><div class="pick" id="fyr" role="group">${chips(yrs,S.fy,'data-y')}<button class="ch" id="fyall">Semua tahun</button></div>
    <div class="sub" style="margin:10px 0 6px">Bulan</div><div class="pick" id="fmo" role="group">${MN.map((t,i)=>`<button class="ch" data-m="${i+1}" aria-pressed="${S.fmn.includes(i+1)}">${t}</button>`).join('')}<button class="ch" id="fmall">Semua bulan</button></div>${fnote}`}</div>`;
  const units=wil?S.fpc.map(c=>{const p=P.find(x=>x.name===S.fp);return{t:c,s:p.title||p.name,w:S.fp,c,n:p.note,d:(p.cities.find(x=>x.city===c)||{}).rows}}):
    per.map(p=>({t:p.name,s:S.fc,w:p.name,c:S.fc,n:p.note,d:(p.cities.find(x=>x.city===S.fc)||{}).rows}));
  S.fenShown=units;
  const num=(x,d)=>x==null||x===''?'–':`<span style="color:${x>0?'var(--up)':x<0?'var(--down)':'inherit'}">${(+x).toLocaleString('id-ID',{minimumFractionDigits:2,maximumFractionDigits:d})}</span>`;
  const sec=(rows,t,cls,ttl)=>{
    const L=rows.filter(r=>r.t===t);
    return`<div class="sec ${cls}">${ttl}</div>`+(L.length?`<div class="tbl"><table><thead><tr><th>#</th><th>Komoditas dan fenomena</th><th class="n">Inflasi (%)</th><th class="n">Andil</th></tr></thead><tbody>${L.map((r,i)=>{const on=S.fhl&&S.fhl===r.n.toLowerCase()?'on':'';return`<tr><td>${i+1}</td><td class="nm hl ${on}" data-n="${esc(r.n.toLowerCase())}">${h(r.n)}${r.fen?`<span class="lv fen">${h(r.fen)}</span>`:''}</td><td class="n">${num(r.inf,2)}</td><td class="n">${num(r.an,4)}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="sub">Tidak ada data.</div>');
  };
  const card=u=>`<div class="card"><h2>${h(u.t)}</h2><p class="sub">${h(u.s)}</p>${u.d&&u.d.length?sec(u.d,'pemicu','up','Pemicu inflasi')+sec(u.d,'penghambat','down','Penghambat inflasi'):'<div class="msg">Tidak ada data untuk pilihan ini.'+(u.n?'<br><small>'+h(u.n)+'</small>':'')+'</div>'}</div>`;
  el.innerHTML=ctlH+'<div class="fgrid">'+units.map(card).join('')+'</div>';
  document.querySelectorAll('#fm button').forEach(b=>b.onclick=()=>{S.fm=b.dataset.m;fenDraw()});
  if($('#fp')){$('#fp').value=S.fp;$('#fp').onchange=e=>{S.fp=e.target.value;fenDraw()}}
  if($('#fc')){$('#fc').value=S.fc;$('#fc').onchange=e=>{S.fc=e.target.value;fenDraw()}}
  document.querySelectorAll('#fpk .ch[data-c]').forEach(b=>b.onclick=()=>{const c=b.dataset.c,i=S.fpc.indexOf(c);if(i>=0){if(S.fpc.length>1)S.fpc.splice(i,1)}else S.fpc.push(c);S.fpc=cities.filter(x=>S.fpc.includes(x));fenDraw()});
  const tog=(arr,v)=>{const i=arr.indexOf(v);if(i>=0){if(arr.length>1)arr.splice(i,1)}else arr.push(v)};
  document.querySelectorAll('#fyr .ch[data-y]').forEach(b=>b.onclick=()=>{tog(S.fy,b.dataset.y);fenDraw()});
  document.querySelectorAll('#fmo .ch[data-m]').forEach(b=>b.onclick=()=>{tog(S.fmn,+b.dataset.m);fenDraw()});
  if($('#fyall'))$('#fyall').onclick=()=>{S.fy=[...yrs];fenDraw()};
  if($('#fmall'))$('#fmall').onclick=()=>{S.fmn=MN.map((_,i)=>i+1);fenDraw()};
  if($('#fall'))$('#fall').onclick=()=>{S.fpc=[...cities];fenDraw()};
  document.querySelectorAll('td.hl[data-n]').forEach(t=>t.onclick=()=>{const k=t.dataset.n;S.fhl=S.fhl===k?null:k;fenDraw()});
  $('#fdl').onclick=dlFen;
}
function dlFen(){
  if(typeof XLSX==='undefined'){alert('Pustaka Excel belum termuat. Muat ulang halaman lalu coba lagi.');return}
  const a=[['Waktu','Kabupaten/Kota','Jenis','Peringkat','Komoditas','Inflasi (%)','Andil','Fenomena']];
  (S.fenShown||[]).forEach(u=>{const c={};(u.d||[]).forEach(r=>{c[r.t]=(c[r.t]||0)+1;a.push([u.w,u.c,r.t==='pemicu'?'Pemicu':'Penghambat',c[r.t],r.n,r.inf,r.an,r.fen])})});
  const ws=XLSX.utils.aoa_to_sheet(a);ws['!cols']=[{wch:10},{wch:18},{wch:12},{wch:9},{wch:28},{wch:11},{wch:10},{wch:80}];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Fenomena');
  XLSX.writeFile(wb,'fenomena-'+(S.fm==='wil'?S.fp:S.fc).replace(/[^\w]+/g,'-')+'.xlsx');
}
function save(url,name){const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove()}
function dlChart(ch,name){
  if(!ch)return;
  const src=ch.canvas,c=document.createElement('canvas'),d=2;
  const compare=ch===S.chart2,heading=compare?$('#ctitle').textContent:$('#trendTitle').textContent+' · '+nice(S.city);
  const data=ch.data.datasets.filter((t,i)=>ch.isDatasetVisible(i));
  const w=830,height=348,top=102;
  const plot=document.createElement('canvas');plot.width=w-56;plot.height=height;
  const options={...ch.config.options,responsive:false,devicePixelRatio:d,animation:false};
  const printChart=new Chart(plot,{type:ch.config.type,options,data:{labels:[...ch.data.labels],datasets:data.map(ds=>({...ds,data:[...ds.data]}))}});
 
  c.width=w*d;c.height=(height+top+(compare?0:data.length*26)+57)*d;
  const x=c.getContext('2d');x.scale(d,d);x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
  function write(t,y,size=14,color='#1a395b',left=28){
   x.font=`600 ${size}px Jakarta, sans-serif`;x.fillStyle=color;x.fillText(t,left,y,w-left-24)
  }
  write(heading,45,23);write(ch.data.labels[0]+' – '+ch.data.labels.at(-1)+(compare?' · '+$('#csub2').textContent.split(' · ')[0]:'')+(S.view==='ihk'?' · 2022 = 100':''),74,15,'#446a8e');
  x.drawImage(plot,28,top,w-56,height);printChart.destroy();
  if(!compare)data.forEach((ds,i)=>{const y=height+top+24+i*26;x.fillStyle=ds.borderColor;x.fillRect(31,y-10,15,5);write(ds.label,y,14,'#154377',55)});
  write('Sumber data · BPS Provinsi Maluku',c.height/d-20,12,'#56718f');
  save(c.toDataURL('image/png'),name+'-'+S.view+'-'+S.d.months[S.end]+'.png')
}
function dlChartXlsx(ch,name,tsel){
  if(!ch)return;
  if(typeof XLSX==='undefined'){alert('Pustaka Excel belum termuat. Muat ulang halaman lalu coba lagi.');return}
  const L=ch.data.labels,D=ch.data.datasets,t=($(tsel)||{}).textContent||name;
  const aoa=[['Periode',...D.map(d=>d.label)],...L.map((l,i)=>[l,...D.map(d=>d.data[i]==null?'':d.data[i])])];
  const ws=XLSX.utils.aoa_to_sheet(aoa);ws['!cols']=[{wch:12},...D.map(d=>({wch:Math.max(12,String(d.label).length+2)}))];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Data grafik');
  XLSX.writeFile(wb,name+'-'+t.replace(/[^\w]+/g,'-').replace(/^-|-$/g,'')+'-'+S.d.months[S.end]+'.xlsx');
}
function dlXlsx(kind){
  if(typeof XLSX==='undefined'){alert('Pustaka Excel belum termuat. Muat ulang halaman lalu coba lagi.');return}
  if(S.view==='komp')return dlKomp();
  const m=S.d.months,wb=XLSX.utils.book_new();
  if(kind==='cmp'){
    const rows=S.cmpShown||[],lb=S.cmpLabels||[],t=rows[0]?rows[0].r.n:'';
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Kode Wilayah','Wilayah','Komoditas','IHK '+lbl(m[S.end]),'MtM (%)','YtD (%)','YoY (%)'],...rows.map(x=>[x.r.c,cn(x.r),t,x.ihk,x.mtm,x.ytd,x.yoy])]),'Ringkasan');
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Kode Wilayah','Wilayah',...lb.map(lbl)],...rows.map(x=>[x.r.c,cn(x.r),...x.ser])]),MEAS[S.cm]+' bulanan');
    XLSX.writeFile(wb,'perbandingan-wilayah-'+S.cm+'-'+m[S.end]+'.xlsx');return;
  }
  if(S.view==='ihk'){
    const rows=S.shown||[];
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Kode','Kelompok / Subkelompok / Komoditas','Level','Kota','IHK '+lbl(m[S.end]),'Bobot'],...rows.map(x=>[x.r.k,x.r.n,LV[x.r.f]||'',cn(x.r),x.v,x.bb])]),'IHK');
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Kode','Komoditas','Kota',...m.map(lbl)],...rows.map(x=>[x.r.k,x.r.n,cn(x.r),...x.r.v])]),'Seri bulanan');
    XLSX.writeFile(wb,'ihk-'+m[S.end]+'.xlsx');return;
  }
  const rows=S.shown||[],t=TT[S.it],p=lbl(m[S.end]);
  const a=[['Kode','Kelompok / Subkelompok / Komoditas','Level','Kota','Inflasi '+t+' '+p+' (%)','Andil Inflasi '+t+' '+p],...rows.map(x=>[x.r.k,x.r.n,LV[x.r.f]||'',cn(x.r),x.inf,x.an])];
  const b=[['Kode','Komoditas','Kota',...S.I.months.map(lbl)],...rows.map(x=>[x.r.k,x.r.n,cn(x.r),...x.r.v])];
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),'Inflasi '+t);
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(b),'Seri bulanan');
  XLSX.writeFile(wb,'inflasi-'+S.it+'-'+m[S.end]+'.xlsx');
}


function toast(t){
 const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(toast.id);toast.id=setTimeout(()=>el.hidden=true,3800)
}
function modal(title,body){
 $('#dialogTitle').textContent=title;$('#bodyDialog').innerHTML=body;$('#dialog').showModal()
}
// Pembaruan otomatis. Hanya dijalankan saat halaman terlihat.
const refreshMs=5*60*1000;
const syncState={
 series:{title:'Seri inflasi'},events:{title:'Fenomena'},
 busy:false, offlineLabel:'', started:0, updated:false
};
function latestPeriod(d,city){
 const row=d?.rows.find(r=>r.f===0&&cn(r)===city);
 return row?d.months[row.v.findLastIndex(Number.isFinite)]:null
}
function lastEvent(d){
 return d?.periods?.filter(p=>p.cities?.length).at(-1)?.name
}
function verifySeries(data,previous={}){
 const ihk=data.IHK;
 if(!ihk?.months?.length||!ihk.rows?.length)throw Error('IHK');
 const cities=[...new Set(S.d.rows.filter(r=>r.f===0).map(cn))];
 for(const [name,d] of Object.entries(data)){
  if(!Array.isArray(d?.rows)||!d.rows.length||!d.months?.length||
     d.months.some((m,i)=>!/^\d{4}-(0[1-9]|1[012])$/.test(m)||(i&&m<=d.months[i-1]))||
     !d.rows.every(r=>r.n&&r.cn&&r.v?.length===d.months.length&&r.v.every(n=>n===null||Number.isFinite(n))))throw Error(name);
  const prior=previous[name]||S.ac[inm(name.toLowerCase())]||S.ac[name];
  const before=prior?.rows?.length||0;
  // Hindari menggantikan satu seri dengan unduhan terpotong atau tabel kosong.
  if(before && d.rows.length<before*0.9)throw Error(name);
  for(const city of cities){
   const next=latestPeriod(d,city);
   if(!next||next<(latestPeriod(prior,city)||''))throw Error(name)
  }
 }
}
function verifyEvents(f,previous=S.fen){
 if(!lastEvent(f)||!f.periods.every(p=>typeof p.name==='string'&&Array.isArray(p.cities)&&p.cities.every(c=>Array.isArray(c.rows)&&c.rows.length)))throw Error('fenomena');
 const before=previous?.periods?.filter(p=>p.cities.length).length||0;
 if(f.periods.filter(p=>p.cities.length).length<before*0.9)throw Error('fenomena')
}
function useSeries(data){
 const selected=S.d.months[S.end], follow=selected===latestPeriod(S.d,S.city);
 const prevNK=S.ac[inm('nk')];
 Object.assign(S.ac,data);
 S.d=data.IHK;S.cities=[...new Set(S.d.rows.map(cn))];
 if(!S.cities.includes(S.city))S.city=S.cities[0];
 S.pick=S.pick.filter(c=>S.cities.includes(c));if(!S.pick.length)S.pick=[...S.cities];
 const general=S.d.rows[um()];
 const j=S.d.months.indexOf(selected);
 S.end=follow||j<0||general.v[j]==null?general.v.findLastIndex(Number.isFinite):j;
 if(!S.d.rows.some(r=>cn(r)===S.city&&ck(r)===S.cmp))S.cmp=ck(general);
 S.K=S.I=S.A=S.B=S.kmodel=null;S.req={};S.bad={};
 $('#city').replaceChildren(...S.cities.map(c=>new Option(nice(c),c)));
 $('#city').value=S.city;
 $('#per').replaceChildren(...S.d.months.map((m,i)=>{
   const o=new Option(longMonth(m),String(i));o.disabled=general.v[i]==null;return o
 }).reverse());
 $('#per').value=S.end;S.resizeFilters();
 if(S.as.res&&prevNK!==S.ac[inm('nk')]&&JSON.stringify(prevNK?.rows)!==JSON.stringify(S.ac[inm('nk')]?.rows)){S.as.res=null;toast('Data NK diperbarui. Ketuk Hitung untuk menghitung ulang.')}
 kpis();
 if(S.view!=='fen')show()
}
function useEvents(data){
 if(S.fp===lastEvent(S.fen))S.fp=null;
 S.fen=data;
 if(S.view==='fen')fenRender()
}
function syncDate(t,short=false){
 if(!t)return 'Belum diperiksa';
 return new Date(t).toLocaleString('id-ID',short?{hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
}
function paintSync(){
 const a=syncState,off=!navigator.onLine,btn=$('#dataBtn'),pending=a.busy,fail=a.series.error||a.events.error;
 const last=Math.min(a.series.checked||0,a.events.checked||0);
 const badge=off?'offline':pending?'waiting':fail?'error':last?'ok':'local';
 const label=off?'Offline':pending?'Memeriksa data…':fail?'Sebagian data belum tersinkron':last?'Diperiksa '+syncDate(last,true):liveApps?'Google Sheets':snapshot?'Data impor':'Data bawaan';
 if(btn){
  btn.dataset.sync=badge;
  btn.title='Sinkronisasi data · '+label;
  btn.setAttribute('aria-label',btn.title)
 }
 $('#footstatus').textContent=[label,a.offlineLabel].filter(Boolean).join(' · ');
 if(!$('#syncSummary'))return;
 $('#syncSummary').innerHTML=['series','events'].map(k=>{
   const o=a[k],date=k==='series'?latestPeriod(S.d,S.city):lastEvent(S.fen);
   const event=k==='events'?fenYM(date||o.period):null;
   const period=k==='series'&&date?lbl(date):event?MN[event.m-1]+' '+event.y:date||o.period||'';
   const note=o.busy?'Sedang memeriksa…':o.error|| (o.checked?'Diperiksa '+syncDate(o.checked):liveApps?'Dibaca saat dibuka':snapshot?'Salinan impor':'Data bawaan');
   return '<div class="syncRow"><span class="syncTile">'+icon(k==='series'?'detail':'fen')+'</span><div><strong>'+o.title+'</strong><small'+(o.error?' class="warning"':'')+'>'+h(note)+'</small></div><b>'+h(period)+'</b></div>'
 }).join('');
 const now=$('#syncNow');
 now.disabled=pending||off;
 now.innerHTML=icon('refresh')+(off?'Menunggu internet':pending?'Memeriksa data…':'Perbarui sekarang');
 $('#syncMessage').textContent=off?'Data terakhir tetap tersedia. Pemeriksaan dilanjutkan saat tersambung.':pending?'Anda bisa menutup jendela ini.':fail?'Data terakhir tetap digunakan untuk sumber yang belum berhasil. Periksa koneksi dan izin baca Google Sheets.':a.storageError?'Data tampil, tetapi tidak dapat disimpan untuk mode offline.':last?'Kedua sumber berhasil diperiksa.':'';
}
function syncPanel(extra=''){
 modal('Sinkronisasi data',`<div class="syncIntro">${icon('refresh')} Otomatis setiap 5 menit</div>
 <p>Selama aplikasi terbuka dan aktif, perubahan di Google Sheets akan muncul di tabel dan grafik.</p>
 <div id="syncSummary"></div>
 <button type="button" class="btn pri" id="syncNow"></button><div role="status" id="syncMessage"></div>${extra}`);
 $('#syncNow').onclick=()=>runSync(true);paintSync()
}
async function runSync(force=false){
 const a=syncState;
 if(a.busy||!navigator.onLine||document.hidden||!S.d)return;
 a.started=Date.now();a.busy=true;a.updated=false;a.storageError=false;
 await Promise.all(['series','events'].map(async type=>{
  const o=a[type];o.busy=true;o.error='';paintSync();
  try{
   const changed=await refreshSource(type,force);
   if(changed)a.updated=true;
   o.checked=Date.now()
  }catch(e){
   const tab=['NK','IHK','Bobot','MtM','YtD','YoY','Andil MtM','Andil YtD','Andil YoY'].includes(e.message)?' ('+e.message+')':'';
   o.error='Gagal memeriksa'+tab+(o.checked?' · '+syncDate(o.checked):'')
  }finally{o.busy=false;paintSync()}
 }));
 a.busy=false;paintSync();
 if(a.updated&&!$('#dialog').open&&!S.as.res&&a.started-a.opened>15000)toast('Data dashboard diperbarui');
 if(force&&!a.updated&&!a.series.error&&!a.events.error&&!a.storageError&&$('#syncMessage'))$('#syncMessage').textContent='Sudah sesuai dengan Google Sheets.'
}
function startSync(){
 const a=syncState;
 if(a.active)return;a.active=true;a.opened=Date.now();
 const resume=()=>{if(!document.hidden&&Date.now()-a.started>=60000)runSync()};
 document.addEventListener('visibilitychange',resume);
 window.addEventListener('pageshow',resume);
 window.addEventListener('online',()=>{paintSync();runSync()});
 window.addEventListener('offline',paintSync);
 setInterval(()=>{if(Date.now()-a.started>=refreshMs-500)runSync()},10000);
 paintSync();
 if(liveApps)a.started=a.opened;else runSync()
}

$('#close').innerHTML=icon('close');$('#close').onclick=()=>$('#dialog').close();
$('#vw').dataset.view='ihk';$('#vw').innerHTML=Object.entries(names).map(([k,v])=>`<button data-v="${k}" aria-pressed="${k===S.view}">${icon(k)}<span class="wideName">${v}</span><span class="shortName">${({komp:'Komponen',cmp:'Wilayah',andil:'Andil',asem:'Asem'})[k]||v}</span></button>`).join('');
$('#allViews').onclick=()=>{
 modal('Menu dashboard',`<div id="menuList">${Object.entries(names).map(([k,t])=>`<button data-to="${k}" aria-pressed="${S.view===k}">${icon(k)}${t}${S.view===k?icon('check'):''}</button>`).join('')}</div>`);
 document.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>{$('#dialog').close();$('#vw [data-v="'+b.dataset.to+'"]').click()})
};
$('#source').innerHTML=icon('data')+'Sumber data · BPS Provinsi Maluku';
if(window.Chart){
 Chart.defaults.font.family='Jakarta, system-ui, sans-serif';
 Chart.defaults.font.size=11;Chart.defaults.color='#59708d';Chart.defaults.font.weight=500;
 Chart.defaults.animation=false
}
Promise.all([document.fonts.ready,prepareSource()]).then(()=>init()).catch(err);

