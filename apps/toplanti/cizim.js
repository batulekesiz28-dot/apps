/* ── Sohbete çizim (2026-12-22, kullanıcı: “sohbete çizme ekle”) ── Cizim.open(kod): sohbetin üstüne doğrudan çizersin; gönderince balonsuz bir mesaj
   olur ve karşı tarafta senin çizdiğin sırayla kendini çizer. Resim değil çizgi verisi → keskin, küçük, temaya uyar (“mürekkep” rengi açık/koyuya göre).
   Metin: \u2068✏️ Çizim⏎<g>x<y>⏎ sonra her çizgi: |<renk><kalınlık><başlangıç x><y><fark…>  (fark = tek harf: 7+7 bit). Sığmazsa çizgiler sadeleşir.
   YER (2026-12-23, kullanıcı: “çizmeleri sohbette istediğim yere yapabilelim”): son satır ⏎@<mesaj kimliği>|dx,dy,balon g,y,benim mi = çizimin ortası, en yakın mesaj balonunun
   ortasına göre nerede. `lay` satırı yüksüz yapar (.at), çizimi o balonun üstüne koyar; iki tarafta balon sağda/solda ya da farklı boyda olsa da yerini bulur. Mesaj ekranda yoksa
   eskisi gibi satırında durur. Eski sürümler son satırı görmezden gelir. Çizen de kendi çizimini oynarken görür. Gizleme: `toplanti:czoff` (sohbet ⋯ menüsü). */
const Cizim=(()=>{
  const MK='\u2068',B0=0x3400,$=(s,r=document)=>r.querySelector(s);
  const COL=['var(--ink)','#FF4D5E','#FF9F43','#FFD84D','#3DD68C','#38BDF8','#8B7CFF','#FF7AC6'],CN=['Mürekkep','Kırmızı','Turuncu','Sarı','Yeşil','Mavi','Mor','Pembe'],WID=[3,6,12];
  const rm=()=>typeof RM==='function'&&RM();
  /* Ramer–Douglas–Peucker (yinelemeli) */
  function simp(p,e){if(p.length<3)return p;const k=new Uint8Array(p.length),st=[[0,p.length-1]];k[0]=k[p.length-1]=1;
    while(st.length){const[a,b]=st.pop(),[x1,y1]=p[a],[x2,y2]=p[b],L=Math.hypot(x2-x1,y2-y1)||1e-6;let m=0,mi=0;
      for(let i=a+1;i<b;i++){const d=L<.01?Math.hypot(p[i][0]-x1,p[i][1]-y1):Math.abs((y2-y1)*p[i][0]-(x2-x1)*p[i][1]+x2*y1-y2*x1)/L;if(d>m){m=d;mi=i}}
      if(m>e){k[mi]=1;st.push([a,mi],[mi,b])}}
    return p.filter((_,i)=>k[i])}
  function enc(S){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const s of S)for(const[x,y]of s.p){const h=WID[s.w]/2+2;x0=Math.min(x0,x-h);y0=Math.min(y0,y-h);x1=Math.max(x1,x+h);y1=Math.max(y1,y+h)}
    const W=Math.max(12,Math.ceil(x1-x0)),H=Math.max(12,Math.ceil(y1-y0));
    for(const e of[.8,1.4,2.2,3.5,5.5,9]){let o='';for(const s of S){const p=simp(s.p,e).map(([x,y])=>[Math.round(x-x0),Math.round(y-y0)]);let[cx,cy]=p[0];o+='|'+s.c+s.w+String.fromCharCode(B0+cx,B0+cy);
        for(const[x,y]of p.slice(1)){const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-cx),Math.abs(y-cy))/62));const sx=cx,sy=cy;for(let i=1;i<=n;i++){const nx=Math.round(sx+(x-sx)*i/n),ny=Math.round(sy+(y-sy)*i/n);if(nx===cx&&ny===cy)continue;o+=String.fromCharCode(B0+((nx-cx+64)<<7|(ny-cy+64)));cx=nx;cy=ny}}}
      const t=MK+'✏️ Çizim\n'+W+'x'+H+'\n'+o;if(t.length<=3900)return t}
    return''}
  const is=t=>typeof t==='string'&&t[0]===MK,PC=new Map();
  function parse(t){if(!is(t))return null;if(PC.has(t))return PC.get(t);let r=null;try{const l=t.split('\n'),m=/^(\d{1,4})x(\d{1,4})$/.exec(l[1]||'');if(m&&l[2]?.[0]==='|'){const S=[];
      for(const q of l[2].slice(1).split('|')){const c=+q[0],w=+q[1];let x=q.charCodeAt(2)-B0,y=q.charCodeAt(3)-B0;if(!COL[c]||!WID[w]||!(x>=0&&y>=0&&x<5000&&y<5000))continue;const p=[[x,y]];for(let i=4;i<q.length;i++){const v=q.charCodeAt(i)-B0;if(v<0||v>16383)break;x+=(v>>7)-64;y+=(v&127)-64;p.push([x,y])}S.push({c,w,p})}
      if(S.length)r={W:Math.max(12,+m[1]),H:Math.max(12,+m[2]),S}}if(r){const a=/^@([\w-]{4,60})\|(-?\d{1,4}),(-?\d{1,4}),(\d{1,4}),(\d{1,4}),([01])$/.exec(l[3]||'');if(a)r.a={id:a[1],x:+a[2],y:+a[3],w:Math.max(1,+a[4]),h:Math.max(1,+a[5]),me:+a[6]}}}catch{}PC.set(t,r);if(PC.size>200)PC.delete(PC.keys().next().value);return r}
  function path(p){if(p.length===1)return`M${p[0][0]} ${p[0][1]}h.01`;let d=`M${p[0][0]} ${p[0][1]}`;for(let i=1;i<p.length-1;i++)d+=`Q${p[i][0]} ${p[i][1]} ${(p[i][0]+p[i+1][0])/2} ${(p[i][1]+p[i+1][1])/2}`;const z=p[p.length-1];return d+`L${z[0]} ${z[1]}`}
  const svgIn=o=>o.S.map(s=>`<path d="${path(s.p)}" style="stroke:${COL[s.c]}" stroke-width="${WID[s.w]}" pathLength="1"/>`).join('');
  /* .h: görünmez kalın çizgi — tıklama/uzun basma ince çizgiyi ıskalamasın, çizginin dışı alttaki mesaja geçsin */
  function html(m,tip=''){const o=parse(m.t);if(!o)return'';const k=Math.min(1,300/o.W,340/o.H);return`<span class="cz" data-cz="${m.id}"${o.a?' data-at':''} role="img" aria-label="Çizim" title="${tip}" style="width:${Math.max(40,Math.round(o.W*k))}px;aspect-ratio:${o.W}/${o.H}"><svg viewBox="0 0 ${o.W} ${o.H}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="h" d="${o.S.map(s=>path(s.p)).join('')}"/>${svgIn(o)}</svg></span>`}
  /* çizildiği sırayla oynat */
  const PL=new Map();
  function play(el,from=0){if(!el||rm())return;const P=[...el.querySelectorAll('path:not(.h)')],L=P.map(p=>{try{return p.getTotalLength()}catch{return 50}}),T=L.reduce((a,b)=>a+b,0)||1,D=Math.min(2600,Math.max(500,T*1.6));let t=0;el._pl=1;if(!from)PL.set(el.dataset.cz,{at:Date.now(),D:D+P.length*30});
    P.forEach((p,i)=>{const d=Math.max(60,D*L[i]/T),A=p.animate([{strokeDasharray:'1 1.2',strokeDashoffset:1.01,opacity:0},{strokeDasharray:'1 1.2',strokeDashoffset:.98,opacity:1,offset:.02},{strokeDasharray:'1 1.2',strokeDashoffset:0,opacity:1}],{duration:d,delay:t,easing:'linear',fill:'backwards'});if(from)A.currentTime=from;t+=d+30})}
  let SEEN=null;const seen=()=>SEEN||=new Set((()=>{try{return JSON.parse(localStorage.getItem('toplanti:czs'))||[]}catch{return[]}})());
  /* listede yeni çizim ilk kez görününce kendini çizer */
  let IO=null,IOL=null;
  function wake(L){lay(L);if(IOL!==L){IO?.disconnect();IOL=L;IO=new IntersectionObserver(es=>{for(const x of es){if(!x.isIntersecting)continue;const e=x.target,id=e.dataset.cz;IO.unobserve(e);if(seen().has(id))continue;seen().add(id);try{localStorage.setItem('toplanti:czs',JSON.stringify([...seen()].slice(-300)))}catch{}play(e)}},{root:L})}
    L.querySelectorAll('.cz[data-cz]').forEach(e=>{if(e._pl)return;const id=e.dataset.cz,q=PL.get(id);if(!seen().has(id)){if(!e._io){e._io=1;IO.observe(e)}}else if(q&&Date.now()-q.at<q.D)play(e,Math.max(1,Date.now()-q.at))/* gönderildi/okundu değişince satır yenilenir: oynatma kaldığı yerden sürsün */})}
  /* ── sohbetin üstünde yer ── */
  const cl=(v,a,b)=>Math.max(a,Math.min(b,v));let RO=null,ROL=null;
  /* bu çizim başka bir mesaja mı tutturulmuş (ids: ekrandaki mesajlar)? — sohbet satırları gruplanırken yok sayılır */
  const at=(m,ids)=>{const a=is(m.t)&&!m.k&&!m.f&&parse(m.t)?.a;return!!a&&a.id!==m.id&&ids.has(a.id)};
  function lay(L){const R=[...L.children].filter(r=>r.matches('.ch-m.drw')&&r.querySelector('.cz[data-at]'));if(ROL!==L||!R.length){RO?.disconnect();RO=ROL=null}if(!R.length)return;
    const W=[],LW=L.clientWidth,CH=L.clientHeight;for(const r of R){const o=parse(Chat._w?.msg?.(r.dataset.id)?.t||''),a=o?.a,A=a&&L.querySelector(`:scope>.ch-m[data-id="${CSS.escape(a.id)}"]:not(.drw)`),b=A?.querySelector('.ch-b');if(!b||A===r){W.push([r]);continue}
      const op=r.offsetParent===L,LT=op?0:L.offsetTop,LL=op?0:L.offsetLeft;let x=A.offsetLeft,y=A.offsetTop,e=b;while(e&&e!==A){x+=e.offsetLeft;y+=e.offsetTop;e=e.offsetParent}
      const w=b.offsetWidth,h=b.offsetHeight,flip=A.classList.contains('me')!==!!a.me,touch=Math.abs(a.x)<(a.w+o.W)/2&&Math.abs(a.y)<(a.h+o.H)/2,k=Math.min(touch?cl(w/a.w,.6,1.25):1,(LW-8)/o.W),
        mp=(d,p,q)=>Math.abs(d)<=p?d*q/p:Math.sign(d)*(q+(Math.abs(d)-p)*k),dx=mp(a.x,a.w/2,w/2)*(flip&&Math.abs(a.x)>a.w/2?-1:1),zw=o.W*k,zh=o.H*k,
        g=touch?-14:2,cx=cl(x+w/2+dx,LL+g+zw/2,Math.max(LL+g+zw/2,LL+LW-g-zw/2))/* mesajın üstündeyse yeri önemli: kenardan biraz taşabilir */,top=Math.max(LT+2,y+h/2+mp(a.y,a.h/2,h/2)-zh/2),ry=r.offsetTop;
      W.push([r,cx-zw/2-r.offsetLeft,top-ry,zw,Math.max(0,top+zh-ry+6),ry-top-zh>CH*.9])}
    for(const[r,x,y,w,h,far]of W){const on=x!=null,bw=r.querySelector('.ch-bw'),z=r.querySelector('.cz');r.classList.toggle('at',on);let c=r.querySelector(':scope>.cz-far');if(!on){r.style.height=bw.style.left=bw.style.top='';c?.remove();continue}
      bw.style.left=x.toFixed(1)+'px';bw.style.top=y.toFixed(1)+'px';z.style.width=w.toFixed(1)+'px';r.style.height=far?'':h.toFixed(1)+'px';r.classList.toggle('far',far);
      /* eski bir mesajın üstüne çizildiyse aşağıda küçük bir iz kalsın: dokununca çizime gider */
      if(far&&!c){c=document.createElement('button');c.type='button';c.className='cz-far';c.dataset.czgo=r.dataset.id;c.textContent=r.classList.contains('me')?'✏️ Yukarıya çizdin':'✏️ Yukarıda bir çizim var';r.append(c)}else if(!far)c?.remove()}
    if(!RO){ROL=L;let q=0;RO=new ResizeObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;if(L.isConnected)lay(L);else{RO?.disconnect();RO=ROL=null}})});RO.observe(L)}for(const e of L.children)if(!e._czo){e._czo=1;RO.observe(e)}}
  /* gönderirken: çizimin ortasına en yakın mesaj balonu */
  function pin(L,cx,cy){let q=null,D=1e9;const v=L.getBoundingClientRect();for(const m of L.querySelectorAll(':scope>.ch-m[data-id]:not(.drw)')){const b=m.querySelector('.ch-b');if(!b)continue;const r=b.getBoundingClientRect();if(!r.width||r.bottom<v.top||r.top>v.bottom)continue;const d=Math.hypot(Math.max(0,r.left-cx,cx-r.right),Math.max(0,r.top-cy,cy-r.bottom));if(d<=D){D=d;q=[m,r]}}
    if(!q)return'';const[m,r]=q;return`\n@${m.dataset.id}|${Math.round(cx-r.left-r.width/2)},${Math.round(cy-r.top-r.height/2)},${Math.round(r.width)},${Math.round(r.height)},${m.classList.contains('me')?1:0}`}
  let OFF=(()=>{try{return localStorage.getItem('toplanti:czoff')==='1'}catch{return false}})();
  const setOff=v=>{OFF=!!v;try{if(v)localStorage.setItem('toplanti:czoff','1');else localStorage.removeItem('toplanti:czoff')}catch{}};
  let UI=null;
  function open(code){if(UI)return;const host=document.querySelector('.ch-lw')?.parentElement,box=host?.querySelector('.ch-lw');if(!box||!code)return;Chat.closePop();if(OFF){setOff(false);Chat.czDraw?.();toast('Çizimler yeniden görünüyor')}
    const w=document.createElement('div');w.className='cz-ui';w.setAttribute('role','dialog');w.setAttribute('aria-label','Sohbete çiz');
    let c=1,wd=1;const ls=(()=>{try{return JSON.parse(localStorage.getItem('toplanti:czk'))||{}}catch{return{}}})();if(COL[ls.c])c=ls.c;if(WID[ls.w])wd=ls.w;
    w.innerHTML=`<svg class="cz-s" fill="none" stroke-linecap="round" stroke-linejoin="round"></svg><p class="cz-h">İstediğin yere çiz</p>
      <div class="cz-t" role="toolbar" aria-label="Çizim araçları"><button type="button" class="cz-b" data-cz="x" aria-label="Vazgeç" data-tip="Vazgeç (Esc)">${Chat.ti('x')}</button><span class="cz-c" role="radiogroup" aria-label="Renk">${COL.map((v,i)=>`<button type="button" role="radio" data-c="${i}" aria-label="${CN[i]}" aria-checked="${i===c}" style="--c:${v}"></button>`).join('')}</span>
      <button type="button" class="cz-b cz-w" data-cz="w" aria-label="Kalem kalınlığı" data-tip="Kalınlık"><i></i></button><button type="button" class="cz-b" data-cz="u" aria-label="Geri al" data-tip="Geri al (Ctrl+Z)" disabled><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6L4.5 10.5 9 15"/><path d="M5 10.5h8.5a5.5 5.5 0 0 1 0 11H11"/></svg></button><button type="button" class="cz-b pri" data-cz="go" aria-label="Çizimi gönder" disabled>${typeof ic==='function'?ic('send'):'➤'}</button></div>`;
    host.append(w);UI=w;const bk=document.createElement('i');bk.className='cz-k';bk.hidden=true;document.body.append(bk);/* telefon geri tuşu çizimi kapatsın */const fit=()=>{const a=host.getBoundingClientRect(),b=box.getBoundingClientRect();w.style.top=b.top-a.top+'px'};fit();if(getComputedStyle(host).position==='static')host.style.position='relative';
    const sv=$('.cz-s',w),S=[];let cur=null,el=null,r=null;
    const paint=()=>{$('[data-cz=u]',w).disabled=$('[data-cz=go]',w).disabled=!S.length;$('.cz-h',w).hidden=!!S.length||!!cur;const i=$('.cz-w i',w);i.style.width=i.style.height=[6,10,16][wd]+'px';i.style.background=COL[c]};paint();
    const pt=e=>[Math.max(0,Math.min(r.width,e.clientX-r.left)),Math.max(0,Math.min(r.height,e.clientY-r.top))];
    sv.addEventListener('pointerdown',e=>{if(cur||e.button)return;e.preventDefault();r=sv.getBoundingClientRect();try{sv.setPointerCapture(e.pointerId)}catch{}cur={c,w:wd,p:[pt(e)],id:e.pointerId};el=document.createElementNS('http://www.w3.org/2000/svg','path');el.style.stroke=COL[c];el.setAttribute('stroke-width',WID[wd]);el.setAttribute('d',path(cur.p));sv.append(el);paint()});
    sv.addEventListener('pointermove',e=>{if(!cur||e.pointerId!==cur.id)return;for(const v of(e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e])){const q=pt(v),l=cur.p[cur.p.length-1];if(Math.hypot(q[0]-l[0],q[1]-l[1])>=1.5)cur.p.push(q)}el.setAttribute('d',path(cur.p))});
    const up=e=>{if(!cur||e.pointerId!==cur.id)return;const o=cur;cur=null;o.el=el;S.push(o);paint()};
    /* çizmeye başlamadan tekerlekle istediğin mesaja gidebilirsin */sv.addEventListener('wheel',e=>{if(S.length||cur)return;const L=box.querySelector('.ch-list');if(L)L.scrollTop+=e.deltaY},{passive:true});sv.addEventListener('pointerup',up);sv.addEventListener('pointercancel',up);
    const undo=()=>{const o=S.pop();if(o){if(rm())o.el.remove();else o.el.animate([{opacity:1},{opacity:0}],{duration:140}).onfinish=()=>o.el.remove()}paint()};
    const close=()=>{removeEventListener('keydown',kd,true);removeEventListener('resize',fit);UI=null;bk.remove();if(rm()){w.remove();return}w.style.pointerEvents='none';w.animate([{opacity:1},{opacity:0}],{duration:150,fill:'forwards'}).onfinish=()=>w.remove()};w._close=close;
    const go=()=>{if(!S.length)return;let t=enc(S);if(!t){toast('Çizim çok ayrıntılı — biraz sadeleştir');return}const L=box.querySelector('.ch-list'),q=sv.getBoundingClientRect(),o=parse(t);let x0=1e9,y0=1e9;for(const s of S)for(const[x,y]of s.p){const h=WID[s.w]/2+2;x0=Math.min(x0,x-h);y0=Math.min(y0,y-h)}if(L&&o)t+=pin(L,q.left+x0+o.W/2,q.top+y0+o.H/2);Chat.send(code,t);close()};
    const kd=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}else if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();go()}};addEventListener('keydown',kd,true);addEventListener('resize',fit);
    w.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c!=null){c=+b.dataset.c;w.querySelectorAll('[data-c]').forEach(x=>x.setAttribute('aria-checked',x===b))}else{const k=b.dataset.cz;if(k==='x'){close();return}if(k==='u')undo();if(k==='go'){go();return}if(k==='w')wd=(wd+1)%3}
      try{localStorage.setItem('toplanti:czk',JSON.stringify({c,w:wd}))}catch{}paint()});
    if(!rm()){w.animate([{opacity:0},{opacity:1}],{duration:180});$('.cz-t',w).animate([{translate:'0 20px'},{translate:'0 0'}],{duration:320,easing:'cubic-bezier(.2,1.2,.3,1)'})}$('[data-cz=x]',w).focus({preventScroll:true})}
  document.addEventListener('click',e=>{const g=e.target.closest?.('[data-czgo]');if(g){const z=g.parentElement.querySelector('.cz');z?.scrollIntoView({block:'center',behavior:rm()?'auto':'smooth'});setTimeout(()=>play(z),rm()?0:380);return}const z=e.target.closest?.('.ch-list .cz');if(z&&!z.closest('.ch-selm'))play(z)});
  return{open,html,is,parse,play,wake,lay,at,enc,setOff,get off(){return OFF},get on(){return!!UI},close:()=>UI?._close()}})();
