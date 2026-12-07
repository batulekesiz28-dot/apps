#!/usr/bin/env node
/* 📣 Toplantı “Şikayetler ve öneriler” grubunu okur (kullanıcı: “şikayetleri hallet”).
   Kullanım: node tools/sikayet/oku.js [--hepsi] [--cikti <klasör>]
   - Firestore REST. 2026-12-08'den beri grup sadece onaylı hesaplara açık → bu bilgisayardaki firebase CLI girişiyle (firebase login) okur.
   - Sadece son işlenen zamandan (tools/sikayet/son.txt) SONRAKİ mesajları yazar; --hepsi → hepsi.
   - Fotoğraflı mesajların resimleri <çıktı>/ klasörüne iner (tam boy parçalardan, olmazsa küçük resim) → Read ile bakılır.
   - İşlenince: node tools/sikayet/oku.js --bitti  (son.txt'ye şimdiki son mesaj zamanını yazar
     VE işlenen mesajları “çözüldü” diye işaretler: gruba tek bir görünmez kontrol mesajı (⁣X⁣<kimlik>⁣id1,id2,…) gider →
     uygulama o mesajları herkeste gizler, mesajın sahibinin uygulaması da gerçekten siler. --silme ile işaretlemeden sadece son.txt yazılır). */
const fs=require('fs'),path=require('path');
const P='apps-f1cfd',KOD='SIKAYT',B=`https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents/toplanti/${KOD}`;
const A=process.argv.slice(2),ALL=A.includes('--hepsi'),DONE=A.includes('--bitti'),OUT=A.includes('--cikti')?A[A.indexOf('--cikti')+1]:path.join(require('os').tmpdir(),'sikayet');
const SON=path.join(__dirname,'son.txt');
/* firebase CLI girişinden kısa ömürlü erişim jetonu (proje sahibi → kurallara takılmaz). Jeton hiçbir yere yazılmaz. */
let H={};async function auth(){const cf=path.join(require('os').homedir(),'.config','configstore','firebase-tools.json');
  const rt=fs.existsSync(cf)&&JSON.parse(fs.readFileSync(cf,'utf8')).tokens?.refresh_token;if(!rt)throw new Error('firebase girişi yok — önce: npx firebase-tools login');
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({refresh_token:rt,client_id:'563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com',client_secret:'j9iVZfS8kkCEFUPaAeJV0sAi',grant_type:'refresh_token'})});
  const j=await r.json();if(!j.access_token)throw new Error('jeton alınamadı: '+(j.error||r.status));H={Authorization:'Bearer '+j.access_token}}
const val=v=>v==null?null:'stringValue'in v?v.stringValue:'integerValue'in v?+v.integerValue:'doubleValue'in v?v.doubleValue:'booleanValue'in v?v.booleanValue:'timestampValue'in v?Date.parse(v.timestampValue):'nullValue'in v?null:'mapValue'in v?obj(v.mapValue.fields||{}):'arrayValue'in v?(v.arrayValue.values||[]).map(val):null;
const obj=f=>Object.fromEntries(Object.entries(f).map(([k,v])=>[k,val(v)]));
async function all(col){let out=[],tok='';do{const r=await fetch(`${B}/${col}?pageSize=300${tok?'&pageToken='+encodeURIComponent(tok):''}`,{headers:H});if(!r.ok)throw new Error(col+' '+r.status+' '+(await r.text()).slice(0,200));const j=await r.json();
  for(const d of j.documents||[])out.push({id:d.name.split('/').pop(),...obj(d.fields||{})});tok=j.nextPageToken||''}while(tok);return out}
(async()=>{await auth();const ms=(await all('msgs')).filter(m=>typeof m.t==='string'&&!m.t.startsWith('⁣')&&!m.x).sort((a,b)=>(a.at||0)-(b.at||0));
  if(DONE){const last=ms.length?ms[ms.length-1].at:Date.now();
    if(!A.includes('--silme')){const raw=await all('msgs'),done=new Set();for(const m of raw){const r=/^⁣X⁣[a-z0-9]{8,40}⁣([a-z0-9,]*)$/.exec(m.t||'');if(r)r[1].split(',').forEach(x=>done.add(x))}
      const ids=ms.filter(m=>(m.at||0)<=last&&!done.has(m.id)&&/^[a-z0-9]{12,32}$/.test(m.id)).map(m=>m.id);
      for(let i=0;i<ids.length;i+=150){const part=ids.slice(i,i+150),id=Date.now().toString(36)+Math.random().toString(36).slice(2,10);
        const f={u:{stringValue:'sikayetbot00001'},n:{stringValue:'Toplantı'},t:{stringValue:'⁣X⁣'+id+'⁣'+part.join(',')},re:{mapValue:{fields:{}}}};
        const r=await fetch(`https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents:commit`,{method:'POST',headers:{...H,'Content-Type':'application/json'},
          body:JSON.stringify({writes:[{update:{name:`projects/${P}/databases/(default)/documents/toplanti/${KOD}/msgs/${id}`,fields:f},currentDocument:{exists:false},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}]}]})});
        if(!r.ok)throw new Error('çözüldü işareti gönderilemedi: '+r.status+' '+(await r.text()).slice(0,200));}
      console.log(ids.length?`✅ ${ids.length} mesaj çözüldü olarak işaretlendi (uygulamada herkesten gizlenir).`:'İşaretlenecek yeni mesaj yok.')}
    fs.writeFileSync(SON,String(last)+'\n');console.log('son işlenen:',new Date(last).toISOString());return}
  const since=ALL?0:+(fs.existsSync(SON)?fs.readFileSync(SON,'utf8').trim():0)||0,yeni=ms.filter(m=>(m.at||0)>since);
  console.log(`Toplam ${ms.length} mesaj, ${since?new Date(since).toLocaleString('tr')+' sonrası ':''}${yeni.length} yeni.\n`);fs.mkdirSync(OUT,{recursive:true});
  for(const m of yeni){const when=new Date(m.at||0).toLocaleString('tr',{timeZone:'Europe/Istanbul'});let line=`[${when}] ${m.n||'?'} (${m.id}): ${m.t||''}`;
    if(m.rp)line+=`\n    ↪ yanıt: ${m.rp.n}: ${String(m.rp.t||'').slice(0,120)}`;
    if(m.f){const f=m.f;line+=`\n    📎 ${f.nm} (${f.ty}, ${Math.round((f.sz||0)/1024)} KB)`;
      if(/^image\//.test(f.ty||'')){let buf=null;try{const parts=[];for(let i=0;i<(f.np||1);i++){const r=await fetch(`${B}/files/${f.id}_${i}`,{headers:H});if(!r.ok)throw 0;parts.push(obj((await r.json()).fields).d)}
          const d=parts.join('');buf=Buffer.from(d.slice(d.indexOf(',')+1),'base64')}catch{if(f.th)buf=Buffer.from(f.th.slice(f.th.indexOf(',')+1),'base64')}
        if(buf){const fp=path.join(OUT,m.id+(/png/.test(f.ty)?'.png':/webp/.test(f.ty)?'.webp':'.jpg'));fs.writeFileSync(fp,buf);line+=`\n    🖼  ${fp}`}}}
    if(/^https?:\/\/\S+\.(gif|png|jpe?g|webp)(\?\S*)?$/i.test(m.t||''))line+='  (resim bağlantısı)';
    console.log(line)}
  if(!yeni.length)console.log('Yeni şikayet yok.')})().catch(e=>{console.error('Okunamadı:',e.message);process.exit(1)});
