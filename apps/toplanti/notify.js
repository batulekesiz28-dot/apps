/* Toplantı — bildirimler ve arayüz sesleri (Bil)
   • Sesler: dosya yok, WebAudio ile üretilir; yumuşak, kısa, huzurlu (marimba/çan benzeri). Ayar toplanti:snd {on,vol}
   • Tarayıcı bildirimi: sekme arkadayken/küçültülmüşken (izin gerekir); service worker varsa onunla (Android'de şart)
   • Telefonda çalsın: ntfy.sh — her kişinin kendi gizli konusu (toplanti:ntfy {on,topic}), profilde nt alanı.
     Arayan/mesaj atan, karşı taraf çevrimdışıysa o konuya yollar → telefondaki ntfy uygulaması çalar (site kapalıyken de). */
const Bil=(()=>{
  const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const AND=typeof And!=='undefined'?And:null; /* Android uygulaması (android.js) */
  const cfg=()=>({on:true,vol:.7,...get('toplanti:snd',{})});
  let AC=null,uyku=0,uyT=0;const DROID=/Android/i.test(navigator.userAgent);
  const ac=()=>{if(!AC)try{AC=new AudioContext({latencyHint:DROID?'balanced':'interactive'})}catch{return null}if(AC.state==='suspended')AC.resume().catch(()=>{});
    /* Android'de ses motoru 7 sn sessizlikte uyur (sürekli çalışması telefonu yoruyor ve ısıtıyordu); yeni ses gelince kendiliğinden uyanır */
    if(DROID){uyku=0;clearTimeout(uyT);uyT=setTimeout(()=>{if(AC.state==='running'){uyku=1;AC.suspend().catch(()=>{})}},7e3)}return AC};
  /* tarayıcı sesi ancak bir dokunuştan sonra açar: ilk dokunuş/tuşta ses motoru hazırlanır ve açık kalır → sekme arkadayken de ses gelir */
  /* (2026-12-24) eskiden HER dokunuşta yeni ses düğümü kuruluyordu → açıksa dokunma; Android'de ilk dokunuşun hareketi bitince bir kez açılır */
  const unlock=e=>{if(AC&&(AC.state==='running'||uyku))return;if(DROID&&e){clearTimeout(unlock.t);unlock.t=setTimeout(unlock,380);return}const c=ac();if(!c)return;try{const o=c.createOscillator(),g=c.createGain();g.gain.value=0;o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+.02)}catch{}};
  for(const ev of ['pointerdown','keydown','touchstart'])addEventListener(ev,unlock,{capture:true,passive:true});
  const audible=()=>AC?.state==='running'||!!uyku;
  /* tek nota: ana ton + yumuşak üst ses (marimba: 4x, çan: 2.76x), kısa vuruş, uzun sönüm, alçak geçiren süzgeç */
  function note(c,out,f,t,d,g,kind){const o=c.createOscillator(),o2=c.createOscillator(),a=c.createGain(),a2=c.createGain();
    o.type='sine';o.frequency.value=f;o2.type='sine';o2.frequency.value=f*(kind==='bell'?2.76:4);
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.012);a.gain.exponentialRampToValueAtTime(.0008,t+d);
    a2.gain.setValueAtTime(0,t);a2.gain.linearRampToValueAtTime(g*(kind==='bell'?.22:.12),t+.006);a2.gain.exponentialRampToValueAtTime(.0005,t+d*.35);
    o.connect(a).connect(out);o2.connect(a2).connect(out);o.start(t);o2.start(t);o.stop(t+d+.05);o2.stop(t+d+.05)}
  /* sesler: [frekans, başlangıç sn, süre, güç, tür] */
  const S={
    msg:[[784,0,.55,.5],[1175,.09,.7,.42]],              // gelen mesaj: iki yumuşak nota (sol → re)
    soft:[[988,0,.35,.28]],                              // açık sohbette gelen mesaj: tek hafif nota
    sent:[[660,0,.16,.22],[880,.035,.2,.16]],             // gönderildi: minik "tık"
    notify:[[880,0,.9,.4,'bell'],[1318,.12,1.1,.3,'bell']],// bildirim: çan
    join:[[523,0,.5,.32],[659,.08,.5,.3],[784,.16,.7,.32]],// biri katıldı: yükselen üçlü
    leave:[[784,0,.45,.28],[659,.08,.45,.26],[523,.16,.7,.28]],// biri ayrıldı: inen üçlü
    on:[[740,0,.18,.22]],off:[[494,0,.2,.22]],            // mikrofon/kamera açıldı/kapandı
    ring:[[659,0,.6,.5,'bell'],[784,.18,.6,.45,'bell'],[988,.36,1,.45,'bell']], // çalan arama (bir tur)
    hello:[[523,0,.6,.3],[784,.1,.6,.28],[1046,.2,1.1,.3,'bell']]};// görüşmeye girdin
  function play(k,force){if(AND&&document.hidden&&/^(msg|notify|ring)$/.test(k))return; /* Android uygulaması arkadayken sesi bildirim çalar */const c0=cfg();if(!force&&!c0.on)return;const l=S[k];if(!l)return;const c=ac();if(!c)return;
    const out=c.createGain(),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3800;out.gain.value=.55*c0.vol;out.connect(lp).connect(c.destination);
    const t0=c.currentTime+.02;l.forEach(([f,t,d,g,kind])=>note(c,out,f,t0+t,d,g,kind));setTimeout(()=>{try{out.disconnect();lp.disconnect()}catch{}},2500)}
  /* Zippo (2026-12-21, silmede yakma): kapak açılış “çınn”, çakmak taşı + alev “fuf”, kapanış “tak”. Dosya yok, gürültü + metal tınısı sentezi. */
  function zippo(k){const c0=cfg();if(!c0.on)return;const uy=uyku,c=ac();if(!c||c.state!=='running'&&!uy)return;const t=c.currentTime+.01,out=c.createGain();out.gain.value=.5*c0.vol;out.connect(c.destination);
    const nz=(d,f,q,g,t0,a=.002,type='bandpass')=>{const n=Math.ceil(c.sampleRate*d),b=c.createBuffer(1,n,c.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;
      const s=c.createBufferSource(),bf=c.createBiquadFilter(),gn=c.createGain();s.buffer=b;bf.type=type;bf.frequency.value=f;bf.Q.value=q;gn.gain.setValueAtTime(0,t0);gn.gain.linearRampToValueAtTime(g,t0+a);gn.gain.exponentialRampToValueAtTime(.0005,t0+d);s.connect(bf).connect(gn).connect(out);s.start(t0);s.stop(t0+d+.02)};
    const ping=(f,d,g,t0)=>{const o=c.createOscillator(),gn=c.createGain();o.frequency.value=f;gn.gain.setValueAtTime(0,t0);gn.gain.linearRampToValueAtTime(g,t0+.003);gn.gain.exponentialRampToValueAtTime(.0004,t0+d);o.connect(gn).connect(out);o.start(t0);o.stop(t0+d+.02)};
    if(k==='open'){nz(.03,5200,1.2,.5,t);[3150,4720,6930,8400].forEach((f,i)=>ping(f,.32-i*.05,.09-i*.015,t+.004))}
    else if(k==='strike'){nz(.07,4200,.9,.55,t);nz(.05,6500,1.5,.3,t+.03);nz(.45,700,.6,.35,t+.06,.05,'lowpass')}
    else{nz(.04,2600,1.4,.55,t);ping(1850,.12,.07,t);ping(2700,.08,.05,t)}
    setTimeout(()=>{try{out.disconnect()}catch{}},900)}
  /* çalan arama: 3 sn'de bir tur, durdurma fonksiyonu döner. o.title verilirse ve sayfa görünmüyorsa sistem bildirimi de her turda yeniden çalar */
  function ring(o){let on=true,i=0;const go=()=>{if(!on)return;play('ring',true);if(o?.title&&(o.when?o.when():document.visibilityState!=='visible')&&i++<15)show(o.title,o.body,{tag:'tp-call',sticky:true,silent:audible(),vibrate:[700,300,700,300,700],url:o.url,icon:o.icon,face:o.face,alive:()=>on});setTimeout(go,2800)};go();
    return()=>{on=false;closeTag('tp-call')}}
  /* servis çalışanındaki zili de sustur (bildirimi kapatmak yetmez: 3,5 sn'de bir yeniden gösteriyor) */
  async function sus(k){try{const r=await navigator.serviceWorker?.getRegistration(swScope.href);r?.active?.postMessage({tpSus:k})}catch{}}
  async function closeTag(tag){if(AND){AND.post({t:'kapat',tag});return}if(typeof window.tpNative==='function'){try{window.tpNative(JSON.stringify({t:'untoast',tag}))}catch{}return}try{const r=await navigator.serviceWorker?.getRegistration();(await r?.getNotifications({tag})||[]).forEach(n=>n.close())}catch{}}

  /* ── tarayıcı bildirimi ── */
  const can=()=>!!AND||'Notification' in window,perm=()=>AND?AND.st.bil||'default':can()?Notification.permission:'unsupported';
  async function ask(){if(AND){const r=await AND.ask({t:'izin'},120e3);return r.st?.bil||perm()}if(!can())return'unsupported';try{return await Notification.requestPermission()}catch{return perm()}}
  /* aynı kişiden art arda gelen mesajlar tek bildirimde alt alta birikir (WhatsApp gibi); yoksa her yeni bildirim öncekinin yerine geçip
     önceki mesaj kayboluyordu. Sohbet açılınca (stackClear) ya da 10 dk sessizlikte sıfırlanır. */
  const STK=new Map();
  function stack(tag,line){line=String(line||'').trim();const now=Date.now();let s=STK.get(tag);if(!s||now-s.at>10*60e3)s={l:[],at:now};
    if(line&&s.l[s.l.length-1]!==line)s.l.push(line);s.l=s.l.slice(-5);s.at=now;STK.set(tag,s);return s.l.join('\n')}
  function stackClear(tag){if(tag)STK.delete(tag);else STK.clear();if(tag)closeTag(tag)}
  async function show(title,body,o={}){
    /* Windows uygulamasında (Toplanti.exe): bildirimi uygulama gösterir (tepsi → Windows bildirimi); tıklayınca pencere açılır */
    if(typeof window.tpNative==='function'){if(o.stack)body=stack(o.tag||'toplanti',body);const img=o.face&&typeof Masa!=='undefined'?await Masa.face(o.face[0],o.face[1]):''; /* yüz hazırlanırken okunduysa gösterme */if(o.stack&&!STK.has(o.tag||'toplanti')||o.alive&&!o.alive())return false;
      try{await window.tpNative(JSON.stringify({t:'notify',title:String(title||'Toplantı').slice(0,60),body:String(body||'').slice(-250),url:o.url||location.href,call:o.tag==='tp-call',tag:o.tag||'',reply:!!o.act,img}));return true}catch{return false}}
    if(AND){if(perm()!=='granted')return false;AND.post({t:'bildir',title:String(title||'Toplantı').slice(0,80),body:String(body||'').slice(0,400),url:o.url||location.href,call:o.tag==='tp-call',icon:/^https:/.test(o.icon||'')?o.icon:''});return true} /* satırları uygulama biriktirir */
    if(perm()!=='granted')return false;if(o.stack)body=stack(o.tag||'toplanti',body);const url=o.url||location.href,opt={body:String(body||'').slice(-400),tag:o.tag||'toplanti',renotify:true,icon:o.icon||'icon-192.png',badge:'badge-96.png',data:{url},timestamp:Date.now(),requireInteraction:!!o.sticky,silent:o.silent??(cfg().on&&audible()),vibrate:o.vibrate||[180,90,180]};
    try{const r=navigator.serviceWorker&&await Promise.race([navigator.serviceWorker.getRegistration(),new Promise(r=>setTimeout(r,800))]);if(r?.showNotification){await r.showNotification(title,o.act?{...opt,actions:ACTS}:opt);return true}}catch{}
    try{const n=new Notification(title,opt);n.onclick=()=>{try{focus();parent.focus?.()}catch{}if(o.url)location.href=o.url;n.close()};return true}catch{return false}}
  /* bildirimdeki Yanıtla / Okundu (2026-12-22): kök sw.js seçilen işi 'tp-act' önbelleğine yazar; açık sayfa hemen, kapalıysa açılınca buradan yapılır.
     Adres satırından mesaj GÖNDERİLMEZ (bağlantıyla kandırma olmasın) — sadece bu sitenin kendi önbelleği. SW'nin bilmesi gereken susturulan/üye olunan
     gruplar da aynı yere yazılır. */
  const ACTS=[{action:'reply',type:'text',title:'Yanıtla',placeholder:'Mesaj yaz'},{action:'read',title:'Okundu'}];let actB=0;
  const actDo=a=>{if(!a||Date.now()-a.at>864e5)return;const h=new URL(a.url).hash,d=/^#dm=([\w-]+)/.exec(h),g=/^#sohbet=([A-Z0-9]{6})/.exec(h),k=d?People.dmKey(d[1]):g?.[1];if(!k)return;if(a.text)Chat.send(k,String(a.text).slice(0,4000));Chat.markRead(k,true);return k};
  async function acts(){if(actB||typeof People==='undefined'||!People.signed)return;
    if(AND){actB=1;try{const r=await AND.ask({t:'isler'});for(const a of r.l||[])actDo(a);
        /* görünmeden açıldıysa: yazılanlar buluta ulaşınca uygulama kapatılır */
        setTimeout(()=>AND.post({t:'isbitti'}),(r.l||[]).length?5000:300)}catch(e){console.warn('bildirim işi',e)}actB=0;return}
    if(!window.caches)return;actB=1;try{const c=await caches.open('tp-act');for(const q of await c.keys()){if(!/\/act-/.test(q.url))continue;const a=await(await c.match(q)).json().catch(()=>null);await c.delete(q);
      actDo(a)}}catch(e){console.warn('bildirim işi',e)}actB=0}
  async function swInfo(){if(!AND&&!window.caches||typeof Chat==='undefined'||typeof People==='undefined'||!People.signed)return;try{const g=Chat.rooms().map(r=>r.c).filter(c=>!c.startsWith('dm:')),j=JSON.stringify({g:g.filter(c=>!Chat.muted(c)),m:Chat.rooms().map(r=>r.c).filter(c=>c.startsWith('dm:')&&Chat.muted(c)).map(c=>'dm='+c.slice(3).split('_').find(x=>x!==People.uid))});if(j===swInfo.l)return;swInfo.l=j;if(AND){AND.post({t:'bilgi',j});return}await(await caches.open('tp-act')).put('info',new Response(j))}catch{}}
  setTimeout(()=>{acts();swInfo()},4500);setInterval(swInfo,20e3);addEventListener('pagehide',swInfo);document.addEventListener('visibilitychange',()=>{swInfo();if(!document.hidden)acts()});navigator.serviceWorker?.addEventListener?.('message',e=>{if(e.data?.tpAct)acts()});
  window.__tpNativeGo=u=>{if(typeof u==='string'&&u.startsWith(location.origin)){if(u===location.href&&typeof route==='function')route();else location.href=u}};
  navigator.serviceWorker?.addEventListener?.('message',e=>{const k=e.data?.tpSus;if(typeof k==='string'&&typeof People!=='undefined')People.sustur(k,e.data)});
  navigator.serviceWorker?.addEventListener?.('message',e=>{const u=e.data?.tpGo;if(u&&typeof u==='string'&&u.startsWith(location.origin)){if(u===location.href&&typeof route==='function')route();else location.href=u}});

  /* ── telefonda çalsın (ntfy) ── */
  const rnd=n=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return[...a].map(x=>'abcdefghijkmnpqrstuvwxyz23456789'[x%32]).join('')};
  const ph=()=>{let p=get('toplanti:ntfy',null);if(!p||!/^tp[a-z0-9]{18,40}$/.test(p.topic||'')){p={on:false,topic:'tp'+rnd(22)};put('toplanti:ntfy',p)}return p};
  const setPh=o=>{const p={...ph(),...o};put('toplanti:ntfy',p);return p};
  const last=new Map();
  /* başkasına (konusu profilinde) bildirim: kısa aralıkla tekrar etmez */
  /* ── KENDİ AKTARICIMIZ (tools/push-relay, Cloudflare Worker): ntfy.sh herkese açık sunucuda IP başına günde 250 mesaj veriyor; dolunca
     (429) hiçbir bildirim gitmiyordu. Aktarıcının adresi + VAPID açık anahtarı tools/push-relay/relay.json'da (kur.ps1 yazar).
     Dosya yoksa (henüz kurulmadıysa) eski yol: ntfy.sh. Gönderme: önce aktarıcı; kimseye ulaşmadıysa (eski cihaz ntfy'a kayıtlı) ntfy.sh. */
  const RELAYF=new URL('../../tools/push-relay/relay.json',location.href).href;
  let RL=get('toplanti:relay',null);
  async function relay(){const fresh=RL&&Date.now()-RL.at<(RL.url?6:1)*3600e3;if(fresh)return RL.url?RL:null;
    try{const r=await fetch(RELAYF,{cache:'no-store'});const j=r.ok?await r.json():{};
      RL={url:/^https:\/\//.test(j.url||'')&&/^B[\w-]{80,90}$/.test(j.key||'')?j.url.replace(/\/+$/,''):'',key:j.key||'',at:Date.now()}}
    catch{RL={url:RL?.url||'',key:RL?.key||'',at:Date.now()-(RL?.url?5.5:.5)*3600e3}}
    put('toplanti:relay',RL);return RL.url?RL:null}
  const jpost=(u,d)=>fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});
  /* aralık içinde gelenler YUTULMAZ: aralık bitince en sonuncusu (birden çoksa “N yeni mesaj”) gönderilir — eskiden art arda yazılan
     mesajlarda sadece ilki bildirim oluyordu */
  const PEND=new Map();
  /* ileri tarihli bildirim (aktarıcı dakikada bir gönderir; uygulama kapalıyken de gelir). cancel → iptal */
  async function later(topic,at,o){if(!/^tp[a-z0-9]{18,40}$/.test(topic||''))return false;const R=await relay();if(!R)return false;
    try{const r=await jpost(R.url+'/later',{topic,at,key:String(o.key||'').slice(0,80),cancel:!!o.cancel,title:String(o.title||'Toplantı').slice(0,80),message:String(o.body||'').slice(0,300),priority:o.prio||4,click:o.url||''});return r.ok}catch{return false}}
  async function ping(topic,o){if(!/^tp[a-z0-9]{18,40}$/.test(topic||''))return false;const key=topic+'|'+(o.key||'');const gap=o.gap??30e3,since=Date.now()-(last.get(key)||0);
    if(since<gap){const p=PEND.get(key)||{n:0};p.n++;p.o=o;if(!p.t)p.t=setTimeout(()=>{PEND.delete(key);last.delete(key);ping(topic,{...p.o,gap:0,body:p.n>1?`${p.n} yeni mesaj · ${p.o.body||''}`:p.o.body})},gap-since+50);PEND.set(key,p);return true}
    last.set(key,Date.now());
    const m={title:String(o.title||'Toplantı').slice(0,80),message:String(o.body||'').slice(0,300)||' ',priority:o.prio||3,click:o.url||undefined,icon:o.icon&&/^https:/.test(o.icon)?o.icon:undefined};
    let rs=0;const R=await relay();
    if(R)try{const r=await jpost(R.url+'/send',{topic,...m});const j=await r.json().catch(()=>({}));if(j.sent>0&&(o.prio||3)<5)return true;rs=j.sent>0?true:r.ok?0:r.status}catch{}
    /* ntfy.sh: aktarıcı kimseye ulaşamadıysa; aramada (öncelik 5) ntfy uygulamasındaki gerçek zil için her zaman (sessiz hata) */
    try{const r=await fetch('https://ntfy.sh/',{method:'POST',body:JSON.stringify({topic,...m,tags:o.tags||[],...(o.sus?{priority:1}:{})})});return rs===true||r.ok?true:r.status}catch{return rs===true?true:0}}
  /* ── ARKA PLAN BİLDİRİMİ (web push, sunucusuz): tarayıcının push aboneliği ntfy.sh'ın herkese açık web push anahtarıyla açılır ve
     ntfy.sh'a "bu konuya mesaj gelince bana push at" diye kaydedilir (POST /v1/webpush). Arkadaşın Bil.ping ile o konuya yazınca
     ntfy.sh bu cihaza push gönderir → kök sw.js (tpPush) bildirimi gösterir: site/sekme kapalıyken de (Android Chrome, bilgisayarda
     Chrome/Edge arka planda açıkken; iPhone'da Ana Ekrana eklenmiş uygulamada). Aynı konu bütün cihazlarında (profildeki nt). */
  const NKEY='BEMjM0sNxh41x0a6Lz3YaqkJ7AUhZefxsOQgw-at69i0fM1CybVBcj7-QQXf4N_tPCgFnOXdRbQ5jrSrr9Yg9Lc';
  const u8=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');s+='='.repeat((4-s.length%4)%4);return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
  const swURL=new URL('../../sw.js',location.href),swScope=new URL('../../',location.href);
  const pushCan=()=>!!AND||'serviceWorker' in navigator&&'PushManager' in window&&isSecureContext;
  const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  const pushCfg=()=>get('toplanti:push',{on:false,at:0});
  async function swReg(){let r=await navigator.serviceWorker.getRegistration(swScope.href);if(!r)r=await navigator.serviceWorker.register(swURL.href,{scope:swScope.href});
    if(!r.active)await Promise.race([navigator.serviceWorker.ready,new Promise(x=>setTimeout(x,6000))]);return r}
  /* Android uygulaması: Google adresi geçersiz saydıysa (410) yenisi alınır → geçici konuya sessiz deneme (#cevap= hiçbir şey göstermez) */
  async function epDead(R,sub){const topic='tp'+[...crypto.getRandomValues(new Uint8Array(14))].map(x=>x.toString(16).padStart(2,'0')).join('');
    /* yeni adres Google'da birkaç saniye geç tanınıyor (ölçüldü: ilk 410, 10 sn sonra 201) → hemen ölü deme, bekleyip aynı adresi yeniden dene */
    try{for(const w of [...(navigator.webdriver?[50,50,50]:[5e3,1e4,15e3]),0]){if(!(await jpost(R.url+'/sub',{topic,sub})).ok)return false;
        const d=await(await jpost(R.url+'/send',{topic,title:'·',message:'·',priority:4,click:new URL('./#cevap=000000',location.href).href})).json();
        if(!(d.res||[]).some(x=>x===404||x===410)){jpost(R.url+'/unsub',{topic,endpoint:sub.endpoint}).catch(()=>{});return false}if(w)await new Promise(r=>setTimeout(r,w))}return true}catch{return false}}
  let PO=null;const pushOn=()=>PO||(PO=pushOn0().finally(()=>PO=null)); /* aynı anda tek kayıt */
  async function pushOn0(){if(!pushCan())return{ok:false,why:IOS?'iPhone’da önce Safari’de Paylaş → Ana Ekrana Ekle, sonra uygulamayı oradan açıp tekrar dene.':'Bu tarayıcı arka plan bildirimini desteklemiyor — Chrome ya da Edge kullan.'};
    const pm=await ask();if(pm!=='granted')return{ok:false,why:pm==='denied'?'Bildirim izni engelli — adres çubuğundaki ayar simgesinden Bildirimler → İzin ver.':'Bildirim izni verilmedi.'};
    try{const R=await relay(),KEY=R?R.key:NKEY;let s;
      if(AND){const p0=ph();let a,olu=false;for(let i=0;i<2;i++){a=await AND.ask({t:'push',key:KEY,topic:p0.topic,relay:R?.url||''},25e3);if(!a.ok)return{ok:false,why:a.why||'Telefon kaydı açılamadı.'};
        olu=!!R&&await epDead(R,{endpoint:a.endpoint,keys:{p256dh:a.p256dh,auth:a.auth}});if(!olu)break;if(!i){AND.post({t:'unpush'});await new Promise(r=>setTimeout(r,3000))}}
        if(olu){put('toplanti:push',{on:true,at:0});return{ok:false,why:'Google bu telefonun kaydını henüz açmadı. Uygulamayı birazdan yeniden açınca kendiliğinden denenir.'}}s={toJSON:()=>({endpoint:a.endpoint,keys:{p256dh:a.p256dh,auth:a.auth}})}}
      else{const r=await swReg();s=await r.pushManager.getSubscription();
      const k=s?.options?.applicationServerKey;if(s&&k&&btoa(String.fromCharCode(...new Uint8Array(k))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')!==KEY){await s.unsubscribe();s=null}
      if(!s)s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(KEY)})}
      const j=s.toJSON(),p=setPh({on:true});
      const res=R?await jpost(R.url+'/sub',{topic:p.topic,sub:{endpoint:j.endpoint,keys:j.keys}}).catch(()=>({ok:false,status:0}))
        :await fetch('https://ntfy.sh/v1/webpush',{method:'POST',body:JSON.stringify({endpoint:j.endpoint,auth:j.keys.auth,p256dh:j.keys.p256dh,topics:[p.topic]})});
      if(!res.ok)return{ok:false,why:'Bildirim sunucusu kaydı almadı ('+res.status+'). Biraz sonra tekrar dene.'};
      put('toplanti:push',{on:true,at:Date.now(),ep:j.endpoint,tp:p.topic,via:R?R.url:'ntfy'});try{People.syncNt?.()}catch{}return{ok:true}}
    catch(e){return{ok:false,why:'Açılamadı: '+(e?.message||e)}}}
  async function pushOff(){const c=pushCfg();put('toplanti:push',{on:false,at:0,off:true}); /* off: kullanıcı kendisi kapattı → kendiliğinden açılmaz */
    try{const r=AND?null:await navigator.serviceWorker.getRegistration(swScope.href),s=AND?{endpoint:c.ep||'',unsubscribe:async()=>AND.post({t:'unpush'})}:await r?.pushManager.getSubscription();
      if(s){const R=await relay();if(R)await jpost(R.url+'/unsub',{topic:ph().topic,endpoint:s.endpoint}).catch(()=>{});
        await fetch('https://ntfy.sh/v1/webpush',{method:'DELETE',body:JSON.stringify({endpoint:s.endpoint})}).catch(()=>{});await s.unsubscribe()}}catch{}return c}
  /* kayıt ntfy'da 60 gün, aktarıcıda 90 gün: günde bir yenile; konu değiştiyse (başka cihazın konusunu benimsedik) ya da aktarıcı yeni
     kurulduysa (via değişti → yeni anahtarla yeniden abone) hemen */
  async function pushKeep(force){const c=pushCfg();if(!pushCan()||perm()!=='granted')return;
    /* kurulumsuz: izin zaten verilmişse ve kullanıcı kapatmadıysa arka plan bildirimi kendiliğinden açılır (uygulama kapalıyken de arama çalar) */
    if(!c.on){if(c.off)return;return pushOn()}const R=await relay();
    if(!force&&Date.now()-c.at<20*3600e3&&c.tp===ph().topic&&(c.via||'ntfy')===(R?R.url:'ntfy'))return;await pushOn()}
  setTimeout(()=>pushKeep(),4000);
  /* profildeki konu (başka cihazında açılmış) bu cihaza da gelir → bütün cihazların aynı bildirimi alır */
  function adopt(t){if(!/^tp[a-z0-9]{18,40}$/.test(t||'')||ph().topic===t)return false;setPh({topic:t,on:true});pushKeep(true);return true}
  return{acts,actDo,sus,play,zippo,ring,can,perm,ask,show,ph,setPh,ping,cfg,setCfg:o=>put('toplanti:snd',{...cfg(),...o}),audible,closeTag,pushOn,pushOff,pushKeep,pushCan,adopt,IOS,relay,later,stackClear,get pushOK(){return pushCfg().on&&perm()==='granted'}}})();
