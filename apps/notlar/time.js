/* ════════════════════════════════════════════════════════════
   Notlar — zaman yönetimi katmanı (Takvim · Görevler · İstatistikler; aktiviteler takvimde etkinlik olarak durur)
   Tek veri, her yerde aynı kayıt:
     aktivite  → TM.acts  ('A_…')  {title,cat,date,start,end,dur,desc,note,status,page}
     kategori  → TM.cats  [{id,name,color,icon}]  (kullanıcı ekleyebilir/düzenleyebilir)
     görev     → Notlar'daki “yapılacak” satırları (b.t==='todo'); tarih: günlük notun günü ya da satır tarihi (b.d)
     not       → Notlar sayfaları; günlük not o güne bağlı, aktivite notu `note` alanında, isterse ayrı sayfa (`page`)
   Kayıt: yerel 'time:v1'; bulut Firestore hub/time (kategoriler) + hub/time/acts.
   Yükleme anında Notlar global'lerine dokunmaz; sadece çalışırken kullanır.
   ════════════════════════════════════════════════════════════ */
const TM=(()=>{
  const acts=new Map(),subs=new Set();let cats=[],mode='local',ref=null,unsubs=[],ready=false;
  const LKEY='time:v1',now=()=>Date.now(),nid=()=>'A_'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  const DEF=[{id:'egitim',name:'Eğitim',color:'#3E63DD',icon:'📚'},{id:'spor',name:'Spor',color:'#30A46C',icon:'🏃'},{id:'oyun',name:'Oyun',color:'#8E4EC6',icon:'🎮'},{id:'is',name:'İş',color:'#D97706',icon:'💼'},
    {id:'kisisel',name:'Kişisel',color:'#E5484D',icon:'🌱'},{id:'dinlenme',name:'Dinlenme',color:'#0D9488',icon:'☕'},{id:'diger',name:'Diğer',color:'#71717A',icon:'•'}];
  // tekrar: '' | daily | weekdays | weekly | biweekly | monthly | yearly (+ until bitiş günü, ex atlanan günler)
  const REPS=['daily','weekdays','weekly','biweekly','monthly','yearly'];
  const hm=s=>{const m=/^(\d{1,2}):(\d{2})$/.exec(s||'');return m?(+m[1])*60+(+m[2]):null};
  const fmtHM=v=>{v=((v%1440)+1440)%1440;return String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0')};
  function durOf(a){const s=hm(a.start),e=hm(a.end);if(s!=null&&e!=null)return(e-s+1440)%1440||1440;return Math.max(0,+a.dur||0)}
  function norm(o){const a={id:String(o.id),title:String(o.title||'').slice(0,160),cat:String(o.cat||'diger'),date:/^\d{4}-\d{2}-\d{2}$/.test(o.date||'')?o.date:new Date().toISOString().slice(0,10),
      start:hm(o.start)!=null?o.start.padStart(5,'0'):'',end:hm(o.end)!=null?o.end.padStart(5,'0'):'',dur:Math.max(0,Math.round(+o.dur||0)),desc:String(o.desc||'').slice(0,2000),note:String(o.note||'').slice(0,8000),
      status:['plan','doing','done'].includes(o.status)?o.status:'plan',page:String(o.page||''),created:+o.created||now(),updated:+o.updated||now(),
      rep:o.kind==='bday'?'yearly':REPS.includes(o.rep)?o.rep:'',until:o.kind!=='bday'&&REPS.includes(o.rep)&&o.rep!=='yearly'&&/^\d{4}-\d{2}-\d{2}$/.test(o.until||'')?o.until:'',ex:Array.isArray(o.ex)?o.ex.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)).slice(-200):[],kind:o.kind==='bday'?'bday':'',byear:(o.kind==='bday'||o.rep==='yearly')&&+o.byear>1900&&+o.byear<3000?Math.round(+o.byear):0,
      warn:o.rep==='yearly'||o.kind==='bday'?(o.warn==null||o.warn===''?3:Math.max(0,Math.min(30,Math.round(+o.warn)||0))):0}; // her yıl tekrarlananlar: kaç gün önce hatırlatılsın (hub “Yaklaşıyor” ekranı + bildirim)
    if(a.kind==='bday'){a.start='';a.end='';a.dur=0;a.status='plan'}
    a.dur=durOf(a);return a}
  const normCat=c=>({id:String(c.id),name:String(c.name||'Kategori').slice(0,30),color:/^#[0-9a-f]{6}$/i.test(c.color||'')?c.color:'#71717A',icon:String(c.icon||'').slice(0,4)});
  const say=m=>{try{toast(m)}catch{}};
  function localSave(){try{localStorage.setItem(LKEY,JSON.stringify({cats,acts:[...acts.values()]}))}catch{say('Aktiviteler kaydedilemedi — tarayıcı depolaması dolu olabilir')}}
  const put=a=>mode==='local'?localSave():ref.acts.doc(a.id).set(a).catch(e=>say('Kaydedilemedi: '+(e.code||e.message)));
  const delDoc=id=>mode==='local'?localSave():ref.acts.doc(id).delete().catch(e=>say('Silinemedi: '+(e.code||e.message)));
  const putCats=()=>mode==='local'?localSave():ref.doc.set({cats,updated:now()},{merge:true}).catch(e=>say('Kategoriler kaydedilemedi: '+(e.code||e.message)));
  let ver=0,emT=0;function emit(w){ver++;for(const f of subs)try{f(w)}catch(e){console.error(e)}}const emitSoon=w=>{clearTimeout(emT);emT=setTimeout(()=>emit(w),40)};
  function startLocal(){mode='local';try{const d=JSON.parse(localStorage.getItem(LKEY)||'null');if(d){(d.acts||[]).forEach(o=>{const a=norm(o);acts.set(a.id,a)});if(Array.isArray(d.cats)&&d.cats.length)cats=d.cats.map(normCat)}}catch{}
    if(!cats.length)cats=DEF.map(normCat);ready=true;emit('all')}
  function startCloud(fs){mode='cloud';const doc=fs.collection('hub').doc('time');ref={doc,acts:doc.collection('acts')};
    return new Promise(res=>{let left=2;const done=()=>{if(--left===0&&!ready){ready=true;res();emit('all')}};
      let f1=true;unsubs.push(ref.acts.onSnapshot(s=>{let ch1=false;s.docChanges().forEach(ch=>{if(ch.doc.metadata.hasPendingWrites&&!f1)return;if(ch.type==='removed'){if(acts.delete(ch.doc.id))ch1=true;return}const d=ch.doc.data(),cur=acts.get(ch.doc.id);if(!f1&&cur&&(+cur.updated||0)>=(+d.updated||0))return;acts.set(ch.doc.id,norm({...d,id:ch.doc.id}));ch1=true});if(f1){f1=false;done()}else if(ch1)emitSoon('acts')},e=>{say('Aktivite senkron hatası: '+(e.code||e.message));if(f1){f1=false;done()}}));
      let f2=true;unsubs.push(ref.doc.onSnapshot(s=>{if(s.metadata.hasPendingWrites&&!f2)return;const d=s.data()||{};cats=Array.isArray(d.cats)&&d.cats.length?d.cats.map(normCat):DEF.map(normCat);if(f2){f2=false;done()}else emitSoon('cats')},()=>{cats=DEF.map(normCat);if(f2){f2=false;done()}}));
      setTimeout(()=>{if(!ready){ready=true;res();emit('all')}},8000)})}
  function stop(){unsubs.forEach(u=>{try{u()}catch{}});unsubs=[];acts.clear();cats=[];ready=false}
  function add(o){const a=norm({...o,id:o.id||nid(),created:now(),updated:now()});acts.set(a.id,a);put(a);emit('acts');return a}
  function save(a,quiet){a.updated=now();const n=norm(a);acts.set(n.id,n);Object.assign(a,n);put(n);if(!quiet)emit('acts');return n}
  function del(id){const a=acts.get(id);if(!a)return null;acts.delete(id);delDoc(id);emit('acts');return a}
  function restore(a){if(!a)return;acts.set(a.id,a);put(a);emit('acts')}
  function setCats(list){cats=list.map(normCat);putCats();emit('cats')}
  const cat=id=>cats.find(c=>c.id===id)||cats.find(c=>c.id==='diger')||{id:'diger',name:'Diğer',color:'#71717A',icon:'•'};
  const leap=y=>y%4===0&&(y%100!==0||y%400===0);
  const yearlyOn=(a,d)=>a.rep==='yearly'&&d>a.date&&(a.date.slice(5)===d.slice(5)||(a.date.slice(5)==='02-29'&&d.slice(5)==='02-28'&&!leap(+d.slice(0,4))));
  const dn=s=>Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))/864e5;
  // tekrar eden etkinlik o güne düşüyor mu (ilk gün a.date kendisi; atlanan günler ex)
  function repOn(a,d){if(!a.rep||d<=a.date||(a.until&&d>a.until)||a.ex?.includes(d))return false;const k=dn(d)-dn(a.date),w=(new Date(dn(d)*864e5).getUTCDay()+6)%7;
    switch(a.rep){case'daily':return true;case'weekdays':return w<5;case'weekly':return k%7===0;case'biweekly':return k%14===0;
      case'monthly':{const y=+d.slice(0,4),m=+d.slice(5,7),last=new Date(Date.UTC(y,m,0)).getUTCDate();return +d.slice(8)===Math.min(+a.date.slice(8),last)}
      case'yearly':return yearlyOn(a,d)}return false}
  const onDay=d=>[...acts.values()].filter(a=>(a.date===d&&!a.ex?.includes(d))||repOn(a,d)).map(a=>a.date===d?a:{...a,occ:d,status:'plan'}).sort((a,b)=>(hm(a.start)??-1)-(hm(b.start)??-1)||a.created-b.created);
  const between=(a,b)=>[...acts.values()].filter(x=>x.date>=a&&x.date<=b);
  // görünen ad: doğum günlerinde 🎂 ve (yıl biliniyorsa) o gün kaçıncı yaşı
  const label=(a,d)=>a.kind==='bday'?`🎂 ${a.title}${a.byear&&d?` · ${+String(d).slice(0,4)-a.byear}`:''}`:a.rep==='yearly'&&a.byear&&d&&+String(d).slice(0,4)>a.byear?`${a.title} · ${+String(d).slice(0,4)-a.byear}. yıl`:a.title;
  // yaklaşan doğum günleri (bugünden itibaren n gün)
  function upcoming(n=120,all){const t=new Date(),out=[];for(const a of acts.values()){if(all?a.rep!=='yearly':a.kind!=='bday')continue;const md=a.date.slice(5);
      for(const y of[t.getFullYear(),t.getFullYear()+1]){let d=`${y}-${md}`;if(md==='02-29'&&!leap(y))d=`${y}-02-28`;const diff=Math.round((new Date(d+'T00:00')-new Date(t.toDateString()))/864e5);if(diff>=0&&diff<=n&&d>=a.date){out.push({a,d,diff});break}}}
    return out.sort((x,y)=>x.diff-y.diff)}
  return{REPS,repOn,label,upcoming,acts,get cats(){return cats},get mode(){return mode},get ready(){return ready},get ver(){return ver},startLocal,startCloud,stop,add,save,del,restore,setCats,cat,onDay,between,durOf,hm,fmtHM,norm,on:f=>{subs.add(f);return()=>subs.delete(f)}}})();

/* ════════════════════════════════════════════════════════════
   Görünümler
   ════════════════════════════════════════════════════════════ */
const Time=(()=>{
  const $=s=>document.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const lsg=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},lss=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const fm=m=>{m=Math.round(m);return m<60?m+' dk':Math.floor(m/60)+' sa'+(m%60?' '+m%60+' dk':'')};
  const ST={plan:'Planlandı',doing:'Devam ediyor',done:'Tamamlandı'};
  const SV=p=>`<svg class="i" viewBox="0 0 16 16">${p}</svg>`;
  const I={plus:SV('<path d="M8 3v10M3 8h10"/>'),l:SV('<path d="M10 3.5L5.5 8l4.5 4.5"/>'),r:SV('<path d="M6 3.5L10.5 8 6 12.5"/>'),x:SV('<path d="M4 4l8 8M12 4l-8 8"/>'),clock:SV('<circle cx="8" cy="8" r="5.5"/><path d="M8 5v3l2 1.5"/>'),
    trash:SV('<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 9h5.8l.6-9"/>'),page:SV('<path d="M4 2h5.5L12 4.5V14H4z"/><path d="M9.5 2v2.5H12"/>'),later:SV('<path d="M3 8h8M8 4.5L11.5 8 8 11.5M13 3v10"/>'),edit:SV('<path d="M10.5 3l2.5 2.5L6 12.5H3.5V10z"/>'),
    chart:SV('<path d="M3 13.5V8.5M6.5 13.5V4.5M10 13.5V7M13.5 13.5V2.5"/>')};
  const PX=.9;            // takvim ızgarasında dakika başına piksel
  /* ── Türkiye resmî tatilleri (sabit + dinî bayramlar; dinî tarihler Diyanet takviminden — yeni yıl yayınlanınca REL'e ekle) ── */
  const FIXH={'01-01':'Yılbaşı','04-23':'Ulusal Egemenlik ve Çocuk Bayramı','05-01':'Emek ve Dayanışma Günü','05-19':'Atatürk’ü Anma, Gençlik ve Spor Bayramı','07-15':'Demokrasi ve Millî Birlik Günü','08-30':'Zafer Bayramı','10-29':'Cumhuriyet Bayramı'};
  const REL={2024:['2024-04-10','2024-06-16'],2025:['2025-03-30','2025-06-06'],2026:['2026-03-20','2026-05-27'],2027:['2027-03-09','2027-05-16']};
  const HOL=new Map();
  function hol(d){if(!d)return null;const y=+d.slice(0,4);if(!HOL.has(y)){const m=new Map();for(const[k,n]of Object.entries(FIXH))m.set(`${y}-${k}`,{n});m.set(`${y}-10-28`,{n:'Cumhuriyet Bayramı arifesi',half:1});
      const r=REL[y];if(r){const put=(s,n,days)=>{m.set(addDays(s,-1),{n:n+' arifesi',half:1});for(let i=0;i<days;i++)m.set(addDays(s,i),{n:`${n} ${i+1}. gün`,rel:1})};put(r[0],'Ramazan Bayramı',3);put(r[1],'Kurban Bayramı',4)}
      HOL.set(y,m)}return HOL.get(y).get(d)||null}
  const holChip=(d,cls)=>{const h=hol(d);return h?`<div class="${cls} is-hol${h.half?' half':''}" title="${E(h.n)}${h.half?' · yarım gün':' · resmî tatil'}"><span>${E(h.n)}</span></div>`:''};
  const REPL={daily:'her gün',weekdays:'hafta içi her gün',weekly:'her hafta',biweekly:'2 haftada bir',monthly:'her ay',yearly:'her yıl'};
  const repTxt=a=>a.rep?REPL[a.rep]+(a.until?` · ${fmtShort(a.until)}’e kadar`:''):'';
  let calMode=lsg('time:calmode','month'),busy=false;
  const cur=()=>typeof view!=='undefined'?view:'';

  /* ── hızlı ekleme: “Spor 18:00-19:30 koşu yarın” ── */
  function parse(q,base){let s=' '+String(q||'').trim()+' ',start='',end='',dur=0,date=base||today(),status='',cat='';
    let m=s.match(/\s(\d{1,2})[:.](\d{2})\s*[-–—]\s*(\d{1,2})[:.](\d{2})\s/);
    if(m){start=`${m[1].padStart(2,'0')}:${m[2]}`;end=`${m[3].padStart(2,'0')}:${m[4]}`;s=s.replace(m[0],' ')}
    else if((m=s.match(/\s(\d{1,2})\s*[-–—]\s*(\d{1,2})\s/))&&+m[1]<=24&&+m[2]<=24){start=`${m[1].padStart(2,'0')}:00`;end=`${m[2].padStart(2,'0')}:00`;s=s.replace(m[0],' ')}
    else if((m=s.match(/\s(?:saat\s)?(\d{1,2})[:.](\d{2})\s/))&&+m[1]<24){start=`${m[1].padStart(2,'0')}:${m[2]}`;s=s.replace(m[0],' ')}
    if((m=s.match(/\s(\d+(?:[.,]\d+)?)\s*(dk|dakika|sa|saat)\s/i))){const v=parseFloat(m[1].replace(',','.'));dur=Math.round(/^s/i.test(m[2])?v*60:v);s=s.replace(m[0],' ')}
    if(start&&!end&&dur)end=TM.fmtHM(TM.hm(start)+dur);
    let rep0='',wd=-1;const RW=[[/\s(?:(?:iki|2)\s?haftada\s?bir)\s/i,'biweekly'],[/\shafta\s?içi(?:\sher\s?gün)?\s/i,'weekdays'],[/\s(?:her\s?gün|hergün|günlük)\s/i,'daily'],[/\s(?:her\s?hafta|haftalık)\s/i,'weekly'],[/\s(?:her\s?ay|aylık)\s/i,'monthly']];
    for(const[rx,k]of RW)if(rx.test(s)){rep0=k;s=s.replace(rx,' ');break}
    if(!rep0&&(m=s.match(/\sher\s(pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar)\s/i))){rep0='weekly';wd=['pazartesi','salı','çarşamba','perşembe','cuma','cumartesi','pazar'].indexOf(m[1].toLocaleLowerCase('tr'));s=s.replace(m[0],' ')}
    if(/\s(bitti|tamamlandı|tamamladım|yaptım)\s/i.test(s)){status='done';s=s.replace(/\s(bitti|tamamlandı|tamamladım|yaptım)\s/i,' ')}
    const w=s.trim().split(/\s+/);for(let n=3;n>=1&&w.length;n--)for(let i=0;i+n<=w.length;i++){const d=typeof parseTR==='function'?parseTR(w.slice(i,i+n).join(' ')):null;if(d){date=d;w.splice(i,n);n=0;break}}
    s=' '+w.join(' ')+' ';const lw=x=>x.toLocaleLowerCase('tr');
    for(const c of TM.cats){const rx=new RegExp(`\\s#?${lw(c.name).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\s`,'i');if(rx.test(lw(s))){cat=c.id;const i=lw(s).search(rx);s=s.slice(0,i)+' '+s.slice(i+lw(s).match(rx)[0].length);break}}
    let kind='',rep='',byear=0;const bdx=/\s(?:['’]?n[ıiuü]n\s)?(doğum\s?günü|doğumgünü|d\.?g\.?)(?:\s?[uüıi]?)\s/i;
    if(bdx.test(' '+s+' ')){kind='bday';rep='yearly';s=(' '+s+' ').replace(bdx,' ');const y=+date.slice(0,4);if(y<new Date().getFullYear())byear=y;date=bdDate(date,byear);start='';end='';dur=0}
    else if(/\s(her\s?yıl|yıldönümü|yıl\s?dönümü)\s/i.test(s)){rep='yearly';s=s.replace(/\s(her\s?yıl)\s/i,' ')}
    if(!rep&&rep0){rep=rep0;if(wd>=0){const b=base||today();date=addDays(b,(wd-(pd(b).getDay()+6)%7+7)%7)}}
    const title=s.replace(/\s+/g,' ').trim();return{title,start,end,dur,date,status,cat,kind,rep,byear}}
  function autoStatus(a){if(a.status)return a.status;const t=today();if(a.date<t)return'done';if(a.date>t)return'plan';const n=new Date().getHours()*60+new Date().getMinutes(),s=TM.hm(a.start),e=TM.hm(a.end);
    if(s!=null&&e!=null&&e<=n)return'done';if(s!=null&&s<=n&&(e==null||e>n))return'doing';return'plan'}
  function quickAdd(q,o={}){const p=parse(q,o.date);if(!p.title&&!p.cat)return null;const c=p.cat||o.cat||lsg('time:lastcat','diger');lss('time:lastcat',c);
    if(p.kind==='bday'){const a=TM.add({title:p.title||'Doğum günü',kind:'bday',rep:'yearly',byear:p.byear,date:p.date,cat:c});
      const mdl=new Date(a.date+'T00:00').toLocaleDateString('tr-TR',{day:'numeric',month:'long'});toast(`🎂 ${a.title} · her yıl ${mdl} eklendi`);return a}
    const a=TM.add({title:p.title||TM.cat(c).name,cat:c,date:p.date,start:p.start,end:p.end,dur:p.dur,rep:p.rep,status:autoStatus({...p,status:p.status||o.status||''})});
    toast(`${TM.cat(c).icon} ${a.title} · ${dayLabel(a.date)}${a.start?' '+a.start:''}${a.rep?' · '+REPL[a.rep]:''} eklendi`);return a}
  const qaHTML=(ph,date)=>`<form class="tm-qa" data-qa="${date||''}"><span class="tm-qa-i">${I.plus}</span><input name="q" placeholder="${E(ph)}" autocomplete="off" aria-label="Hızlı aktivite ekle"><button class="tm-qa-b" type="submit">Ekle</button></form>`;

  /* ── düzenleme penceresi ── */
  function editor(a,isNew,occ){const el=document.createElement('div');el.className='tm-ed-bg';const c=TM.cat(a.cat),bd=a.kind==='bday';
    el.innerHTML=`<form class="tm-ed${bd?' bday':''}" role="dialog" aria-modal="true" aria-label="${bd?'Doğum günü':'Etkinlik'}">
      <div class="tm-kind" role="radiogroup" aria-label="Tür"><button type="button" data-kind="" role="radio" aria-checked="${!bd}" class="${bd?'':'on'}">Etkinlik</button><button type="button" data-kind="bday" role="radio" aria-checked="${bd}" class="${bd?'on':''}">🎂 Doğum günü</button></div>
      <div class="tm-ed-h"><input name="title" class="tm-ed-t" value="${E(a.title)}" placeholder="${bd?'Kimin doğum günü? — ör. Ayşe':'Etkinlik adı'}" required><button type="button" class="tm-ib" data-x aria-label="Kapat">${I.x}</button></div>
      <div class="tm-row tm-bd-only"><label>Tarih<input type="date" name="bdate" value="${a.date}"></label><label>Doğum yılı <small>(isteğe bağlı · yaşı gösterir)</small><input type="number" name="byear" min="1900" max="2100" placeholder="ör. 2004" value="${a.byear||''}"></label></div>
      <p class="tm-bd-only tm-hint">Her yıl bu tarihte takvimde 🎂 olarak görünür.</p>
      <div class="tm-cats tm-ev-only" role="radiogroup" aria-label="Kategori">${TM.cats.map(k=>`<button type="button" class="tm-cat${k.id===a.cat?' on':''}" data-cat="${k.id}" style="--c:${k.color}" role="radio" aria-checked="${k.id===a.cat}"><i>${E(k.icon)}</i>${E(k.name)}</button>`).join('')}<button type="button" class="tm-cat add" data-catm>${I.edit}Kategoriler</button></div>
      <div class="tm-row tm-ev-only"><label>Tarih<input type="date" name="date" value="${a.date}"></label><label>Başlangıç<input type="time" name="start" value="${a.start}"></label><label>Bitiş<input type="time" name="end" value="${a.end}"></label><label>Süre (dk)<input type="number" name="dur" min="0" step="5" value="${a.dur||''}" ${a.start&&a.end?'readonly':''}></label></div>
      <div class="tm-rep tm-ev-only${a.rep&&a.rep!=='yearly'?' on':''}"><label>Tekrar<select name="rep">${[['','Tekrarlama'],...Object.entries(REPL).map(([k,l])=>[k,l[0].toLocaleUpperCase('tr')+l.slice(1)])].map(([k,l])=>`<option value="${k}"${a.rep===k?' selected':''}>${l}</option>`).join('')}</select></label><label class="tm-until" title="Boş bırakırsan hep tekrarlar">Ne zamana kadar<input type="date" name="until" value="${a.until||''}" min="${a.date}"></label></div>
      <div class="tm-seg tm-ev-only" role="radiogroup" aria-label="Durum">${Object.entries(ST).map(([k,l])=>`<button type="button" data-st="${k}" class="${a.status===k?'on':''}" role="radio" aria-checked="${a.status===k}">${l}</button>`).join('')}</div>
      <textarea name="desc" rows="2" placeholder="Açıklama">${E(a.desc)}</textarea><textarea name="note" rows="3" placeholder="Not (isteğe bağlı) — bu aktiviteye bağlı kalır">${E(a.note)}</textarea>
      <div class="tm-ed-f">${isNew?'':`<button type="button" class="tm-btn ghost" data-del>${I.trash}${a.rep?'Tümünü sil':'Sil'}</button>`}${!isNew&&a.rep&&occ?`<button type="button" class="tm-btn ghost" data-skip title="Sadece ${E(fmtShort(occ))} günü takvimden kalkar">Bu günü atla</button>`:''}<button type="button" class="tm-btn ghost" data-page>${I.page}${a.page&&pages.has(a.page)?'Not sayfasını aç':'Not sayfası oluştur'}</button><span style="flex:1"></span><button type="submit" class="tm-btn pri">${isNew?'Ekle':'Kaydet'}</button></div></form>`;
    document.body.appendChild(el);busy=true;const f=el.querySelector('form'),st={cat:a.cat,status:a.status,kind:a.kind||''};
    anim(el,[{opacity:0},{opacity:1}],{duration:180,easing:OUT});anim(f,[{opacity:0,transform:'translateY(10px) scale(.98)'},{opacity:1,transform:'none'}],{duration:380,easing:OUT});
    setTimeout(()=>f.title.focus(),40);
    const close=()=>{busy=false;el.remove();rerender()};
    const sync=()=>{const s=TM.hm(f.start.value),e=TM.hm(f.end.value);if(s!=null&&e!=null){f.dur.value=(e-s+1440)%1440||1440;f.dur.readOnly=true}else f.dur.readOnly=false};
    f.start.oninput=f.end.oninput=sync;f.rep.onchange=()=>f.querySelector('.tm-rep').classList.toggle('on',!!f.rep.value&&f.rep.value!=='yearly');f.date.onchange=()=>{f.until.min=f.date.value};
    const collect=()=>st.kind==='bday'?{...a,kind:'bday',rep:'yearly',title:f.title.value.trim()||'Doğum günü',date:bdDate(f.bdate.value||a.date,+f.byear.value||0),byear:+f.byear.value||0,start:'',end:'',dur:0,status:'plan',desc:f.desc.value,note:f.note.value}
      :({...a,kind:'',byear:0,rep:f.rep.value,until:f.rep.value&&f.rep.value!=='yearly'?f.until.value:'',title:f.title.value.trim()||TM.cat(st.cat).name,cat:st.cat,status:st.status,date:f.date.value||a.date,start:f.start.value,end:f.end.value,dur:+f.dur.value||0,desc:f.desc.value,note:f.note.value});
    el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-x]'))return close();
      const kd=e.target.closest('[data-kind]');if(kd){st.kind=kd.dataset.kind;f.classList.toggle('bday',st.kind==='bday');$$('[data-kind]',f).forEach(x=>{x.classList.toggle('on',x===kd);x.setAttribute('aria-checked',x===kd)});
        f.title.placeholder=st.kind==='bday'?'Kimin doğum günü? — ör. Ayşe':'Etkinlik adı';if(st.kind==='bday')f.bdate.value=f.date.value;else f.date.value=f.bdate.value;f.title.focus();return}
      const k=e.target.closest('[data-cat]');if(k){st.cat=k.dataset.cat;$$('[data-cat]',f).forEach(x=>{x.classList.toggle('on',x===k);x.setAttribute('aria-checked',x===k)});return}
      const s=e.target.closest('[data-st]');if(s){st.status=s.dataset.st;$$('[data-st]',f).forEach(x=>{x.classList.toggle('on',x===s);x.setAttribute('aria-checked',x===s)});return}
      if(e.target.closest('[data-catm]')){catManager(()=>{el.remove();busy=false;editor(collect(),isNew)});return}
      if(e.target.closest('[data-skip]')){const g={...a,ex:[...(a.ex||[])]};const s0=TM.acts.get(a.id);if(s0){s0.ex=[...(s0.ex||[]),occ];TM.save(s0)}close();Library.toastUndo(`${fmtShort(occ)} atlandı`,()=>{const x=TM.acts.get(a.id);if(x){x.ex=g.ex;TM.save(x)}});return}
      if(e.target.closest('[data-del]')){const g=TM.del(a.id);close();Library.toastUndo(`“${a.title}” silindi`,()=>TM.restore(g));return}
      if(e.target.closest('[data-page]')){const v=collect();let p=v.page&&pages.get(v.page);if(!p){p=newPage({title:v.title,icon:TM.cat(v.cat).icon});p.date=v.date;
          if(v.note.trim())p.blocks=[B('p',E(v.note).replace(/\n/g,'<br>'))];touch(p);v.page=p.id}
        if(isNew&&!TM.acts.has(v.id))TM.add(v);else TM.save(v,true);busy=false;el.remove();go('#p/'+p.id)}});
    f.addEventListener('submit',e=>{e.preventDefault();const v=collect();if(isNew)TM.add(v);else TM.save(v);lss('time:lastcat',v.cat);close()});
    el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close()}})}
  function bdDate(d,by){const md=String(d).slice(5)||'01-01';return by>1900?`${by}-${md}`:`${new Date().getFullYear()}-${md}`}
  function newBday(date){editor(TM.norm({id:'A_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),title:'',kind:'bday',date:date||selDayOr()}),true)}
  function newAct(o={}){const c=o.cat||lsg('time:lastcat','diger');editor(TM.norm({id:'A_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),title:'',cat:c,date:o.date||selDayOr(),start:o.start||'',end:o.end||'',status:o.status||'plan'}),true)}
  const selDayOr=()=>typeof selDay!=='undefined'&&selDay?selDay:today();
  function open(id,occ){const a=TM.acts.get(id);if(!a)return;if(a.rep==='yearly'&&typeof Yearly!=='undefined')return Yearly.open(id);editor({...a},false,a.rep?(occ||''):'')} // her yıl tekrarlananlar kendi penceresinde
  function edit(id){const a=TM.acts.get(id);if(a)editor({...a},false)}
  function catManager(after){const el=document.createElement('div');el.className='tm-ed-bg';let list=TM.cats.map(c=>({...c}));
    const draw=()=>`<div class="tm-ed" role="dialog" aria-modal="true" aria-label="Kategoriler"><div class="tm-ed-h"><b class="tm-ed-tt">Kategoriler</b><button type="button" class="tm-ib" data-x aria-label="Kapat">${I.x}</button></div>
      <div class="tm-cl">${list.map((c,i)=>`<div class="tm-ci"><input class="tm-ce" data-i="${i}" data-f="icon" value="${E(c.icon)}" aria-label="Simge" maxlength="4"><input type="color" data-i="${i}" data-f="color" value="${c.color}" aria-label="Renk"><input class="tm-cn" data-i="${i}" data-f="name" value="${E(c.name)}" aria-label="Ad"><span class="tm-cc">${[...TM.acts.values()].filter(a=>a.cat===c.id).length}</span>${c.id==='diger'?'':`<button class="tm-ib" data-rm="${i}" aria-label="${E(c.name)} kategorisini sil">${I.trash}</button>`}</div>`).join('')}</div>
      <div class="tm-ed-f"><button class="tm-btn ghost" data-addc>${I.plus}Yeni kategori</button><span style="flex:1"></span><button class="tm-btn pri" data-ok>Kaydet</button></div><p class="tm-mut">Silinen kategorideki aktiviteler “Diğer”e geçer.</p></div>`;
    el.innerHTML=draw();document.body.appendChild(el);busy=true;
    el.addEventListener('input',e=>{const t=e.target;if(t.dataset.i!=null)list[+t.dataset.i][t.dataset.f]=t.value});
    el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-x]')){el.remove();busy=false;after?.();return}
      if(e.target.closest('[data-addc]')){list.push({id:'c'+Date.now().toString(36),name:'Yeni kategori',color:'#3E63DD',icon:'⭐'});el.innerHTML=draw();el.querySelector('.tm-ci:last-child .tm-cn')?.select();return}
      const rm=e.target.closest('[data-rm]');if(rm){list.splice(+rm.dataset.rm,1);el.innerHTML=draw();return}
      if(e.target.closest('[data-ok]')){const ids=new Set(list.map(c=>c.id));for(const a of TM.acts.values())if(!ids.has(a.cat)){a.cat='diger';TM.save(a,true)}TM.setCats(list);el.remove();busy=false;toast('Kategoriler kaydedildi');after?.()}})}

  /* ── görevler: Notlar'daki yapılacak satırları ── */
  function tasks(){const out=[];for(const p of pages.values())for(const b of p.blocks){if(b.t!=='todo')continue;const text=plain(b.h).trim();if(!text)continue;
      const d=b.d||(isDaily(p)?p.date:'')||datesOf(b)[0]||'';out.push({p,b,text,date:d,done:!!b.c})}return out}
  function setDone(o,v){o.b.c=v;touch(o.p);if(typeof P!=='undefined'&&P&&P.id===o.p.id&&typeof replaceNode==='function')replaceNode(o.b)}
  function postpone(o,d){if(isDaily(o.p)&&!o.b.d)moveToDay(o.p,o.b,d);else setBlockDate(o.p,o.b,d)}
  const taskRow=o=>`<div class="tm-task${o.done?' done':''}"><button class="tm-chk${o.done?' on':''}" data-tdone="${o.p.id}:${o.b.id}" aria-label="${o.done?'Geri al':'Tamamla'}" aria-pressed="${o.done}"></button><span class="tm-tt">${E(o.text)}</span>
      <span class="tm-meta">${o.date?`<span class="tm-date${o.date<today()&&!o.done?' late':''}">${E(dayLabel(o.date))}</span>`:''}<a class="tm-src" href="#p/${o.p.id}" title="Sayfayı aç">${E(titleOf(o.p))}</a></span>
      ${o.done?'':`<button class="tm-ib" data-tlater="${o.p.id}:${o.b.id}" title="Yarına ertele" aria-label="Yarına ertele">${I.later}</button>`}</div>`;
  const findTask=k=>{const[pid,bid]=k.split(':');const p=pages.get(pid);const b=p?.blocks.find(x=>x.id===bid);return b?{p,b,text:plain(b.h),date:b.d||(isDaily(p)?p.date:''),done:!!b.c}:null};

  /* ── aktivite satırı ve blokları ── */
  const actRow=(a,showDate)=>{const c=TM.cat(a.cat);return`<button class="tm-act st-${a.status}" data-act-open="${a.id}" style="--c:${c.color}"><span class="tm-bar"></span><span class="tm-time">${a.start?`${a.start}${a.end?'–'+a.end:''}`:showDate?'':'Gün içi'}${showDate?`<small>${E(dayLabel(a.date))}</small>`:''}</span>
    <span class="tm-tt">${E(TM.label(a,a.occ||a.date))}${a.desc?`<small>${E(a.desc.slice(0,80))}</small>`:''}</span><span class="tm-catl"><i>${E(c.icon)}</i>${E(c.name)}</span><span class="tm-dur">${a.dur?fm(a.dur):''}</span>
    <span class="tm-st" data-act-st="${a.id}" title="Durumu değiştir" role="button" tabindex="0">${ST[a.status]}</span></button>`};

  /* ═════ TAKVİM: gün / hafta ızgarası (ay görünümü Notlar'ın kendi takvimi) ═════ */
  const modeSeg=()=>`<div class="tm-mseg" role="radiogroup" aria-label="Takvim görünümü">${[['week','Hafta','H'],['month','Ay','A'],['year','Yıl','Y']].map(([k,l,kb])=>{const on=calMode===k||(k==='week'&&calMode==='day');return`<button data-calmode="${k}" class="${on?'on':''}" role="radio" aria-checked="${on}" title="${l} görünümü (${kb})">${l}</button>`}).join('')}</div>`;
  function weekStart(d){return addDays(d,-((pd(d).getDay()+6)%7))}
  /* ═════ YIL görünümü (Apple Takvim gibi): 12 küçük ay; tek tık gün seçer, çift tık o günün gün görünümü, ay adına tık ay görünümü ═════ */
  /* ── ortak başlık: solda başlık + ‹ Bugün ›, sağda Doğum günleri · Hafta/Ay/Yıl · Ekle ── */
  const bdSoon=()=>{try{return TM.upcoming(7).length}catch{return 0}};
  const bdBtn=()=>{const n=bdSoon();return`<button class="cal-bd${calMode==='bdays'?' on':''}" data-calmode="bdays" title="Doğum günleri ve özel günler (D)"><span aria-hidden="true">🎂</span><span class="l">Doğum günleri</span>${n?`<i aria-label="${n} yakında">${n}</i>`:''}</button>`};
  const head=(title,nav)=>`<div class="cal-h"><h1>${title}</h1>${nav||''}<span class="cal-sp"></span>${bdBtn()}${modeSeg()}<button class="cal-add" data-qadd title="Etkinlik ya da doğum günü ekle (N)">${I.plus}<span>Ekle</span></button></div>`;
  const wide=()=>matchMedia('(min-width:1001px)').matches;
  /* gün kartı: geniş ekranda tıklanan günün yanında açılır; dar ekranda ızgaranın altında hep görünür (iPhone Takvim gibi) */
  function popDay(anchor){const dp=$('#dp'),root=dp?.closest('.cal');if(!dp||!root)return;if(!wide()){dp.classList.remove('open');return}
    dp.classList.add('open');const r=anchor.getBoundingClientRect(),c=root.getBoundingClientRect(),W=dp.offsetWidth,H=dp.offsetHeight,gap=10;
    let left=r.right-c.left+gap,side='l';if(left+W>c.width){left=r.left-c.left-W-gap;side='r'}if(left<0)left=Math.max(0,Math.min(c.width-W,r.left-c.left));
    const vh=innerHeight-16-c.top;let top=r.top-c.top;top=Math.max(Math.min(top,vh-H),8-c.top>0?8-c.top:0);
    dp.style.left=left+'px';dp.style.top=top+'px';dp.style.transformOrigin=side==='l'?'left top':'right top';
    anim(dp,[{opacity:0,transform:'scale(.96)'},{opacity:1,transform:'none'}],{duration:200,easing:OUT})}
  function closeDay(){const dp=$('#dp.open');if(!dp)return false;dp.classList.remove('open');$$('.cd.sel,.tm-dh.sel,.yv-d.sel').forEach(x=>x.classList.remove('sel'));return true}

  /* ── hızlı ekleme penceresi (Fantastical gibi): yazdıkça ne ekleneceği önizlenir ── */
  const MOL=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  function pvHTML(q,base){const p=parse(q,base);if(!q.trim())return`<span class="qk-c mute">Bir şey yaz — tarih, saat ve tekrar kendiliğinden anlaşılır</span>`;
    if(p.kind==='bday'){const md=p.date.slice(5),y=new Date().getFullYear();let d=`${y}-${md}`;if(d<today())d=`${y+1}-${md}`;const n=Math.round((pd(d)-pd(today()))/864e5),age=p.byear?(+d.slice(0,4)-p.byear):0;
      return`<span class="qk-c bd">🎂 ${E(p.title||'Doğum günü')}</span><span class="qk-c">Her yıl ${+md.slice(3)} ${MOL[+md.slice(0,2)-1]}</span><span class="qk-c">${n===0?'Bugün':n===1?'Yarın':n+' gün sonra'}</span>${age?`<span class="qk-c">${age} yaşına giriyor</span>`:''}`}
    const c=p.cat?TM.cat(p.cat):null;
    return`<span class="qk-c ttl">${E(p.title||(c?c.name:'Etkinlik'))}</span><span class="qk-c">📅 ${E(dayLabel(p.date))}${dayLabel(p.date)===fmtShort(p.date)?' '+E(fmtWd(p.date)):''}</span>${p.start?`<span class="qk-c">🕒 ${p.start}${p.end?'–'+p.end:''}</span>`:p.dur?`<span class="qk-c">⏱ ${fm(p.dur)}</span>`:''}${p.rep?`<span class="qk-c">↻ ${REPL[p.rep]}</span>`:''}${c?`<span class="qk-c" style="--c:${c.color}">${E(c.icon)} ${E(c.name)}</span>`:''}${p.status==='done'?'<span class="qk-c">✓ yapıldı</span>':''}`}
  const QX=['Spor yarın 18:00-19:30','Toplantı cuma 10:00','Fizik her pazartesi 9:00','Ayşe doğum günü 12 mart 2004'];
  function quick(date){document.querySelector('.qk-bg')?.remove();const d0=date||selDayOr(),el=document.createElement('div');el.className='tm-ed-bg qk-bg';
    el.innerHTML=`<form class="qk" role="dialog" aria-modal="true" aria-label="Hızlı ekle"><div class="qk-in">${I.plus}<input name="q" autocomplete="off" placeholder="Ne var? — “Spor yarın 18:00” ya da “Ayşe doğum günü 12 mart”" aria-label="Ne eklensin"></div>
      <div class="qk-pv" aria-live="polite">${pvHTML('',d0)}</div>
      <div class="qk-ex"><span>Örnek:</span>${QX.map(x=>`<button type="button" data-qx="${E(x)}">${E(x)}</button>`).join('')}</div>
      <div class="qk-f"><button type="button" class="tm-btn ghost" data-qmore>Ayrıntılı</button><button type="button" class="tm-btn ghost" data-qbd>🎂 Doğum günü</button><span style="flex:1"></span><span class="qk-k">${E(dayLabel(d0))} için · ↵ ekle</span><button type="submit" class="tm-btn pri">Ekle</button></div></form>`;
    document.body.appendChild(el);const f=el.querySelector('form'),inp=f.q,pv=f.querySelector('.qk-pv');
    anim(el,[{opacity:0},{opacity:1}],{duration:160,easing:OUT});anim(f,[{opacity:0,transform:'translateY(-8px) scale(.98)'},{opacity:1,transform:'none'}],{duration:260,easing:OUT});setTimeout(()=>inp.focus(),30);
    const close=()=>{el.remove()};const upd=()=>{pv.innerHTML=pvHTML(inp.value,d0);f.querySelector('.qk-ex').hidden=!!inp.value.trim()};
    inp.addEventListener('input',upd);
    el.addEventListener('click',e=>{if(e.target===el)return close();const x=e.target.closest('[data-qx]');if(x){inp.value=x.dataset.qx;upd();inp.focus();return}
      if(e.target.closest('[data-qbd]')){close();Yearly.open(null,d0);return}
      if(e.target.closest('[data-qmore]')){const p=parse(inp.value,d0);close();if(p.kind==='bday')Yearly.open(null,p.date);else{newAct({date:p.date,start:p.start,end:p.end});setTimeout(()=>{const t=document.querySelector('.tm-ed-t');if(t&&p.title){t.value=p.title}},60)}}});
    f.addEventListener('submit',e=>{e.preventDefault();if(!inp.value.trim()){inp.focus();return}const a=quickAdd(inp.value,{date:d0});if(a){close();if(cur()==='cal'){selDay=a.occ||a.date;if(calMode==='month'){try{calM=new Date(pd(selDay).getFullYear(),pd(selDay).getMonth(),1)}catch{}}rerender(true)}}});
    el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close()}})}

  function renderYear(){const sd=selDayOr(),y=pd(sd).getFullYear(),t=today(),by=new Map(),ph=matchMedia('(max-width:760px)').matches;
    for(const p of pages.values())if(p.date)by.set(p.date,(by.get(p.date)||0)+1);
    let months='';for(let m=0;m<12;m++){const off=(new Date(y,m,1).getDay()+6)%7,dim=new Date(y,m+1,0).getDate();let h='';
      for(let i=0;i<off;i++)h+='<span></span>';
      for(let dd=1;dd<=dim;dd++){const d=ymd(new Date(y,m,dd)),n=TM.onDay(d).length+(by.get(d)||0),hl=hol(d),w=(off+dd-1)%7>4;
        h+=ph?`<span class="yv-d${d===t?' today':''}${hl&&!hl.half?' hol':''}${n?' has':''}">${dd}</span>`:`<button class="yv-d${d===t?' today':''}${d===sd?' sel':''}${hl&&!hl.half?' hol':''}${w?' wk':''}${n?' has':''}" data-ypick="${d}" aria-label="${E(fmtShort(d))}${n?` · ${n} kayıt`:''}${hl?' · '+E(hl.n):''}"${hl?` title="${E(hl.n)}"`:''}>${dd}</button>`}
      const cm=y===pd(t).getFullYear()&&m===pd(t).getMonth();
      const inner=`<div class="yv-w">${DOW.map(x=>`<span>${x.slice(0,1)}</span>`).join('')}</div><div class="yv-g">${h}</div>`;
      months+=ph?`<button class="yv-m tap" data-ymonth="${m}" aria-label="${MONTHS[m]} ${y}"><span class="yv-h${cm?' cur':''}">${MONTHS[m]}</span>${inner}</button>`:`<section class="yv-m"><button class="yv-h${cm?' cur':''}" data-ymonth="${m}">${MONTHS[m]}</button>${inner}</section>`}
    const isCur=y===pd(t).getFullYear();
    $('#view').innerHTML=`<div class="wide cal tm-cal kt"><div class="tm-gwrap">${head(String(y),navGrp('gnav','Önceki yıl','Sonraki yıl',isCur))}
      <div class="yv">${months}</div></div><aside class="dp" id="dp" aria-label="Gün ayrıntısı"></aside></div>`;renderDay()}
  function renderBdays(){$('#view').innerHTML=`<div class="wide cal tm-cal kt kt-bd">${head('Doğum günleri')}${Yearly.page()}</div>`;Yearly.pageWire()}
  function renderGrid(){if(calMode==='year')return renderYear();if(calMode==='bdays')return renderBdays();
    // telefonda hafta = üstte 7 günlük şerit + seçili günün saatleri (sıkışık 7 sütun yerine)
    const sd=selDayOr(),narrow=matchMedia('(max-width:760px)').matches,wk=[...Array(7)].map((_,i)=>addDays(weekStart(sd),i)),days=calMode==='day'||narrow?[sd]:wk,strip=calMode==='week'&&narrow,t=today();
    const y=pd(days[days.length-1]).getFullYear(),same=pd(days[0]).getMonth()===pd(days[days.length-1]).getMonth();
    const title=days.length===1?`${fmtShort(sd)} <em>${E(fmtWd(sd))}</em>`:(same?`${pd(days[0]).getDate()} – ${fmtShort(days[6])}`:`${pd(days[0]).getDate()} ${MONTHS[pd(days[0]).getMonth()].slice(0,3)} – ${pd(days[6]).getDate()} ${MONTHS[pd(days[6]).getMonth()].slice(0,3)}`)+` <em>${y}</em>`;
    const allday=d=>{const ta=Tasks.forDay(d),un=TM.onDay(d).filter(a=>!a.start);return`${holChip(d,'tm-chip')}${air(d).map(x=>airChip(x,'tm-chip')).join('')}${un.map(a=>`<button class="tm-chip${a.kind?' is-bd':''}" data-act-open="${a.id}" data-occ="${d}" style="--c:${colOf(a)}">${a.kind==='bday'?'':E(TM.cat(a.cat).icon)+' '}${E(TM.label(a,d))}</button>`).join('')}${Tasks.monthChips(d)}`};
    let cols='';for(const d of days){const ev=TM.onDay(d).filter(a=>a.start);
      cols+=`<div class="tm-col${d===t?' today':''}${d===sd&&calMode==='week'?' sel':''}" data-gday="${d}">${ev.map(a=>{const s=TM.hm(a.start),du=Math.max(20,a.dur||60),c=TM.cat(a.cat);
        return`<div class="tm-ev st-${a.status}${a.rep?' is-rep':''}" data-ev="${a.id}" data-occ="${d}" style="--c:${c.color};top:${s*PX}px;height:${du*PX-2}px" tabindex="0" title="${E(a.title)} · ${a.start}${a.end?'–'+a.end:''}${a.rep?' · '+repTxt(a):''}"><b>${E(a.title)}</b><small>${a.start}${a.end?'–'+a.end:''} · ${E(c.name)}</small><i class="tm-rs" data-rs></i></div>`}).join('')}
        ${d===t?`<div class="tm-now" style="top:${(new Date().getHours()*60+new Date().getMinutes())*PX}px"></div>`:''}</div>`}
    const dh=d=>`<button class="tm-dh${d===t?' today':''}${d===sd?' sel':''}${hol(d)&&!hol(d).half?' hol':''}" data-gpick="${d}" aria-label="${E(fmtWd(d))} ${E(fmtShort(d))}"><small>${DOW[(pd(d).getDay()+6)%7]}</small><b>${pd(d).getDate()}</b></button>`;
    $('#view').innerHTML=`<div class="wide cal tm-cal kt"><div class="tm-gwrap">
      ${head(title,navGrp('gnav',calMode==='day'?'Önceki gün':'Önceki hafta',calMode==='day'?'Sonraki gün':'Sonraki hafta',(strip?wk:days).includes(t)))}
      ${strip?`<div class="tm-strip">${wk.map(dh).join('')}</div>`:''}
      <div class="tm-g${days.length>1?' wk':''}${strip?' one':''}" style="--n:${days.length}"><div class="tm-gh"${strip?' hidden':''}><span></span>${days.map(d=>`<button class="tm-dh${d===t?' today':''}${d===sd?' sel':''}${hol(d)&&!hol(d).half?' hol':''}" data-gpick="${d}"><small>${DOW[(pd(d).getDay()+6)%7]}</small><b>${pd(d).getDate()}</b></button>`).join('')}</div>
        <div class="tm-ad"><span>tüm gün</span>${days.map(d=>`<div class="tm-adc" data-gday-ad="${d}">${allday(d)}</div>`).join('')}</div>
        <div class="tm-gs" id="tmScroll"><div class="tm-gb" style="height:${1440*PX}px"><div class="tm-hrs">${(()=>{const n=new Date(),nm=n.getHours()*60+n.getMinutes(),on=days.includes(t);return[...Array(24)].map((_,h)=>`<span style="top:${h*60*PX}px"${on&&Math.abs(h*60-nm)<14?' class="hide"':''}>${String(h).padStart(2,'0')}:00</span>`).join('')+(on?`<span class="now" style="top:${nm*PX}px">${TM.fmtHM(nm)}</span>`:'')})()}</div>${cols}</div></div></div></div>
      <aside class="dp" id="dp" aria-label="Gün ayrıntısı"></aside></div>`;
    renderDay();const sc=$('#tmScroll');if(sc)sc.scrollTop=Math.max(0,(Math.min(...days.flatMap(d=>TM.onDay(d).filter(a=>a.start).map(a=>TM.hm(a.start))),new Date().getHours()*60-90,7*60))*PX-10)}
  /* sürükle-bırak: taşı (15 dk adım, haftada günler arası) ve alttan uzat */
  function gridDrag(e){const ev=e.target.closest('.tm-ev');if(!ev||e.button>0)return;const a=TM.acts.get(ev.dataset.ev);if(!a)return;e.preventDefault();
    const rs=!!e.target.closest('[data-rs]'),y0=e.clientY,x0=e.clientX,s0=TM.hm(a.start),d0=a.dur||60,cols=$$('.tm-col'),col0=ev.closest('.tm-col');let moved=false,ns=s0,nd=d0,day=a.date;
    ev.setPointerCapture(e.pointerId);busy=true;
    const mv=m=>{const dy=(m.clientY-y0)/PX;if(Math.abs(m.clientY-y0)+Math.abs(m.clientX-x0)>4)moved=true;if(!moved)return;ev.classList.add('drag');
      if(rs){nd=Math.max(15,Math.round((d0+dy)/15)*15);ev.style.height=nd*PX-2+'px'}
      else{ns=Math.max(0,Math.min(1440-15,Math.round((s0+dy)/15)*15));ev.style.top=ns*PX+'px';const c=cols.find(c=>{const r=c.getBoundingClientRect();return m.clientX>=r.left&&m.clientX<r.right});
        if(c&&c.dataset.gday!==day){day=c.dataset.gday;c.appendChild(ev)}}
      ev.querySelector('small').textContent=`${TM.fmtHM(ns)}–${TM.fmtHM(ns+nd)}`};
    const up=()=>{ev.removeEventListener('pointermove',mv);ev.removeEventListener('pointerup',up);ev.removeEventListener('pointercancel',up);busy=false;ev.classList.remove('drag');
      if(!moved){open(a.id,ev.dataset.occ);return}a.start=TM.fmtHM(ns);a.end=TM.fmtHM(ns+nd);a.dur=nd;
      if(a.rep){const o=ev.dataset.occ||a.date;if(day!==o)a.date=addDays(a.date,Math.round((pd(day)-pd(o))/864e5))}else a.date=day;TM.save(a);toast(`${a.title} → ${dayLabel(day)} ${a.start}–${a.end}`)};
    ev.addEventListener('pointermove',mv);ev.addEventListener('pointerup',up);ev.addEventListener('pointercancel',up)}
  function slotClick(e){const c=e.target.closest('.tm-col');if(!c||e.target.closest('.tm-ev'))return;const r=c.getBoundingClientRect(),min=Math.max(0,Math.min(1410,Math.floor((e.clientY-r.top)/PX/30)*30));
    newAct({date:c.dataset.gday,start:TM.fmtHM(min),end:TM.fmtHM(min+60)})}

  /* gün paneli (her takvim görünümünde sağda): aktiviteler, görevler, notlar */
  // doğum günü rengi sabit (pembe); diğerleri kategori rengi
  const colOf=a=>a.kind==='bday'?'#DB2777':TM.cat(a.cat).color;
  const agRow=a=>{const c=TM.cat(a.cat),bd=a.kind==='bday';return`<button class="ag-ev st-${a.status}" data-act-open="${a.id}" data-occ="${a.occ||a.date}" style="--c:${colOf(a)}" title="${E(a.title)}"><span class="ag-tm">${a.start?`${a.start}${a.end?`<small>${a.end}</small>`:''}`:'<small>gün boyu</small>'}</span><i aria-hidden="true"></i><span class="ag-nm">${E(TM.label(a,a.occ||a.date))}<small>${bd?'Doğum günü · her yıl':E(c.name)+(a.rep?' · '+repTxt(a):'')}${!bd&&a.status==='done'?' · tamamlandı':!bd&&a.status==='doing'?' · devam ediyor':''}</small></span></button>`};
  /* mini ay takvimi (gün/hafta görünümünde yan panelin üstünde) */
  function miniCal(sel){const b=pd(sel),y=b.getFullYear(),m=b.getMonth(),off=(new Date(y,m,1).getDay()+6)%7,t=today();let h='';
    for(let i=0;i<42;i++){const d=ymd(new Date(y,m,1-off+i)),o=pd(d).getMonth()!==m,has=TM.onDay(d).length||Tasks.forDay(d).length;
      h+=`<button class="tmc-d${o?' out':''}${hol(d)&&!hol(d).half?' hol':''}${d===t?' today':''}${d===sel?' sel':''}" data-mpick="${d}" aria-label="${E(fmtShort(d))}"${d===sel?' aria-current="date"':''}>${pd(d).getDate()}${has?'<i></i>':''}</button>`}
    return`<div class="tmc"><div class="tmc-h"><b>${MONTHS[m]} <em>${y}</em></b><button class="tb" data-mnav="-1" aria-label="Önceki ay">${I.l}</button><button class="tb" data-mnav="1" aria-label="Sonraki ay">${I.r}</button></div>
      <div class="tmc-w">${DOW.map(x=>`<span>${x.slice(0,2)}</span>`).join('')}</div><div class="tmc-g">${h}</div></div>`}
  const yrBtn=()=>`<button class="tm-yrb" data-yearly title="Her yıl tekrarlanan gün ekle — doğum günü, yıldönümü…">${SV('<path d="M12.5 6.5A4.75 4.75 0 0 0 4 5M3.5 9.5A4.75 4.75 0 0 0 12 11"/><path d="M4 2.5V5h2.5M12 13.5V11H9.5"/>')}<span>Her yıl</span></button>`;
  const navGrp=(k,pl,nl,isNow)=>`<div class="cal-nav"><button class="tb" data-${k}="-1" title="${pl} (←)" aria-label="${pl}">${I.l}</button><button class="tb${isNow?' now':''}" data-${k}="0" title="Bugüne dön (T)">Bugün</button><button class="tb" data-${k}="1" title="${nl} (→)" aria-label="${nl}">${I.r}</button></div>`;
  function dayPanelExtra(d){const h=hol(d);return(h?`<div class="dp-hol${h.half?' half':''}">${E(h.n)}<small>${h.half?'yarım gün tatil':'resmî tatil'}</small></div>`:'')+dayPanelExtra0(d)}
  function dayPanelExtra0(d){const L=TM.onDay(d).sort((a,b)=>(a.start||'').localeCompare(b.start||'')),tk=tasks().filter(o=>o.date===d),tot=L.reduce((s,a)=>s+(a.status==='done'?a.dur:0),0);
    return`${L.length?`<div class="ag-sec"><div class="ag-h">Etkinlikler${tot?`<span>${fm(tot)} tamamlandı</span>`:''}</div>
      <div class="ag-l">${L.map(agRow).join('')}</div></div>`:''}
      ${air(d).length?`<div class="ag-sec"><div class="ag-h">Yeni bölümler<span>yayın takvimi</span></div><div class="tm-dl">${air(d).map(x=>`<button class="tm-air" data-go="#lib/i/${E(x.iid)}"><em>${x.hm}</em><b>${E(x.title)}</b><small>${x.ep}. bölüm</small></button>`).join('')}</div></div>`:''}
      <div class="ag-sec"><div class="ag-h">Görevler</div><div class="tm-dl tk-list" data-drop-day="${d}">${Tasks.dayList(d)}</div></div>${tk.length?`<div class="ag-sec"><div class="ag-h">Notlardaki yapılacaklar</div><div class="tm-dl">${tk.map(taskRow).join('')}</div></div>`:''}`}

  /* ═════ GÖREVLER ═════ */
  function renderTasks(){return Tasks.render()}

  /* ═════ İSTATİSTİKLER (aktivite ve görevler) ═════ */
  let SR=lsg('time:srange','week');
  function renderStats(){setCrumb(I.chart,'İstatistikler');const t=today(),b=SR==='week'?weekStart(t):SR==='month'?t.slice(0,8)+'01':addDays(t,-89),e=SR==='week'?addDays(b,6):SR==='month'?addDays(t.slice(0,8)+'01',new Date(pd(t).getFullYear(),pd(t).getMonth()+1,0).getDate()-1):t;
    const L=TM.between(b,e),done=L.filter(a=>a.status==='done'),plan=L.filter(a=>a.status!=='done'),mDone=done.reduce((s,a)=>s+a.dur,0),mPlan=L.reduce((s,a)=>s+a.dur,0);
    const tk=TK.list().filter(o=>TK.dayOf(o)>=b&&TK.dayOf(o)<=e),tkd=tk.filter(o=>o.status==='done').length;
    const byCat=TM.cats.map(c=>[c,done.filter(a=>a.cat===c.id).reduce((s,a)=>s+a.dur,0)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]),cmax=byCat[0]?.[1]||1;
    const days=[];for(let d=b;d<=e&&days.length<92;d=addDays(d,1))days.push(d);
    const per=days.map(d=>{const o={d};for(const c of TM.cats)o[c.id]=done.filter(a=>a.date===d&&a.cat===c.id).reduce((s,a)=>s+a.dur,0);o.tot=TM.cats.reduce((s,c)=>s+o[c.id],0);return o});
    const mx=Math.max(60,...per.map(o=>o.tot)),step=[30,60,120,180,240,360,480,720].find(x=>x*4>=mx)||Math.ceil(mx/4/60)*60,top=step*4,H=180,W=Math.max(320,Math.min(760,innerWidth-80)),pl=44,bw=Math.max(3,Math.min(26,(W-pl)/per.length*.6));
    let svg='';for(let i=0;i<=4;i++){const y=10+H-H*i/4;svg+=`<line x1="${pl}" x2="${W}" y1="${y}" y2="${y}" class="gl"/><text x="${pl-6}" y="${y+4}" text-anchor="end">${i?fm(step*i).replace(' 0 dk',''):'0'}</text>`}
    per.forEach((o,i)=>{const x=pl+(W-pl)/per.length*(i+.5)-bw/2;let y=10+H;const segs=TM.cats.filter(c=>o[c.id]);segs.forEach((c,j)=>{const h=H*o[c.id]/top,g=j?2:0;y-=h;svg+=`<rect x="${x}" y="${y+g}" width="${bw}" height="${Math.max(0,h-g)}" rx="${j===segs.length-1?Math.min(3,bw/2):0}" fill="${c.color}"/>`});
      if(per.length<=31&&(per.length<=8||i%Math.ceil(per.length/10)===0))svg+=`<text x="${x+bw/2}" y="${H+28}" text-anchor="middle">${per.length<=8?DOW[(pd(o.d).getDay()+6)%7]:pd(o.d).getDate()}</text>`;
      svg+=`<rect class="tm-hit" x="${pl+(W-pl)/per.length*i}" y="10" width="${(W-pl)/per.length}" height="${H}" data-sday="${o.d}"><title>${fmtShort(o.d)} · ${fm(o.tot)}${segs.length?' — '+segs.map(c=>c.name+' '+fm(o[c.id])).join(', '):''}</title></rect>`});
    let streak=0;for(let d=t;;d=addDays(d,-1)){if(TM.onDay(d).some(a=>a.status==='done'))streak++;else if(d!==t)break;if(streak>400)break}
    const avg=mDone/Math.max(1,days.filter(d=>d<=t).length);
    $('#view').innerHTML=`<div class="wrap tm-page"><div class="tm-ph"><h1>İstatistikler</h1><div class="tm-mseg">${[['week','Bu hafta'],['month','Bu ay'],['q','Son 90 gün']].map(([k,l])=>`<button data-sr="${k}" class="${SR===k?'on':''}">${l}</button>`).join('')}</div></div>
      <div class="tm-kpis"><div><small>Tamamlanan süre</small><b>${fm(mDone)}</b></div><div><small>Planlanan + yapılan</small><b>${fm(mPlan)}</b></div><div><small>Aktivite</small><b>${done.length}<span> / ${L.length}</span></b></div><div><small>Görev</small><b>${tkd}<span> / ${tk.length}</span></b></div><div><small>Günlük ortalama</small><b>${fm(avg)}</b></div><div><small>Seri</small><b>${streak} gün</b></div></div>
      ${L.length?`<div class="sh"><span>Günlere göre tamamlanan süre</span><span class="rule"></span></div>${byCat.length>1?`<div class="tm-lg">${byCat.map(([c])=>`<span><i style="background:${c.color}"></i>${E(c.name)}</span>`).join('')}</div>`:''}
        <svg class="tm-chart" viewBox="0 0 ${W} ${H+36}" role="img" aria-label="Günlük tamamlanan süre">${svg}</svg>
        <div class="sh"><span>Kategorilere göre</span><span class="rule"></span></div><div class="tm-bars">${byCat.length?byCat.map(([c,v])=>`<div class="tm-hb"><span>${E(c.icon)} ${E(c.name)}</span><span class="tm-tr"><i style="width:${100*v/cmax}%;background:${c.color}"></i></span><span>${fm(v)} · %${Math.round(100*v/Math.max(1,mDone))}</span></div>`).join(''):'<div class="none">Bu aralıkta tamamlanmış aktivite yok.</div>'}</div>
        ${plan.length?`<div class="sh"><span>Bekleyen planlar · ${plan.length}</span><span class="rule"></span></div><div class="tm-list">${plan.slice(0,8).map(a=>actRow(a,true)).join('')}</div>`:''}`
      :`<div class="tm-empty"><b>Bu aralıkta kayıt yok</b><p>Aktivite ekledikçe zaman kullanımın burada grafiklere dönüşür. Hiçbir sayı uydurulmaz.</p></div>`}
      ${Tasks.statsHTML(b,e)}
      <p class="tm-mut" style="margin-top:22px">Notlar, Study Log ve Kütüphane'yi birlikte görmek için <a href="../istatistik/" data-fullstats>İstatistik merkezi →</a></p></div>`}

  /* ── olaylar (tek yerden) ── */
  function bind(){const v=$('#view');
    v.addEventListener('submit',e=>{const f=e.target;if(f.matches('.tm-qa[data-qa]')){e.preventDefault();const q=f.q.value.trim();if(!q)return;const a=quickAdd(q,{date:f.dataset.qa||undefined,cat:f.dataset.cat});if(a){f.q.value='';if(cur()==='cal'){selDay=a.date}}rerender();setTimeout(()=>$('.tm-qa[data-qa] input')?.focus(),20);return}
      },true);
    v.addEventListener('click',e=>{const t=e.target;
      const st=t.closest('[data-act-st]');if(st){e.preventDefault();e.stopPropagation();const a=TM.acts.get(st.dataset.actSt);if(a){a.status=a.status==='plan'?'doing':a.status==='doing'?'done':'plan';TM.save(a)}return}
      const ao=t.closest('[data-act-open]');if(ao){e.preventDefault();e.stopPropagation();open(ao.dataset.actOpen,ao.dataset.occ);return}
      const td=t.closest('[data-tdone]');if(td){e.preventDefault();e.stopPropagation();const o=findTask(td.dataset.tdone);if(o){setDone(o,!o.done);rerender()}return}
      const tl=t.closest('[data-tlater]');if(tl){e.stopPropagation();const o=findTask(tl.dataset.tlater);if(o){const d=addDays(o.date&&o.date>today()?o.date:today(),1);postpone(o,d);toast(`Ertelendi → ${dayLabel(d)}`);rerender()}return}
      const cm=t.closest('[data-calmode]');if(cm){e.stopPropagation();setMode(cm.dataset.calmode);return}
      const gn=t.closest('[data-gnav]');if(gn){const n=+gn.dataset.gnav;if(n===0)selDay=today();else if(calMode==='year'){const b=pd(selDayOr());selDay=ymd(new Date(b.getFullYear()+n,b.getMonth(),Math.min(b.getDate(),28)))}else selDay=addDays(selDayOr(),n*(calMode==='day'?1:7));rerender(true);return}
      const yp=t.closest('[data-ypick]');if(yp){selDay=yp.dataset.ypick;$$('.yv-d.sel').forEach(x=>x.classList.remove('sel'));yp.classList.add('sel');renderDay(true);popDay(yp);return}
      const ym=t.closest('[data-ymonth]');if(ym){const y=pd(selDayOr()).getFullYear(),m=+ym.dataset.ymonth;selDay=pd(selDayOr()).getMonth()===m?selDayOr():ymd(new Date(y,m,1));setMode('month');return}
      const mp=t.closest('[data-mpick]');if(mp){selDay=mp.dataset.mpick;rerender(true);return}
      const mn=t.closest('[data-mnav]');if(mn){const b=pd(selDayOr()),n=new Date(b.getFullYear(),b.getMonth()+ +mn.dataset.mnav,1);selDay=ymd(n);rerender(true);return}
      if(t.closest('[data-dpx]')){closeDay();return}
      const qa=t.closest('[data-qadd]');if(qa){quick(selDayOr());return}
      const ca=t.closest('[data-cadd]');if(ca){e.stopPropagation();quick(ca.dataset.cadd);return}
      if(t.closest('[data-bdadd]')){Yearly.open(null,selDayOr());return}
      const gp=t.closest('[data-gpick]');if(gp&&gp.closest('.tm-strip')){selDay=gp.dataset.gpick;rerender(true);return}
      if(gp){selDay=gp.dataset.gpick;if(calMode==='week'||calMode==='day'){$$('.tm-dh.sel,.tm-col.sel').forEach(x=>x.classList.remove('sel'));gp.classList.add('sel');$(`.tm-col[data-gday="${selDay}"]`)?.classList.add('sel');renderDay(true);popDay(gp)}else rerender();return}
      if(t.closest('[data-newact]')){newAct({date:today()});return}
      const qc=t.closest('[data-qcat]');if(qc){const inp=$('.tm-qa[data-qa] input');lss('time:lastcat',qc.dataset.qcat);if(inp&&inp.value.trim()){const f=inp.form;f.dataset.cat=qc.dataset.qcat;f.requestSubmit();delete f.dataset.cat}else newAct({cat:qc.dataset.qcat,date:today()});return}
      if(t.closest('[data-catm]')){catManager(rerender);return}
      const sr=t.closest('[data-sr]');if(sr){SR=sr.dataset.sr;lss('time:srange',SR);rerender();return}
      const sd=t.closest('[data-sday]');if(sd){selDay=sd.dataset.sday;calMode='day';lss('time:calmode','day');go('#cal');return}
      const fl=t.closest('[data-fullstats]');if(fl){e.preventDefault();try{if(window.parent!==window&&parent.HUB?.open){parent.HUB.open('p:istatistik');return}}catch{}location.href='../istatistik/'+(location.search.includes('local')?'?local':'');return}
      if(cur()==='cal'&&calMode!=='month'&&t.closest('.tm-col'))slotClick(e);
      if(cur()==='cal'&&!t.closest('#dp,.cd,[data-gpick],[data-ypick]'))closeDay()});
    v.addEventListener('keydown',e=>{const st=e.target.closest?.('[data-act-st]');if(st&&(e.key==='Enter'||e.key===' ')){e.preventDefault();st.click()}const ev=e.target.closest?.('.tm-ev');if(ev&&e.key==='Enter')open(ev.dataset.ev,ev.dataset.occ)});
    v.addEventListener('pointerdown',e=>{if(e.target.closest('.tm-ev'))gridDrag(e)});
    /* ay görünümünde aktivite sürükle → başka güne */
    v.addEventListener('dragstart',e=>{const c=e.target.closest?.('[data-mact]');if(!c)return;e.dataTransfer.setData('text/x-act',c.dataset.mact);e.dataTransfer.effectAllowed='move'},true);
    v.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('text/x-act')&&e.target.closest('.cd')){e.preventDefault();$$('.cd.over').forEach(x=>x.classList.remove('over'));e.target.closest('.cd').classList.add('over')}},true);
    v.addEventListener('drop',e=>{const id=e.dataTransfer.getData('text/x-act'),cd=e.target.closest('.cd');if(!id||!cd)return;e.preventDefault();e.stopPropagation();const a=TM.acts.get(id);if(a){a.date=cd.dataset.day;TM.save(a);selDay=a.date;toast(`${a.title} → ${dayLabel(a.date)}`)}},true);
    TM.on(()=>{if(!busy&&['cal','tasks','stats'].includes(cur()))rerender()});
    v.addEventListener('dblclick',e=>{const y=e.target.closest('[data-ypick]');if(y){selDay=y.dataset.ypick;setMode('day')}});
    addEventListener('keydown',calKeys)}
  // görünüm değiştir: ay görünümü Notlar'ın calM'ini kullanır → seçili günün ayına eşitle
  function setMode(k){calMode=k;lss('time:calmode',k);try{const b=pd(selDayOr());calM=new Date(b.getFullYear(),b.getMonth(),1)}catch{}rerender(true)}
  /* klavye: T bugün · G/H/A/Y görünüm · ← → önceki/sonraki · N yeni etkinlik (yazı alanında ve açık pencerede çalışmaz) */
  function calKeys(e){if(cur()!=='cal'||busy||e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented)return;const tg=e.target;
    if(tg.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('.tm-ed-bg,.dpk-bg,[aria-modal="true"]:not([hidden])'))return;
    if(e.key==='Escape'&&closeDay()){e.preventDefault();return}
    const k=e.key.toLocaleLowerCase('tr'),M={g:'day',h:'week',a:'month',y:'year',d:'bdays'},click=s=>{const b=document.querySelector(s);if(b){e.preventDefault();b.click()}};
    if(M[k]){e.preventDefault();if(calMode!==M[k])setMode(M[k])}else if(k==='t')click('[data-cal="0"],[data-gnav="0"]');
    else if(e.key==='ArrowLeft')click('[data-cal="-1"],[data-gnav="-1"]');else if(e.key==='ArrowRight')click('[data-cal="1"],[data-gnav="1"]');
    else if(k==='n'){e.preventDefault();quick(selDayOr())}}
  function rerender(soft){if(typeof renderView!=='function'||!['cal','tasks','stats'].includes(cur()))return;const was=!!$('#dp.open');renderView(!soft&&!was);
    // gün kartı açıkken eklenen/değişen kayıttan sonra kart kapanmasın
    if(was&&cur()==='cal'){const d=selDayOr(),a=$(`.cd[data-day="${d}"],.tm-dh[data-gpick="${d}"],.yv-d[data-ypick="${d}"]`);if(a){a.classList.add('sel');popDay(a);const dp=$('#dp');if(dp)dp.getAnimations().forEach(x=>x.finish())}}}
  /* ay görünümü hücrelerine aktivite şeritleri */
  // anime yeni bölümleri (Medya → yayın takvimi): sadece gösterim, tıklayınca animenin ayrıntısı
  const air=d=>{try{return Media.airing(d)||[]}catch{return[]}};
  const airChip=(x,cls)=>`<button class="${cls} is-air" data-go="#lib/i/${E(x.iid)}" title="${E(x.title)} · ${x.ep}. bölüm · ${x.hm}"><i></i><span><em>${x.hm}</em> ${E(x.title)} · ${x.ep}. bölüm</span></button>`;
  function monthChips(d){return holChip(d,'tm-mc')+monthChips0(d)}
  function monthChips0(d){const L=TM.onDay(d),A=air(d);if(!L.length&&!A.length)return'';if(!L.length)return A.slice(0,3).map(x=>airChip(x,'tm-mc')).join('')+(A.length>3?`<div class="more">+${A.length-3} bölüm</div>`:'');
    const room=Math.max(0,3-L.length);return L.slice(0,3).map(a=>{return`<div class="tm-mc st-${a.status}${a.kind?' is-bd':''}" draggable="${!a.rep}" ${a.rep?'':`data-mact="${a.id}" `}data-act-open="${a.id}" data-occ="${d}" style="--c:${colOf(a)}" title="${E(TM.label(a,d))}${a.start?' · '+a.start:''}${a.rep?' · '+repTxt(a):''}"><i></i><span>${a.start?`<em>${a.start}</em> `:''}${E(TM.label(a,d))}</span></div>`}).join('')+A.slice(0,room).map(x=>airChip(x,'tm-mc')).join('')+(L.length+A.length>3?`<div class="more">+${L.length+A.length-Math.min(3,L.length)-Math.min(room,A.length)} daha</div>`:'')}
  function dismiss(){document.querySelectorAll('.tm-ed-bg').forEach(e=>e.remove());closeDay();busy=false;if(typeof Yearly!=='undefined')Yearly.close(true)}
  return{head,popDay,closeDay,quick,hol,setMode,yrBtn,edit,newBday,dismiss,get calMode(){return calMode},renderGrid,dayPanelExtra,monthChips,miniCal,navGrp,qaHTML,renderTasks,renderStats,bind,newAct,quickAdd,parse,tasks,modeSeg}})();
