/* Toplantı — Windows uygulamasına özel parçalar (Toplanti.exe ≥ 2026.12.24a, tools/toplanti-exe). Tarayıcıda, telefonda ve eski
   uygulamada `Masa` boş durur, hiçbir şey değişmez.
   1) Tek parça pencere: Windows şeridi yok; küçült/büyüt/kapat burada çizilir, üst çubuğun boş yerinden sürüklenir ({t:'win'}, frame.go).
   2) Yüzen ada: görüntüyü burada tuvale çizer, uygulama ekranın üstüne koyar ({t:'isl'}, layer.go).
   3) Fotoğraflı bildirim: yüzü PNG yapar, bildirimdeki düğmeleri işler ({t:'toast'}, toast.go).
   4) Her yerden tuşlar: mikrofon, kulaklık, bas-konuş ({t:'keys'}/{t:'key'}, keys.go). Kayıt toplanti:tus.
   5) Her yerden hızlı mesaj ({t:'hiz'}, hiz.go, uygulama ≥ 2026.12.26b): kutu ayrı pencerede hizli.html; kişileri ve temayı buradan alır,
      mesajı bu sayfa gönderir (BroadcastChannel). Tuş toplanti:tus › hiz, kullanıcı seçene kadar boş.
      Ekrana at kliplerinin F tuşları da buradan geçer (kimlik 'at:'+klip, uygulama ≥ 2026.12.26a; atis.js `oyun`). */
const Masa=(()=>{
  const OK=typeof window.tpNative==='function'&&String(window.__tpNativeVer||'')>='2026.12.24a';
  if(!OK)return{ok:false,face:async()=>'',ayar:()=>''};
  const H=document.documentElement,post=m=>{try{return Promise.resolve(window.tpNative(JSON.stringify(m))).then(a=>{(a||[]).forEach(ev);return a},()=>[])}catch{return Promise.resolve([])}};

  /* ── 1) pencere ── */
  const bar=document.createElement('div');bar.className='wcb';bar.setAttribute('data-nomotion','');
  bar.innerHTML=`<button type="button" tabindex="-1" data-w="min" aria-label="Simge durumuna küçült"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M0 5.5h10"/></svg></button><button type="button" tabindex="-1" data-w="max" aria-label="Ekranı kapla"><svg class="r1" viewBox="0 0 10 10" aria-hidden="true"><rect x=".5" y=".5" width="9" height="9" rx="1.2"/></svg><svg class="r2" viewBox="0 0 10 10" aria-hidden="true"><rect x=".5" y="2.5" width="7" height="7" rx="1.2"/><path d="M2.6 2.4V1.7A1.2 1.2 0 0 1 3.8.5h4.5a1.2 1.2 0 0 1 1.2 1.2v4.5a1.2 1.2 0 0 1-1.2 1.2h-.7"/></svg></button><button type="button" tabindex="-1" data-w="close" aria-label="Kapat (tepside açık kalır)"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M.4.4l9.2 9.2M9.6.4L.4 9.6"/></svg></button>`;
  const edge=document.createElement('div');edge.className='wct';edge.innerHTML='<i></i><i></i>';
  document.body.append(edge,bar);
  bar.addEventListener('click',e=>{const w=e.target.closest('[data-w]')?.dataset.w;if(w)post({t:'win',e:w})});
  bar.addEventListener('pointerdown',e=>e.stopPropagation());bar.addEventListener('mousedown',e=>{e.preventDefault();e.stopPropagation()}); /* yazma kutusu odağı kaybetmesin */
  edge.addEventListener('mousedown',e=>{if(e.button)return;e.preventDefault();const i=[...edge.children].indexOf(e.target);post({t:'win',e:'top',x:i===0?-1:i===1?1:0})});
  window.__tpWin=()=>post({t:'win',e:'bar'});
  function winEv(m){const was=H.classList.contains('wcf');H.classList.toggle('wcf',!!m.on);H.classList.toggle('wcm',!!m.max);bar.querySelector('[data-w=max]').setAttribute('aria-label',m.max?'Önceki boyuta getir':'Ekranı kapla');if(!was&&m.on)fit()}
  const foc=()=>H.classList.toggle('wcoff',!document.hasFocus());addEventListener('focus',foc);addEventListener('blur',foc);
  /* sürükleme: başlıkların boş yeri. Tıklama bozulmasın diye pencere ancak imleç 4 px oynayınca taşınır */
  const HD='.ch-hd,.hm-top,.top,.sb-h',ACT='button,a,input,textarea,select,label,summary,video,iframe,[role=button],[role=slider],[role=menu],[contenteditable],[draggable=true],[data-a],[data-ch],[data-p],[data-pc],.ch-list,.ch-pop,.dz-bg';
  function free(e){if(!H.classList.contains('wcf')||e.button||!e.target.closest||e.target.closest(ACT))return false;
    if(!e.target.closest(HD)&&e.clientY>=34)return false;const c=getComputedStyle(e.target).cursor;return c==='auto'||c==='default'}
  let dn=null;
  addEventListener('mousedown',e=>{dn=free(e)?{x:e.clientX,y:e.clientY}:null},true);
  addEventListener('mousemove',e=>{if(!dn)return;if(!(e.buttons&1)){dn=null;return}if(Math.hypot(e.clientX-dn.x,e.clientY-dn.y)<4)return;dn=null;getSelection()?.removeAllRanges();post({t:'win',e:'drag'})},true);
  addEventListener('mouseup',()=>dn=null,true);
  addEventListener('dblclick',e=>{if(free(e)){getSelection()?.removeAllRanges();post({t:'win',e:'max'})}},true);
  addEventListener('contextmenu',e=>{if(H.classList.contains('wcf')&&!e.target.closest?.(ACT)&&(e.target.closest?.('.hm-top,.sb-h,.top')||e.clientY<34)){e.preventDefault();e.stopPropagation();post({t:'win',e:'menu'})}},true);
  /* köşeye denk gelen başlıklara sağdan dolgu; yeni öğe eklenince boyanmadan önce bakılır. Tam ekran pencereler masaustu.css'te aşağı iner */
  function fit(){if(!H.classList.contains('wcf'))return;const W=innerWidth,L=W-138;
    for(const h of document.querySelectorAll(HD)){const r=h.getBoundingClientRect(),on=r.width>0&&r.top<30&&r.right>L+4;dar=on&&r.width<240;if(h.classList.contains('wc-p')!==(on&&!dar))h.classList.toggle('wc-p',on&&!dar);if(h.classList.contains('wc-t')!==dar)h.classList.toggle('wc-t',dar)}
    /* kendi arayüzünde köşeye bırakılmış serbest çubuk/şerit: düğmelerin altına iner */
    for(const h of document.querySelectorAll('.kst,.fst')){const r=h.getBoundingClientRect(),m=h.classList.contains('wc-m'),on=r.width>0&&r.top-(m?36:0)<32&&r.right>L+4&&r.left>40;if(on!==m)h.classList.toggle('wc-m',on)}
    /* düğmelerin rengi: altında koyu tam ekran varsa beyaz */
    const x=document.elementsFromPoint(L+6,17).find(n=>!bar.contains(n)&&n!==edge),f=x?.closest?.(DARK);bar.classList.toggle('lt',!!f||H.dataset.lkUi==='retro'&&!!x?.closest?.(HD))}
  const DARK='.ch-vw,.sn,.trl,.ok-big,.itr,[data-koyu]';
  let fT=0,fU=0;const fitS=()=>{clearTimeout(fT);clearTimeout(fU);fT=setTimeout(fit,60);fU=setTimeout(fit,450)}; /* ikinci bakış: sayfa geçişi bitince (geçiş sırasında altta ne olduğu okunamıyor) */
  new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1&&(n.matches(HD)||n.firstElementChild&&n.querySelector(HD))){fit();fitS();return}
    if(ms.some(m=>m.target===document.body))fitS()}).observe(document.body,{childList:true,subtree:true});
  new MutationObserver(fitS).observe(H,{attributes:true,attributeFilter:['class','data-dzn','data-dz-sb','data-dz-fr','data-dz-hd','data-lk-ui','data-theme']});
  addEventListener('resize',fitS);

  /* ── ortak: yuvarlak yüz (fotoğraf ya da baş harf) ── */
  const IM=new Map();
  function img(src){let x=IM.get(src);if(!x){x=new Image();if(/^https?:/.test(src))x.crossOrigin='anonymous';x.ok=new Promise(r=>{x.onload=()=>r(true);x.onerror=()=>r(false)});x.src=src;IM.set(src,x);if(IM.size>60)IM.delete(IM.keys().next().value)}return x}
  const ready=x=>x.complete&&x.naturalWidth>0;
  const phOf=u=>{try{return u&&People.ph(u)||''}catch{return''}};
  function disc(g,n,u,k,cx,cy,r){g.save();g.beginPath();g.arc(cx,cy,r,0,7);g.clip();const p=phOf(u),x=p&&img(p.split('#')[0]);
    if(x&&ready(x)){const s=Math.min(x.naturalWidth,x.naturalHeight);g.drawImage(x,(x.naturalWidth-s)/2,(x.naturalHeight-s)/2,s,s,cx-r,cy-r,r*2,r*2)}
    else{const[a,b,c]=hue(k||n);g.fillStyle=`rgb(${a} ${b} ${c})`;g.fillRect(cx-r,cy-r,r*2,r*2);g.fillStyle='#fff';g.font=`600 ${r*.8}px Geist,"Segoe UI",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(initials(n),cx,cy+r*.06)}
    g.restore()}
  const b64=c=>c.toDataURL('image/png').split(',')[1]||'';
  async function face(u,n){try{const p=phOf(u);if(p)await Promise.race([img(p.split('#')[0]).ok,new Promise(r=>setTimeout(r,1500))]);
      const c=document.createElement('canvas');c.width=c.height=128;disc(c.getContext('2d'),n||'?',u,u,64,64,64);return b64(c)}catch{return''}}

  /* ── 2) yüzen ada ── */
  const cfg=()=>({ada:true,mic:{vk:77,c:1,a:1,s:0,n:'Ctrl + Alt + M'},deaf:null,ptt:null,...lsg('toplanti:tus',{})}),setC=o=>lss('toplanti:tus',{...cfg(),...o});
  const A={on:false,vis:false,s:1,k:''},svg=(k,c)=>img('data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]||k}</svg>`));
  /* A.giz: adadaki minik gizle düğmesi (2026-12-25, kullanıcı: “adayı Windows'tayken gizlemek için minik bir tuş”). Yalnız o görüşme için; görüşme bitince ya da ayardaki anahtarla geri gelir */
  const GIZ='<path d="M4 4l16 16"/><path d="M9.9 5.8A9.6 9.6 0 0 1 12 5.6c5 0 8.3 4 9.4 6.4a13 13 0 0 1-2.7 3.6M6.4 7.3A13.3 13.3 0 0 0 2.6 12c1.1 2.4 4.4 6.4 9.4 6.4a9.5 9.5 0 0 0 4.2-1"/><path d="M10 10a2.9 2.9 0 0 0 4 4"/>';
  const wantA=()=>(C.in||!!C.isl)&&!A.giz&&cfg().ada!==false&&!(typeof PIP!=='undefined'&&PIP.w&&!PIP.w.closed);
  function pill(w,s){const P0=12,c=document.createElement('canvas');c.width=Math.ceil((w+P0*2)*s);c.height=Math.ceil((44+P0*2)*s);const g=c.getContext('2d');g.scale(s,s);g.translate(P0,P0-4);
    g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=10*s;g.shadowOffsetY=3*s;g.fillStyle='#0C0D11';g.beginPath();g.roundRect(0,0,w,44,22);g.fill();g.shadowColor='transparent';
    g.strokeStyle='rgba(255,255,255,.13)';g.lineWidth=1;g.beginPath();g.roundRect(.5,.5,w-1,43,21.5);g.stroke();return[c,g,P0]}
  const cut=(g,t,w)=>{if(g.measureText(t).width<=w)return t;while(t&&g.measureText(t+'…').width>w)t=t.slice(0,-1);return t.trimEnd()+'…'};
  function draw(){const s=A.s,ps=[...P.values()],mic=!!(L.micOn&&L.raw),ttl=islTitle(),[st]=islStatus(),tm=C.in?callTime():'';
    const F=(ps.length?ps.slice(0,3).map(p=>({n:p.name,k:p.id,u:p.st?.uid,on:level(p.an)>.08})):[{n:C.isl?.n||ttl,k:C.isl?.u||C.code,u:C.isl?.u,on:false}]);
    F.forEach(f=>{const p=phOf(f.u);if(p&&!ready(img(p.split('#')[0])))img(p.split('#')[0]).ok.then(()=>A.k='')});
    const icn=[['micOff','#FF8A8E'],['mic','#FFFFFF'],['micOff','#0C0D11'],['leave','#FFFFFF'],[GIZ,'#FFFFFF']].map(a=>svg(...a));if(!icn.every(ready)){Promise.all(icn.map(x=>x.ok)).then(()=>{A.k='';paint()});return null}
    const k=[ttl,st,tm,mic,C.in,s,F.map(f=>f.k+f.on+phOf(f.u).length).join()].join('|');if(k===A.k)return null;A.k=k;
    const N='600 14px Geist,"Segoe UI",sans-serif',M='500 12px Geist,"Segoe UI",sans-serif',m=document.createElement('canvas').getContext('2d');m.font=N;
    const fw=28+(F.length-1)*18,tw=tm?Math.ceil(m.measureText(tm.replace(/\d/g,'0')).width):0;
    const heads=g=>F.forEach((f,i)=>{const x=8+14+i*18;g.fillStyle='#0C0D11';g.beginPath();g.arc(x,22,16,0,7);g.fill();disc(g,f.n,f.u,f.k,x,22,14);if(f.on){g.strokeStyle='#3DDC84';g.lineWidth=2;g.beginPath();g.arc(x,22,15,0,7);g.stroke()}});
    const t=(g,x,s0,f,c)=>{g.font=f;g.fillStyle=c;g.textAlign='left';g.textBaseline='middle';g.fillText(s0,x[0],x[1])};
    /* dar hâl: yüzler · süre (yoksa durum) · mikrofon kapalıysa işareti */
    m.font=N;const lab=tm||cut(m,st,150),lw=tm?tw:Math.ceil(m.measureText(lab).width),off=C.in&&!mic,w1=8+fw+10+lw+(off?26:0)+16,[c1,g1]=pill(w1,s);heads(g1);t(g1,[8+fw+10,22.5],lab,N,'#fff');if(off)g1.drawImage(icn[0],8+fw+10+lw+8,13,18,18);
    /* geniş hâl (üstüne gelince): ad + durum · süre · mikrofon · kapat */
    m.font=N;const a1=cut(m,ttl,150),aw=m.measureText(a1).width;m.font=M;const a2=cut(m,st,150),bw=Math.ceil(Math.max(aw,m.measureText(a2).width,70)),x2=8+fw+10,xt=x2+bw+14,xb=xt+(tw?tw+14:0),w2=xb+(C.in?42:0)+34+4+24+8,[c2,g2,P0]=pill(w2,s);
    heads(g2);t(g2,[x2,14.5],a1,N,'#fff');t(g2,[x2,31],a2,M,'rgba(255,255,255,.72)');if(tw)t(g2,[xt,22.5],tm,N,'rgba(255,255,255,.9)');
    const rc=[],btn=(x,bg,i,e)=>{g2.fillStyle=bg;g2.beginPath();g2.arc(x+17,22,17,0,7);g2.fill();g2.drawImage(i,x+8,13,18,18);rc.push({x:Math.round((x+P0)*s),y:Math.round((5+P0-4)*s),w:Math.round(34*s),h:Math.round(34*s),e})};
    let x=xb;if(C.in){btn(x,mic?'rgba(255,255,255,.16)':'#FFFFFF',mic?icn[1]:icn[2],'mic');x+=42}btn(x,'#D13C41',icn[3],'hang');
    /* minik gizle: zeminsiz, soluk; üstüne gelince uygulama parlatır */g2.globalAlpha=.72;g2.drawImage(icn[4],x+42,14,16,16);g2.globalAlpha=1;rc.push({x:Math.round((x+38+P0)*s),y:Math.round((10+P0-4)*s),w:Math.round(24*s),h:Math.round(24*s),e:'gizle'});
    return{img:b64(c1),big:b64(c2),rc}}
  function paint(){if(!A.vis||!wantA())return;let d=null;try{d=draw()}catch(e){console.warn('ada',e)}if(d)post({t:'isl',...d})}
  function bak(){if(A.giz&&!C.in&&!C.isl)A.giz=false;const w=wantA();if(w!==A.on){A.on=w;A.k='';if(!w)A.vis=false;post({t:'isl',on:w})}if(A.vis)paint();keys();hizK()}
  setInterval(()=>{if(window.__tpHazir||(window.__tpHazir=typeof C!=='undefined'))bak()},300);
  function islEv(m){if('vis' in m){A.vis=!!m.vis;A.k='';if(m.s)A.s=Math.min(4,Math.max(.75,m.s));if(A.vis)paint();return}
    if(m.e==='mic')micT();else if(m.e==='hang'){if(C.in||C.isl)leave()}else if(m.e==='gizle'){A.giz=true;bak();hud(GIZ,'Ada bu görüşmede gizli',1600,A.s);if($('[data-ms-a]'))shPaint()}else if(m.e==='open'&&C.in)goCall()}

  /* ── 3) bildirim düğmeleri ── */
  function toastEv(m){const call=m.tag==='tp-call';if(m.e==='yes'||m.e==='no'){document.querySelector(`.rg-bg [data-rg=${m.e}]`)?.click();return}
    if(m.e==='open'){if(!call&&m.url)window.__tpNativeGo?.(m.url);return}
    const k=Bil.actDo({url:m.url,text:m.e==='reply'?m.text:'',at:Date.now()});if(k)Bil.stackClear(m.tag)}

  /* ── 4) her yerden tuşlar ── */
  let kK='',REC=null,held=false;const AT=String(window.__tpNativeVer||'')>='2026.12.26a',klip=()=>AT&&typeof Atis!=='undefined'?Atis.oyun():[];
  function keys(f){const c=cfg(),l=['mic','deaf','ptt'].filter(k=>c[k]?.vk).map(k=>({id:k,vk:c[k].vk,c:!!c[k].c,a:!!c[k].a,s:!!c[k].s})).concat(klip()),m={t:'keys',on:!!C.in&&!REC,list:l},j=JSON.stringify(m);if(j===kK&&!f)return;kK=j;post(m)}
  const typing=()=>!!document.activeElement?.closest?.('input,textarea,[contenteditable]');
  async function micT(){if(!C.in)return;if(L.deaf)deafSet(false);else await micSet(!(L.micOn&&L.raw));Bil.play(L.micOn&&L.raw?'on':'off')}
  function hud(i,t,ms,s=1){const g0=document.createElement('canvas').getContext('2d'),N='600 14px Geist,"Segoe UI",sans-serif',col=i==='micOff'?'#FF8A8E':'#FFFFFF',x=svg(i,col),go=()=>{g0.font=N;const w=14+20+9+Math.ceil(g0.measureText(t).width)+18,[c,g]=pill(w,s);g.drawImage(x,14,12,20,20);g.font=N;g.fillStyle='#fff';g.textBaseline='middle';g.fillText(t,43,22.5);post({t:'hud',img:b64(c),ms})};
    if(ready(x))go();else x.ok.then(o=>o&&go())}
  async function keyEv(m){if(String(m.id).startsWith('at:')){/* pencere öndeyken tuşu sayfa zaten görür; odak gömülü bir sayfadaysa göremez */
      if(m.e!=='down'||!C.in||m.front&&document.activeElement?.tagName!=='IFRAME')return;const t=Atis.tusla(m.id.slice(3));if(t&&!m.front)hud('atis',t,1500,m.s);return}
    const c=cfg()[m.id];if(!c||!C.in)return;
    if(m.id==='ptt'){if(m.e==='down'){/* pencere öndeyken Boşluk'u sayfa zaten işler; yazı yazarken harf tuşu mikrofonu açmasın */
        if(held||L.micOn&&L.raw||m.front&&(c.vk===32||typing()&&!c.c&&!c.a&&c.vk>=48&&c.vk<=111||typing()&&c.vk>=186))return;held=true;if(!L.raw)try{await buildMic()}catch(e){held=false;toast(errTxt(e,'Mikrofon'));return}
        if(!held||!L.proc)return;if(L.deaf)return;L.micOn=true;L.proc.enabled=true;onrBak();paintDock();bcast();if(!m.front)hud('mic','Konuşuyorsun',6e5,m.s)}
      else if(held){held=false;if(L.proc){L.micOn=false;L.proc.enabled=false;onrBak()}paintDock();bcast();post({t:'hud',ms:0})}return}
    if(m.e!=='down')return;if(m.front&&c.c&&!c.a&&(c.vk===68||c.vk===69))return; /* Ctrl+D / Ctrl+E sayfanın kendi kısayolu */
    if(m.id==='mic')await micT();else deafSet(!L.deaf);
    if(!m.front){const on=!!(L.micOn&&L.raw);if(m.id==='mic')hud(on?'mic':'micOff',on?'Mikrofon açık':'Mikrofon kapalı',1100,m.s);else hud(L.deaf?'micOff':'mic',L.deaf?'Sesler kapalı':'Sesler açık',1100,m.s)}}
  /* ayar: Ayarlar › Ses */
  const ROW=[['mic','Mikrofonu aç / kapat',''],['deaf','Sesleri aç / kapat','Kimseyi duymazsın, mikrofonun da kapanır.'],['ptt','Bas-konuş','Mikrofonun kapalıyken bu tuşa basılı tut, konuş, bırak.']];
  const HROW=['hiz','Hızlı mesaj tuşu'];
  const tus=(k,n)=>{const c=cfg();return`<span class="ms-k"><button type="button" class="btn sm sec${REC?.k===k?' rec':''}" data-ms-k="${k}" aria-label="${n}: ${esc(c[k]?.n||'tuş yok')}. Değiştir">${REC?.k===k?'Tuşa bas…':esc(c[k]?.n||'Tuş seç')}</button>${c[k]&&REC?.k!==k?`<button type="button" data-ms-x="${k}" aria-label="${n} tuşunu kaldır" data-tip="Kaldır">${ic('x')}</button>`:''}</span>`};
  const ayar=()=>{const c=cfg();return`<span class="lb">Her yerden hızlı mesaj</span><div class="opt"><div><b>${HROW[1]}</b><small>${!HZ.ok?'Uygulama kendini yenileyince burada tuş seçebilirsin.':HZ.no?'Bu tuşu başka bir program kullanıyor. Başka bir tuş seç.':'Hangi programda olursan ol bu tuşa bas: küçük bir kutu açılır. Kişiyi seç, yaz, Enter.'}</small></div>${HZ.ok?tus(...HROW):''}</div><span class="lb">Başka programdayken</span><p class="hint" style="margin:0 0 6px">Oyundayken ya da başka penceredeyken görüşmeni yönet. Tuşlar sadece görüşmede çalışır.</p>${ROW.map(([k,n,d])=>`<div class="opt"><div><b>${n}</b>${d?`<small>${d}</small>`:''}</div>${tus(k,n)}</div>`).join('')}
      <div class="opt"><div><b>Yüzen görüşme adası</b><small>${A.giz?'Bu görüşmede gizledin. Dokun, geri gelsin.':'Başka programa geçince görüşmen ekranın üstünde küçük bir kapsül olur.'}</small></div><button class="sw" role="switch" data-ms-a aria-checked="${c.ada!==false&&!A.giz}" aria-label="Yüzen görüşme adası"></button></div>`};
  const KN={8:'Geri',9:'Tab',13:'Enter',16:'Shift',17:'Ctrl',18:'Alt',19:'Pause',20:'Caps Lock',32:'Boşluk',33:'Page Up',34:'Page Down',35:'End',36:'Home',37:'←',38:'↑',39:'→',40:'↓',45:'Insert',46:'Delete',106:'Num *',107:'Num +',109:'Num −',110:'Num ,',111:'Num /',144:'Num Lock',145:'Scroll Lock',4:'Orta tuş',5:'Fare yan 1',6:'Fare yan 2'};
  const kn=(vk,e)=>KN[vk]||(vk>=65&&vk<=90||vk>=48&&vk<=57?String.fromCharCode(vk):vk>=112&&vk<=135?'F'+(vk-111):vk>=96&&vk<=105?'Num '+(vk-96):e?.key?.length===1?e.key.toLocaleUpperCase('tr'):'Tuş '+vk);
  function recEnd(o){const k=REC?.k;REC=null;if(o&&k){const c=cfg(),same=['mic','deaf','ptt','hiz'].find(x=>x!==k&&c[x]&&c[x].vk===o.vk&&!!c[x].c===!!o.c&&!!c[x].a===!!o.a&&!!c[x].s===!!o.s);const kl=!o.c&&!o.a&&typeof Atis!=='undefined'&&Atis.adOf(o.vk);if(same||kl)toast('Bu tuşu “'+(kl||(same==='hiz'?HROW:ROW.find(r=>r[0]===same))[1])+'” için seçmişsin');else{setC({[k]:o});if(k==='hiz')HZ.yeni=1}}shPaint();keys(1);hizK();setTimeout(()=>document.querySelector(`[data-ms-k=${k}]`)?.focus(),30)}
  const mk=(vk,e)=>({vk,c:e.ctrlKey&&vk!==17?1:0,a:e.altKey&&vk!==18?1:0,s:e.shiftKey&&vk!==16?1:0,n:[e.ctrlKey&&vk!==17&&'Ctrl',e.altKey&&vk!==18&&'Alt',e.shiftKey&&vk!==16&&'Shift',kn(vk,e)].filter(Boolean).join(' + ')});
  addEventListener('keydown',e=>{if(!REC)return;e.preventDefault();e.stopImmediatePropagation();const v=e.keyCode;if(e.repeat)return;if(v===27){recEnd();return}if(v===91||v===92||!v||v===229)return;
    if(v>=16&&v<=18){REC.m=v;return}REC.m=0;
    if(REC.k!=='ptt'&&!e.ctrlKey&&!e.altKey&&!(v>=112&&v<=135)&&v!==19&&v!==145){toast('Yazı yazarken karışmasın: Ctrl ya da Alt ile birlikte bas, ya da F tuşu seç');return}
    if(REC.k==='hiz'){if(e.ctrlKey&&!e.altKey&&!e.shiftKey){toast('Ctrl + C gibi tuşlar her programda işe yarıyor. Ctrl’yi Alt ya da Shift ile birlikte kullan');return}if(e.altKey&&(v===115||v===9)){toast('Bu tuş Windows’un. Başka bir tuş seç');return}
      if(e.ctrlKey&&e.altKey&&e.key?.length===1&&!/[a-zçğıöşü0-9 ]/i.test(e.key)){toast(`Bu tuş “${e.key}” yazmaya yarıyor. Başka bir tuş seç`);return}}recEnd(mk(v,e))},true);
  addEventListener('keyup',e=>{if(!REC)return;e.preventDefault();e.stopImmediatePropagation();if(REC.m&&REC.m===e.keyCode){if(REC.k==='ptt')recEnd({vk:REC.m,c:0,a:0,s:0,n:kn(REC.m)});REC.m=0}},true);
  addEventListener('mousedown',e=>{if(REC){if(e.button===0){if(!e.target.closest?.(`[data-ms-k=${REC.k}]`))recEnd();return}if(e.button===2)return;e.preventDefault();e.stopImmediatePropagation();if(REC.k==='hiz'){toast('Hızlı mesaj için klavyeden bir tuş seç');return}recEnd(mk({1:4,3:5,4:6}[e.button],e))}},true);
  addEventListener('mouseup',e=>{if(e.button>2&&(REC||['mic','deaf','ptt'].some(k=>cfg()[k]?.vk===e.button+2)))e.preventDefault()},true); /* yan tuş “geri” gitmesin */
  document.addEventListener('click',e=>{const t=e.target.closest?.('[data-ms-k],[data-ms-x],[data-ms-a]');if(!t)return;
    if(t.dataset.msK){REC=REC?.k===t.dataset.msK?null:{k:t.dataset.msK};keys(1);hizK();shPaint();document.querySelector(`[data-ms-k=${t.dataset.msK}]`)?.focus()}
    else if(t.dataset.msX){setC({[t.dataset.msX]:null});keys(1);hizK();shPaint()}
    else{if(A.giz){A.giz=false;setC({ada:true})}else setC({ada:cfg().ada===false});bak();shPaint()}});

  /* ── 5) her yerden hızlı mesaj ── */
  const HZ={ok:String(window.__tpNativeVer||'')>='2026.12.26b'&&'BroadcastChannel'in window,k:'[]',no:false,liste:hizL,yolla:(k,t)=>Chat.send(k,t)};
  function hizK(){if(!HZ.ok)return;const h=cfg().hiz,l=h?.vk&&!REC?[{id:'hiz',vk:h.vk,c:!!h.c,a:!!h.a,s:!!h.s}]:[],j=JSON.stringify(l);if(j===HZ.k)return;HZ.k=j;post({t:'hiz',list:l})}
  function hizEv(m){const no=!m.ok;if(no&&HZ.yeni)toast('Bu tuşu başka bir program kullanıyor. Başka bir tuş seç');HZ.yeni=0;if(no!==HZ.no&&HZ.k!=='[]'){HZ.no=no;if($('[data-ms-k=hiz]'))shPaint()}}
  /* yazılabilecek kişiler ve gruplar, son konuşulan üstte. Şifresi girilmemiş, henüz yüklenmemiş ve sistem grupları yok */
  function hizL(){if(!People.signed)return null;const L=[],G=new Set(),im=h=>/<img[^>]+src="([^"]+)"/.exec(h||'')?.[1]?.replace(/&amp;/g,'&')||'';
    const R=new Map(Chat.rooms().map(r=>[r.c,Math.max(r.at||0,Chat.peek(r.c)?.at||0)]));
    for(const u of People.okFriends()){const k=People.dmKey(u),n=People.nameOf(u);if(!n||People.isBlk(u))continue;const h=People.handle(u)||'';L.push({k,n,s:h?'@'+h:'',h,at:R.get(k)||0,ph:phOf(u).split('#')[0],c:hue(u||n),i:initials(n)});G.add(k)}
    for(const[k,at]of R){if(G.has(k)||k.startsWith('dm:')||k===Chat.CL||k===Chat.SIK||Chat.locked(k)||!Chat.peek(k)?.loaded)continue;const n=Chat.titleOf(k);if(n)L.push({k,n,s:'Grup',h:'',at,ph:im(Chat.gpAv(k,'')),c:hue(k),i:initials(n)})}
    return L.sort((a,b)=>b.at-a.at)}
  const HV=['bg','bg2','sf','sf2','line','line2','ink','ink2','ink3','acc','acc-ink','ok','err'];
  if(HZ.ok){const bc=new BroadcastChannel('toplanti-hizli'),don=new Map();
    bc.onmessage=async e=>{const m=e.data||{};if(!window.__tpHazir)return;
      if(m.e==='liste'){const cs=getComputedStyle(H),tr=t=>window.I18N?.on?I18N.t(t)||t:t;let l=null;try{l=HZ.liste()}catch(x){console.warn('hızlı mesaj',x)}
        bc.postMessage({e:'liste',l,v:News.v,tema:Object.fromEntries(HV.map(k=>[k,cs.getPropertyValue('--'+k).trim()])),acik:cs.colorScheme.includes('light')&&!cs.colorScheme.includes('dark'),tr:Object.fromEntries((m.tr||[]).map(t=>[t,tr(t)]))})}
      else if(m.e==='yolla'&&m.id&&m.k&&String(m.t||'').trim()){let ok=don.get(m.id);if(!ok){try{ok=!!HZ.yolla(m.k,String(m.t).slice(0,4000))}catch(x){console.warn('hızlı mesaj',x);ok=false}if(ok){don.set(m.id,ok);if(don.size>50)don.delete(don.keys().next().value)}}
        bc.postMessage({e:'yolda',id:m.id,ok,net:navigator.onLine})}}}

  /* ── uygulamadan gelenler ── */
  function ev(m){if(!m)return;if(m.t==='win')winEv(m);else if(!window.__tpHazir)return;else if(m.t==='isl')islEv(m);else if(m.t==='toast')toastEv(m);else if(m.t==='hiz')hizEv(m);else if(m.t==='key')keyEv(m).catch(e=>console.warn('tuş',e))}
  const EV=new Set(['win','isl','toast','key','hiz']),old=window.__tpNativeEv;window.__tpNativeEv=m=>{if(EV.has(m?.t))ev(m);else old?.(m)};
  addEventListener('pagehide',()=>{post({t:'isl',on:false});post({t:'keys',on:false});post({t:'hiz',list:[]});post({t:'hud',ms:0})});
  foc();window.__tpWin();
  /* Ekrana at tuş seçerken sorar: bu tuş (tek başına) görüşme tuşu mu? */
  const tusAd=vk=>ROW.find(([k])=>{const c=cfg()[k];return c&&c.vk===vk&&!c.c&&!c.a})?.[1]||'';
  return{ok:true,face,ayar,fit,tusAd,at:AT,rec:()=>!!REC,_A:A,_hz:HZ}})();
