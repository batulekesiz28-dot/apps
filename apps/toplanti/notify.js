/* Toplantı — bildirimler ve arayüz sesleri (Bil)
   • Sesler: dosya yok, WebAudio ile üretilir; yumuşak, kısa, huzurlu (marimba/çan benzeri). Ayar toplanti:snd {on,vol}
   • Tarayıcı bildirimi: sekme arkadayken/küçültülmüşken (izin gerekir); service worker varsa onunla (Android'de şart)
   • Telefonda çalsın: ntfy.sh — her kişinin kendi gizli konusu (toplanti:ntfy {on,topic}), profilde nt alanı.
     Arayan/mesaj atan, karşı taraf çevrimdışıysa o konuya yollar → telefondaki ntfy uygulaması çalar (site kapalıyken de). */
const Bil=(()=>{
  const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const cfg=()=>({on:true,vol:.7,...get('toplanti:snd',{})});
  let AC=null;const ac=()=>{if(!AC)try{AC=new AudioContext({latencyHint:'interactive'})}catch{return null}if(AC.state==='suspended')AC.resume().catch(()=>{});return AC};
  addEventListener('pointerdown',()=>{if(AC?.state==='suspended')AC.resume().catch(()=>{})},{capture:true,passive:true});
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
  function play(k,force){const c0=cfg();if(!force&&!c0.on)return;const l=S[k];if(!l)return;const c=ac();if(!c)return;
    const out=c.createGain(),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3800;out.gain.value=.55*c0.vol;out.connect(lp).connect(c.destination);
    const t0=c.currentTime+.02;l.forEach(([f,t,d,g,kind])=>note(c,out,f,t0+t,d,g,kind));setTimeout(()=>{try{out.disconnect();lp.disconnect()}catch{}},2500)}
  /* çalan arama: 3 sn'de bir tur, durdurma fonksiyonu döner */
  function ring(){let on=true;const go=()=>{if(!on)return;play('ring',true);setTimeout(go,2800)};go();return()=>{on=false}}

  /* ── tarayıcı bildirimi ── */
  const can=()=>'Notification' in window,perm=()=>can()?Notification.permission:'unsupported';
  async function ask(){if(!can())return'unsupported';try{return await Notification.requestPermission()}catch{return perm()}}
  async function show(title,body,o={}){if(perm()!=='granted')return false;const url=o.url||location.href,opt={body:String(body||'').slice(0,180),tag:o.tag||'toplanti',renotify:true,icon:o.icon||'icon-192.png',badge:'icon-192.png',data:{url},requireInteraction:!!o.sticky,silent:true};
    try{const r=navigator.serviceWorker&&await Promise.race([navigator.serviceWorker.getRegistration(),new Promise(r=>setTimeout(r,800))]);if(r?.showNotification){await r.showNotification(title,opt);return true}}catch{}
    try{const n=new Notification(title,opt);n.onclick=()=>{try{focus();parent.focus?.()}catch{}if(o.url)location.href=o.url;n.close()};return true}catch{return false}}
  navigator.serviceWorker?.addEventListener?.('message',e=>{const u=e.data?.tpGo;if(u&&typeof u==='string'&&u.startsWith(location.origin))location.href=u});

  /* ── telefonda çalsın (ntfy) ── */
  const rnd=n=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return[...a].map(x=>'abcdefghijkmnpqrstuvwxyz23456789'[x%32]).join('')};
  const ph=()=>{let p=get('toplanti:ntfy',null);if(!p||!/^tp[a-z0-9]{18,40}$/.test(p.topic||'')){p={on:false,topic:'tp'+rnd(22)};put('toplanti:ntfy',p)}return p};
  const setPh=o=>{const p={...ph(),...o};put('toplanti:ntfy',p);return p};
  const last=new Map();
  /* başkasına (konusu profilinde) bildirim: kısa aralıkla tekrar etmez */
  async function ping(topic,o){if(!/^tp[a-z0-9]{18,40}$/.test(topic||''))return false;const key=topic+'|'+(o.key||'');const gap=o.gap??30e3;if(Date.now()-(last.get(key)||0)<gap)return false;last.set(key,Date.now());
    try{const r=await fetch('https://ntfy.sh/',{method:'POST',body:JSON.stringify({topic,title:String(o.title||'Toplantı').slice(0,80),message:String(o.body||'').slice(0,300)||' ',priority:o.prio||3,tags:o.tags||[],click:o.url||undefined})});return r.ok?true:r.status}catch{return 0}}
  return{play,ring,can,perm,ask,show,ph,setPh,ping,cfg,setCfg:o=>put('toplanti:snd',{...cfg(),...o})}})();
