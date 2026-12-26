/* Toplantı Denetçisi — uygulamayı gerçek bir kullanıcı gibi dener (denetim.html).
   Her “şerit” (Bilgisayar 1366×860, Telefon 390×844) uygulamayı ?denetim ile bir çerçevede açar: giriş yok sayılır (people.js),
   hatalar en baştan toplanır (index.html __dErr), kamera/mikrofon/ekran sahte (fakeMedia), pencere açma/onay/pano zararsız.
   Adımlar (STEPS) özellikleri dener → çalışmazsa “Çalışmayan özellik”; her adımdan ve her basıştan sonra ekran taranır (scan):
   yana taşma, ekran dışında kalan düğme, kesilen yazı, üstü kapanan düğme, telefonda küçük hedef/yazı, JS hataları + audit/engine.js.
   Kayıtlar: şerit başlamadan bütün localStorage yedeklenir, uygulama “ilk kez açan kullanıcı” gibi temiz başlar, bitince AYNEN geri yüklenir.
   Rapor: ekranda + “Claude için kopyala” + localStorage 'denetim:toplanti:son'. Dışarıdan: window.DEN.run(opts), DEN.report */
(()=>{
  const $=s=>document.querySelector(s),sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const LANES=[{id:'pc',ad:'Bilgisayar',w:1366,h:860,m:false,box:700},{id:'tel',ad:'Telefon',w:390,h:844,m:true,box:300}];
  const ALPH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  /* basılmayacaklar: hesap, silme, indirme, arama/çağrı, dışarı paylaşım, kayıt başlatma, kamera açan girişler (görüşme ayrı adımda) */
  const RISKY=/giriş|google|çıkış|oturum|\bsil\b|silin|herkesten|delete|indir|download|kaldır|ayrıl|bitir|engelle|şikayet et|yükle|install|sıfırla|temizle|gruptan çık|hesab|sesli arama|görüntülü arama|^ara$|aramayı|kopyala|paylaş|kayd(ı|a) başla|kaydet|yeni toplantı|toplantıya gir|katıl|^gir$|rastgele|zar|ekrana çiz|uzaktan|test et|dene\b|çal\b|bildirim gönder|kendini duy|ses testi/i;
  const KIND={calismadi:'Çalışmayan özellik',tasma:'Sayfa / öğe taşıyor',ekrandisi:'Ekran dışında kalan',kesik:'Kesilen yazı',kapali:'Üstü kapanan düğme',
    esc:'Kapanmayan pencere',tepkisiz:'Basınca bir şey olmuyor',hata:'Hata (JavaScript)',kucuk:'Küçük dokunma alanı / yazı',denetci:'Genel denetim',not:'Not'};
  const ORDER=['calismadi','hata','tasma','ekrandisi','kesik','kapali','esc','tepkisiz','kucuk','denetci','not'];
  const SEVN={e:'Ciddi',w:'Orta',i:'Hafif'};
  let REPORT=null,RUNNING=false;

  /* ── küçük yardımcılar ── */
  const until=async(fn,ms=4000,st=100)=>{const t=Date.now();while(Date.now()-t<ms){try{const v=fn();if(v)return v}catch{}await sleep(st)}return null};
  const low=s=>String(s||'').toLocaleLowerCase('tr').replace(/\s+/g,' ').trim();
  function label(el){if(!el)return'';return(el.getAttribute('aria-label')||el.getAttribute('data-tip')||el.getAttribute('title')||el.textContent||el.value||'').replace(/\s+/g,' ').trim().slice(0,60)}
  function sel(el){if(!el||el.nodeType!==1)return'';let s=el.tagName.toLowerCase();if(el.id)s+='#'+el.id;
    const c=[...el.classList].filter(x=>!/^(on|sel|hl|qon|first|last|me|ot)$/.test(x)).slice(0,2);if(c.length)s+='.'+c.join('.');
    const d=[...el.attributes].find(a=>a.name.startsWith('data-')&&a.name!=='data-tip'&&a.value.length<20);if(d)s+=`[${d.name}=${d.value}]`;
    const t=label(el).slice(0,34);return t?`${s} “${t}”`:s}
  function visible(el,win){if(!el||!el.isConnected)return false;const r=el.getBoundingClientRect();if(r.width<2||r.height<2)return false;
    for(let p=el;p&&p.nodeType===1;p=p.parentElement){const cs=win.getComputedStyle(p);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<.05||p.hidden)return false}return true}
  const INTER='button,a[href],input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=menuitem],summary';
  const MODAL='[role=dialog],[aria-modal=true],.ch-pop,[data-popover],.sh-bg,.mh-bg,.ch-vw,.pcard-bg,.onb,.tt,.rg-bg,.fxp';

  function fakeMedia(win){const md=win.navigator.mediaDevices;if(!md)return;
    const mk=(v,a)=>{const s=new win.MediaStream();
      if(v){const c=win.document.createElement('canvas');c.width=640;c.height=360;const g=c.getContext('2d');let t=0;
        const draw=()=>{g.fillStyle=`hsl(${(t+=6)%360},45%,32%)`;g.fillRect(0,0,640,360);g.fillStyle='#fff';g.font='36px sans-serif';g.fillText('Denetçi kamerası',180,190)};draw();win.setInterval(draw,120);
        c.captureStream(10).getVideoTracks().forEach(tr=>s.addTrack(tr))}
      if(a){try{const ac=new win.AudioContext(),o=ac.createOscillator(),gn=ac.createGain(),d=ac.createMediaStreamDestination();gn.gain.value=.03;o.connect(gn);gn.connect(d);o.start();d.stream.getAudioTracks().forEach(tr=>s.addTrack(tr))}catch{}}
      return s};
    md.getUserMedia=async c=>mk(!!(c&&c.video),!!(c&&c.audio));md.getDisplayMedia=async()=>mk(true,false);
    md.enumerateDevices=async()=>[{kind:'audioinput',deviceId:'den-mic',label:'Denetçi mikrofonu',groupId:'g'},{kind:'videoinput',deviceId:'den-cam',label:'Denetçi kamerası',groupId:'g'},{kind:'audiooutput',deviceId:'default',label:'Hoparlör',groupId:'g'}]}

  /* ── şerit bağlamı: tıklama, yazma, tuş, bekleme, beklenti ── */
  function ctx(L,frame,R){const win=frame.contentWindow,doc=frame.contentDocument,F=R.finds,seen=new Set();
    const D={L,win,doc,step:'',m:L.m,
      q:s=>doc.querySelector(s),qa:s=>[...doc.querySelectorAll(s)],vis:el=>visible(el,win),
      add(kind,sev,title,detail,el,extra){const where=el?sel(el):'';const key=kind+'|'+title+'|'+where;if(seen.has(key)){const f=F.find(x=>x.key===key);if(f)f.n++;return}seen.add(key);
        F.push({key,kind,sev,title,detail:detail||'',where,step:D.step,n:1,...(extra||{})})},
      expect(ok,title,detail,el){if(!ok)D.add('calismadi','e',title,detail,el);return !!ok},
      find(t,scope){const rx=t instanceof RegExp?t:null,lt=low(t);return[...(scope||doc).querySelectorAll(INTER)].find(e=>visible(e,win)&&(rx?rx.test(label(e)):low(label(e)).includes(lt)))},
      async click(el,o={}){if(!el)return false;try{el.scrollIntoView({block:'center',inline:'nearest'})}catch{}await sleep(60);
        const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,top=doc.elementFromPoint(x,y);
        if(!o.force&&top&&top!==el&&!el.contains(top)&&!top.contains(el)&&r.width>0)D.add('kapali','w','Düğmenin üstünü başka bir şey kapatıyor — basılamıyor',`Üstündeki: ${sel(top)}`,el);
        const pt=L.m?'touch':'mouse',b={bubbles:true,cancelable:true,composed:true,clientX:x,clientY:y,button:0,view:win};
        const tg=o.force||!top?el:top;
        try{tg.dispatchEvent(new win.PointerEvent('pointerdown',{...b,pointerType:pt,isPrimary:true}))}catch{}tg.dispatchEvent(new win.MouseEvent('mousedown',b));
        try{tg.dispatchEvent(new win.PointerEvent('pointerup',{...b,pointerType:pt,isPrimary:true}))}catch{}tg.dispatchEvent(new win.MouseEvent('mouseup',b));
        if(typeof tg.click==='function')tg.click();else tg.dispatchEvent(new win.MouseEvent('click',b));
        await sleep(o.wait??420);return true},
      async hover(el){if(!el)return;const r=el.getBoundingClientRect(),b={bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2};
        el.dispatchEvent(new win.PointerEvent('pointerover',b));el.dispatchEvent(new win.MouseEvent('mouseover',b));el.dispatchEvent(new win.MouseEvent('mouseenter',b));await sleep(150)},
      async type(el,text,enter){if(!el)return false;el.focus();const proto=el.tagName==='TEXTAREA'?win.HTMLTextAreaElement.prototype:win.HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto,'value').set.call(el,text);el.dispatchEvent(new win.InputEvent('input',{bubbles:true,inputType:'insertText',data:text}));
        await sleep(120);if(enter){await D.key('Enter',el)}return true},
      async key(k,el){const t=el||doc.activeElement||doc.body,o={key:k,code:k==='Escape'?'Escape':k==='Enter'?'Enter':k,bubbles:true,cancelable:true,composed:true};
        t.dispatchEvent(new win.KeyboardEvent('keydown',o));t.dispatchEvent(new win.KeyboardEvent('keyup',o));await sleep(260)},
      async go(h){if(win.location.hash.slice(1)===h){try{win.People?.go?.('#'+h)}catch{}}else win.location.hash=h;await sleep(800)},
      v:s=>D.qa(s).find(e=>visible(e,win))||null,
      /* en üstteki açık pencere: bilinen sınıflar ya da ekranın yarısını kaplayan sabit katman (arka plan efekti hariç) */
      modal(){const k=D.qa(MODAL).filter(e=>D.vis(e)).pop();if(k)return k;const vw=win.innerWidth,vh=win.innerHeight;let best=null,bz=-1;
        for(const e of doc.body.querySelectorAll('body>*,body>*>*')){const cs=win.getComputedStyle(e);if(cs.position!=='fixed'||cs.pointerEvents==='none'||e.matches('#lkbg,.lkbg,.lk-scr,#app,.shell,#intro,.cisl,.toast,#cback'))continue;
          const r=e.getBoundingClientRect();if(r.width*r.height<vw*vh*.45||!D.vis(e))continue;const z=parseInt(cs.zIndex)||0;if(z>=bz){bz=z;best=e}}return best},
      async closeAll(){for(let i=0;i<3&&D.modal();i++){await D.key('Escape')}
        for(let i=0;i<2&&D.modal();i++){const m=D.modal(),x=[...m.querySelectorAll('[aria-label=Kapat],.sd-x,[data-vw=x],.pc-x,[data-ob=skip],[data-tt=x],[data-tt=skip]')].find(e=>visible(e,win));if(!x)break;await D.click(x,{force:true})}},
      /* bir eylemden sonra bir şey değişti mi? (DOM, adres, odak, kaydırma) */
      async changed(fn){let n=0;const mo=new win.MutationObserver(m=>{for(const r of m){if(r.type==='attributes'&&r.attributeName==='style'&&r.target.closest?.('.cisl,#lkbg,.lkbg'))continue;n++}});
        mo.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,characterData:true});const h0=win.location.href,f0=doc.activeElement,s0=scrollSig(doc);
        await fn();await sleep(320);mo.disconnect();return n>0||win.location.href!==h0||doc.activeElement!==f0||scrollSig(doc)!==s0}};
    return D}
  /* öğenin ortası, kırpan (overflow) atalarının görünen alanında mı? Kaydırma kabında aşağıda kalan öğe “kapalı/taşan” değildir */
  const inClip=(e,win)=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;for(let p=e.parentElement;p&&p.nodeType===1&&p!==win.document.body;p=p.parentElement){const cs=win.getComputedStyle(p);
    if(cs.overflowX==='visible'&&cs.overflowY==='visible')continue;const q=p.getBoundingClientRect();if(x<q.left-1||x>q.right+1||y<q.top-1||y>q.bottom+1)return false}return true};
  const vScroller=(e,win)=>{for(let p=e.parentElement;p&&p.nodeType===1;p=p.parentElement){const o=win.getComputedStyle(p).overflowY;if((o==='auto'||o==='scroll')&&p.scrollHeight>p.clientHeight+2)return p}return null};
  const scrollSig=doc=>[...doc.querySelectorAll('*')].filter(e=>e.scrollTop>0).slice(0,8).map(e=>e.scrollTop).join(',')+'|'+doc.scrollingElement.scrollTop;

  /* ── ekran taraması ── */
  let errAt=0;
  function scan(D,full){const {win,doc}=D,vw=win.innerWidth,vh=win.innerHeight;
    /* JS hataları */
    const E=win.__dErr||[];for(;errAt<E.length;errAt++){const e=E[errAt];if(/ResizeObserver loop|favicon|Failed to load resource/.test(e.m))continue;D.add('hata','e','Uygulamada hata oluştu',`${e.k}: ${e.m}`)}
    const all=[...doc.body.querySelectorAll('*')].filter(e=>!/^(SCRIPT|STYLE|svg|path|g|circle|rect|line|defs|use|symbol|polyline|polygon|ellipse|text|tspan|stop|linearGradient|radialGradient|filter|canvas|video|audio|iframe|source|br)$/i.test(e.tagName));
    const vis=all.filter(e=>visible(e,win));
    const hScroller=e=>{for(let p=e.parentElement;p&&p!==doc.body;p=p.parentElement){const o=win.getComputedStyle(p).overflowX;if(o==='auto'||o==='scroll'||o==='hidden'||o==='clip')return p}return null};
    /* 1) sayfa yana kayıyor */
    const se=doc.scrollingElement;if(se.scrollWidth>vw+2){const off=vis.filter(e=>{const r=e.getBoundingClientRect();if(r.right<=vw+2)return false;const p=e.parentElement;return!p||p.getBoundingClientRect().right<=vw+2}).slice(0,3);
      D.add('tasma','e',`Sayfa yana taşıyor (${se.scrollWidth-vw}px)`,'Yatay kaydırma çubuğu çıkıyor; taşan öğe aşağıda.',off[0]||null)}
    /* 2) ekran dışında kalan düğmeler (kaydırarak da ulaşılamayan) */
    const inter=vis.filter(e=>e.matches(INTER));
    for(const e of inter){const r=e.getBoundingClientRect();if(r.width<4)continue;
      if((r.right>vw+2||r.left<-2)&&!hScroller(e))D.add('ekrandisi','w','Düğme ekranın yanından taşıyor',`Sol ${Math.round(r.left)}, sağ ${Math.round(r.right)} (ekran ${vw})`,e);
      const fx=(()=>{for(let p=e;p&&p!==doc.body;p=p.parentElement){const s=win.getComputedStyle(p).position;if(s==='fixed'||s==='sticky')return true}return false})();
      if(fx&&(r.bottom>vh+2||r.top<-2)){const sc=vScroller(e,win);if(sc&&!e.matches('.btn,[data-ob],[type=submit],[data-tt]'))continue;if(sc)D.add('ekrandisi','i','Düğmeyi görmek için pencerenin içinde kaydırmak gerekiyor',`Ekran ${vh}px yüksekken düğme ${Math.round(r.top)}px’te; alt düğmeler kaydırmadan görünmeli.`,e);
        else D.add('ekrandisi','w','Sabit düğme ekranın altından/üstünden taşıyor, ulaşılamıyor',`Üst ${Math.round(r.top)}, alt ${Math.round(r.bottom)} (ekran ${vh})`,e)}}
    /* 3) kesilen yazı (üç nokta yok, satır sınırı yok) */
    for(const e of vis){if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>2))continue;const cs=win.getComputedStyle(e);
      const clipX=/hidden|clip/.test(cs.overflowX)&&e.scrollWidth>e.clientWidth+2&&cs.textOverflow!=='ellipsis';
      const clipY=/hidden|clip/.test(cs.overflowY)&&e.scrollHeight>e.clientHeight+3&&cs.webkitLineClamp==='none'&&e.clientHeight>0;
      if(clipX||clipY)D.add('kesik','w','Yazı kesiliyor, sonu görünmüyor',`“${e.textContent.trim().slice(0,60)}”`,e)}
    /* 4) üstü kapanan düğmeler: açık pencere varken sadece onun içi denetlenir */
    const md=D.modal();
    for(const e of inter){if(md&&!md.contains(e))continue;if(!inClip(e,win))continue;const r=e.getBoundingClientRect();if(r.top<0||r.left<0||r.bottom>vh||r.right>vw||r.width<6||r.height<6)continue;
      const top=doc.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!top||top===e||e.contains(top)||top.contains(e))continue;
      if(top.closest('#lkbg,.lkbg,.lk-scr'))continue;if((()=>{for(let p=top;p&&p!==doc.body;p=p.parentElement)if(win.getComputedStyle(p).position==='sticky')return true})())continue;
      D.add('kapali','w','Düğmenin ortasını başka bir öğe kapatıyor',`Üstündeki: ${sel(top)}`,e)}
    /* 5) telefonda küçük hedef / yazı */
    if(D.m){let k=0;for(const e of inter){const r=e.getBoundingClientRect();if((r.width<30||r.height<30)&&!e.closest('.ch-re,.ch-eps,.ch-epg,.ch-gpg,.ch-tb')&&k++<6)D.add('kucuk','i',`Telefonda küçük dokunma alanı (${Math.round(r.width)}×${Math.round(r.height)})`,'En az 40×40 olmalı; parmakla ıskalanır.',e)}
      let t=0;for(const e of vis){if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const fs=parseFloat(win.getComputedStyle(e).fontSize);if(fs<11.5&&t++<5)D.add('kucuk','i',`Telefonda çok küçük yazı (${fs}px)`,'En az 12px olmalı.',e)}}
    /* 6) genel denetim motoru (adım sonlarında) */
    if(full&&window.Audit){try{const r=Audit.run(doc,{mobile:D.m});for(const f of r.findings||[]){if(f.sev==='info')continue;D.add('denetci',f.sev==='error'?'w':'i',f.title,`${f.detail||''}${f.fix?' — Öneri: '+f.fix:''}`.slice(0,260),null,{where2:(f.samples||[]).slice(0,3).join(' · ')})}}catch(e){}}}

  /* ── adımlar ── */
  const STEPS=[
    {ad:'Açılış animasyonu',run:async D=>{const t=Date.now();const gone=await until(()=>!D.q('#intro'),11000);
      D.expect(gone,'Açılış animasyonu bitmiyor / ekranda kalıyor','11 saniye sonra hâlâ ekranda.');
      if(gone&&Date.now()-t>9500)D.add('not','i','Açılış animasyonu uzun sürüyor',`${((Date.now()-t)/1000).toFixed(1)} sn`);
      D.expect(D.q('#app')&&D.q('#app').children.length,'Uygulama açılmadı','#app boş kaldı.')}},
    {ad:'İlk açılış (Kişiselleştir)',run:async D=>{const o=await until(()=>D.vis(D.q('.onb'))&&D.q('.onb'),3500);if(!o){D.add('not','i','İlk açılışta Kişiselleştir penceresi çıkmadı','Yeni kullanıcıya gösterilmesi bekleniyordu.');return}
      const inp=o.querySelector('input:not([type=hidden])');if(inp)await D.type(inp,'Denetçi');
      for(let i=0;i<20&&D.vis(D.q('.onb'));i++){ /* kurulum 12 adım (2026-12-12) */const nx=D.find(/^(İleri|Bitir|Başla|Tamam)/i,D.q('.onb'))||D.q('.onb [data-ob=next]');if(!nx)break;await D.click(nx,{wait:520});scan(D,false)}
      if(D.vis(D.q('.onb'))){D.add('calismadi','e','Kişiselleştir penceresi “İleri” ile bitirilemiyor','20 basıştan sonra hâlâ açık.',D.q('.onb'));await D.closeAll()}}},
    {ad:'Yenilikler / başlangıç rehberi',run:async D=>{for(let i=0;i<8;i++){const m=await until(()=>D.modal(),i?1500:4000);if(!m)break;scan(D,true);
      if(m.matches('.tt')){/* rehberi sonuna kadar gez: her adımda kart ekranda mı, hedef görünüyor mu */let n=0;
        while(D.vis(D.q('.tt'))&&n++<10){const c=D.q('.tt-c'),r=c&&c.getBoundingClientRect();if(r&&(r.bottom>D.win.innerHeight+2||r.right>D.win.innerWidth+2||r.top<-2||r.left<-2))D.add('ekrandisi','w','Rehber kartı ekrandan taşıyor',`Adım: ${c.querySelector('b')?.textContent}`,c);
          scan(D,false);const nx=D.v('.tt [data-tt=next]');if(!nx)break;await D.click(nx,{wait:450})}
        D.expect(!D.vis(D.q('.tt')),'Başlangıç rehberi “İleri” ile bitirilemiyor','',D.q('.tt'));continue}
      await D.key('Escape');await sleep(300);
      if(D.modal()===m){const x=[...m.querySelectorAll('[aria-label=Kapat],[data-tt=x],[data-tt=skip],.sd-x,.nws-x')].find(D.vis);if(x)await D.click(x,{force:true});if(D.modal()===m){D.add('esc','w','Açılan pencere Esc ile kapanmıyor','',m);m.remove()}}}}},
    {ad:'Tanıtım filmi',run:async D=>{await D.go('');await D.closeAll();let b=D.v('[data-trailer]');if(!b){await D.go('ayarlar/reh');b=await until(()=>D.v('[data-trailer]'),2500)}D.expect(b,'“Tanıtımı izle” düğmesi ne ana ekranda ne Ayarlar › Rehber’de görünüyor');
      if(b)await D.click(b,{wait:900});else if(D.win.Trailer)D.win.Trailer.open();const t=await until(()=>D.vis(D.q('.trl'))&&D.q('.trl'),3000);if(!D.expect(t,'Tanıtım filmi açılmadı'))return;
      for(const s of [3,12,20,33,45,56,66,78,85,89]){D.win.Trailer.seek(s);await sleep(220);
        const out=[...t.querySelectorAll('button')].filter(x=>{if(!D.vis(x))return false;const r=x.getBoundingClientRect();return r.right>D.win.innerWidth+2||r.bottom>D.win.innerHeight+2||r.left<-2||r.top<-2});
        if(out.length)D.add('ekrandisi','w','Tanıtım filminde düğme ekrandan taşıyor',`${s}. saniye: ${out.map(x=>x.textContent.trim()).join(', ')}`,out[0])}
      const sk=D.v('.trl-skip');if(!D.expect(sk,'Filmde “Geç” düğmesi görünmüyor'))return;await D.click(sk,{wait:700});
      D.expect(!D.q('.trl'),'Tanıtım filmi “Geç” ile kapanmıyor','',D.q('.trl'));if(D.q('.trl')){await D.key('Escape');await sleep(500);D.q('.trl')?.remove()}await D.closeAll()}},
    {ad:'Kendi arayüzün',run:async D=>{if(!D.expect(D.win.Duzen,'Kendi arayüzün modülü yüklenmemiş'))return;const K='toplanti:duzen',old=D.win.localStorage.getItem(K);try{D.win.Duzen.open();const e=await until(()=>D.vis(D.q('.dz-bg'))&&D.q('.dz-bg'),2500);
      if(!D.expect(e,'“Kendi arayüzün” penceresi açılmadı'))return;scan(D,true);const w=D.win.innerWidth,h=D.win.innerHeight;const out=[...e.querySelectorAll('button:not(.dz-ts *)')].filter(x=>{const r=x.getBoundingClientRect();return r.width&&(r.right>w+2||r.left<-2)});if(out.length)D.add('ekrandisi','w','Kendi arayüzün penceresinde düğme ekrandan taşıyor',out.map(x=>x.textContent.trim()).join(', '),out[0]);
      for(const b of [...e.querySelectorAll('.dz-nv button')]){b.click();await sleep(120);scan(D,true);const i=e.querySelector('.dz-i');D.expect(i.scrollWidth<=i.clientWidth+1,'Kendi arayüzün: “'+b.textContent.trim()+'” ayarları yana taşıyor')}
      /* bütün parçaların ve bir widget'ın ayarları */
      e.querySelector('.dz-nv [data-v=pr]').click();for(const v of [...e.querySelectorAll('.dz-ps [data-dz=nv]')].map(x=>x.dataset.v)){e.querySelector('.dz-nv [data-v=pr]').click();const b=e.querySelector('.dz-ps [data-v='+v+']');if(!b)continue;b.click();await sleep(100);scan(D,true);const i=e.querySelector('.dz-i');D.expect(i.scrollWidth<=i.clientWidth+1,'Kendi arayüzün: “'+v+'” ayarları yana taşıyor')}
      e.querySelector('.dz-nv [data-v=ek]').click();e.querySelector('[data-prc=ekle][data-w=takvim]')?.click();await sleep(500);D.expect(D.q('.prc-i[data-t=w]'),'Kendi arayüzün: widget eklenmiyor');scan(D,true)
      /* değişiklik varken Esc önce sorar → önce hepsini geri al */for(let i=0;i<20;i++){const g=e.querySelector('[data-dz=undo]');if(!g||g.disabled)break;g.click();await sleep(40)}for(let i=0;i<2&&D.vis(D.q('.dz-bg'));i++){await D.key('Escape');await sleep(450)}D.expect(!D.vis(D.q('.dz-bg')),'“Kendi arayüzün” penceresi Esc ile kapanmıyor','',D.q('.dz-bg'));
      D.win.localStorage.setItem(K,JSON.stringify({pc:{fr:'b',kb:'t',gap:12,nr:0,bg:'kuzey',sf:'cam'},tel:{fr:'b',kb:'t',nb:'ada',bg:'kuzey'}}));D.win.Duzen.apply();await sleep(400);scan(D,false);D.expect(D.win.document.documentElement.scrollWidth<=w+2,'Kendi tasarımıyla sayfa yana taşıyor')}
      finally{D.q('.dz-bg')?.remove();old==null?D.win.localStorage.removeItem(K):D.win.localStorage.setItem(K,old);D.win.Duzen.apply();await sleep(200)}}},
    /* telefon düzeni (2026-12-25): altta dört sekme + yazma düğmesi; her sekme açılmalı, geri tuşu Sohbetler'e dönmeli */
    {ad:'Telefon: dört sekme ve Yeni menüsü',only:'tel',run:async D=>{await D.go('');await D.closeAll();
      for(const [t,ad] of [['calls','Aramalar'],['friends','Arkadaşlar'],['set','Ayarlar'],['chats','Sohbetler']]){const b=D.q(`.sb-bn [data-s=${t}]`);if(!D.expect(b&&D.vis(b),`Alt çubukta “${ad}” sekmesi yok`))continue;await D.click(b,{wait:600});
        D.expect(b.getAttribute('aria-pressed')==='true'&&D.q('.sb-ti>b')?.textContent.trim()===ad,`“${ad}” sekmesi açılmıyor`,`Başlık: ${D.q('.sb-ti>b')?.textContent}`,b);scan(D,true)}
      await D.click(D.q('.sb-bn [data-s=friends]'),{wait:500});D.win.history.back();await sleep(700);D.expect(D.q('.sb-ti>b')?.textContent.trim()==='Sohbetler','Geri tuşu başka sekmeden Sohbetler’e dönmüyor',D.win.location.hash);
      const f=D.v('.sb-fab');if(D.expect(f,'Yazma (yeni sohbet) düğmesi görünmüyor')){await D.click(f,{wait:500});const m=D.v('.pm');if(D.expect(m,'Yazma düğmesi menüyü açmıyor','',f)){for(const [q,ad] of [['[data-p=group]','Yeni grup'],['[data-p=addf]','Arkadaş ekle']])D.expect(m.querySelector(q),`“Yeni” menüsünde “${ad}” yok`);scan(D,true)}await D.closeAll()}
      await D.go('ayarlar');const a=D.v('.st-q');if(D.expect(a,'Ayarlar listesinde arama kutusu yok')){await D.type(a,'mikrofon');await sleep(300);D.expect(D.qa('.st-r').filter(D.vis).length>=1,'Ayarlarda “mikrofon” aranınca sonuç çıkmıyor','',a);await D.type(a,'')}
      for(const [sy,...S] of [['ayarlar',['[data-news]','Yenilikler'],['[data-p=saved]','Kaydedilenler']],['ayarlar/daha',['[data-yardim]','Yardımcı'],['[data-p=favs]','Favori videolar'],['[data-trailer]','Fragman'],['[data-zen]','Arka planı izle']]]){await D.go(sy);await until(()=>D.qa('.st-r').filter(D.vis).length>2,2000);for(const [q,ad] of S)D.expect(D.qa('.st-r'+q).find(D.vis),`Telefonda Ayarlar’da “${ad}” satırı yok`,'Bilgisayardaki ana ekran özellikleri telefonda buradan açılır.')}
      await D.go('')}},
    {ad:'Ana ekran ve katılma formu',run:async D=>{await D.go(D.m?'aramalar':'');const nw=D.v('[data-a=new]');D.expect(nw,'“Yeni toplantı” düğmesi görünmüyor',D.m?'Telefonda Aramalar sekmesinin üstünde olmalı.':'');
      let c=D.v('#wjc');if(!c&&D.m){const j=D.v('.ar-k [data-p=join]');if(j){await D.click(j,{wait:500});c=D.v('.alt #wjc');if(c)scan(D,true)}}
      if(D.expect(c,'Toplantı kodu kutusu görünmüyor',D.m?'Telefonda Aramalar › “Kodla katıl”a basınca da kod kutusu çıkmadı.':'')){await D.type(c,'xx');const f=c.closest('form');const ch=await D.changed(async()=>{if(f)f.requestSubmit?.();await sleep(500)});
        D.expect(ch,'Yanlış kod yazıp Katıl’a basınca hiçbir uyarı çıkmıyor','“xx” gibi geçersiz bir kodda kullanıcıya ne olduğu söylenmeli.',c);await D.type(c,'')}await D.closeAll();if(D.m)await D.go('')}},
    {ad:'Kenar çubuğu sekmeleri',run:async D=>{const ray=D.q('html.ray');if(ray)ray.classList.remove('ray');await new Promise(r=>setTimeout(r,300));const TQ=k=>D.qa(`[role=tab][data-t=${k}],.sb-bn [data-t=${k}]`).find(D.vis);const tabs=D.qa('[role=tab][data-t],.sb-bn [data-t]').filter(D.vis);D.expect(tabs.length>=2,'Kenar çubuğunda sekmeler görünmüyor',D.m?'Telefonda alttaki çubukta da yok.':'');
      for(const k of tabs.map(t=>t.dataset.t)){const t=TQ(k);if(!t)continue;await D.click(t);const t2=TQ(k);
        D.expect(t2&&(t2.getAttribute('aria-selected')==='true'||t2.getAttribute('aria-pressed')==='true'),`“${label(t)}” sekmesine basınca seçilmiyor`,'',t);scan(D,false)}
      const f=tabs[0]&&TQ(tabs[0].dataset.t);if(f)await D.click(f);if(ray)ray.classList.add('ray')}},
    {ad:'Kenar çubuğunu gizle/göster',only:'pc',run:async D=>{const H=D.q('html');if(H.classList.contains('ray')){const r=D.v('[data-p=ray]');if(!D.expect(r,'Ray (dar kenar çubuğu) düğmesi görünmüyor'))return;
        await D.click(r,{wait:600});D.expect(!H.classList.contains('ray'),'Ray kapanmıyor','',r);scan(D,false);const r2=D.v('[data-p=ray]');if(r2)await D.click(r2,{wait:600});D.expect(H.classList.contains('ray'),'Ray geri açılmıyor','',r2);return}
      const b=D.v('[data-p=sbt]');if(!D.expect(b,'Kenar çubuğu düğmesi görünmüyor'))return;const sh=D.q('.shell');
      await D.click(b,{wait:600});D.expect(sh&&sh.classList.contains('sbx'),'Kenar çubuğu gizlenmiyor','',b);scan(D,false);const b2=D.v('[data-p=sbt]');if(b2)await D.click(b2,{wait:600});
      D.expect(sh&&!sh.classList.contains('sbx'),'Kenar çubuğu geri açılmıyor','',b2)}},
    {ad:'Yenilikler',run:async D=>{let b=D.v('[data-news]');if(!b){const pl=D.v('[data-p=new]');if(pl){await D.click(pl);b=D.v('[data-news]')}}if(!D.expect(b,'Yenilikler düğmesi görünmüyor'))return;await D.click(b,{wait:700});const m=D.modal();
      if(D.expect(m,'Yenilikler’e basınca pencere açılmıyor','',b)){scan(D,true);await D.closeAll();D.expect(!D.modal(),'Yenilikler penceresi kapanmıyor','',m)}}},
    {ad:'Mini karakter',run:async D=>{await D.go('');await D.closeAll();if(!D.expect(D.win.Pets,'Mini karakterler yüklenmedi','pets.js yok.'))return;D.win.Pets.create('home');
      const ed=await until(()=>D.vis(D.q('.mk-bg'))&&D.q('.mk-bg'),2000);if(!D.expect(ed,'Mini karakter penceresi açılmadı'))return;scan(D,true);
      D.expect(D.win.document.querySelectorAll('[data-mini-id]').length===16,'Çatı Katı karakterleri eksik');await D.click(D.q('[data-mini-id="2"]'),{wait:120});await D.click(D.q('[data-mkv=px]'),{wait:120});
      for(const k of ['insan','kopek','kedi']){const c=D.q(`[data-mkk=${k}]`);if(c)await D.click(c,{wait:120})}const pv=D.q('.mk-pv canvas');D.expect(pv&&pv.width>0,'Karakter önizlemesi çizilmedi','',pv);
      await D.click(D.q('[data-mke=ok]'),{wait:500});const el=await until(()=>{const e=D.q('.mk');return e&&!e.hidden&&e},3000);if(!D.expect(el,'Eklenen karakter ana ekranda görünmüyor','Oturacak kenar bulunamadı.'))return;
      const r=el.getBoundingClientRect();if(r.right<0||r.left>D.win.innerWidth||r.bottom<0||r.top>D.win.innerHeight)D.add('ekrandisi','e','Mini karakter ekran dışında','',el);scan(D,false);
      el.dispatchEvent(new D.win.MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2}));const m=await until(()=>D.vis(D.q('.mk-m'))&&D.q('.mk-m'),1500);
      if(D.expect(m,'Mini karakter menüsü açılmadı','Sağ tıkla açılmalıydı.',el)){scan(D,true);const del=D.q('.mk-m [data-mkm=del]');await D.click(del,{wait:150});await D.click(D.q('.mk-m [data-mkm=del]'),{wait:400});
        D.expect(!D.win.Pets.list().length,'Mini karakter kaldırılamıyor','“Kaldır” iki kez basıldı.')}await D.closeAll()}},
    {ad:'Ayarlar (bütün sekmeler)',run:async D=>{
      /* telefonda: liste → her satır kendi sayfası → geri oku listeye döner (2026-12-24) */
      if(D.m){await D.go('ayarlar');const L=await until(()=>D.qa('.st-li>.st-r').filter(D.vis).length>5&&D.qa('.st-li>a.st-r').filter(D.vis),3000);if(!D.expect(L,'Ayarlar listesi açılmıyor','#ayarlar'))return;scan(D,true);
        const U=[...new Set(['#ayarlar/hes',...L.map(x=>x.getAttribute('href')),...D.qa('.st-li>a.st-r').map(x=>x.getAttribute('href'))])];
        for(const u of U){await D.go(u.slice(1));await sleep(500);D.step='Ayarlar › '+u.slice(9);const b=D.q('#shb')||D.q('.st-li');D.expect(b&&b.children.length,`“${u.slice(9)}” ayar sayfası boş`,'');scan(D,true)}
        await D.go('ayarlar');await D.go('ayarlar/gorusme');await D.go('ayarlar/ses');await D.click(D.q('.hm-top [data-p=stgeri]'),{wait:600});await D.click(D.q('.hm-top [data-p=stgeri]'),{wait:600});D.expect(D.win.location.hash==='#ayarlar','Ayarlarda geri oku listeye dönmüyor','');return}
      await D.go('ayarlar/ses');const nav=await until(()=>D.qa('.st-n [data-sht]').filter(D.vis).length&&D.qa('.st-n [data-sht]'),3000);
      if(!D.expect(nav,'Ayarlar sayfası açılmıyor','#ayarlar adresi bir şey göstermedi.'))return;
      for(const b of D.qa('.st-n [data-sht]')){const k=b.dataset.sht;await D.click(b,{wait:650});const h=D.q('#stH');D.step='Ayarlar › '+label(b);
        D.expect(b.getAttribute('aria-pressed')==='true','Ayar sekmesine basınca açılmıyor','',b);D.expect(D.q('#shb')&&D.q('#shb').children.length,`“${label(b)}” ayar sekmesi boş`,'',b);
        scan(D,true);}}},
    {ad:'Arka planı izle + Yardımcı',run:async D=>{await D.closeAll();await D.go('');const w=D.w||D.q('#app').ownerDocument.defaultView;
      if(!w.Zen){D.add('calismadi','o','Arka planı izle yüklenmedi','zen.js yok.');return}w.Zen.on();await new Promise(r=>setTimeout(r,700));D.expect(w.Zen.active,'Arka planı izle açılmıyor','Zen.on sonrası kapalı.');w.Zen.off();await new Promise(r=>setTimeout(r,600));D.expect(!w.Zen.active&&D.vis(D.q('#app')),'Arka plan izlemeden geri dönülmüyor','Arayüz geri gelmedi.');
      const y=D.v('[data-yardim]');if(y){await D.click(y,{wait:500});D.expect(D.q('.ya'),'Yardımcı açılmıyor','Düğme bir şey yapmadı.');scan(D,true);await D.closeAll()}}},
    {ad:'Sohbet',opt:'chat',run:async D=>{let code='';for(let i=0;i<6;i++)code+=ALPH[Math.floor(Math.random()*ALPH.length)];D.code=code;
      await D.go('sohbet='+code);const nmf=await until(()=>D.v('.ch-nm input')||D.v('.ch-f textarea'),5000);if(nmf&&nmf.matches('.ch-nm input')){await D.type(nmf,'Denetçi');nmf.form.requestSubmit();await new Promise(r=>setTimeout(r,300))}const ta=await until(()=>{const t=D.q('.ch-f textarea');return D.vis(t)&&t},6000);
      if(!D.expect(ta,'Sohbet açılmıyor (yazma kutusu çıkmadı)',`#sohbet=${code}`))return;scan(D,true);
      const msg='Merhaba, bu bir denetim mesajı 👋 '+code;await D.type(ta,msg);D.expect(D.v('.ch-s'),'Yazınca “Gönder” düğmesi çıkmıyor','',ta);
      await D.key('Enter',ta);let me=await until(()=>D.qa('.ch-m.me').find(e=>e.textContent.includes(code)),5000);
      if(!me&&D.v('.ch-s')){await D.click(D.v('.ch-s'));me=await until(()=>D.qa('.ch-m.me').find(e=>e.textContent.includes(code)),4000)}
      D.expect(me,'Mesaj gönderilemiyor — yazdığım mesaj listede görünmedi','Enter ve Gönder denendi.',ta);
      /* çok uzun boşluksuz yazı balondan taşmasın */
      await D.type(D.q('.ch-f textarea'),'https://ornek.com/'+('cokuzunkelime'.repeat(30))+' '+('A'.repeat(220)),true);await sleep(900);scan(D,true);
      /* emoji paneli */
      const eb=D.v('[data-tb=emoji],[data-ch=emoji]');if(D.expect(eb,'Emoji düğmesi görünmüyor')){await D.click(eb,{wait:700});const ep=D.q('.ch-ep');
        if(D.expect(ep&&D.vis(ep),'Emoji paneli açılmıyor','',eb)){scan(D,true);const e1=[...ep.querySelectorAll('.ch-eps button,.ch-epg button')].find(D.vis);const v0=D.q('.ch-f textarea').value;
          if(e1){await D.click(e1);D.expect(D.q('.ch-f textarea').value!==v0,'Emojiye basınca yazıya eklenmiyor','',e1)}
          await D.key('Escape');await sleep(300);D.expect(!D.vis(D.q('.ch-ep')),'Emoji paneli Esc ile kapanmıyor','',eb);
          if(D.vis(D.q('.ch-ep'))){await D.click(D.q('.ch-list')||D.doc.body,{force:true});D.expect(!D.vis(D.q('.ch-ep')),'Emoji paneli dışarı dokununca da kapanmıyor','',eb)}}}
      await D.type(D.q('.ch-f textarea'),'');
      /* GIF paneli */
      const gb=D.v('[data-tb=gif],[data-ch=gif]');if(gb){await D.click(gb,{wait:900});const gp=D.q('.ch-gp');if(D.expect(gp&&D.vis(gp),'GIF paneli açılmıyor','',gb)){scan(D,true);await D.closeAll()}}
      /* + menüsü */
      const pb=D.v('[data-ch=plus]');if(pb){await D.click(pb,{wait:500});if(D.expect(D.modal(),'+ menüsü açılmıyor','',pb)){scan(D,true);await D.closeAll()}}
      /* mesaja tepki ve yanıt */
      me=D.qa('.ch-m.me').find(e=>e.textContent.includes(code));if(me){await D.hover(me);const qr=me.querySelector('[data-ch=qr]');
        if(qr){await D.click(qr,{force:true,wait:500});const qm=D.q('.ch-qr');if(D.expect(qm&&D.vis(qm),'Mesaja tepki menüsü açılmıyor','',qr)){scan(D,true);const r1=[...qm.querySelectorAll('button')].find(b=>D.vis(b)&&/^\p{Extended_Pictographic}/u.test(b.textContent.trim()));
          if(r1){await D.click(r1,{wait:900});const me2=D.qa('.ch-m.me').find(e=>e.textContent.includes(code));D.expect(me2&&me2.querySelector('.ch-re button'),'Tepki verince mesajın altında görünmüyor','',r1)}else await D.closeAll()}}
        const me3=D.qa('.ch-m.me').find(e=>e.textContent.includes(code));if(me3){await D.hover(me3);const rp=me3.querySelector('[data-ch=reply]');
          if(rp){await D.click(rp,{force:true});D.expect(D.vis(D.q('.ch-rpb')),'Yanıtla’ya basınca yanıt çubuğu çıkmıyor','',rp);scan(D,false);const x=D.q('.ch-rpb button');if(x)await D.click(x)}}}
      /* sohbette arama */
      const sb=D.v('[data-tbh=search],[data-ch=search]');if(sb){await D.click(sb);const si=D.q('.ch-sr input');if(D.expect(si&&D.vis(si),'Sohbette arama kutusu açılmıyor','',sb)){await D.type(si,'denetim');await sleep(500);
        const out=D.q('.ch-sr output');D.expect(out&&/\d/.test(out.textContent),'Sohbette arama sonuç saymıyor','“denetim” kelimesi mesajda var.',si);await D.key('Escape',si)}}
      /* ⋯ menüsü ve medya */
      const mb=D.v('[data-ch=more]');if(mb){await D.click(mb,{wait:500});if(D.expect(D.modal(),'⋯ menüsü açılmıyor','',mb)){scan(D,true);await D.closeAll()}}
      const md=D.v('[data-tbh=media],[data-ch=media]');if(md){await D.click(md,{wait:700});if(D.expect(D.modal(),'Medya geçmişi açılmıyor','',md)){scan(D,true);await D.closeAll()}}
      /* telefonda geri */
      if(D.m){const bk=D.q('[data-ch=back]')||D.q('.ch-hd [data-p=home]');if(bk&&D.vis(bk)){await D.click(bk,{wait:700});D.expect(!D.vis(D.q('.ch-f textarea')),'Telefonda sohbetten geri dönülmüyor','',bk)}}}},
    {ad:'Görüşme (sahte kamera/mikrofon)',opt:'call',run:async D=>{await D.go(D.m?'aramalar':'');await D.closeAll();const nw=D.v('[data-a=new]');if(!D.expect(nw,'“Yeni toplantı” düğmesi görünmüyor'))return;
      await D.click(nw,{wait:1200});let st=await until(()=>D.q('.call')||D.q('.lobby'),7000);if(!D.expect(st,'“Yeni toplantı”ya basınca ne bekleme odası ne görüşme açılıyor','',nw))return;
      scan(D,true);if(D.q('.lobby')&&!D.q('.call')){const en=D.q('[data-a=enter]')||D.find(/katıl|gir/i,D.q('.lobby'));if(en)await D.click(en,{wait:1500});st=await until(()=>D.q('.call'),7000);D.expect(st,'Bekleme odasından görüşmeye girilemiyor','',en)}
      if(!D.q('.call'))return;await sleep(1200);scan(D,true);
      for(const [a,ad] of [['mic','Mikrofon'],['cam','Kamera']]){const b=D.qa(`[data-a=${a}]`).find(D.vis);if(!b){D.add('calismadi','w',`${ad} düğmesi görünmüyor`);continue}
        const ch=await D.changed(()=>D.click(b,{wait:600}));D.expect(ch,`${ad} düğmesine basınca bir şey değişmiyor`,'',b);await D.click(b,{wait:500})}
      for(const [a,ad] of [['chat','Sohbet paneli'],['people','Kişiler paneli']]){const b=D.qa(`[data-a=${a}]`).find(D.vis);if(!b)continue;const ch=await D.changed(()=>D.click(b,{wait:800}));
        D.expect(ch,`${ad} açılmıyor`,'',b);scan(D,true);
        if(a==='people'){const k=D.v('[data-kp=kilit]');if(D.expect(k,'“Kapıyı kilitle” anahtarı görünmüyor','Kişiler paneli, başlatan')){await D.click(k,{wait:500});D.expect(D.v('[data-kp=kilit][aria-checked=true]'),'Kapı kilitlenmiyor','',k);const k2=D.v('[data-kp=kilit]');if(k2)await D.click(k2,{wait:400})}}/* ek 155 */
        await D.click(D.v('[data-a=sclose]')||D.qa(`[data-a=${a}]`).find(D.vis)||b,{wait:500})}/* telefonda panel çubuğu örter → kendi ✕'i */
      {let z=null;try{z=D.win.eval('Zemin')}catch{}if(z?.can()){D.win.eval("settings('gor')");const t=await until(()=>D.vis(D.q('.zm-l [data-zem=cok]'))&&D.q('.zm-l [data-zem=cok]'),3000);if(D.expect(t,'Kamera arka planı seçenekleri açılmıyor','Ayarlar › Görüntü')){await D.click(t,{wait:900});D.expect(D.q('.zm-l [data-zem=cok][aria-checked=true]'),'Arka plan seçilmiyor','',t);scan(D,true);await z.sec('');}await D.closeAll()}}/* kamera arka planı (ek 155) */
      {let w=null;try{w=D.win.eval('WB')}catch{}if(w){w.open();const t=await until(()=>D.vis(D.q('.tile.wbt .wb-c')),3000);D.expect(t,'Beyaz tahta açılmıyor','Paylaş › Beyaz tahta');if(t){await sleep(400);scan(D,true);w.close();await sleep(300)}}}/* beyaz tahta (2026-12-15) */
      const lv=D.qa('[data-a=leave]').find(D.vis);if(D.expect(lv,'Ayrıl düğmesi görünmüyor')){await D.click(lv,{wait:1500});const out=await until(()=>!D.q('.call'),4000);D.expect(out,'Ayrıl’a basınca görüşmeden çıkılmıyor','',lv);scan(D,true)}
      await D.go('')}},
    {ad:'Zaman kapsülü',run:async D=>{const W=D.win;if(!D.expect(W.eval('typeof Kapsul!=="undefined"&&typeof Ani!=="undefined"&&typeof Onde!=="undefined"&&typeof Film!=="undefined"'),'Kapsül, anı, ekran önü ya da film bölümü yüklenmedi',''))return;await D.go('');await D.closeAll();
      try{W.eval('Kapsul.gom("DENETM")')}catch(e){D.expect(false,'Kapsül penceresi açılmıyor',String(e.message))}const m=await until(()=>D.vis(D.q('.kz-fm')),2500);D.expect(m,'Kapsül penceresi açılmıyor','+ menüsü › Zaman kapsülü');if(m){await sleep(350);scan(D,true);await D.closeAll()}}},
    {ad:'Kaydedilenler',run:async D=>{await D.go('');await D.closeAll();try{D.win.eval('Chat.saved()')}catch{}const m=await until(()=>D.vis(D.q('.ch-svd .mh')),2500);D.expect(m,'Kaydedilenler ekranı açılmıyor','+ menüsü › Kaydedilenler');if(m){await sleep(350);scan(D,true);await D.closeAll()}}},
    {ad:'Her düğmeye bas',opt:'sweep',run:async D=>{const screens=[['Ana ekran','',null],['Ayarlar › Ses','ayarlar/ses',null],['Ayarlar › Kişiselleştir','ayarlar/kis',null]];
      if(D.code)screens.push(['Sohbet','sohbet='+D.code,'.ch-f textarea']);
      for(const [ad,h,wt] of screens){D.step='Her düğmeye bas › '+ad;await D.go(h);await D.closeAll();if(wt)await until(()=>D.vis(D.q(wt)),4000);
        const sig=e=>e.tagName+'|'+label(e)+'|'+[...e.attributes].filter(a=>a.name.startsWith('data-')).map(a=>a.name+'='+a.value).join(',');
        const list=[];const seenS=new Set();for(const e of D.qa(INTER).filter(D.vis)){const s=sig(e),lb=label(e);if(seenS.has(s)||!lb||RISKY.test(lb)||e.matches('input,textarea,select,a[target=_blank],a[download],[data-a=new],[data-a=join],.sb-bn [aria-pressed=true]'))continue;seenS.add(s);list.push(s)}
        for(const s of list.slice(0,28)){const el=D.qa(INTER).find(e=>D.vis(e)&&sig(e)===s);if(!el)continue;
          const ch=await D.changed(()=>D.click(el,{wait:450}));if(!ch)D.add('tepkisiz','w','Basınca hiçbir şey olmuyor','Ne ekran değişti ne bir şey açıldı.',el);
          scan(D,false);const m=D.modal();if(m){await D.closeAll();if(D.modal()===m){D.add('esc','w','Açılan pencere/menü Esc ile ve kapat düğmesiyle kapanmıyor',`Açan düğme: ${sel(el)}`,m);m.remove()}}
          if(D.win.location.hash.slice(1)!==h){await D.go(h);if(wt)await until(()=>D.vis(D.q(wt)),3000)}}}}}
  ];

  /* ── yedek / geri yükleme ── */
  const backup=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o};
  function restore(o){const now=[];for(let i=0;i<localStorage.length;i++)now.push(localStorage.key(i));for(const k of now)if(!(k in o))localStorage.removeItem(k);for(const k in o){if(localStorage.getItem(k)!==o[k])try{localStorage.setItem(k,o[k])}catch{}}}
  function fresh(){/* ilk kez açan kullanıcı gibi: Toplantı kayıtları boş, ses kapalı */const ks=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('toplanti:'))ks.push(k)}ks.forEach(k=>localStorage.removeItem(k));
    localStorage.setItem('toplanti:snd',JSON.stringify({on:false,vol:0}))}

  async function lane(L,opt,R,onStep){const box=document.createElement('div');box.className='lane';const sc=Math.min(1,L.box/L.w);
    box.innerHTML=`<small>${L.ad} · ${L.w}×${L.h}</small><div class="vp" style="width:${Math.round(L.w*sc)}px;height:${Math.round(L.h*sc)}px"><iframe title="${L.ad}" style="width:${L.w}px;height:${L.h}px;transform:scale(${sc})"></iframe></div>`;
    $('#lanes').append(box);const fr=box.querySelector('iframe');
    const bk=backup();fresh();errAt=0;
    try{fr.src='./?denetim=1&r='+Date.now();await new Promise(r=>{fr.onload=r;setTimeout(r,15000)});
      const win=fr.contentWindow;await until(()=>win.People&&win.document.querySelector('#app')?.children.length,12000);
      fakeMedia(win);win.open=(u)=>{R.finds.push({key:'open'+u,kind:'not',sev:'i',title:'Yeni pencere açmaya çalıştı (engellendi)',detail:String(u||'').slice(0,120),where:'',step:'',n:1});return null};
      win.alert=m=>R.finds.push({key:'al'+m,kind:'not',sev:'i',title:'Uyarı kutusu (alert) çıktı',detail:String(m).slice(0,160),where:'',step:'',n:1});win.confirm=()=>false;win.prompt=()=>null;
      try{win.Notification.requestPermission=async()=>'default'}catch{}try{win.navigator.clipboard.writeText=async()=>{}}catch{}
      const D=ctx(L,fr,R);
      for(const [i,s] of STEPS.entries()){if(s.only&&s.only!==L.id)continue;if(s.opt&&!opt[s.opt])continue;D.step=s.ad;onStep(L,s.ad);const t0=Date.now(),n0=R.finds.length;
        try{if(i>2){await D.closeAll()}await s.run(D);scan(D,true)}catch(e){D.add('denetci','i','Denetçi bu adımı tamamlayamadı',String(e&&e.message||e).slice(0,200))}
        R.steps.push({ad:s.ad,ms:Date.now()-t0,yeni:R.finds.length-n0,bad:R.finds.slice(n0).some(f=>f.sev==='e')})}}
    finally{try{fr.src='about:blank'}catch{}await sleep(300);restore(bk)}}

  async function run(o={}){if(RUNNING)return;RUNNING=true;const opt={pc:true,tel:true,chat:true,call:true,sweep:true,...o};
    $('#go').disabled=true;$('#lanes').innerHTML='';$('#res').innerHTML='';const T0=Date.now();REPORT={at:new Date().toISOString(),lanes:{}};
    const ls=LANES.filter(L=>opt[L.id]);const total=ls.reduce((n,L)=>n+STEPS.filter(s=>(!s.only||s.only===L.id)&&(!s.opt||opt[s.opt])).length,0);let done=0;
    const onStep=(L,ad)=>{done++;$('#st').innerHTML=`<b>${L.ad}</b><span>${ad}…</span><span class="bar"><i style="width:${Math.round(done/total*100)}%"></i></span>`};
    try{for(const L of ls){const R={finds:[],steps:[]};REPORT.lanes[L.id]={ad:L.ad,...R};await lane(L,opt,R,onStep);REPORT.lanes[L.id]={ad:L.ad,...R}}}
    finally{RUNNING=false;$('#go').disabled=false;REPORT.sn=Math.round((Date.now()-T0)/1000);
      try{localStorage.setItem('denetim:toplanti:son',JSON.stringify(REPORT))}catch{}
      $('#st').innerHTML=`<span class="okk">Bitti</span><span>· ${REPORT.sn} sn</span>`;paint()}
    return REPORT}

  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function paint(){const R=REPORT;if(!R)return;let h='';
    for(const id in R.lanes){const L=R.lanes[id],F=L.finds;const c={e:0,w:0,i:0};F.forEach(f=>c[f.sev]++);
      h+=`<h2>${esc(L.ad)}</h2><div class="sum"><span>${c.e} ciddi</span><span>${c.w} orta</span><span>${c.i} hafif</span><span>${L.steps.length} adım</span></div>`;
      h+=`<ol class="steps">${L.steps.map(s=>`<li class="${s.bad?'x':s.yeni?'v':''}">${esc(s.ad)} — ${(s.ms/1000).toFixed(1)} sn${s.yeni?` · ${s.yeni} bulgu`:''}</li>`).join('')}</ol>`;
      for(const k of ORDER){const fs=F.filter(f=>f.kind===k).sort((a,b)=>'ewi'.indexOf(a.sev)-'ewi'.indexOf(b.sev));if(!fs.length)continue;
        h+=`<h3>${KIND[k]} (${fs.length})</h3>`+fs.map(f=>`<div class="f ${f.sev}"><span class="d" title="${SEVN[f.sev]}"></span><div><b>${esc(f.title)}</b>${f.n>1?` <small>×${f.n}</small>`:''}<p>${esc(f.detail)}</p><p>Nerede: ${esc(f.step||'—')}${f.where?` · <code>${esc(f.where)}</code>`:''}${f.where2?` · <code>${esc(f.where2)}</code>`:''}</p></div><span></span></div>`).join('')}
      if(!F.length)h+='<p class="okk">Sorun bulunmadı.</p>'}
    h+=`<div class="tools"><button id="cp">Claude için kopyala</button></div>`;$('#res').innerHTML=h;
    $('#cp').onclick=async()=>{try{await navigator.clipboard.writeText(text());$('#cp').textContent='Kopyalandı ✓'}catch{$('#cp').textContent='Kopyalanamadı'}}}
  function text(){const R=REPORT;let t=`# Toplantı denetimi — ${R.at}\n`;for(const id in R.lanes){const L=R.lanes[id];t+=`\n## ${L.ad}\n`;
    for(const k of ORDER){const fs=L.finds.filter(f=>f.kind===k);if(!fs.length)continue;t+=`\n### ${KIND[k]}\n`;fs.forEach(f=>{t+=`- [${SEVN[f.sev]}] ${f.title}${f.n>1?' ×'+f.n:''} — ${f.detail} (adım: ${f.step}${f.where?'; öğe: '+f.where:''}${f.where2?'; '+f.where2:''})\n`})}}return t}

  window.DEN={run,get report(){return REPORT},text,STEPS};
  $('#go').onclick=()=>run({pc:$('#oPc').checked,tel:$('#oTel').checked,chat:$('#oChat').checked,call:$('#oCall').checked,sweep:$('#oSweep').checked});
  try{const s=JSON.parse(localStorage.getItem('denetim:toplanti:son')||'null');if(s){REPORT=s;paint();$('#st').innerHTML=`<span>Son denetim: ${new Date(s.at).toLocaleString('tr-TR')}</span>`}}catch{}
})();
