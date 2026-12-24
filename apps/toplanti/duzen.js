/* 🧱 Kendi arayüzün (2026-12-24, kullanıcı: “make your own ui ekle, isteyen istediği tarzda ui'ler yapabilsin, yerlerini ayarlayabilsin, alta arkadaşları koyabilsin”)
   Bir TASARIM = parçaların yeri + birkaç ölçü. Kayıt `toplanti:duzen` {pc:{tasarım}|null, tel:{tasarım}|null, l:[{n,c,t}]} — bilgisayar ve telefon ayrı.
   null = eski düzen: html'e HİÇBİR şey yazılmaz (duzen.css'in tamamı html[data-dzn] altında) → kullanmayanın ekranı bire bir aynı kalır.
   sb liste (l r t b) · nr dar şerit · lw liste genişliği · fr arkadaş şeridi ('' l r t b) · fs yüz boyu · fn adlar · fo sadece çevrimiçi ·
   hd sohbet başlığı (t b) · cm yazma çubuğu (b t) · cf yüzen çubuk · cw sohbet genişliği (0 tam, 1 orta, 2 dar) · al hizalama (0 iki yan, 1 hepsi solda) · gap aralık px.
   Düzenleyici gerçek arayüzün em ölçülü küçük bir modelidir (win): aynı çizim hem büyük önizleme hem küçük tasarım resimleri. Parça sürüklenir, en yakın kenara oturur. */
window.Duzen=(()=>{
  const KEY='toplanti:duzen',q=(s,r=document)=>r.querySelector(s),qa=(s,r=document)=>[...r.querySelectorAll(s)],NAR=matchMedia('(max-width:760.98px)');
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),I=k=>{try{return Chat.ti(k)||''}catch{return''}},say=(...a)=>{try{toast(...a)}catch{}};
  const D={sb:'l',nr:1,lw:360,fr:'',fs:44,fn:1,fo:0,hd:'t',cm:'b',cf:0,cw:0,al:0,gap:0};
  /* izinli değerler: paylaşım kodundan gelen her şey buradan geçer (yabancı metin CSS'e/HTML'e asla girmez) */
  const OK={sb:['l','r','t','b'],nr:[0,1],lw:[300,360,430],fr:['','l','r','t','b'],fs:[36,44,56],fn:[0,1],fo:[0,1],hd:['t','b'],cm:['b','t'],cf:[0,1],cw:[0,1,2],al:[0,1],gap:[0,8,14]};
  const KS=Object.keys(D),fix=c=>{const o={};for(const k of KS)o[k]=c&&OK[k].includes(c[k])?c[k]:D[k];return o},same=(a,b)=>KS.every(k=>a[k]===b[k]);
  const enc=c=>{const f=fix(c);return KS.map(k=>OK[k].indexOf(f[k])).join('')},dec=s=>{s=String(s||'');if(!new RegExp(`^[0-9]{${KS.length}}$`).test(s))return null;const o={};for(let i=0;i<KS.length;i++){const v=OK[KS[i]][+s[i]];if(v===undefined)return null;o[KS[i]]=v}return o};
  const get=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');return v&&typeof v==='object'?v:{}}catch{return{}}},put=v=>{try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}};
  const dev=()=>NAR.matches?'tel':'pc';let ED=null;
  const cur=()=>{const c=get()[dev()];return c?fix(c):null},rayPref=()=>{try{return localStorage.getItem('toplanti:ray')!=='0'}catch{return true}};
  const PRE={pc:[['Klasik',null],['Arkadaşlar altta',{fr:'b'}],['Dok',{sb:'b',gap:8}],['Adalar',{gap:14,cf:1,cw:1,nr:0,fr:'r',fn:0}],['Ayna',{sb:'r',nr:0}],['Odak',{cw:2,cf:1,hd:'t',al:1}],['Kule',{sb:'l',nr:0,lw:300,fr:'r',fs:36}]],
    tel:[['Klasik',null],['Arkadaşlar altta',{fr:'b'}],['Yüzler üstte',{fr:'t',fs:56}],['Tek el',{fr:'b',hd:'b',cf:1}],['Hepsi solda',{al:1,cf:1}]]};

  /* ── uygula ── */
  const AT=['sb','fr','hd','cm','cf','cw','al','fn'];
  function apply(){const H=document.documentElement,c=cur(),tel=NAR.matches;
    if(!c){if(H.dataset.dzn){delete H.dataset.dzn;for(const k of AT)delete H.dataset['dz'+k[0].toUpperCase()+k[1]];H.classList.toggle('ray',rayPref());for(const p of['--dzg','--dzl','--dzf'])H.style.removeProperty(p)}strip();return}
    H.dataset.dzn=tel?'tel':'pc';for(const k of AT)H.dataset['dz'+k[0].toUpperCase()+k[1]]=c[k]===''?'0':c[k];
    H.style.setProperty('--dzg',(tel?0:c.gap)+'px');H.style.setProperty('--dzl',c.lw+'px');H.style.setProperty('--dzf',c.fs+'px');
    H.classList.toggle('ray',!tel&&(c.sb==='l'||c.sb==='r')&&!!c.nr);if(!dock())q('#sb')?.classList.remove('dzo');strip()}
  const dock=()=>{const H=document.documentElement;return H.dataset.dzn==='pc'&&(H.dataset.dzSb==='t'||H.dataset.dzSb==='b')};
  /* dok düzeninde ▥ düğmesi tam listeyi (arama, sekmeler) panel olarak açar */
  function openList(v){const s=q('#sb');if(!s)return;const on=v??!s.classList.contains('dzo');if(on===s.classList.contains('dzo'))return;s.classList.toggle('dzo',on);if(on){setTimeout(()=>q('#sbq')?.focus({preventScroll:true}),60);if(!RM())s.animate([{opacity:0,scale:.96,translate:`0 ${document.documentElement.dataset.dzSb==='b'?14:-14}px`},{opacity:1,scale:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.9,.3,1)'})}}
  document.addEventListener('pointerdown',e=>{if(!dock())return;const s=q('#sb.dzo');if(s&&!s.contains(e.target)&&!e.target.closest('.ch-pop,.sh-bg,.pcard-bg'))openList(false)},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dock()&&q('#sb.dzo')&&!q('.ch-pop,.sh-bg'))openList(false)});
  document.addEventListener('click',e=>{if(dock()&&e.target.closest?.('#sb.dzo .sb-r'))setTimeout(()=>openList(false),0)});
  /* ray düğmesi: tasarım açıkken tercih tasarıma yazılır */
  function ray(){const c=cur();if(!c||NAR.matches)return false;if(dock()){openList();return true}const s=get();s.pc={...c,nr:c.nr?0:1};put(s);apply();return true}

  /* ── arkadaş şeridi (gerçek) ── */
  function friends(only){try{if(!People.me)return[];return People.okFriends().map(u=>({u,n:People.nameOf(u)||'Arkadaş',s:People.stOf(u)||'',k:(()=>{try{return Chat.peek(People.dmKey(u))}catch{return{}}})()})).filter(x=>!only||x.s).sort((a,b)=>(b.k.unread?1:0)-(a.k.unread?1:0)||(b.s?1:0)-(a.s?1:0)||(b.k.at||0)-(a.k.at||0)||a.n.localeCompare(b.n,'tr'))}catch{return[]}}
  let F=null;
  function strip(){const c=cur(),sh=q('#app>.shell');if(!c||!c.fr||!sh){F?.remove();return}
    if(!F){F=document.createElement('nav');F.className='fst';F.setAttribute('aria-label','Arkadaşlar');F.addEventListener('wheel',e=>{if(F.scrollWidth>F.clientWidth&&!e.deltaX&&e.deltaY){F.scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false})}
    const l=friends(c.fo).slice(0,60);
    /* telefonda şerit listenin içinde (alt menünün üstünde ya da aramanın altında) → sohbet açıkken görünmez */
    const s=q('#sb');if(NAR.matches){const ref=c.fr==='b'||c.fr==='r'?q('.sb-bn',s):q('.sb-l',s);if(!s||!ref)return;if(ref.previousSibling!==F)ref.before(F)}else if(F.parentNode!==sh)sh.append(F);
    let on='';try{on=People.openKey?.()||''}catch{}
    const h=l.length?l.map(x=>`<button type="button" class="fst-b${x.k.unread?' un':''}${on&&on===x.k.key?' on':''}" data-p="dm" data-u="${E(x.u)}" title="${E(x.n)}" aria-label="${E(x.n)}${x.k.unread?', '+x.k.unread+' okunmamış':''}"><span class="fst-a">${avatar(x.n,x.u,x.u)}${x.s?`<i class="sb-on ${E(x.s)}"></i>`:''}${x.k.unread?`<em>${x.k.unread>99?'99+':x.k.unread}</em>`:''}</span><b>${E(x.n.split(/\s+/)[0])}</b></button>`).join(''):`<p class="fst-e">${c.fo?'Şu an çevrimiçi arkadaşın yok':'Arkadaşların burada görünür'}</p>`;
    if(F._h!==h){const x=F.scrollLeft,y=F.scrollTop;F._h=h;F.innerHTML=h;F.scrollLeft=x;F.scrollTop=y}}

  /* ── küçük model (önizleme + tasarım resimleri) ── */
  const NM=['Ayşe','Mert','Deniz','Ece','Can','Zeynep','Efe','Selin'],HU=['#F2708F','#5B9DF5','#F2A65A','#58C29B','#A483F0','#E5C454','#5CC8D8','#EE8267'];
  let FR=null;const faces=()=>FR||(FR=(()=>{const l=friends(0).slice(0,8).map(x=>[x.n.split(/\s+/)[0],x.u,x.n]);for(let i=l.length;i<8;i++)l.push([NM[i],'',NM[i]]);return l})());
  const face=(i,mini)=>{const f=faces()[i%8];return mini||!f[1]?`<i class="dzf" style="background:${HU[i%8]}">${mini?'':E(f[0][0])}</i>`:`<i class="dzf">${avatar(f[2],f[1],f[1])}</i>`};
  const MSG=[[0,'Akşam film gecesi var mı?',15],[1,'Var! 9’da başlıyoruz',12],[0,'Ben patlamış mısırı getiriyorum',17],[1,'Süper, bağlantıyı atıyorum',14]];
  function win(c,o={}){const m=o.mini,tel=o.tel,sc=o.sc||'l',n=tel?5:c.sb==='t'||c.sb==='b'?7:6;
    const B=(k,l,h)=>m?`<div class="dzb" data-b="${k}">${h}</div>`:`<div class="dzb${o.on===k?' on':''}" data-b="${k}" tabindex="0" role="button" aria-pressed="${o.on===k}" aria-label="${l}">${h}<span class="dz-t" aria-hidden="true">${l}</span></div>`;
    const rows=Array.from({length:n},(_,i)=>`<span class="dzr">${face(i,m)}<span><b>${m?'':E(faces()[i][0])}</b><u style="width:${[62,80,48,72,55,66,50][i]}%"></u></span></span>`).join('');
    const fr=c.fr&&(!tel||sc==='l')?B('fr','Arkadaşlar',Array.from({length:tel?6:8},(_,i)=>`<span class="dzp">${face(i,m)}${c.fn?`<b>${m?'':E(faces()[i][0])}</b>`:''}</span>`).join('')):'';
    const HD='<span class="dzh"><i></i><u></u></span>',sb=(tel?HD:'')+B('sb','Sohbet listesi',`${tel?'':HD}<div class="dzl">${rows}</div>`)+(tel?'<span class="dzn"><i></i><i></i><i></i></span>':'');
    const pane=`<div class="dzc">${B('hd','Başlık',`${face(0,m)}<b>${m?'':E(faces()[0][0])}</b><s></s><i></i><i></i><i class="p"></i>`)}${B('ch','Mesajlar',MSG.map(([me,t,w])=>`<span class="dzm${me?' me':''}">${m?`<u style="width:${w}em"></u>`:t}</span>`).join(''))}${B('cm','Yazma çubuğu',`<i></i><u>${m?'':'Mesaj'}</u><i class="p"></i>`)}</div>`;
    return`<div class="dzw${tel?' tel s-'+sc:''}${m?' mini':''}" data-sb="${tel?'l':c.sb}" data-nr="${tel?0:c.nr}" data-fr="${c.fr||0}" data-hd="${c.hd}" data-cm="${c.cm}" data-cf="${c.cf}" data-cw="${tel?0:c.cw}" data-al="${c.al}" data-fn="${c.fn}" style="--g:${(tel?0:c.gap)/11}em;--lw:${c.lw/14}em;--f:${c.fs/12}em">${!tel||sc==='l'?sb:''}${fr}${!tel||sc==='c'?pane:''}</div>`}

  /* ── düzenleyici ── */
  const seg=(k,l)=>`<div class="seg" role="group">${l.map(([v,n])=>`<button type="button" data-dz="set" data-k="${k}" data-v="${v}" aria-pressed="${String(ED.c[k])===String(v)}">${n}</button>`).join('')}</div>`;
  const opt=(n,h)=>`<div class="dz-o"><b>${n}</b>${h}</div>`,YN=[[1,'Açık'],[0,'Kapalı']],ED4=[['l','Sol'],['r','Sağ'],['t','Üst'],['b','Alt']];
  function insp(){const c=ED.c,t=ED.tel,k=ED.on;
    if(k==='sb')return t?`<p class="hint">Telefonda sohbet listesi ekranın tamamıdır. Arkadaş şeridini üstüne ya da altına koyabilirsin.</p>`:opt('Yeri',seg('sb',ED4))+(c.sb==='l'||c.sb==='r'?opt('Biçimi',seg('nr',[[1,'Dar şerit'],[0,'Açık liste']])):`<p class="hint">Dokta ▥ düğmesi aramayı ve tam listeyi açar.</p>`)+(!c.nr&&(c.sb==='l'||c.sb==='r')?opt('Genişlik',seg('lw',[[300,'Dar'],[360,'Normal'],[430,'Geniş']])):'');
    if(k==='fr')return opt('Yeri',seg('fr',[...(t?[['t','Üst'],['b','Alt']]:ED4),['','Yok']]))+(c.fr?opt('Yüzler',seg('fs',[[36,'Küçük'],[44,'Orta'],[56,'Büyük']]))+opt('Adlar',seg('fn',YN))+opt('Kimler',seg('fo',[[0,'Herkes'],[1,'Çevrimiçi']])):'');
    if(k==='hd')return opt('Yeri',seg('hd',[['t','Üst'],['b','Alt']]));
    if(k==='cm')return opt('Yeri',seg('cm',[['t','Üst'],['b','Alt']]))+opt('Biçimi',seg('cf',[[0,'Düz'],[1,'Yüzen']]));
    if(k==='ch')return(t?'':opt('Genişlik',seg('cw',[[0,'Tam'],[1,'Orta'],[2,'Dar']])))+opt('Mesajlar',seg('al',[[0,'İki yanda'],[1,'Hepsi solda']]));
    return(t?'':opt('Parça aralığı',seg('gap',[[0,'Yok'],[8,'Az'],[14,'Çok']])))+opt('Arkadaş şeridi',seg('fr',[...(t?[['t','Üst'],['b','Alt']]:ED4),['','Yok']]))}
  const my=()=>(get().l||[]).filter(x=>x&&typeof x.n==='string'&&x.t===(ED.tel?'tel':'pc'));
  function thumbs(){const ps=PRE[ED.tel?'tel':'pc'],T=(n,c,a,x='')=>{const cc=fix(c),on=same(cc,ED.c);return`<div class="dz-th${on?' on':''}"><button type="button" ${a} aria-pressed="${on}" aria-label="${E(n)}">${win(cc,{mini:1,tel:ED.tel,sc:cc.hd==='b'||cc.al?'c':'l'})}<span>${E(n)}</span></button>${x}</div>`};
    return ps.map((p,i)=>T(p[0],p[1],`data-dz="pre" data-i="${i}"`)).join('')+my().map((x,i)=>T(x.n,x.c,`data-dz="my" data-i="${i}"`,`<button type="button" class="dz-rm" data-dz="rm" data-i="${i}" aria-label="${E(x.n)} tasarımını sil">${I('x')||'×'}</button>`)).join('')
      +`<div class="dz-th dz-add"><button type="button" data-dz="keep"><i>${I('plus')||'+'}</i><span>Tasarımı sakla</span></button></div>`}
  function snap(fn){/* FLIP: parçalar eski yerinden yenisine kayar */const W=q('.dz-v',ED.el),R=new Map(qa('.dzb[data-b]',W).map(b=>[b.dataset.b,b.getBoundingClientRect()]));fn();if(RM())return;
    for(const b of qa('.dzb[data-b]',W)){const a=R.get(b.dataset.b),r=b.getBoundingClientRect();if(!r.width)continue;if(!a){b.animate([{opacity:0,scale:.9},{opacity:1,scale:1}],{duration:260,easing:'cubic-bezier(.2,.9,.3,1)'});continue}
      const dx=a.left-r.left,dy=a.top-r.top;if(Math.abs(dx)+Math.abs(dy)<2)continue;b.animate([{translate:`${dx}px ${dy}px`},{translate:'0 0'}],{duration:360,easing:'cubic-bezier(.2,.9,.25,1)'})}}
  function draw(all){const el=ED.el;snap(()=>{q('.dz-v',el).innerHTML=win(ED.c,{tel:ED.tel,sc:ED.sc,on:ED.on})});q('.dz-i',el).innerHTML=insp();
    const n={sb:'Sohbet listesi',fr:'Arkadaşlar',hd:'Sohbet başlığı',cm:'Yazma çubuğu',ch:'Mesajlar'}[ED.on];q('.dz-n',el).textContent=n||'Bir parçaya dokun ya da sürükle';
    if(all)q('.dz-ts',el).innerHTML=thumbs();else qa('.dz-th',el).forEach((t,i)=>{const p=PRE[ED.tel?'tel':'pc'],m=my(),c=i<p.length?p[i][1]:m[i-p.length]?.c;if(t.classList.contains('dz-add'))return;const on=same(fix(c),ED.c);t.classList.toggle('on',on);t.firstChild.setAttribute('aria-pressed',on)});
    q('[data-dz=undo]',el).disabled=!ED.h.length;qa('.dz-sc [data-v]',el).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===ED.sc)))}
  const push=()=>{ED.h.push(enc(ED.c));if(ED.h.length>60)ED.h.shift()};
  function set(o){const n=fix({...ED.c,...o});if(same(n,ED.c))return false;push();ED.c=n;draw();return true}
  /* sürükleme: parça imleci izler, en yakın izinli kenar ışıldar; bırakınca oraya oturur. Kenarlar önizleme penceresinden ölçülür. */
  const ZN={sb:['l','r','t','b'],fr:['l','r','t','b'],hd:['t','b'],cm:['t','b']};
  function near(k,x,y){const W=q('.dzw',ED.el),R=(k==='hd'||k==='cm'?q('.dzc',W):W).getBoundingClientRect(),d={l:(x-R.left)/R.width,r:(R.right-x)/R.width,t:(y-R.top)/R.height,b:(R.bottom-y)/R.height};
    if(k==='fr'&&(x<R.left-50||x>R.right+50||y<R.top-50||y>R.bottom+50))return{z:'',R};const zs=ED.tel?['t','b']:ZN[k];return{z:zs.reduce((a,z)=>d[z]<d[a]?z:a,zs[0]),R}}
  function wire(el){let g=null;const v=q('.dz-v',el);
    v.addEventListener('pointerdown',e=>{const b=e.target.closest('.dzb');if(!b||e.button)return;const k=b.dataset.b;g={k,b,x:e.clientX,y:e.clientY,id:e.pointerId,mv:0,z:null};if(ZN[k]&&!(ED.tel&&k==='sb'))e.preventDefault()});
    const end=c=>{if(!g)return;const G=g;g=null;q('.dz-z',el)?.remove();G.b.classList.remove('drag');G.b.style.translate='';if(G.mv&&!c){ED.on=G.k;if(!set({[G.k]:G.z}))draw()}else if(!G.mv&&!c){ED.on=ED.on===G.k?'':G.k;draw()}};
    addEventListener('pointermove',ED.pm=e=>{if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.mv){if(Math.hypot(dx,dy)<6||!ZN[g.k]||(ED.tel&&g.k==='sb'))return;g.mv=1;g.b.classList.add('drag')}
      g.b.style.translate=`${dx}px ${dy}px`;const n=near(g.k,e.clientX,e.clientY);if(n.z!==g.z){g.z=n.z;let z=q('.dz-z',el);if(!z){z=document.createElement('i');z.className='dz-z';v.append(z)}const V=v.getBoundingClientRect(),r=n.R,T=Math.max(10,Math.min(r.width,r.height)*.055);z.classList.toggle('no',!n.z);
        const p=n.z==='l'?[r.left,r.top,T,r.height]:n.z==='r'?[r.right-T,r.top,T,r.height]:n.z==='t'?[r.left,r.top,r.width,T]:n.z==='b'?[r.left,r.bottom-T,r.width,T]:[r.left,r.top,r.width,r.height];z.style.cssText=`left:${p[0]-V.left}px;top:${p[1]-V.top}px;width:${p[2]}px;height:${p[3]}px`}});
    addEventListener('pointerup',ED.pu=e=>{if(g&&e.pointerId===g.id)end()});addEventListener('pointercancel',ED.pc=()=>end(1));
    v.addEventListener('keydown',e=>{const b=e.target.closest?.('.dzb');if(!b)return;const k=b.dataset.b,z={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'t',ArrowDown:'b'}[e.key];const re=()=>q(`.dz-v .dzb[data-b=${k}]`,el)?.focus();
      if(e.key==='Enter'||e.key===' '){e.preventDefault();ED.on=ED.on===k?'':k;draw();re()}else if(z){e.preventDefault();if((ED.tel?['t','b']:ZN[k]||[]).includes(z)&&!(ED.tel&&k==='sb')){ED.on=k;if(!set({[k]:z}))draw();re()}}else if((e.key==='Delete'||e.key==='Backspace')&&k==='fr'){e.preventDefault();set({fr:''})}});
    el.addEventListener('submit',e=>{e.preventDefault();const n=q('.dz-kf input',el).value.trim().slice(0,24);if(!n)return;const s=get();s.l=[...(s.l||[]),{n,c:ED.c,t:ED.tel?'tel':'pc'}].slice(-24);put(s);draw(1);say(`“${n}” saklandı`);const T=q('.dz-ts',el);T.scrollLeft=T.scrollWidth});
    document.addEventListener('keydown',ED.kd=e=>{if(document.querySelector('.ch-pop,.sh-bg'))return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();const f=q('.dz-kf',el);if(f){draw(1);return}if(ED.on){ED.on='';draw();return}close()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.matches('input')){e.preventDefault();undo()}},true);
    el.addEventListener('click',e=>{const b=e.target.closest('[data-dz]');if(!b){if(!e.target.closest('.dzb,.dz-i,.dz-kf')&&e.target.closest('.dz-v')&&ED.on){ED.on='';draw()}return}const a=b.dataset.dz,i=+b.dataset.i;
      if(a==='x')close();else if(a==='undo')undo();
      else if(a==='set'){const k=b.dataset.k,o=OK[k].find(x=>String(x)===b.dataset.v);set({[k]:o})}
      else if(a==='sc'){ED.sc=b.dataset.v;ED.on='';draw()}
      else if(a==='pre'||a==='my'){const c=a==='pre'?PRE[ED.tel?'tel':'pc'][i][1]:my()[i]?.c;ED.on='';set(fix(c))}
      else if(a==='rm'){const x=my()[i],s=get();if(!x)return;const L=s.l;s.l=L.filter(y=>y!==L.find(z=>z.n===x.n&&z.t===x.t&&enc(z.c)===enc(x.c)));put(s);draw(1);say(`“${x.n}” silindi`,'Geri al',()=>{const t=get();t.l=[...(t.l||[]),x];put(t);if(ED)draw(1)})}
      else if(a==='keep'){const p=b.parentNode;p.innerHTML=`<form class="dz-kf"><input class="in" maxlength="24" placeholder="Tasarımın adı" aria-label="Tasarımın adı"><button class="btn pri">Sakla</button></form>`;q('input',p).focus();p.scrollIntoView({block:'nearest',inline:'end'})}
      else if(a==='share')share();
      else if(a==='ok')save()})}
  function undo(){const h=ED.h.pop();if(!h)return;ED.c=dec(h);draw()}
  const link=c=>location.origin+location.pathname.replace(/index\.html$/,'')+'#arayuz='+(ED?.tel?'t':'p')+enc(c);
  async function share(){const u=link(ED.c);try{if(navigator.share&&ED.tel){await navigator.share({title:'Toplantı arayüzüm',url:u});return}await navigator.clipboard.writeText(u);say('Bağlantı kopyalandı — açan kişi aynı tasarımı görür')}catch(e){if(e?.name!=='AbortError')say('Kopyalanamadı')}}
  function save(){const s=get(),k=ED.tel?'tel':'pc',old=s[k]||null;s[k]=same(ED.c,D)?null:ED.c;put(s);close();
    const sh=q('#app>.shell');if(sh&&!RM())sh.animate([{opacity:.2,scale:.97},{opacity:1,scale:1}],{duration:420,easing:'cubic-bezier(.2,.9,.25,1)'});apply();
    say(s[k]?'Arayüzün hazır':'Klasik düzene dönüldü','Geri al',()=>{const t=get();t[k]=old;put(t);apply()})}
  function close(){if(!ED)return;const x=ED;ED=null;removeEventListener('pointermove',x.pm);removeEventListener('pointerup',x.pu);removeEventListener('pointercancel',x.pc);document.removeEventListener('keydown',x.kd,true);x.el.remove();FR=null;try{x.f?.focus?.({preventScroll:true})}catch{}}
  function open(code){if(ED)return;const tel=NAR.matches;let c=null;if(code){const t=code[0]==='t';c=dec(code.slice(1));if(!c){say('Bu tasarım bağlantısı geçersiz');}else if(t!==tel){say(t?'Bu tasarım telefon için — telefonunda aç':'Bu tasarım bilgisayar için — bilgisayarında aç');c=null;return}}
    const el=document.createElement('div');el.className='dz-bg';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Arayüzünü yap');
    ED={el,c:c||cur()||fix({...D,nr:rayPref()?1:0}),h:[],on:'',tel,sc:'l',f:document.activeElement};if(c)ED.h.push(enc(cur()||D));
    el.innerHTML=`<header class="dz-hd"><button type="button" class="hm-ib" data-dz="x" aria-label="Kapat" data-tip="Kapat (Esc)">${ic('x')}</button><h2>Arayüzünü yap</h2><button type="button" class="hm-ib" data-dz="undo" aria-label="Geri al" data-tip="Geri al (Ctrl+Z)">${I('undo')||ic('back')}</button>${tel?`<button type="button" class="hm-ib" data-dz="share" aria-label="Tasarımı paylaş">${I('link')}</button>`:'<button type="button" class="btn sec" data-dz="share">Paylaş</button>'}<button type="button" class="btn pri" data-dz="ok">Kullan</button></header>
      ${tel?`<div class="seg dz-sc" role="group" aria-label="Ekran"><button type="button" data-dz="sc" data-v="l">Liste</button><button type="button" data-dz="sc" data-v="c">Sohbet</button></div>`:''}
      <div class="dz-v"></div><div class="dz-b"><b class="dz-n" role="status"></b><div class="dz-i"></div></div><div class="dz-ts" aria-label="Hazır tasarımlar"></div>`;
    document.body.append(el);wire(el);draw(1);if(!RM())el.animate([{opacity:0,scale:.98},{opacity:1,scale:1}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});el.tabIndex=-1;el.focus({preventScroll:true});if(c)say('Arkadaşının tasarımı — beğenirsen “Kullan”')}
  /* ayarlardaki küçük bölüm */
  const settingsHTML=()=>`<div class="lk-tg dz-s"><button type="button" class="dz-sp" data-dzo aria-label="Arayüzünü yap">${win(cur()||fix({...D,nr:rayPref()?1:0}),{mini:1,tel:NAR.matches})}</button><span><b>${cur()?'Kendi tasarımın açık':'Parçaların yerini sen seç'}</b><small>Listeyi, arkadaşlarını, yazma çubuğunu istediğin kenara sürükle.</small><button type="button" class="btn pri" data-dzo>Arayüzünü yap</button></span></div>`;
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-dzo]'))open()});
  function hash(){const m=location.hash.match(/^#arayuz=([pt][0-9]{6,20})$/);if(!m)return;history.replaceState(null,'',location.pathname+location.search);const go=n=>{if(q('#app>.shell'))open(m[1]);else if(n)setTimeout(()=>go(n-1),200)};go(40)}
  addEventListener('hashchange',hash);NAR.addEventListener('change',()=>{close();apply()});
  addEventListener('storage',e=>{if(e.key===KEY)apply()});apply();hash();
  return{apply,open,close,strip,dock,ray,openList,settingsHTML,cur,_enc:enc,_dec:dec,_D:D,get on(){return!!cur()}}
})();
