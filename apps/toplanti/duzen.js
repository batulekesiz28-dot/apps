/* 🧱 Kendi arayüzün. 1. sürüm 2026-12-24 (parçaların yeri); 2. sürüm aynı gün — kullanıcı: “çok kısıtlı, güzel durmuyor; yenilerini ekle, çok fonksiyonlu olsun”.
   TASARIM = tek düz nesne (S şeması): her parçanın yeri, biçimi, boyu, rengi, düğmeleri + zemin. Kayıt `toplanti:duzen` {pc:{…}|null, tel:{…}|null, l:[{n,c,t}]}.
   null = eski düzen: html'e HİÇBİR şey yazılmaz (duzen.css'in tamamı html[data-dzn] altında) → kullanmayanın ekranı bire bir aynı kalır.
   Yeni alan = S'ye bir satır + (gerekirse) apply'da değişken + duzen.css + insp()'te denetim. Varsayılanı “hiçbir şey değişmez” olmalı.
   DÜZENLEYİCİ gerçek ekranın kendisidir: #app küçültülür, sohbet yerine örnek sohbet (.dz-demo) konur, tutamaçlar (.dz-k) gerçek parçaların üstünde durur. */
window.Duzen=(()=>{
  const KEY='toplanti:duzen',q=(s,r=document)=>r.querySelector(s),qa=(s,r=document)=>[...r.querySelectorAll(s)],NAR=matchMedia('(max-width:760.98px)'),H=document.documentElement;
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||H.dataset.motion==='off';
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),I=k=>{for(const f of [()=>Chat.ti(k),()=>ic(k)])try{const r=f();if(r&&!r.includes('undefined'))return r}catch{}return ''},say=(...a)=>{try{toast(...a)}catch{}};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

  /* ── şema ── [varsayılan, kural]. Kural: dizi = izinli değerler · {a,b,s} = sayı aralığı (x: “tema neyse o” değeri) · 'c' = renk (rrggbb ya da '') · {k:'harfler'} = düğme kümesi ('-' = ayara uy).
     Paylaşım kodundan gelen her şey buradan geçer: yabancı metin CSS'e/HTML'e asla girmez. */
  const N=(a,b,s=1,x)=>({a,b,s,x}),YN=[0,1],KEN=['','l','r','t','b','f'];
  const HB={b:['bg','pal','Arka plan'],m:['media','img','Medya'],s:['search','search','Ara'],v:['voice','mic','Sesli ara'],c:['call','video','Görüntülü ara']};
  const CB={e:['emoji','smile','Emoji'],g:['gif','','GIF'],f:['cam','cam','Kamera'],a:['att','clip','Dosya'],y:['game','game','Oyun'],p:['poll','poll','Anket'],n:['plan','cal','Plan']};
  const KB={y:['Görüşme','video','data-a="new"'],h:['Ana sayfa','home','data-p="home"'],s:['Yeni','plus','data-p="new"'],l:['Liste','','data-dzk="l"'],n:['Kayıtlı','star','data-dzk="n"'],g:['Gece / gündüz','','data-dzk="g"'],p:['Parlaklık','','data-p="bri"'],u:['Arayüz','brush','data-dzk="u"'],a:['Ayarlar','gear','data-p="set"']};
  const S={
    sb:['l',['l','r','t','b','n']],nr:[1,YN],lw:[360,N(240,480,10)],lk:['',['','kart','izgara']],la:[48,N(32,64,4)],lp:[1,YN],lt:[1,YN],lq:[1,YN],ls:[1,YN],lf:[1,YN],lc:['','c'],
    fr:['',KEN],fs:[44,N(28,76,4)],fn:[1,YN],fo:[0,YN],fa:['c',['s','c','e']],fd:['',['','buyu','halka']],fb:[0,YN],fx:[50,N(0,100)],fy:[84,N(0,100)],fv:[0,YN],fc:['','c'],
    kb:['',KEN],ks:['yhgua',{k:Object.keys(KB).join('')}],ky:[44,N(36,64,4)],kn:[0,YN],kz:[1,YN],kk:[0,YN],kx:[50,N(0,100)],kj:[14,N(0,100)],kv:[0,YN],kc:['','c'],oi:[0,YN],
    hd:['t',['t','b']],hh:[64,N(48,96,4)],hf:[0,YN],ha:[0,YN],hs:['-',{k:Object.keys(HB).join('')}],hc:['','c'],
    cw:[0,N(420,1100,20,0)],al:[0,YN],mr:[-1,N(0,28,1,-1)],mb:['',['','cam','cizgi','yok']],mc:['','c'],oc:['','c'],mf:[0,N(13,22,1,0)],mg:[-1,N(0,24,1,-1)],mt:[1,YN],ps:[1,YN],
    cm:['b',['b','t']],cf:[0,YN],cr:[-1,N(0,28,2,-1)],cs:['-',{k:Object.keys(CB).join('')}],cc:['','c'],
    gap:[0,N(0,28,2)],rd:[22,N(0,40,2)],sf:['',['','cam','dolu','cizgi','yok']],gl:[0,[0,1,2]],tg:[26,N(8,60,2)],ac:['','c'],
    bg:['',['','kuzey','gunbatimi','okyanus','orman','lavanta','seftali','gul','neon','kum','duman','renk']],b1:['','c'],b2:['','c'],nb:['',['','ada','simge']]};
  const KS=Object.keys(S),D=Object.fromEntries(KS.map(k=>[k,S[k][0]]));
  function ok1(k,v){const r=S[k][1];if(Array.isArray(r))return r.includes(v);if(r==='c')return v===''||typeof v==='string'&&/^[0-9a-f]{6}$/.test(v);if(r.k)return v==='-'?S[k][0]==='-':typeof v==='string'&&v.length<=r.k.length&&new Set(v).size===v.length&&[...v].every(x=>r.k.includes(x));
    return typeof v==='number'&&Number.isFinite(v)&&(v===r.x||v>=r.a&&v<=r.b)}
  /* 1. sürüm: cw 1/2 = orta/dar */
  const fix=c=>{const o={};for(const k of KS){let v=c?c[k]:undefined;if(k==='cw'&&(v===1||v===2))v=v===1?860:660;o[k]=v!==undefined&&ok1(k,v)?v:D[k]}return o},same=(a,b)=>KS.every(k=>a[k]===b[k]);
  /* paylaşım kodu: ~ + varsayılandan farklı alanlar “ad-değer” noktayla. Eski 14 rakamlı kodlar da açılır. */
  const enc=c=>{const f=fix(c);return'~'+KS.filter(k=>f[k]!==D[k]).map(k=>k+'-'+(f[k]===''?'_':f[k])).join('.')};
  const K0=[['sb',['l','r','t','b']],['nr',YN],['lw',[300,360,430]],['fr',['','l','r','t','b']],['fs',[36,44,56]],['fn',YN],['fo',YN],['hd',['t','b']],['cm',['b','t']],['cf',YN],['cw',[0,860,660]],['al',YN],['gap',[0,8,14]]];
  function dec(s){s=String(s||'');if(/^[0-9]{13}$/.test(s)){const o={};for(let i=0;i<13;i++){const v=K0[i][1][+s[i]];if(v===undefined)return null;o[K0[i][0]]=v}return fix(o)}
    if(!/^~[\w.-]{0,700}$/.test(s))return null;const o={};for(const p of s.slice(1).split('.')){if(!p)continue;const i=p.indexOf('-'),k=p.slice(0,i),r=p.slice(i+1);if(!Object.hasOwn(S,k))return null;const v=r==='_'?'':typeof D[k]==='number'?+r:r;if(!ok1(k,v))return null;o[k]=v}return fix(o)}
  const get=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');return v&&typeof v==='object'?v:{}}catch{return{}}},put=v=>{try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}};
  const lean=c=>Object.fromEntries(KS.filter(k=>c[k]!==D[k]).map(k=>[k,c[k]]));
  const dev=()=>NAR.matches?'tel':'pc';let ED=null;
  const cur=()=>{const c=get()[dev()];return c?fix(c):null},rayPref=()=>{try{return localStorage.getItem('toplanti:ray')!=='0'}catch{return true}};
  const base=()=>fix({...D,nr:rayPref()?1:0});

  /* ── renk ── */
  const SW=['7aa2ff','5cc8d8','4fc08d','9ccb5e','e5c454','f2a65a','ee7b67','f2708f','d98be8','a483f0','8a93a6','2b2f3a'];
  const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)),lum=c=>{const f=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]},con=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  const inkOn=h=>con(rgb(h),[11,12,16])>=con(rgb(h),[255,255,255])?'#0b0c10':'#fff';
  let PB=null;function tok(n){if(!PB){PB=document.createElement('i');PB.hidden=true;(document.body||H).append(PB)}PB.style.color=`var(${n})`;const s=getComputedStyle(PB).color,m=(s.match(/[\d.]+/g)||[0,0,0]).map(Number);return(s.startsWith('color(')?m.slice(0,3).map(x=>x*255):m.slice(0,3))}
  /* parça rengi zemine karışır; soluk yazılar okunamayacaksa oran kendiliğinden düşer */
  function tint(h,p,T){const a=rgb(h);while(p>8&&con(a.map((v,i)=>v*p/100+T.b[i]*(1-p/100)),T.i)<4.6)p-=2;return`color-mix(in srgb,#${h} ${p}%,var(--bg2))`}
  const SCN={kuzey:['Kuzey ışığı','19c59a','3f7bff','8a4dff'],gunbatimi:['Gün batımı','ff8a4c','ff4d7e','7a3dff'],okyanus:['Okyanus','15b8d6','1f6bff','0fa58a'],orman:['Orman','5fbf5a','1f9d76','b9c94a'],lavanta:['Lavanta','b79bff','7f8cff','f29be0'],seftali:['Şeftali','ffb38a','ff8fa3','ffd58a'],gul:['Gül','ff6f9c','c964ff','ff9a8a'],neon:['Neon','00e0c6','ff2fb3','5a4bff'],kum:['Kum','d9b98a','b98f6a','8fa3a0'],duman:['Duman','8c97ad','5f6b85','a9b2c4']};
  function scene(c,L){if(!c.bg)return'';const s=SCN[c.bg],[x,y,z]=s?s.slice(1):[c.b1||'7aa2ff',c.b2||'f2708f',c.b1||'7aa2ff'],m=(h,p)=>`color-mix(in srgb,#${h} ${p}%,transparent)`,k=L?.72:1;
    return`radial-gradient(70% 80% at 6% 0%,${m(x,62*k)},transparent 72%),radial-gradient(62% 74% at 100% 12%,${m(y,56*k)},transparent 74%),radial-gradient(80% 76% at 58% 112%,${m(z,60*k)},transparent 74%),radial-gradient(50% 50% at 40% 48%,${m(y,20*k)},transparent 80%),color-mix(in srgb,#${x} ${L?9:15}%,var(--bg))`}

  /* ── yerleşim: iç içe halkalar. 7×7 ızgara; dıştan içe kısayollar, liste, arkadaşlar (oi: ikisi yer değiştirir), ortada sohbet ── */
  const EDGE='lrtb';
  function rings(c){const o=[];if(EDGE.includes(c.kb||'-'))o.push(['kb',c.kb]);const l=EDGE.includes(c.sb)?['sb',c.sb]:null,f=EDGE.includes(c.fr||'-')?['fr',c.fr]:null;for(const x of c.oi?[f,l]:[l,f])if(x)o.push(x);return o}
  function place(c){const C=Array(8).fill('auto'),R=Array(8).fill('auto');C[4]=R[4]='minmax(0,1fr)';const A={};rings(c).forEach(([k,s],i)=>{const r=i+1,e=9-r,t=s==='l'||s==='t'?r:8-r;A[k]=s==='l'||s==='r'?`${r}/${t}/${e}/${t+1}`:`${t}/${r}/${t+1}/${e}`;if(k==='sb'){if(s==='l'||s==='r')C[t]='calc(var(--sbw) + var(--dzg))';else R[t]='calc(var(--sbh) + var(--dzg))'}});const J=(a,x)=>a.slice(1).map(v=>x&&v[0]==='c'?'auto':v).join(' ');return{A,C:J(C),R:J(R),Cx:J(C,1),Rx:J(R,1)}}

  /* vurgu rengi: tema --acc'yi satır içi !important yazar (look.js apply) → biz de aynı yere yazarız; look.js her uygulayışta Duzen.acc()'i yeniden çağırır */
  let AC='';function acc(h){if(h===undefined)h=AC;if(h){AC=h;const x=H.classList.contains('lk-light')&&lum(rgb(h))>.35?rgb(h).map(v=>Math.round(v*.6).toString(16).padStart(2,'0')).join(''):h;H.style.setProperty('--acc','#'+x,'important');H.style.setProperty('--acc-ink',inkOn(x),'important')}else if(AC){AC='';try{Look.apply()}catch{}}}
  /* ── uygula ── */
  const AT=['sb','fr','kb','lk','lp','lt','lq','ls','lf','fn','fa','fd','fb','fv','kn','kk','kv','hd','hf','ha','al','mb','mt','ps','cm','cf','sf','gl','bg','nb'];
  const wipe=()=>{for(const k of Object.keys(H.dataset))if(/^dz[A-Z]/.test(k)||k==='dzn')delete H.dataset[k];for(const p of [...H.style])if(p.startsWith('--dz'))H.style.removeProperty(p)};
  let WAS=false;
  function apply(){const c=ED?ED.c:cur(),tel=NAR.matches;if(!c){if(WAS){WAS=false;wipe();acc('');H.classList.toggle('ray',rayPref())}strip();return}
    WAS=true;const L=H.classList.contains('lk-light'),set=(k,v)=>{const n='dz'+k[0].toUpperCase()+k.slice(1);if(v===''||v==null||v===false)delete H.dataset[n];else if(H.dataset[n]!==String(v))H.dataset[n]=v},va=(n,v)=>{if(v===''||v==null)H.style.removeProperty('--dz'+n);else H.style.setProperty('--dz'+n,v)};
    H.dataset.dzn=tel?'tel':'pc';for(const k of AT)set(k,c[k]);
    const T={b:tok('--bg2'),i:tok('--ink2')};for(const[k,n]of[['lc','sb'],['fc','fr'],['kc','kb'],['hc','hd'],['cc','cm']]){va('k'+n,c[k]?tint(c[k],c.tg,T):'');set('k'+n,c[k]?1:'')}
    va('g',(tel?0:c.gap)+'px');set('gap',!tel&&c.gap?1:'');va('r',c.rd+'px');va('l',c.lw+'px');va('f',c.fs+'px');va('y',c.ky+'px');va('a',c.la+'px');
    set('la',c.la!==48?1:'');set('hh',c.hh!==64?1:'');va('hh',c.hh!==64?c.hh+'px':'');
    set('hs',c.hs==='-'?'':[...c.hs].map(x=>HB[x][0]).join(' ')||'yok');set('cs',c.cs==='-'?'':[...c.cs].map(x=>CB[x][0]).join(' ')||'yok');
    set('cw',c.cw&&!tel?1:'');va('w',c.cw?c.cw/2+'px':'');for(const[k,x]of[['mr',-1],['mg',-1],['mf',0],['cr',-1]]){const on=c[k]!==x;set(k,on?1:'');va(k,on?c[k]+'px':'')}
    for(const k of['mc','oc']){set(k,c[k]?1:'');va(k,c[k]?'#'+c[k]:'');va(k+'i',c[k]?inkOn(c[k]):'')}
    acc(c.ac);va('bg',scene(c,L));
    const P=place(c);va('cols',P.C);va('rows',P.R);va('colsx',P.Cx);va('rowsx',P.Rx);for(const k of['sb','fr','kb'])va('g-'+k,P.A[k]||'1/1/-1/-1');
    for(const[p,x,y]of[['f','fx','fy'],['k','kx','kj']]){va(p+'x',c[x]/100);va(p+'y',c[y]/100)}
    H.classList.toggle('ray',!tel&&(c.sb==='l'||c.sb==='r')&&!!c.nr);if(!dock())q('#sb')?.classList.remove('dzo');strip()}
  /* tema (açık/koyu) değişince renk oranları yeniden hesaplanır */
  let lgt=H.classList.contains('lk-light');new MutationObserver(()=>{const l=H.classList.contains('lk-light');if(l!==lgt){lgt=l;if(WAS)apply()}}).observe(H,{attributes:true,attributeFilter:['class']});

  const dock=()=>H.dataset.dzn==='pc'&&/^[tbn]$/.test(H.dataset.dzSb||'');
  /* dok ve gizli düzende liste (arama, sekmeler) panel olarak açılır */
  function openList(v){const s=q('#sb');if(!s)return;const on=v??!s.classList.contains('dzo');if(on===s.classList.contains('dzo'))return;s.classList.toggle('dzo',on);if(on){setTimeout(()=>q('#sbq')?.focus({preventScroll:true}),60);if(!RM())s.animate([{opacity:0,scale:.96,translate:`0 ${H.dataset.dzSb==='b'?14:-14}px`},{opacity:1,scale:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.9,.3,1)'})}}
  document.addEventListener('pointerdown',e=>{if(!dock())return;const s=q('#sb.dzo');if(s&&!s.contains(e.target)&&!e.target.closest('.ch-pop,.sh-bg,.pcard-bg,[data-p=sbt],[data-dzk=l]'))openList(false)},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dock()&&q('#sb.dzo')&&!q('.ch-pop,.sh-bg'))openList(false)});
  document.addEventListener('click',e=>{if(dock()&&e.target.closest?.('#sb.dzo .sb-r'))setTimeout(()=>openList(false),0)});
  /* ray düğmesi: tasarım açıkken tercih tasarıma yazılır · sbt: gizli listede ☰/Ctrl+B paneli açar */
  function ray(){const c=cur();if(!c||NAR.matches)return false;if(dock()){openList();return true}const s=get();s.pc=lean({...c,nr:c.nr?0:1});put(s);apply();return true}
  const sbt=()=>dock()&&H.dataset.dzSb==='n'?(openList(),true):false;

  /* ── arkadaş şeridi ── */
  function friends(only){try{if(!People.me)return[];return People.okFriends().map(u=>({u,n:People.nameOf(u)||'Arkadaş',s:People.stOf(u)||'',k:(()=>{try{return Chat.peek(People.dmKey(u))}catch{return{}}})()})).filter(x=>!only||x.s).sort((a,b)=>(b.k.unread?1:0)-(a.k.unread?1:0)||(b.s?1:0)-(a.s?1:0)||(b.k.at||0)-(a.k.at||0)||a.n.localeCompare(b.n,'tr'))}catch{return[]}}
  let F=null,KE=null,CT=0;
  const bar=(cl,ad)=>{const n=document.createElement('nav');n.className=cl;n.setAttribute('aria-label',ad);const l=document.createElement('div');l.className='dz-l';n.append(l);l.addEventListener('wheel',e=>{if(l.scrollWidth>l.clientWidth&&!e.deltaX&&e.deltaY){l.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});return n};
  /* telefonda şeritler listenin içinde (alt menünün üstünde ya da listenin tepesinde) → sohbet açıkken görünmez */
  function dockIn(el,side,sh){const s=q('#sb');if(!NAR.matches){if(el.parentNode!==sh)sh.append(el);return true}const alt=side==='b'||side==='r'||side==='f',ref=alt?q('.sb-bn',s):q('.sb-l:not(.sb-l0)',s)||q('.sb-l',s);if(!s||!ref)return false;if(ref.previousSibling!==el)ref.before(el);return true}
  function fill(el,h){const l=el.firstChild;if(el._h===h)return;const x=l.scrollLeft,y=l.scrollTop;el._h=h;l.innerHTML=h;l.scrollLeft=x;l.scrollTop=y}
  function strip(){const c=ED?ED.c:cur(),sh=q('#app>.shell');if(ED&&sh&&!q('.dz-demo',sh))demo(sh);
    if(!c||!sh){F?.remove();KE?.remove();return}
    if(!c.kb)KE?.remove();else{KE||(KE=bar('kst','Kısayollar'));if(dockIn(KE,c.kb,sh)){const d=new Date(),z=c.kz?`<time class="kst-z"><b>${d.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'})}</b><small>${E(d.toLocaleDateString(document.documentElement.lang==='en'?'en-US':'tr-TR',{day:'numeric',month:'short',weekday:'short'}))}</small></time>`:'';
      fill(KE,z+[...c.ks].map(k=>`<button type="button" class="kst-b" ${KB[k][2]} aria-label="${KB[k][0]}"${c.kn?'':` data-tip="${KB[k][0]}"`}><i>${kic(k)}</i>${c.kn?`<b>${KB[k][0]}</b>`:''}</button>`).join('')||'<p class="fst-e">Kısayol seç</p>');
      clearTimeout(CT);if(c.kz)CT=setTimeout(strip,60200-Date.now()%60000)}}
    if(!c.fr)F?.remove();else{if(!F){F=bar('fst','Arkadaşlar');buyu(F)}if(dockIn(F,c.fr,sh)){const l=friends(c.fo).slice(0,60);let on='';try{on=People.openKey?.()||''}catch{}
      fill(F,l.length?l.map(x=>`<button type="button" class="fst-b${x.k.unread?' un':''}${x.s?' cv':''}${on&&on===x.k.key?' on':''}" data-p="dm" data-u="${E(x.u)}" title="${E(x.n)}" aria-label="${E(x.n)}${x.k.unread?', '+x.k.unread+' okunmamış':''}"><span class="fst-a">${avatar(x.n,x.u,x.u)}${x.s?`<i class="sb-on ${E(x.s)}"></i>`:''}${x.k.unread?`<em>${x.k.unread>99?'99+':x.k.unread}</em>`:''}</span><b>${E(x.n.split(/\s+/)[0])}</b></button>`).join(''):`<p class="fst-e">${c.fo?'Şu an çevrimiçi arkadaşın yok':'Arkadaşların burada görünür'}</p>`)}}
    if(NAR.matches){const h=[F,KE].reduce((a,x)=>a+(x?.isConnected&&x.nextElementSibling&&(x.nextElementSibling.matches('.sb-bn')||x.nextElementSibling.nextElementSibling?.matches('.sb-bn'))&&!x.nextElementSibling.matches('.sb-l')?x.offsetHeight:0),0);H.style.setProperty('--dzb',h+'px')}}
  const svg=p=>`<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const SV={h:'<path d="M4 11.2L12 4.5l8 6.7V19a1.2 1.2 0 0 1-1.2 1.2H5.2A1.2 1.2 0 0 1 4 19z"/><path d="M9.8 20v-5.6h4.4V20"/>',l:'<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.5 4.5v15"/>',g:'<path d="M20 14.2A8 8 0 1 1 9.8 4a6.4 6.4 0 0 0 10.2 10.2z"/>',p:'<circle cx="12" cy="12" r="3.6"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M18 6l-1.4 1.4M7.4 16.6L6 18"/>'},kic=k=>SV[k]?svg(SV[k]):I(KB[k][1]);
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-dzk]');if(!b)return;const k=b.dataset.dzk;if(k==='u')open();else if(k==='g')try{Look.set({mode:H.classList.contains('lk-light')?'dark':'light'})}catch{}else if(k==='n')try{Chat.saved()}catch{}else if(k==='l'){if(dock())openList();else try{People.sbToggle()}catch{}}});
  /* yaklaşınca büyüyen yüzler (macOS dok) */
  function buyu(n){let r=0;const ap=e=>{r=0;const H_=H.dataset.dzFr,dik=H_==='l'||H_==='r'||H_==='f'&&H.dataset.dzFv==='1';for(const b of n.firstChild.children){if(!e){b.style.removeProperty('--m');continue}const q0=b.getBoundingClientRect(),d=Math.abs(dik?e.clientY-(q0.top+q0.height/2):e.clientX-(q0.left+q0.width/2)),R=110;b.style.setProperty('--m',(1+.42*Math.max(0,Math.cos(Math.min(1,d/R)*Math.PI/2))).toFixed(3))}};
    n.addEventListener('pointermove',e=>{if(H.dataset.dzFd!=='buyu'||e.pointerType==='touch'||RM()||r)return;r=requestAnimationFrame(()=>ap(e))});n.addEventListener('pointerleave',()=>{cancelAnimationFrame(r);ap(null)})}

  /* ── küçük resim (hazır tasarımlar + ayarlardaki önizleme): aynı halka mantığı, tek SVG ── */
  const HU=['#F2708F','#5B9DF5','#F2A65A','#58C29B','#A483F0','#E5C454','#5CC8D8','#EE8267'];
  function mini(c,tel){const W=tel?60:160,HH=tel?112:100,g=tel?0:c.gap/3.4,L=H.classList.contains('lk-light'),T={b:tok('--bg2'),i:tok('--ink2')},o=[];let x0=g,y0=g,x1=W-g,y1=HH-g;
    const rd=tel||!g?0:Math.min(9,c.rd/3.6),kl=k=>c[k]?tint(c[k],c.tg,T):'',sur=(k,h)=>{const x=kl(k);if(c.sf==='yok')return'none';if(c.sf==='cizgi')return x||'none';return x||(h||c.sf==='dolu'?'var(--bg2)':c.sf==='cam'?'color-mix(in srgb,var(--bg2) 62%,transparent)':'color-mix(in srgb,var(--ink) 5%,transparent)')};
    const R=(x,y,w,h,r,f,e='')=>w>0&&h>0&&o.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(r,w/2,h/2).toFixed(1)}" style="fill:${f}" ${e}/>`),C=(x,y,r,f)=>o.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" style="fill:${f}"/>`);
    const ST=c.sf==='cizgi'?'stroke="currentColor" stroke-opacity=".28" stroke-width=".8"':g?'stroke="currentColor" stroke-opacity=".1" stroke-width=".6"':'',ink=p=>`color-mix(in srgb,var(--ink) ${p}%,transparent)`,acc=c.ac?'#'+c.ac:'var(--acc)';
    const take=(s,n)=>{let r;if(s==='l'){r=[x0,y0,n,y1-y0];x0+=n+g}else if(s==='r'){r=[x1-n,y0,n,y1-y0];x1-=n+g}else if(s==='t'){r=[x0,y0,x1-x0,n];y0+=n+g}else{r=[x0,y1-n,x1-x0,n];y1-=n+g}return r};
    const dots=([x,y,w,h],s,n,r,f,k)=>{const dik=s==='l'||s==='r',a=k==='fr'?c.fa:'c',st=r*2.5,tot=st*n-r*.5,len=dik?h:w,b=a==='s'||dik&&k==='fr'?r+3:a==='e'?len-tot+r-3:(len-tot)/2+r;for(let i=0;i<n;i++){const p=b+i*st;if(p+r>len)break;dik?C(x+w/2,y+p,r,f(i)):C(x+p,y+h/2,r,f(i))}};
    const face=i=>HU[i%8],kb=()=>ink(30);
    if(tel){const dF=c.fr?6+c.fs/9:0,dK=c.kb?9:0,bn=10;R(0,0,W,HH,0,'none');C(7,8,3.4,acc);R(14,5,W-20,6,3,ink(9));let a=15,b=HH-bn;const up=s=>s==='t'||s==='l';if(c.kb){const r=up(c.kb)?[0,a,W,dK]:[0,b-dK,W,dK];up(c.kb)?a+=dK:b-=dK;R(...r,0,kl('kc')||'none');dots(r,'t',Math.min(5,c.ks.length),2,kb,'kb')}if(c.fr){const r=up(c.fr)?[0,a,W,dF]:[0,b-dF,W,dF];up(c.fr)?a+=dF:b-=dF;R(...r,0,kl('fc')||ink(5));dots(r,'t',6,c.fs/15,face,'fr')}
      R(0,a,W,b-a,0,kl('lc')||'none');if(c.lk==='izgara')for(let i=0;i<9;i++){const X=11+i%3*19,Y=a+8+(i/3|0)*17;if(Y+8<b){C(X,Y,4.6,face(i));R(X-5,Y+6.6,10,1.6,.8,ink(22))}}else for(let i=0,Y=a+3;Y+9<b;i++,Y+=c.lk?13:11){if(c.lk)R(3,Y-1.5,W-6,11.5,3,ink(8));C(9,Y+4,3.6,face(i));R(16,Y+1.4,20,2,1,ink(55));if(c.lp)R(16,Y+5.2,[30,24,34,20][i%4],1.7,.8,ink(20))}
      if(c.nb==='ada')R(6,HH-bn-1,W-12,bn-1.5,5,ink(13));for(let i=0;i<3;i++)R(W*(i+.5)/3-3,HH-bn+1.6,6,4,2,i?ink(30):acc)}
    else{const li=x=>{if(c.kb&&x==='kb'){const r=take(c.kb,c.kk?8:9);if(c.kk){const n=Math.min(8,c.ks.length)*6+8;EDGE.indexOf(c.kb)<2?(r[1]+=(r[3]-n)/2,r[3]=n):(r[0]+=(r[2]-n)/2,r[2]=n)}R(...r,c.kk?5:rd,sur('kc'),ST);dots(r,c.kb,Math.min(8,c.ks.length),2,kb,'kb')}
        if(x==='fr'){const w=c.fs/5.2+(c.fn?5:3),r=take(c.fr,w);if(c.fb){const n=Math.min(EDGE.indexOf(c.fr)<2?r[3]:r[2],7*c.fs/8.6*1.05+8);EDGE.indexOf(c.fr)<2?(r[1]+=(r[3]-n)/2,r[3]=n):(r[0]+=(r[2]-n)/2,r[2]=n)}R(...r,c.fb?w/2:rd,sur('fc'),ST);dots(r,c.fr,7,c.fs/12,face,'fr')}
        if(x==='sb'){const v=c.sb==='l'||c.sb==='r',r=take(c.sb,v?c.nr?10:c.lw/9:11);R(...r,rd,sur('lc'),ST);if(!v||c.nr)dots(r,c.sb,7,v?3:3.4,face,'sb');else{let y=r[1]+4;if(c.lh!==0){C(r[0]+7,y+3,3,acc);y+=9}if(c.lq){R(r[0]+4,y,r[2]-8,5,2.5,ink(9));y+=8}
          if(c.lk==='izgara')for(let i=0;i<12;i++){const X=r[0]+(i%3+.5)*r[2]/3,Y=y+5+(i/3|0)*14;if(Y+8<r[1]+r[3]){C(X,Y,3.8,face(i));R(X-4,Y+5.4,8,1.4,.7,ink(22))}}
          else for(let i=0;y+9<r[1]+r[3];i++,y+=c.lk?12:10){if(c.lk)R(r[0]+3,y-1.6,r[2]-6,10.6,3,ink(8));C(r[0]+8.5,y+3.6,c.la/14,face(i));R(r[0]+15,y+1.2,r[2]*.32,1.9,.9,ink(55));if(c.lp)R(r[0]+15,y+4.8,r[2]*[.5,.4,.52,.34][i%4],1.6,.8,ink(20))}}}};
      li('kb');for(const[k]of rings(c))if(k!=='kb')li(k);
      const w=x1-x0,h=y1-y0;if(g&&c.ps)R(x0,y0,w,h,rd,c.sf==='yok'?'none':c.sf==='dolu'?'var(--bg2)':'color-mix(in srgb,var(--bg2) 50%,transparent)',ST);
      const hh=c.hh/6.4,hy=c.hd==='t'?y0+(c.hf?2.5:0):y1-hh-(c.hf?2.5:0),hx=x0+(c.hf?3:0),hw=w-(c.hf?6:0);R(hx,hy,hw,hh,c.hf?Math.min(hh/2,rd||4):0,c.hf?sur('hc',1):kl('hc')||'none');const fx=c.ha?hx+hw/2-10:hx+7;C(fx,hy+hh/2,Math.min(3.4,hh/2.6),face(0));R(fx+6,hy+hh/2-1.2,16,2.4,1.2,ink(55));for(let i=0;i<(c.hs==='-'?3:Math.min(5,c.hs.length));i++)C(hx+hw-7-i*7,hy+hh/2,2.3,i?ink(20):acc);
      const m=c.cw?Math.max(4,(w-c.cw/8.5)/2):5,ch=9,cy=c.cm==='b'?(c.hd==='b'?hy:y1)-ch-3:(c.hd==='t'?hy+hh:y0)+3;R(x0+m+(c.cf?0:9),cy,w-2*m-(c.cf?0:18),ch-1,c.cr>=0?c.cr/4:4.5,c.cf?sur('cc',1):kl('cc')||ink(8));C(x0+w-m-4,cy+ch/2-.5,3,acc);
      const by=c.cm==='b'?cy-4:(c.hd==='b'?hy:y1)-4,q0=c.mr<0?4:c.mr/3.4,B=[[1,.34],[0,.42],[1,.26],[0,.3]],mc=c.mc?'#'+c.mc:'color-mix(in srgb,var(--acc) 55%,var(--bg))',oc=c.oc?'#'+c.oc:ink(14),a=(k,f)=>c.mb==='cizgi'?`none;stroke:${f};stroke-width:.9`:c.mb==='yok'?`color-mix(in srgb,${f} 45%,transparent)`:c.mb==='cam'?`color-mix(in srgb,${f} 60%,transparent)`:f;let y=by;const s=7+(c.mg>0?c.mg/6:1);
      for(const[me,z]of B){y-=s;if(y<(c.hd==='t'?hy+hh:y0)+2)break;const bw=(w-2*m)*z+8;R(me&&!c.al?x1-m-bw:x0+m,y,bw,c.mb==='yok'?2.4:6.4,q0,a(me,me?mc:oc))}
      for(const[k,X,Y,V,n,r,f]of[['kb','kx','kj','kv',Math.min(6,c.ks.length),2,kb],['fr','fx','fy','fv',6,c.fs/12,face]])if(c[k]==='f'){const l=n*r*2.5+5,t=r*2+5,bw=c[V]?t:l,bh=c[V]?l:t,x=3+(W-6-bw)*c[X]/100,y=3+(HH-6-bh)*c[Y]/100;R(x,y,bw,bh,t/2,kl(k==='fr'?'fc':'kc')||'var(--bg2)','stroke="currentColor" stroke-opacity=".18" stroke-width=".6"');dots([x,y,bw,bh],c[V]?'l':'t',n,r,f,k==='fr'&&c[V]?'':'kb')}}
    return`<span class="dz-mn${tel?' tel':''}" style="background:${scene(c,L)||'var(--bg)'}" aria-hidden="true"><svg viewBox="0 0 ${W} ${HH}">${o.join('')}</svg></span>`}

  /* ── hazır tasarımlar ── */
  const PRE={pc:[['Klasik',null],
      ['Kuzey ışığı',{bg:'kuzey',gap:12,rd:26,sf:'cam',nr:0,lw:330,gl:1,cf:1,hf:1,hh:60,mb:'cam',mr:20,mg:8,ac:'4fc08d',mc:'19c59a',fr:'b',fb:1,fn:0,fd:'buyu',fs:48}],
      ['Gün batımı',{bg:'gunbatimi',gap:14,rd:30,sf:'cam',nr:1,la:44,fr:'r',fn:0,fs:44,fd:'halka',cw:760,cf:1,mr:22,mc:'ff7a59',ac:'ff7a59',gl:1,ps:0,hf:1}],
      ['Dok',{sb:'b',gap:10,rd:24,sf:'cam',bg:'okyanus',la:48,kb:'t',kk:1,ks:'yhgua',cw:820,cf:1,mr:20,mc:'1f6bff',ac:'5cc8d8',ps:0,hf:1}],
      ['Sunucu',{nr:0,lw:270,la:36,lt:0,lp:0,ls:0,lf:0,sf:'dolu',kb:'l',ks:'hsngua',kz:0,al:1,mb:'yok',mg:14,hh:52,lc:'5f6b85',kc:'2b2f3a',tg:34,fr:'r',fn:0,fs:36}],
      ['Şeker',{bg:'seftali',gap:14,rd:34,sf:'dolu',nr:0,lk:'kart',lw:320,lc:'f2a65a',fc:'f2708f',hc:'d98be8',cc:'f2708f',tg:20,fr:'t',fs:56,fd:'halka',hf:1,cf:1,mr:24,mc:'f2708f',ac:'f2708f',mg:10}],
      ['Odak',{sb:'n',cw:720,hf:1,ha:1,cf:1,mr:18,mg:10,mt:0,hs:'vc',bg:'duman',ps:0,sf:'cam',mf:16}],
      ['Kokpit',{gap:8,rd:14,sf:'dolu',nr:0,lw:300,lk:'izgara',la:52,kb:'t',ks:'yhsngpua',kn:1,fr:'r',fs:40,hh:56,mr:12,mg:6}],
      ['Çizgi',{gap:10,rd:0,sf:'cizgi',nr:0,lw:300,mb:'cizgi',mr:0,cr:0,cf:1,hf:1,mg:8,la:40}],
      ['Neon',{bg:'neon',gap:12,rd:18,sf:'cam',gl:2,nr:1,sb:'r',ac:'ff2fb3',mc:'ff2fb3',mb:'cizgi',mr:14,fr:'t',fb:1,fn:0,fs:40,hd:'b',cf:1,cw:860}],
      ['Orman',{bg:'orman',gap:16,rd:28,sf:'dolu',lc:'4fc08d',fc:'4fc08d',hc:'4fc08d',cc:'4fc08d',tg:16,nr:0,lw:310,sb:'r',fr:'l',fn:0,fd:'buyu',mc:'4fc08d',ac:'4fc08d',hf:1,cf:1,mr:18}],
      ['Kompakt',{nr:0,lw:260,la:32,lp:0,lf:0,ls:0,hh:48,mf:14,mg:4,mr:10,cw:0,fr:'b',fs:32,fn:0}]],
    tel:[['Klasik',null],
      ['Arkadaşlar altta',{fr:'b',fd:'halka'}],['Hikâye',{fr:'t',fs:60,fd:'halka',nb:'ada',mr:20}],
      ['Gün batımı',{bg:'gunbatimi',fr:'t',fs:56,fd:'halka',nb:'ada',cf:1,hf:1,mr:22,mc:'ff7a59',ac:'ff7a59',sf:'cam'}],
      ['Kuzey ışığı',{bg:'kuzey',nb:'ada',cf:1,hf:1,mr:20,mb:'cam',mc:'19c59a',ac:'4fc08d',lk:'kart',sf:'cam'}],
      ['Tek el',{fr:'b',hd:'b',cf:1,nb:'simge',mr:18}],
      ['Izgara',{lk:'izgara',la:64,lf:0,nb:'ada',mr:18}],
      ['Şeker',{bg:'seftali',lk:'kart',nb:'ada',fr:'t',fs:60,fd:'halka',hf:1,cf:1,mr:24,mc:'f2708f',ac:'f2708f',hc:'d98be8',cc:'f2708f'}],
      ['Kokpit',{kb:'t',ks:'yngpu',kn:1,fr:'b',fs:44,nb:'simge',la:40,mr:12}],
      ['Çizgi',{sf:'cizgi',mb:'cizgi',mr:0,cr:0,lk:'kart',rd:0,cf:1,hf:1,nb:'simge'}]]};

  /* ── örnek sohbet: gerçek sohbetin sınıfları, uydurma mesajlar (kimsenin yazdığı ekranda kalmaz, okunmamış mesaj okunmuş sayılmaz) ── */
  function demo(sh){const n=document.createElement('section');n.className='pane dz-demo';const v=(()=>{const f=friends(0)[0];return f?[f.n,f.u]:['Ayşe',undefined]})(),hb=(t,c,k,x='')=>`<button type="button" class="ch-hb ${x}" data-tbh="${t}">${I(k)}</button>`,cb=(t,k,h)=>`<button type="button" class="ch-eb" data-tb="${t}">${h||I(k)}</button>`;
    const M=[[0,'Akşam film gecesi yapalım mı?','20:41',1,1],[1,'Olur! Ne izliyoruz?','20:42',1,0],[1,'Bu sefer ben seçiyorum 😄','20:42',0,1],[0,'','20:43',1,0,'img'],[0,'Geçen haftaki manzara hâlâ aklımda','20:43',0,1,'re'],[1,'Muhteşem olmuş, onu arka plan yapacağım','20:45',1,1],[0,'9 gibi odayı açarım, ekranı paylaşırım','20:46',1,1],[1,'Mısırlar benden 🍿','20:47',1,1]];
    n.innerHTML=`<div class="ch-host"><header class="ch-hd"><button type="button" class="ch-hb sbt">${svg(SV.l)}</button>${NAR.matches?`<button type="button" class="back ch-bk">${I('back')}</button>`:''}<div class="ch-ha">${avatar(v[0],v[1],v[1])}</div><div class="ch-ht ch-hn"><b>${E(v[0])}</b><small class="on">çevrimiçi</small></div>${hb('bg','','pal','ch-cbg')}${hb('media','','img','ch-mdb')}${hb('search','','search','tb-h')}<button type="button" class="ch-hb ch-mo">${I('more')}</button>${hb('voice','','mic','ch-cl')}${hb('call','','video','pri ch-cl')}</header>
      <div class="ch-lw"><div class="ch-list"><div class="ch-day"><span>Bugün</span></div>${M.map(([me,t,z,f,l,x])=>`<div class="ch-m ${me?'me':'ot'}${f?' first':''}${l?' last':''}"><div class="ch-bw"><div class="ch-b">${x==='img'?'<span class="dz-im"></span>':`<span class="ch-t">${t}</span>`}<span class="ch-meta">${z}${me?`<span class="ch-st rd">${I('two')}</span>`:''}</span></div>${x==='re'?'<div class="ch-re"><button type="button" class="on">❤️<i>2</i></button><button type="button">😮</button></div>':''}</div></div>`).join('')}</div></div>
      <form class="ch-f"><button type="button" class="ch-eb ch-plus">${I('plus')}</button>${cb('emoji','smile')}${cb('gif','','<b class="dz-gif">GIF</b>')}${cb('game','game').replace('ch-eb','ch-eb tb-h')}${cb('poll','poll').replace('ch-eb','ch-eb tb-h')}${cb('plan','cal').replace('ch-eb','ch-eb tb-h')}${cb('cam','cam')}${cb('att','clip')}<textarea rows="1" placeholder="Mesaj" tabindex="-1"></textarea><button type="button" class="ch-vmb">${I('mic')}</button></form></div>`;
    sh.append(n);const l=q('.ch-list',n);requestAnimationFrame(()=>l.scrollTop=9e9)}

  /* ── düzenleyici ── */
  const PARTS={sb:['Liste','Sohbet listesi','chat'],fr:['Arkadaşlar','Arkadaş şeridi','user'],kb:['Kısayollar','Kısayol çubuğu','bolt'],hd:['Başlık','Sohbet başlığı','info'],ch:['Mesajlar','Mesajlar','lay'],cm:['Yazma','Yazma çubuğu','pen']},NAV=[['hz','Hazır','grid'],['gn','Genel','brush'],...Object.entries(PARTS).map(([k,v])=>[k,v[0],v[2]])];
  const SEL={sb:'#sb',fr:'.fst',kb:'.kst',hd:'.dz-demo .ch-hd',ch:'.dz-demo .ch-lw',cm:'.dz-demo .ch-f'};
  const row=(n,h,x='')=>`<div class="dz-o ${x}"><b>${n}</b>${h}</div>`,seg=(k,l,n)=>row(n,`<div class="seg" role="group" aria-label="${n}">${l.map(([v,t])=>`<button type="button" data-dz="set" data-k="${k}" data-v="${v}" aria-pressed="${String(ED.c[k])===String(v)}">${t}</button>`).join('')}</div>`,'st');
  const sw=(k,n,sub)=>`<label class="dz-o dz-sw"><b>${n}${sub?`<small>${sub}</small>`:''}</b><button type="button" class="sw" role="switch" data-dz="tg" data-k="${k}" aria-checked="${!!ED.c[k]}" aria-label="${n}"></button></label>`;
  /* kaydırıcı: “tema neyse o” değeri olanlarda ↺ ile dönülür; o hâlde tutamaç ZD'deki gerçek ölçüde durur */
  const ZD={mr:18,mg:10,mf:15,cr:22,cw:1100};
  const rng=(k,n,u='px')=>{const r=S[k][1],v=ED.c[k],d=v===r.x,bos=k==='cw'?'Tam':'Tema';return`<label class="dz-o dz-rg"><b>${n}</b><output>${d&&r.x!==undefined?bos:v+u}</output>${r.x!==undefined?`<button type="button" class="dz-rs" data-dz="rs" data-k="${k}" aria-label="${n}: varsayılana dön"${d?' hidden':''}>${I('undo')}</button>`:''}<input type="range" data-k="${k}" data-u="${u}" data-bos="${bos}" min="${r.a}" max="${r.b}" step="${r.s}" value="${d&&ZD[k]!==undefined?ZD[k]:v}" aria-label="${n}"></label>`};
  const clr=(k,n)=>{const v=ED.c[k];return row(n,`<div class="dz-cl" role="group" aria-label="${n}"><button type="button" class="t" data-dz="set" data-k="${k}" data-v="" aria-pressed="${!v}" aria-label="Tema rengi" title="Tema rengi"></button>${SW.map(h=>`<button type="button" style="--c:#${h}" data-dz="set" data-k="${k}" data-v="${h}" aria-pressed="${v===h}" aria-label="Renk ${h}"></button>`).join('')}<label class="o${v&&!SW.includes(v)?' on':''}" title="Kendi rengin"><input type="color" data-k="${k}" value="#${v||'7aa2ff'}" aria-label="${n}: kendi rengin"></label></div>`,'st')};
  const mul=(k,n,M)=>{const v=ED.c[k],d=v==='-';return row(n,`<div class="dz-ml" role="group" aria-label="${n}">${Object.entries(M).map(([x,a])=>`<button type="button" data-dz="ml" data-k="${k}" data-v="${x}" aria-pressed="${d?false:v.includes(x)}">${k==='ks'?kic(x):a[1]?I(a[1]):'<i class="dz-gif">GIF</i>'}<span>${k==='ks'?a[0]:a[2]}</span></button>`).join('')}</div>${k==='ks'?'':d?'<small class="dz-nt">Şu an Ayarlar › Araç çubukları neyse o. Dokunup kendin seç.</small>':`<button type="button" class="lnk" data-dz="set" data-k="${k}" data-v="-">Varsayılana dön</button>`}`,'st')};
  const YER=t=>t?[['t','Üst'],['b','Alt'],['','Yok']]:[['l','Sol'],['r','Sağ'],['t','Üst'],['b','Alt'],['f','Serbest'],['','Yok']],grp=(n,h)=>`<section><h4>${n}</h4>${h}</section>`;
  function insp(){const c=ED.c,t=ED.tel,k=ED.on,yan=c.sb==='l'||c.sb==='r';
    if(k==='hz')return`<div class="dz-ts">${thumbs()}</div>`;
    if(k==='gn')return grp('Zemin',row('',`<div class="dz-bg-s" role="group" aria-label="Zemin">${S.bg[1].map(b=>`<button type="button" data-dz="set" data-k="bg" data-v="${b}" aria-pressed="${c.bg===b}" style="background:${b?scene({...c,bg:b},H.classList.contains('lk-light')):'var(--bg)'}"><span>${b===''?'Tema':b==='renk'?'Kendin':SCN[b][0]}</span></button>`).join('')}</div>`,'st')+(c.bg==='renk'?clr('b1','İlk renk')+clr('b2','İkinci renk'):''))
      +grp('Parçalar',seg('sf',[['','Tema'],['cam','Cam'],['dolu','Dolu'],['cizgi','Çizgi'],['yok','Saydam']],'Yüzey')+(t?'':rng('gap','Aralık'))+rng('rd','Köşe yuvarlaklığı')+(t?'':seg('gl',[[0,'Yok'],[1,'Yumuşak'],[2,'Işıma']],'Gölge')))
      +grp('Renk',clr('ac','Vurgu rengi')+rng('tg','Parça renklerinin gücü','%'))+(t?grp('Alt menü',seg('nb',[['','Düz'],['ada','Yüzen'],['simge','Sadece simge']],'Biçimi')):'');
    if(k==='sb')return(t?'':grp('Yer',seg('sb',[['l','Sol'],['r','Sağ'],['t','Üst'],['b','Alt'],['n','Gizli']],'Yeri')+(c.sb==='n'?'<p class="dz-nt">Başlıktaki ☰ düğmesi ya da Ctrl+B listeyi açar.</p>':'')+(yan?seg('nr',[[0,'Açık liste'],[1,'Dar şerit']],'Genişliği')+(c.nr?'':rng('lw','Genişlik')):'')+(yan&&c.fr&&EDGE.includes(c.fr)?seg('oi',[[0,'Dışta'],[1,'İçte']],'Arkadaş şeridine göre'):'')))
      +grp('Görünüm',seg('lk',[['','Satır'],['kart','Kart'],['izgara','Izgara']],'Sohbetler')+rng('la','Fotoğraf boyu')+clr('lc','Rengi'))+grp('Göster',sw('lp','Son mesaj')+sw('lt','Saat')+sw('lq','Arama kutusu')+(t?'':sw('ls','Sekmeler'))+sw('lf','Tümü, Okunmamış, Favoriler'));
    if(k==='fr')return grp('Yer',seg('fr',YER(t),'Yeri')+(c.fr==='f'?seg('fv',[[0,'Yatay'],[1,'Dikey']],'Yönü'):''))+(c.fr?grp('Görünüm',rng('fs','Yüz boyu')+(t||c.fr==='f'?'':seg('fb',[[0,'Boydan boya'],[1,'Ada']],'Biçimi')+(c.fb?'':seg('fa',[['s','Başta'],['c','Ortada'],['e','Sonda']],'Hizası')))+seg('fd',[['','Sade'],['halka','Halkalı'],...(t?[]:[['buyu','Büyüyen']])],'Yüzler')+clr('fc','Rengi'))+grp('Göster',sw('fn','Adlar')+sw('fo','Sadece çevrimiçi olanlar')):'');
    if(k==='kb')return grp('Yer',seg('kb',YER(t),'Yeri')+(c.kb==='f'?seg('kv',[[0,'Yatay'],[1,'Dikey']],'Yönü'):''))+(c.kb?grp('Düğmeler',mul('ks','Hangileri',KB)+sw('kz','Saat ve tarih')+sw('kn','Adları yaz'))+grp('Görünüm',rng('ky','Düğme boyu')+(t||c.kb==='f'?'':seg('kk',[[0,'Boydan boya'],[1,'Ada']],'Biçimi'))+clr('kc','Rengi')):'');
    if(k==='hd')return grp('Yer',seg('hd',[['t','Üst'],['b','Alt']],'Yeri')+seg('hf',[[0,'Düz'],[1,'Yüzen']],'Biçimi')+rng('hh','Yükseklik')+seg('ha',[[0,'Solda'],[1,'Ortada']],'Ad'))+grp('Düğmeler',mul('hs','Hangileri',HB))+grp('Renk',clr('hc','Rengi'));
    if(k==='ch')return grp('Balonlar',seg('mb',[['','Dolu'],['cam','Cam'],['cizgi','Çizgi'],['yok','Balonsuz']],'Biçimi')+rng('mr','Köşe yuvarlaklığı')+clr('mc','Senin rengin')+clr('oc','Karşı tarafın rengi'))+grp('Düzen',seg('al',[[0,'İki yanda'],[1,'Hepsi solda']],'Mesajlar')+(t?'':rng('cw','Sohbet genişliği'))+rng('mg','Mesaj aralığı')+rng('mf','Yazı boyutu'))+grp('Göster',sw('mt','Saat',t?'':'Kapalıyken üstüne gelince görünür')+(t?'':sw('ps','Sohbetin zemini',c.gap?'':'Parça aralığı açıkken')));
    return grp('Yer',seg('cm',[['t','Üst'],['b','Alt']],'Yeri')+seg('cf',[[0,'Düz'],[1,'Yüzen']],'Biçimi')+rng('cr','Köşe yuvarlaklığı'))+grp('Düğmeler',mul('cs','Hangileri',CB))+grp('Renk',clr('cc','Rengi'))}
  const my=()=>(get().l||[]).filter(x=>x&&typeof x.n==='string'&&x.t===(ED.tel?'tel':'pc'));
  function thumbs(){const ps=PRE[ED.tel?'tel':'pc'],T=(n,c,a,x='')=>{const cc=fix(c||base()),on=same(cc,ED.c);return`<div class="dz-th${on?' on':''}"><button type="button" ${a} aria-pressed="${on}" aria-label="${E(n)}">${mini(cc,ED.tel)}<span>${E(n)}</span></button>${x}</div>`};
    return my().map((x,i)=>T(x.n,x.c,`data-dz="my" data-i="${i}"`,`<button type="button" class="dz-rm" data-dz="rm" data-i="${i}" aria-label="${E(x.n)} tasarımını sil">${I('x')}</button>`)).join('')+ps.map((p,i)=>T(p[0],p[1],`data-dz="pre" data-i="${i}"`)).join('')}

  /* sahne: #app küçülür; tutamaçlar gerçek parçaların yerinden ölçülür */
  function fit(){if(!ED)return;const a=q('#app'),P=q('.dz-pn',ED.el),h=q('.dz-hd',ED.el).offsetHeight,W=innerWidth,V=innerHeight,p=ED.tel?10:28,w=ED.tel?W:W-P.offsetWidth,b=ED.tel?V-P.offsetHeight-h:V-h,s=Math.min((w-2*p)/W,(b-2*p)/V);ED.s=s;ED.x=(w-W*s)/2;ED.y=h+(b-V*s)/2;const z=+a.style.zoom||1;ED.z=z;a.style.transform=`translate(${ED.x/z}px,${ED.y/z}px) scale(${s})`;q('.dz-fm',ED.el).style.cssText=`left:${ED.x}px;top:${ED.y}px;width:${W*s}px;height:${V*s}px`;tick()}
  const GR={sb:c=>c.sb==='l'&&!c.nr?'r':c.sb==='r'&&!c.nr?'l':'',ch:()=>'r',hd:c=>c.hd==='t'?'b':'t',fr:c=>({l:'r',r:'l',t:'b',b:'t',f:'b'})[c.fr]||'',kb:c=>({l:'r',r:'l',t:'b',b:'t',f:'b'})[c.kb]||''};
  function hands(){if(!ED)return;const el=ED.el,B=q('.dz-hs',el),scr=k=>!ED.tel||(k==='sb'||k==='fr'||k==='kb'?'l':'c')===ED.sc;for(const k of Object.keys(PARTS)){let n=ED.k[k];const e=q(SEL[k]),r=e&&scr(k)?e.getBoundingClientRect():null;if(!r||r.width<3||r.height<3){if(n){n.hidden=true;n.classList.remove('on')}continue}
      if(!n){n=ED.k[k]=document.createElement('div');n.className='dz-k';n.dataset.b=k;n.tabIndex=0;n.setAttribute('role','button');n.setAttribute('aria-label',PARTS[k][1]);n.innerHTML=`<span>${PARTS[k][0]}</span><i class="dz-g"></i>`;B.append(n)}
      n.hidden=false;const on=ED.on===k;n.classList.toggle('on',on);n.setAttribute('aria-pressed',on);n.lastChild.dataset.g=ED.tel&&k!=='hd'&&k!=='fr'&&k!=='kb'?'':GR[k]?.(ED.c)||'';if(ED.dr===k)continue;let w=[r.left,r.top,r.width,r.height];if(k==='ch'&&ED.c.cw&&!ED.tel){const cw=Math.min(r.width,(ED.c.cw+28)*ED.s);w=[r.left+(r.width-cw)/2,r.top,cw,r.height]}n.style.cssText=`left:${w[0]}px;top:${w[1]}px;width:${w[2]}px;height:${w[3]}px`}}
  let TK=0,TE=0;function tick(ms=700){TE=Math.max(TE,performance.now()+ms);if(TK)return;const f=()=>{if(!ED){TK=0;return}hands();TK=performance.now()<TE?requestAnimationFrame(f):0};TK=requestAnimationFrame(f)}
  /* FLIP: gerçek parçalar eski yerinden yenisine kayar */
  function snap(fn){const L=['#sb','.fst','.kst','.dz-demo'],R=new Map(L.map(s=>[s,q('#app '+s)?.getBoundingClientRect()]));fn();if(RM()||!ED)return;for(const s of L){const n=q('#app '+s),a=R.get(s);if(!n)continue;const r=n.getBoundingClientRect();if(!r.width)continue;if(!a?.width){n.animate([{opacity:0},{opacity:1}],{duration:240});continue}const dx=(a.left-r.left)/ED.s,dy=(a.top-r.top)/ED.s;if(Math.abs(dx)+Math.abs(dy)<3)continue;n.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.9,.25,1)'})}}
  function live(o){const n=fix({...ED.c,...o});if(same(n,ED.c))return false;snap(()=>{ED.c=n;apply()});q('.dz-demo .ch-list')&&(q('.dz-demo .ch-list').scrollTop=9e9);tick();return true}
  const push=()=>{const x=enc(ED.c);if(ED.h[ED.h.length-1]!==x)ED.h.push(x);if(ED.h.length>100)ED.h.shift();ED.r=[]};
  function set(o){push();if(!live(o)){ED.h.pop();btns();return false}panel();return true}
  function btns(){q('[data-dz=undo]',ED.el).disabled=!ED.h.length;q('[data-dz=redo]',ED.el).disabled=!ED.r.length}
  function panel(top){const el=ED.el,i=q('.dz-i',el),y=top?0:i.scrollTop;i.innerHTML=insp();i.scrollTop=y;for(const b of qa('.dz-nv button',el))b.setAttribute('aria-pressed',String(b.dataset.v===ED.on));if(ED.tel)for(const b of qa('.dz-sc button',el))b.setAttribute('aria-pressed',String(b.dataset.v===ED.sc));H.dataset.dzed=ED.tel?ED.sc:'c';btns();tick(120);
    if(top){const b=q('.dz-nv [aria-pressed=true]',el);b?.scrollIntoView({block:'nearest',inline:'center'})}}
  function sel(k){ED.on=k;if(ED.tel&&PARTS[k])ED.sc=k==='sb'||k==='fr'||k==='kb'?'l':'c';panel(1);tick(300)}
  function undo(d){const a=d?ED.r:ED.h,b=d?ED.h:ED.r,h=a.pop();if(!h)return;b.push(enc(ED.c));snap(()=>{ED.c=dec(h);apply()});panel();tick()}
  /* 🎲 zevkli rastgele: zemin + uyumlu renk + dengeli ölçüler */
  function dice(){const r=a=>a[Math.random()*a.length|0],b=r(Object.keys(SCN)),cs=SCN[b].slice(1),ac=r(cs),t=ED.tel,g=r([8,10,12,14,16]),sf=r(['cam','cam','dolu','cizgi']),mb=r(['','','cam','cizgi']);
    const o=t?{bg:b,sf,fr:r(['t','b','']),fs:r([44,52,60]),fd:r(['','halka']),lk:r(['','kart','izgara']),nb:r(['','ada','simge']),hf:r([0,1]),cf:1,mr:r([4,12,18,24]),mb,mc:ac,ac,hd:r(['t','t','t','b'])}
      :{bg:b,gap:g,rd:r([10,18,24,30,36]),sf,gl:r([0,1,1,2]),sb:r(['l','l','r','b']),nr:r([0,0,1]),lw:r([290,320,350]),lk:r(['','','kart','izgara']),fr:r(['','r','t','b','l']),fb:r([0,1]),fn:r([0,1]),fd:r(['','buyu','halka']),kb:r(['','','t']),kk:1,hf:r([0,1]),cf:1,cw:r([0,760,860]),mr:r([4,12,18,24]),mb,mc:ac,ac,ps:r([0,1]),mg:r([-1,8,12])};if(o.fr&&o.fr===o.kb)o.kb='';push();snap(()=>{ED.c=fix(o);apply()});panel();tick()}
  /* sürükleme: gerçek parça anında yeni yerine geçer; kısayollar ve arkadaşlar ortaya bırakılırsa serbest kalır, ekranın dışına bırakılırsa kalkar */
  function where(k,x,y){const F0=q('.dz-fm',ED.el).getBoundingClientRect(),pa=q('.dz-demo')?.getBoundingClientRect(),R=(k==='hd'||k==='cm')&&pa?.width?pa:F0,u=(x-R.left)/R.width,v=(y-R.top)/R.height;if(k==='hd'||k==='cm')return{[k]:v<.5?'t':'b'};if(ED.tel)return k==='sb'?null:{[k]:v<.5?'t':'b'};
    if(k!=='sb'&&(u<-.035||u>1.035||v<-.045||v>1.045))return{[k]:''};const d={l:u,r:1-u,t:v*.62,b:(1-v)*.62},z=Object.keys(d).reduce((a,b)=>d[b]<d[a]?b:a);if(k!=='sb'&&d[z]>.085){const[X,Y]=k==='fr'?['fx','fy']:['kx','kj'],n=q(SEL[k])?.getBoundingClientRect(),w=n&&ED.c[k]==='f'?n.width:0,h=n&&ED.c[k]==='f'?n.height:0;return{[k]:'f',[X]:Math.round(clamp((x-R.left-w/2)/Math.max(1,R.width-w),0,1)*100),[Y]:Math.round(clamp((y-R.top-h/2)/Math.max(1,R.height-h),0,1)*100)}}return{[k]:z}}
  function wire(el){let g=null;const B=q('.dz-hs',el);
    B.addEventListener('pointerdown',e=>{const n=e.target.closest('.dz-k');if(!n||e.button)return;e.preventDefault();n.focus({preventScroll:true});g={k:n.dataset.b,n,x:e.clientX,y:e.clientY,id:e.pointerId,mv:0,gr:e.target.closest('.dz-g')?.dataset.g||'',c:ED.c,r:n.getBoundingClientRect()};try{n.setPointerCapture(e.pointerId)}catch{}});
    const mv=e=>{if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.mv){if(Math.hypot(dx,dy)<5)return;if(!g.gr&&(g.k==='ch'||ED.tel&&g.k==='sb'))return;g.mv=1;push();ED.on=g.k;if(!g.gr){ED.dr=g.k;g.n.classList.add('drag')}el.classList.add('surer')}
      const c=g.c,s=ED.s*(ED.z||1),st=(k,v)=>{const r=S[k][1];return clamp(Math.round(v/r.s)*r.s,r.a,r.b)};
      if(g.gr){const d=(g.gr==='r'?dx:g.gr==='l'?-dx:g.gr==='b'?dy:-dy)/s;live(g.k==='sb'?{lw:st('lw',c.lw+d)}:g.k==='ch'?(()=>{const v=st('cw',(c.cw||g.r.width/s)+2*d);return{cw:v>=1100||v*s>=q(SEL.ch).getBoundingClientRect().width-4?0:v}})():g.k==='hd'?{hh:st('hh',c.hh+d)}:g.k==='fr'?{fs:st('fs',c.fs+d)}:{ky:st('ky',c.ky+d)});return}
      g.n.style.cssText=`left:${e.clientX-66}px;top:${e.clientY-22}px;width:132px;height:44px`;/* sürüklerken imleçte küçük etiket; parçanın kendisi önizlemede yerine geçer */const o=where(g.k,e.clientX,e.clientY);if(o){const cik=o[g.k]===''&&g.k!=='sb';g.n.classList.toggle('cik',cik);live(o)}};
    const up=(e,c)=>{if(!g||e&&e.pointerId!==g.id)return;const G=g;g=null;ED.dr='';el.classList.remove('surer');G.n.classList.remove('drag','cik');if(!G.mv){if(!c)sel(G.k);return}if(c){ED.c=G.c;apply();ED.h.pop()}else if(same(G.c,ED.c))ED.h.pop();sel(G.k)};
    B.addEventListener('pointermove',mv);B.addEventListener('pointerup',e=>up(e));B.addEventListener('pointercancel',e=>up(e,1));
    B.addEventListener('keydown',e=>{const n=e.target.closest?.('.dz-k');if(!n)return;const k=n.dataset.b,z={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'t',ArrowDown:'b'}[e.key];if(e.key==='Enter'||e.key===' '){e.preventDefault();sel(k)}else if(z){e.preventDefault();const c=ED.c;ED.on=k;if((k==='fr'||k==='kb')&&c[k]==='f'){const[X,Y]=k==='fr'?['fx','fy']:['kx','kj'];set(z==='l'||z==='r'?{[X]:clamp(c[X]+(z==='l'?-4:4),0,100)}:{[Y]:clamp(c[Y]+(z==='t'?-4:4),0,100)})}else if(k!=='ch'&&(z==='t'||z==='b'||k!=='hd'&&k!=='cm')&&!(ED.tel&&(k==='sb'||z==='l'||z==='r')))set({[k]:z})}else if((e.key==='Delete'||e.key==='Backspace')&&(k==='fr'||k==='kb')){e.preventDefault();set({[k]:''})}});
    /* kaydırıcı ve renk: sürüklerken panel yeniden çizilmez */
    let ing='';el.addEventListener('input',e=>{const t=e.target,k=t.dataset?.k;if(!k)return;if(ing!==k){push();ing=k}if(t.type==='range'){const v=+t.value;live({[k]:v});const o=t.closest('.dz-o'),O=q('output',o);O.textContent=v+t.dataset.u;const r=q('.dz-rs',o);if(r)r.hidden=false}else if(t.type==='color')live({[k]:t.value.slice(1).toLowerCase()});btns()});
    el.addEventListener('change',e=>{if(!e.target.dataset?.k)return;ing='';if(e.target.type==='color')panel();else if(S[e.target.dataset.k][1].x===undefined)return;else panel()});
    el.addEventListener('submit',e=>{e.preventDefault();const n=q('.dz-kf input',el).value.trim().slice(0,24);if(!n)return;const s=get();s.l=[...(s.l||[]),{n,c:lean(ED.c),t:ED.tel?'tel':'pc'}].slice(-24);put(s);keep(0);ED.on='hz';panel(1);say(`“${n}” saklandı`)});
    document.addEventListener('keydown',ED.kd=e=>{if(q('.ch-pop,.sh-bg'))return;const ty=e.target.matches?.('input:not([type=range],[type=color]),textarea');if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(q('.dz-kf',el)){keep(0);return}if(!same(ED.c,ED.c0)&&!ED.sor){ED.sor=1;setTimeout(()=>{if(ED)ED.sor=0},4000);say('Değişikliklerin kaybolur. Çıkmak için bir daha Esc');return}close()}else if((e.ctrlKey||e.metaKey)&&!ty){const z=e.key.toLowerCase();if(z==='z'||z==='y'){e.preventDefault();undo(z==='y'||e.shiftKey)}else if(z==='s'){e.preventDefault();save()}}},true);
    el.addEventListener('click',e=>{const b=e.target.closest('[data-dz]');if(!b)return;const a=b.dataset.dz,i=+b.dataset.i,k=b.dataset.k,v=b.dataset.v;
      if(a==='x')close();else if(a==='undo')undo();else if(a==='redo')undo(1);else if(a==='dice')dice();
      else if(a==='nv')sel(v);
      else if(a==='set'){const r=S[k][1],x=Array.isArray(r)?r.find(x=>String(x)===v):typeof D[k]==='number'?+v:v;const o={[k]:x};if(k==='fr'&&x==='f'&&ED.c.fr!=='f'){o.fx=50;o.fy=100}if(k==='kb'&&x==='f'&&ED.c.kb!=='f'){o.kx=50;o.kj=14}set(o)}
      else if(a==='tg')set({[k]:ED.c[k]?0:1});else if(a==='rs')set({[k]:S[k][1].x});
      else if(a==='ml'){const c=ED.c[k],M=S[k][1].k;let s=c==='-'?(k==='hs'?ED.tel?'vc':'bmvc':ED.tel?'ef':'egfa'):c;s=s.includes(v)?s.replace(v,''):s+v;set({[k]:k==='ks'?s:[...M].filter(x=>s.includes(x)).join('')})}
      else if(a==='sc'){ED.sc=v;panel();tick(300)}
      else if(a==='pre'||a==='my'){const c=a==='pre'?PRE[ED.tel?'tel':'pc'][i][1]:my()[i]?.c;push();snap(()=>{ED.c=fix(c||base());apply()});panel();tick()}
      else if(a==='rm'){const x=my()[i],s=get();if(!x)return;const L=s.l;s.l=L.filter(y=>y!==L.find(z=>z.n===x.n&&z.t===x.t&&enc(z.c)===enc(x.c)));put(s);panel();say(`“${x.n}” silindi`,'Geri al',()=>{const t=get();t.l=[...(t.l||[]),x];put(t);if(ED)panel()})}
      else if(a==='keep')keep(1);else if(a==='share')share();else if(a==='ok')save()})}
  function keep(on){const f=q('.dz-ft',ED.el);f.innerHTML=on?`<form class="dz-kf"><input class="in" maxlength="24" placeholder="Tasarımın adı" aria-label="Tasarımın adı"><button class="btn pri">Sakla</button></form>`:FT;if(on)q('input',f).focus()}
  const FT=`<button type="button" class="btn sec" data-dz="keep">Sakla</button><button type="button" class="btn sec" data-dz="share">Paylaş</button>`;
  const link=c=>location.origin+location.pathname.replace(/index\.html$/,'')+'#arayuz='+(ED?.tel?'t':'p')+enc(c);
  async function share(){const u=link(ED.c);try{if(navigator.share&&ED.tel){await navigator.share({title:'Toplantı arayüzüm',url:u});return}await navigator.clipboard.writeText(u);say('Bağlantı kopyalandı — açan kişi aynı tasarımı görür')}catch(e){if(e?.name!=='AbortError')say('Kopyalanamadı')}}
  function save(){const s=get(),k=ED.tel?'tel':'pc',old=s[k]||null;s[k]=same(ED.c,base())?null:lean(ED.c);put(s);close();say(s[k]?'Arayüzün hazır':'Klasik düzene dönüldü','Geri al',()=>{const t=get();t[k]=old;put(t);apply()})}
  function close(){if(!ED)return;const x=ED,a=q('#app');ED=null;document.removeEventListener('keydown',x.kd,true);removeEventListener('resize',fit);q('.dz-demo')?.remove();delete H.dataset.dzed;a.inert=false;const t=a.style.transform;a.style.transform='';apply();if(!RM()&&t){a.animate([{transform:t},{transform:'none'}],{duration:380,easing:'cubic-bezier(.2,.9,.25,1)'});x.el.style.pointerEvents='none';x.el.animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'}).finished.finally(()=>x.el.remove())}else x.el.remove();try{x.f?.focus?.({preventScroll:true})}catch{}}
  function open(code){if(ED||!q('#app>.shell'))return;const tel=NAR.matches;let c=null;if(code){const t=code[0]==='t';c=dec(code.slice(1));if(!c)say('Bu tasarım bağlantısı geçersiz');else if(t!==tel){say(t?'Bu tasarım telefon için — telefonunda aç':'Bu tasarım bilgisayar için — bilgisayarında aç');return}}
    const el=document.createElement('div');el.className='dz-bg'+(tel?' tel':'');el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Arayüzünü yap');const c0=cur()||base();
    ED={el,c:c||c0,c0,h:[],r:[],on:'hz',tel,sc:'l',k:{},dr:'',f:document.activeElement};if(c)ED.h.push(enc(c0));const ib=(a,n,i,t)=>`<button type="button" class="hm-ib" data-dz="${a}" aria-label="${n}" data-tip="${t||n}">${i}</button>`;
    el.innerHTML=`<i class="dz-fm"></i><div class="dz-hs"></div><header class="dz-hd">${ib('x','Kapat',I('x'),'Kapat (Esc)')}<h2>${tel?'Arayüz':'Arayüzünü yap'}</h2>${ib('dice','Şaşırt beni','<span class="dz-dc">🎲</span>')}${ib('undo','Geri al',I('undo'),'Geri al (Ctrl+Z)')}${ib('redo','Yinele',`<span class="dz-fl">${I('undo')}</span>`,'Yinele (Ctrl+Y)')}<button type="button" class="btn pri" data-dz="ok">Kullan</button></header>
      <aside class="dz-pn">${tel?`<div class="seg dz-sc" role="group" aria-label="Ekran"><button type="button" data-dz="sc" data-v="l">Liste</button><button type="button" data-dz="sc" data-v="c">Sohbet</button></div>`:''}<nav class="dz-nv" aria-label="Parçalar">${NAV.map(([k,n,i])=>`<button type="button" data-dz="nv" data-v="${k}">${I(i)}<span>${n}</span></button>`).join('')}</nav><div class="dz-i"></div><div class="dz-ft">${FT}</div></aside>`;
    document.body.append(el);q('#app').inert=true;wire(el);addEventListener('resize',fit);apply();panel(1);fit();if(!RM()){const a=q('#app');a.animate([{transform:'none'},{transform:a.style.transform}],{duration:420,easing:'cubic-bezier(.2,.9,.25,1)'});el.animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'});tick(900)}el.tabIndex=-1;el.focus({preventScroll:true});if(c)say('Arkadaşının tasarımı — beğenirsen “Kullan”')}
  /* ayarlardaki küçük bölüm */
  const settingsHTML=()=>`<div class="lk-tg dz-s"><button type="button" class="dz-sp" data-dzo aria-label="Arayüzünü yap">${mini(cur()||base(),NAR.matches)}</button><span><b>${cur()?'Kendi tasarımın açık':'Bu ekranı baştan tasarla'}</b><small>Parçaları taşı, boyutlandır, renklendir. Hazır tasarımla başla ya da zar at.</small><button type="button" class="btn pri" data-dzo>Arayüzünü yap</button></span></div>`;
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-dzo]'))open()});
  function hash(){const m=location.hash.match(/^#arayuz=([pt](?:[0-9]{13}|~[\w.-]{0,700}))$/);if(!m)return;history.replaceState(null,'',location.pathname+location.search);const go=n=>{if(q('#app>.shell'))open(m[1]);else if(n)setTimeout(()=>go(n-1),200)};go(40)}
  addEventListener('hashchange',hash);NAR.addEventListener('change',()=>{close();apply()});
  addEventListener('storage',e=>{if(e.key===KEY)apply()});apply();hash();
  return{apply,acc:()=>acc(),open,close,strip,dock,ray,sbt,openList,settingsHTML,cur,_enc:enc,_dec:dec,_D:D,_S:S,_PRE:PRE,_fix:fix,_mini:mini,get on(){return!!cur()},get ed(){return ED}}
})();
