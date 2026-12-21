// Khusus pengguna yang diizinkan melihat spreadsheet. Jangan terbitkan di hosting umum.
const sumberSeri = '1mbrBaHpNfMWV6yCCg4ZF6LD7QIKtDMh7SWexDZMRuOE';
const sumberFenomena = '12SdA3_4gFVrgByyhXIZCoYZzHbmBKKwIDzxvHj4kx7M';
const tabs = ['IHK','MtM','YtD','YoY','Bobot','NK','Andil MtM','Andil YtD','Andil YoY'];
const googleBook=id=>'https://docs.google.com/spreadsheets/d/'+encodeURIComponent(id)+'/';
const options={cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'};
const fail=msg=>{throw new Error(msg)};
const txt=x=>String(x??'').trim();
const val=x=>Number.isFinite(x)?x:null;
function period(x){
 let year,month;
 if(typeof x==='number' && x>36525 && x<73050) {
  const d=new Date(Date.UTC(1899,11,30)+Math.round(x)*86400000);
  year=d.getUTCFullYear();month=d.getUTCMonth()+1;
 }else{
  const g=/^Date\((\d{4}),(\d{1,2}),/.exec(txt(x));
  const f=/^(\d{1,2})\/\d{1,2}\/(\d{4})$/.exec(txt(x));
  const iso=/^(\d{4})-(\d\d)(?:-\d\d)?$/.exec(txt(x));
  if(g){year=+g[1];month=+g[2]+1}
  else if(f){year=+f[2];month=+f[1]}
  else if(iso){year=+iso[1];month=+iso[2]}
 }
 return month>=1&&month<=12?year+'-'+String(month).padStart(2,'0'):null
}
function parseTable(sheet,table){
 const raw=table.rows,head=raw.findIndex(row=>row.c.some(c=>txt(c?.v).toLowerCase()==='nama komoditas'));
 if(head<0)fail('header');
 const cells=raw[head].c,keys=cells.map(c=>txt(c?.v).toLowerCase());
 const [ci,cn,ki,ni,fi]=['kode kota','nama kota','kode komoditas','nama komoditas','flag'].map(k=>keys.indexOf(k));
 if(Math.min(ci,cn,ki,ni,fi)<0)fail('kolom');
 const months=[],idx=[];
 for(let i=fi+1;i<cells.length;i++){
  const m=period(cells[i]?.v);
  if(m){months.push(m);idx.push(i)}
 }
 if(!months.length || months.some((m,i)=>i>0 && m<=months[i-1]))fail('periode');
 const di=['NK','Bobot'].includes(sheet)?(keys.findIndex(s=>s.includes('dasar'))): -1;
 // Google Visualization bisa mengosongkan header teks pada kolom Dasar numerik.
 const base=di>=0?di:(['NK','Bobot'].includes(sheet)&&idx[0]>fi+1?idx[0]-1:-1);
 if((base<0 && sheet==='NK') || (!['NK','Bobot'].includes(sheet)&&idx[0]!==fi+1))fail('dasar');
 const rows=[];
 for(let i=head+1;i<raw.length;i++){
  const cell=raw[i].c,n=txt(cell[ni]?.v);
  if(!n)continue;
  const r={c:txt(cell[ci]?.v),cn:txt(cell[cn]?.v),k:txt(cell[ki]?.v),n,f:Number(cell[fi]?.v),d:val(cell[base]?.v),v:idx.map(j=>val(cell[j]?.v))};
  if(!r.cn||!Number.isInteger(r.f))fail('baris');
  rows.push(r)
 }
 if(!rows.length || !rows.some(r=>r.f===0 && r.v.some(Number.isFinite)))fail('kosong');
 return {sheet,months,rows}
}
// Baca hanya respons data, tanpa menjalankan skrip dari jaringan.
// Tanda versi Google ada di awal respons. Hentikan unduhan yang tidak berubah.
async function readTab(name,previous,stamp){
 const url=new URL(googleBook(sumberSeri)+'gviz/tq');
 url.search=new URLSearchParams({sheet:name,headers:'0',tqx:'out:json',_ts:stamp});
 const res=await fetch(url,options);
 if(!res.ok)fail('HTTP');
 let body='';
 if(res.body?.getReader){
  const reader=res.body.getReader(),decoder=new TextDecoder();
  for(;;){
   const {value,done}=await reader.read();
   if(done)break;
   body+=decoder.decode(value,{stream:true});
   if(previous && body.length>=128){
    const prefix=body.slice(0,512).split('"table"')[0];
    if(/"status"\s*:\s*"ok"/.test(prefix)&&prefix.match(/"sig"\s*:\s*"(-?\d+)"/)?.[1]===previous){
     reader.cancel().catch(()=>{});return {version:previous}
    }
    previous=null
   }
   if(body.length>24*1024*1024)fail('ukuran')
  }
  body+=decoder.decode()
 }else body=await res.text();
 const start=body.indexOf('('),end=body.lastIndexOf(')');
 if(start<0||end<0)fail('respons');
 const d=JSON.parse(body.slice(start+1,end));
 if(d.status!=='ok'||!Array.isArray(d.table?.rows))fail('akses');
 return {version:d.sig?String(d.sig):'',value:parseTable(name,d.table)}
}
async function readSeries(prev,stamp){
 const queue=[...tabs],updates={},versions={};
 async function consume(){
  while(queue.length){
   const name=queue.shift();
   try{
    const {version,value}=await readTab(name,prev[name],stamp);
    if(value)updates[name]=value;
    versions[name]=version
   }catch{queue.length=0;fail(name)}
  }
 }
 await Promise.all([consume(),consume(),consume()]);
 return {versions,updates}
}
async function readEvents(stamp){
 const resp=await fetch(googleBook(sumberFenomena)+'export?format=xlsx&_ts='+stamp,options);
 if(!resp.ok)fail('akses');
 const bytes=new Uint8Array(await resp.arrayBuffer());
 if(bytes[0]!==80||bytes[1]!==75||bytes.byteLength>16*1024*1024)fail('format');
 if(typeof XLSX==='undefined')importScripts('./assets/xlsx.js');
 const opt={type:'array',cellFormula:false,cellText:false,cellHTML:false,dense:true};
 const sheets=XLSX.read(bytes,{...opt,bookSheets:true}).SheetNames.filter(n=>fenYM_(n));
 if(!sheets.length)fail('periode');
 const wb=XLSX.read(bytes,{...opt,sheets});
 const ss={getSheets:()=>sheets.map(n=>({
  getName:()=>n,getDataRange:()=>({getValues:()=>XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:'',blankrows:true})})
 }))};
 const result=parseFenomena(ss);
 if(!result?.periods?.some(p=>p.cities.length))fail('kosong');
 const ym=p=>{const {y,m}=fenYM_(p.name);return y*12+m};
 result.periods.sort((a,b)=>ym(a)-ym(b));
 return result
}
self.onmessage=async({data})=>{
 const {type,previous,stamp}=data;
 try{
  const result=type==='series'?await readSeries(previous,stamp):await readEvents(stamp);
  self.postMessage({type,result})
 }catch(e){self.postMessage({type,error:tabs.includes(e.message)?e.message:'sumber'})}
};

function parseFenomena(ss){
  // angka bisa tersimpan sebagai teks ("55,81" / "1.234,5" / "12%")
  const num = x => {
    if (typeof x === 'number') return isFinite(x) ? x : null;
    let t = String(x).replace(/[%\s ]/g, '');
    if (!t || !/\d/.test(t)) return null;
    if (t.indexOf(',') >= 0 && t.indexOf('.') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    else if (t.indexOf(',') >= 0) t = t.replace(',', '.');
    const n = Number(t);
    return isFinite(n) ? n : null;
  };
  const periods = [];
  ss.getSheets().forEach(sh => {
    const name = sh.getName();
    const v = sh.getDataRange().getValues();
    const any = v.some(r => r.some(c => String(c).trim() !== ''));
    if (!any) { periods.push({ name: name, title: '', cities: [], note: 'Sheet "' + name + '" masih kosong di spreadsheet.' }); return; }
    const hr = v.findIndex(r => r.some(c => String(c).trim().toLowerCase().indexOf('komoditas') === 0));
    if (hr < 0) { periods.push({ name: name, title: '', cities: [], note: 'Header "Komoditas" tidak ditemukan di sheet "' + name + '".' }); return; }
    let title = '';
    for (let i = 0; i < hr && !title; i++) {
      const c = v[i].map(x => String(x).trim()).find(x => x.length > 15);
      if (c) title = c;
    }
    const head = v[hr].map(c => String(c).trim().toLowerCase());
    const starts = [];
    head.forEach((t, i) => { if (t.indexOf('komoditas') === 0) starts.push(i); });
    const cities = [];
    starts.forEach((c0, gi) => {
      const end = gi + 1 < starts.length ? starts[gi + 1] : head.length;
      const find = re => { for (let i = c0; i < end; i++) if (re.test(head[i])) return i; return -1; };
      const ci = find(/inflasi/), ai = find(/andil/), fi = find(/fenomena/);
      let city = '';
      for (let up = 1; up <= 3 && !city && hr - up >= 0; up++)
        for (let i = c0; i < end && !city; i++) {
          const t = String(v[hr - up][i]).trim();
          if (t && t.length <= 40) city = t;
        }
      if (!city) city = 'Wilayah ' + (gi + 1);
      const rows = [];
      let block = 0, got = false, maxBlock = 0;
      for (let r = hr + 1; r < v.length; r++) {
        const n = String(v[r][c0]).trim();
        if (!n) { if (got) { block++; got = false; } continue; }
        got = true;
        const an = ai >= 0 ? num(v[r][ai]) : null;
        const inf = ci >= 0 ? num(v[r][ci]) : null;
        if (an == null && inf == null) continue;   // baris catatan, bukan data
        maxBlock = Math.max(maxBlock, block);
        rows.push({ b: block, n: n, inf: inf, an: an, fen: fi >= 0 ? String(v[r][fi]).trim() : '' });
      }
      rows.forEach(o => {
        o.t = maxBlock >= 1 ? (o.b === 0 ? 'pemicu' : 'penghambat') : ((o.an != null ? o.an : o.inf) < 0 ? 'penghambat' : 'pemicu');
        delete o.b;
      });
      if (rows.length) cities.push({ city: city, rows: rows });
    });
    periods.push({ name: name, title: title, cities: cities, note: cities.length ? '' : 'Header ditemukan di sheet "' + name + '", tetapi belum ada baris komoditas berisi angka inflasi/andil.' });
  });
  if(!periods.some(p=>p.cities.length)) fail('fenomena');
  applyTambahan_(periods);
  if (!periods.some(p => p.cities.length)) return { error: 'Belum ada data fenomena yang bisa dibaca di spreadsheet fenomena.' };
  return { periods: periods };
}

/**
 * Cadangan data fenomena yang belum terisi di spreadsheet. Dipakai HANYA jika sheet bulan
 * tersebut kosong/tidak terbaca; bila sheet-nya sudah berisi, data sheet yang dipakai.
 * Agustus 2024 dan Agustus 2026 disalin dari tangkapan layar (periksa kembali angkanya).
 */
const FENOMENA_TAMBAHAN = [
  {
    "y": 2024,
    "m": 8,
    "title": "ANDIL DAN FENOMENA KOMODITAS PEMICU DAN PENGHAMBAT INFLASI Agustus (MtM)",
    "cities": [
      {
        "city": "Ambon",
        "rows": [
          {
            "t": "pemicu",
            "n": "IKAN MUMAR",
            "inf": 20.07,
            "an": 0.12,
            "fen": "cuaca tidak bersahabat sehingga nelayan dan kapal penangkap ikan tidak melaut sehingga stok ikan segar di pasar berkurang"
          },
          {
            "t": "pemicu",
            "n": "ANGKUTAN UDARA",
            "inf": 2.68,
            "an": 0.08,
            "fen": "terjadi kenaikan disebabkan adanya kenaikan harga avtur"
          },
          {
            "t": "pemicu",
            "n": "CABAI RAWIT",
            "inf": 44.6,
            "an": 0.08,
            "fen": "stok kurang di pasaran karena pasokan dari sentra produksi yang ada di kota ambon maupun dari daerah seram sedikit, ditambah pasokan dari luar maluku juga belum masuk"
          },
          {
            "t": "pemicu",
            "n": "IKAN KOMU",
            "inf": 26.05,
            "an": 0.06,
            "fen": "cuaca tidak bersahabat sehingga nelayan dan kapal penangkap ikan tidak melaut sehingga stok ikan segar di pasar berkurang"
          },
          {
            "t": "pemicu",
            "n": "TARIF CHECK UP",
            "inf": 33.33,
            "an": 0.05,
            "fen": "terjadi kenaikan pada tarif check up di dokter praktek"
          },
          {
            "t": "penghambat",
            "n": "TOMAT",
            "inf": -46.09,
            "an": -0.14,
            "fen": "stok dari sentra produksi di luar pulau ambon dan dari makassar dan Surabaya sudah masuk di pasar"
          },
          {
            "t": "penghambat",
            "n": "KANGKUNG",
            "inf": -21.91,
            "an": -0.1,
            "fen": "stok melimpah di pasaran, karena ada panen lokal dari beberapa sentra produksi di kota ambon"
          },
          {
            "t": "penghambat",
            "n": "BAYAM",
            "inf": -30.98,
            "an": -0.05,
            "fen": "stok melimpah di pasaran, karena ada panen lokal dari beberapa sentra produksi di kota ambon"
          },
          {
            "t": "penghambat",
            "n": "BAWANG MERAH",
            "inf": -13.41,
            "an": -0.05,
            "fen": "stok bawang sudah kembali normal hal ini disebabkan karena adanya pasokan bawang di beberapa daerah produsen bawang yang ada di pulau jawa, sumatera, sulawesi dan NTB"
          },
          {
            "t": "penghambat",
            "n": "SAWI HIJAU",
            "inf": -30.68,
            "an": -0.04,
            "fen": "stok melimpah di pasaran, karena ada panen lokal dari beberapa sentra produksi di kota ambon"
          }
        ]
      },
      {
        "city": "Tual",
        "rows": [
          {
            "t": "pemicu",
            "n": "ANGKUTAN UDARA",
            "inf": 9.71,
            "an": 0.17,
            "fen": "kenaikan harga avtur. https://onesolution.pertamina.com/ Harga"
          },
          {
            "t": "pemicu",
            "n": "CABAI RAWIT",
            "inf": 5.66,
            "an": 0.04,
            "fen": "cabai rawit segar harga naik, sedangkan cabai rawit dari luar harga stabil, panen dari petani lebih sedikit"
          },
          {
            "t": "pemicu",
            "n": "SAWI HIJAU",
            "inf": 22.96,
            "an": 0.04,
            "fen": "panen lebih sedikit dibanding bulan sebelumnya, stok lebih sedikit di pasar dibanding sebelumnya"
          },
          {
            "t": "pemicu",
            "n": "BENSIN",
            "inf": 1.05,
            "an": 0.04,
            "fen": "pertamax naik secara nasional"
          },
          {
            "t": "pemicu",
            "n": "KACANG PANJANG",
            "inf": 40.01,
            "an": 0.03,
            "fen": "panen lebih sedikit dibanding bulan sebelumnya, stok lebih sedikit di pasar dibanding sebelumnya"
          },
          {
            "t": "penghambat",
            "n": "IKAN MUMAR",
            "inf": -8.51,
            "an": -0.16,
            "fen": "stok dipasar banyak, sedang musimnya ikan jenis ini"
          },
          {
            "t": "penghambat",
            "n": "IKAN SIKUDA",
            "inf": -9.56,
            "an": -0.14,
            "fen": "stok dipasar banyak, sedang musimnya ikan jenis ini"
          },
          {
            "t": "penghambat",
            "n": "TOMAT",
            "inf": -36.99,
            "an": -0.13,
            "fen": "pasokan yang masuk pasar melimpah, stok dipasar banyak"
          },
          {
            "t": "penghambat",
            "n": "IKAN LOLOSI",
            "inf": -15.04,
            "an": -0.08,
            "fen": "stok dipasar banyak, sedang musimnya ikan jenis ini"
          },
          {
            "t": "penghambat",
            "n": "BAWANG MERAH",
            "inf": -10.42,
            "an": -0.08,
            "fen": "pasokan yang masuk pasar melimpah, stok dipasar banyak"
          }
        ]
      },
      {
        "city": "Maluku Tengah",
        "rows": [
          {
            "t": "pemicu",
            "n": "CABAI MERAH",
            "inf": 80.51,
            "an": 0.53,
            "fen": "Stok sedikit dipasar, diakibatkan hasil panen dari Produsen di SUT Seti sedikit karena kemarau"
          },
          {
            "t": "pemicu",
            "n": "CABAI RAWIT",
            "inf": 28.19,
            "an": 0.25,
            "fen": "Stok sedikit dipasar, diakibatkan hasil panen dari Produsen di SUT Seti sedikit karena kemarau"
          },
          {
            "t": "pemicu",
            "n": "NASI DENGAN LAUK",
            "inf": 6.51,
            "an": 0.21,
            "fen": "dibeberapa responden mengalami kenaikan harga nasi dengan lauk"
          },
          {
            "t": "pemicu",
            "n": "KOPI BUBUK",
            "inf": 10.56,
            "an": 0.08,
            "fen": "Dari distribusi mengalami kenaikan sehingga responden menaikan harga"
          },
          {
            "t": "pemicu",
            "n": "SHAMPO",
            "inf": 14.52,
            "an": 0.08,
            "fen": "Dari distribusi mengalami kenaikan sehingga responden menaikan harga"
          },
          {
            "t": "penghambat",
            "n": "TOMAT",
            "inf": -39.63,
            "an": -0.46,
            "fen": "Panen yang melimpah sehingga harga tomat mengalami penurunan harga"
          },
          {
            "t": "penghambat",
            "n": "SAWI HIJAU",
            "inf": -42.65,
            "an": -0.4,
            "fen": "hasil Panen banyak, sehingga harga juga mengalami penurunan"
          },
          {
            "t": "penghambat",
            "n": "KANGKUNG",
            "inf": -20.72,
            "an": -0.34,
            "fen": "hasil Panen banyak, sehingga harga juga mengalami penurunan"
          },
          {
            "t": "penghambat",
            "n": "BAWANG MERAH",
            "inf": -12.51,
            "an": -0.18,
            "fen": "Mengalami penurunan dikarenakan stok dipasar sudah mulai mengalami kenaikan, sehingga harga bawang merah mengalami penurunan harga"
          },
          {
            "t": "penghambat",
            "n": "BAYAM",
            "inf": -34.08,
            "an": -0.16,
            "fen": "hasil Panen banyak, sehingga harga juga mengalami penurunan"
          }
        ]
      }
    ]
  },
  {
    "y": 2026,
    "m": 8,
    "title": "ANDIL DAN FENOMENA KOMODITAS PEMICU DAN PENGHAMBAT INFLASI Agustus (MtM)",
    "cities": [
      {
        "city": "Maluku Tengah",
        "rows": [
          {
            "t": "pemicu",
            "n": "KANGKUNG",
            "inf": 45.32,
            "an": 0.54,
            "fen": "Pasokan ke pasar sedikit akibat dari musim kemarau panjang yang mempengaruhi hasil panen petani"
          },
          {
            "t": "pemicu",
            "n": "SAWI HIJAU",
            "inf": 77.51,
            "an": 0.25,
            "fen": "Pasokan ke pasar sedikit akibat dari musim kemarau panjang yang mempengaruhi hasil panen petani"
          },
          {
            "t": "pemicu",
            "n": "IKAN LAYANG/ IKAN BENGGOL",
            "inf": 9.55,
            "an": 0.2,
            "fen": "Pasokan yang masuk kepasar sedikit, hasil tangkapan nelayan kurang untuk jenis ikan ini dipengaruhi musim angin dan gelombang yang terjadi"
          },
          {
            "t": "pemicu",
            "n": "KACANG PANJANG",
            "inf": 97.74,
            "an": 0.18,
            "fen": "Pasokan ke pasar sedikit akibat dari musim kemarau panjang yang mempengaruhi hasil panen petani"
          },
          {
            "t": "pemicu",
            "n": "CABAI RAWIT",
            "inf": 26.14,
            "an": 0.15,
            "fen": "Pasokan ke pasar sedikit akibat dari musim kemarau panjang yang mempengaruhi hasil panen petani"
          },
          {
            "t": "penghambat",
            "n": "TOMAT",
            "inf": -34.21,
            "an": -0.39,
            "fen": "Menuju harga normalnya, setelah bulan kemarin mencapai harga tinggi"
          },
          {
            "t": "penghambat",
            "n": "BAWANG MERAH",
            "inf": -15.47,
            "an": -0.31,
            "fen": "Pasokan kemarin sempat sudah mulai lancar, harga menuju normal setelah bulan kemarin akibat kurangnya pasokan"
          },
          {
            "t": "penghambat",
            "n": "BAWANG PUTIH",
            "inf": -8.09,
            "an": -0.12,
            "fen": "Pasokan yang masuk kepasar sudah mulai lancar, harga mulai turun setelah bulan kemarin akibat kurangnya pasokan"
          },
          {
            "t": "penghambat",
            "n": "IKAN TONGKOL/ IKAN AMBU-AMBU",
            "inf": -4.56,
            "an": -0.11,
            "fen": "ikan jenis ini pasokan lebih banyak, harga sedikit turun"
          },
          {
            "t": "penghambat",
            "n": "KETELA POHON",
            "inf": -21.94,
            "an": -0.05,
            "fen": "Pasokan tetap harga relatif stabil, perubahan harga akibat pengaruh konversi"
          }
        ]
      },
      {
        "city": "Ambon",
        "rows": [
          {
            "t": "pemicu",
            "n": "KACANG PANJANG",
            "inf": 223.21,
            "an": 0.13,
            "fen": "stok dipasar sedikit dan musim panas sehingga mempengaruhi hasil panen"
          },
          {
            "t": "pemicu",
            "n": "CABAI RAWIT",
            "inf": 67.58,
            "an": 0.12,
            "fen": "stok dipasar sedikit dan musim panas sehingga mempengaruhi hasil panen"
          },
          {
            "t": "pemicu",
            "n": "IKAN LAYANG/ IKAN BENGGOL",
            "inf": 15.81,
            "an": 0.1,
            "fen": "Stok sedikit dipasar dan hasil tangkap nelayan berkurang karena kondisi alam"
          },
          {
            "t": "pemicu",
            "n": "PEMELIHARAAN/SERVICE",
            "inf": 14.77,
            "an": 0.09,
            "fen": "harga naik dari distributor"
          },
          {
            "t": "pemicu",
            "n": "ANGKUTAN LAUT",
            "inf": 23.94,
            "an": 0.09,
            "fen": "harga kembali ke normal"
          },
          {
            "t": "penghambat",
            "n": "TOMAT",
            "inf": -53.19,
            "an": -0.14,
            "fen": "stok dipasar melimpah dan harga kembali ke normal"
          },
          {
            "t": "penghambat",
            "n": "BAWANG MERAH",
            "inf": -18.39,
            "an": -0.09,
            "fen": "harga turun dari distributor dan harga kembali ke normal"
          },
          {
            "t": "penghambat",
            "n": "ANGKUTAN UDARA",
            "inf": -1.34,
            "an": -0.05,
            "fen": ""
          },
          {
            "t": "penghambat",
            "n": "IKAN CAKALANG/ IKAN SISIK",
            "inf": -6.68,
            "an": -0.04,
            "fen": "stok dipasar dan bukan musim tangkapan"
          },
          {
            "t": "penghambat",
            "n": "MAKANAN RINGAN/SNACK",
            "inf": -10.47,
            "an": -0.04,
            "fen": "Harga turun dari distributor"
          }
        ]
      },
      {
        "city": "Tual",
        "rows": [
          {
            "t": "pemicu",
            "n": "ANGKUTAN LAUT",
            "inf": 19.85,
            "an": 0.1,
            "fen": "harga kembali normal setelah tanggal 15"
          },
          {
            "t": "pemicu",
            "n": "BUNGA PEPAYA",
            "inf": 50.28,
            "an": 0.1,
            "fen": "ketersediaan barang di pasar sedikit"
          },
          {
            "t": "pemicu",
            "n": "IKAN LOLOSI",
            "inf": 21.82,
            "an": 0.07,
            "fen": "bukan musim ikan jenis ini"
          },
          {
            "t": "pemicu",
            "n": "BUNCIS",
            "inf": 63.76,
            "an": 0.05,
            "fen": "ketersediaan barang di pasar sedikit"
          },
          {
            "t": "pemicu",
            "n": "KACANG PANJANG",
            "inf": 32.9,
            "an": 0.03,
            "fen": "ketersediaan barang di pasar sedikit"
          },
          {
            "t": "penghambat",
            "n": "IKAN LAYANG/ IKAN BENGGOL",
            "inf": -8.88,
            "an": -0.16,
            "fen": "hasil tangkapan lebih banyak dari bulan lalu sehingga harga turun"
          },
          {
            "t": "penghambat",
            "n": "ANGKUTAN UDARA",
            "inf": -6.06,
            "an": -0.13,
            "fen": "penumpang tidak sebanyak bulan sebelumnya karena sudah tidak musim liburan"
          },
          {
            "t": "penghambat",
            "n": "IKAN TONGKOL/ IKAN AMBU-AMBU",
            "inf": -6.95,
            "an": -0.13,
            "fen": "hasil tangkapan lebih banyak dari bulan lalu sehingga harga turun"
          },
          {
            "t": "penghambat",
            "n": "CABAI RAWIT",
            "inf": -12.06,
            "an": -0.12,
            "fen": "mengikuti harga distributor luar daerah"
          },
          {
            "t": "penghambat",
            "n": "IKAN SIKUDA/IKAN LENCAM",
            "inf": -10.48,
            "an": -0.12,
            "fen": "hasil tangkapan lebih banyak dari bulan lalu sehingga harga turun"
          }
        ]
      }
    ]
  }
];
const BULAN_FEN = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, agt: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
function fenYM_(name) {
  const m = String(name).trim().toLowerCase().match(/^([a-z]{3,})[a-z]*[\s'\-\/]*(\d{2}|\d{4})$/);
  if (!m || !BULAN_FEN[m[1].slice(0, 3)]) return null;
  return { y: m[2].length === 2 ? 2000 + Number(m[2]) : Number(m[2]), m: BULAN_FEN[m[1].slice(0, 3)] };
}
function applyTambahan_(periods) {
  FENOMENA_TAMBAHAN.forEach(t => {
    const i = periods.findIndex(p => { const k = fenYM_(p.name); return k && k.y === t.y && k.m === t.m; });
    if (i >= 0) {
      if (periods[i].cities.length) return;            // sheet sudah berisi: pakai data sheet
      periods[i].title = t.title; periods[i].cities = t.cities; periods[i].note = '';
    } else {
      const j = periods.findIndex(p => { const k = fenYM_(p.name); return k && (k.y > t.y || (k.y === t.y && k.m > t.m)); });
      const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][t.m - 1];
      const np = { name: bln + ' ' + String(t.y).slice(2), title: t.title, cities: t.cities, note: '' };
      if (j < 0) periods.push(np); else periods.splice(j, 0, np);
    }
  });
}

