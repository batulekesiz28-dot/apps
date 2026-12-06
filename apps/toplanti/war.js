/* Mesaj Savaşı — isteğe bağlı mod (sohbet ⋯ → ⚔️ Savaş modu). Kapatınca sohbet eski hâline döner (bütün süsler kalkar).
   Kural: herkes birliklerini KENDİ mesaj balonlarına yerleştirir (bütçe BUD, balon başına PER). Sırayla her birlik bir kez ateş eder.
   Hedef: rakibin birliği ya da birlik taşıyan balonu (platform). Balon kırılınca üstündeki birlikler de gider. Birliği kalmayan kaybeder.
   Eşitleme: sohbetin işlem mesajı ⁣W⁣<savaş kimliği>⁣<json> (chat.js sendCtl/ctlAdd → War.ev). Kural değişmedi, listede görünmez.
   Olaylar: inv {o,on,cn} · acc · no (ret) · rdy {a:[[tür,mesaj],…]} · trn {n,x:[[birlik,'u',rakipBirlik]|[birlik,'m',mesaj]]} · x (vazgeç/pes).
   Durum her seferinde olaylardan baştan kurulur (build) → iki tarafta aynı sonuç. Bilgisayara karşı (ai) olaylar sadece bu cihazda. */
const War=(()=>{
  const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const W=()=>typeof Chat!=='undefined'?Chat._w:null,say=(m,a,f)=>{try{toast(m,a,f)}catch{}};
  const BUD=10,PER=3,AI='ai';
  /* birlikler: c fiyat, hp can, d hasar, r menzil (mesaj sayısı), ar zırh, pf balona çarpan, air uçağı vurabilir, fly uçak */
  const UT={a:{n:'Asker',c:1,hp:3,d:1,r:3,air:1,i:'Ucuz · uçağı da vurur'},
    t:{n:'Tank',c:3,hp:6,d:2,r:2,ar:1,i:'Zırhlı (−1 hasar alır) · kısa menzil'},
    g:{n:'Topçu',c:3,hp:2,d:2,r:7,pf:2,i:'Uzun menzil · balona 2 kat'},
    u:{n:'Uçak',c:4,hp:2,d:2,r:99,air:1,fly:1,i:'Her yere ulaşır · sadece asker ve uçak vurur'}};
  const SVG={a:'<path d="M5 12a7 7 0 0 1 14 0z"/><rect x="3" y="11.5" width="18" height="2.6" rx="1.3"/><path d="M8 15.5h8l-1 3.2a3 3 0 0 1-6 0z"/>',
    t:'<rect x="2.5" y="13" width="19" height="6.5" rx="3.2"/><rect x="6.5" y="8" width="9" height="5.5" rx="1.6"/><rect x="14.5" y="9.6" width="8" height="2.1" rx="1"/>',
    g:'<circle cx="8" cy="16.5" r="3.6"/><path d="M6.4 14.6 19.6 5.2l1.6 2.2-12.4 10z"/><rect x="2.5" y="19.2" width="13" height="2.2" rx="1.1"/>',
    u:'<path d="M12 2.5c.9 0 1.5.8 1.5 1.8V9l8 4.6v2.1l-8-2.4v4.5l2.4 1.8v1.7L12 20.4l-3.9.9v-1.7l2.4-1.8v-4.5l-8 2.4v-2.1l8-4.6V4.3c0-1 .6-1.8 1.5-1.8z"/>'};
  const icon=t=>`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${SVG[t]}</svg>`;

  /* ── olay deposu: toplanti:war:<sohbet> = [{b,u,at,mid,j}] ── */
  const EV=new Map();
  const evs=code=>{if(!EV.has(code)){const l=get('toplanti:war:'+code,[]);EV.set(code,Array.isArray(l)?l:[])}return EV.get(code)};
  function add(code,e){const l=evs(code);if(l.some(x=>x.mid===e.mid))return false;l.push(e);if(l.length>700)l.splice(0,l.length-700);put('toplanti:war:'+code,l);return true}
  const on=()=>!!get('toplanti:war:on',0);
  const me=()=>W()?.uid()||'';
  const V={sel:null,pick:'a',place:[],pend:[],key:'',seenN:{},code:'',busy:0,dis:get('toplanti:warx',[])};

  /* gelen olay (chat.js ctlAdd) */
  function ev(code,c){let j;try{j=JSON.parse(c.t)}catch{return}if(!j||typeof j!=='object'||typeof j.k!=='string')return;
    const e={b:c.id,u:String(c.u||''),at:+c.at||Date.now(),mid:String(c.mid||c.id+c.at),j};if(!add(code,e))return;
    const mine=e.u===me(),fresh=Date.now()-e.at<5*60e3;
    if(!mine&&fresh){const S=build(code,e.b),vis=on()&&W()?.code()===code;
      if(j.k==='inv'&&j.o===me())say(`⚔️ ${j.cn||'Biri'} seni Mesaj Savaşı'na çağırdı`,vis?'':'Aç',()=>setOn(true));
      else if(S&&!vis&&S.ph==='war'&&turnOf(S)===me()&&j.k!=='inv')say('⚔️ Mesaj Savaşı: sıra sende',on()?'':'Aç',()=>setOn(true));
      else if(S&&!vis&&j.k==='acc'&&S.c===me())say(`⚔️ ${S.on||'Rakibin'} kabul etti — ordunu kur`,'Aç',()=>setOn(true))}
    if(W()?.code()===code)W().repaint()}

  /* ── kurallar ── */
  const msgsOf=code=>(W()?.list(code)||[]).filter(m=>!m.x&&!m.pend);
  const hpOf=m=>m.f||/^https:\/\/\S+\.(gif|webp)/i.test(m.t||'')?5:Math.max(3,Math.min(8,3+Math.floor(String(m.t||'').length/40)));
  function ownerOK(S,m,u){if(!m||m.x)return false;if(S.ai&&u===AI)return !W().mine(m.u);return m.u===u||(u===me()&&W().mine(m.u))}
  const other=(S,u)=>u===S.c?S.o:S.c,turnOf=S=>S.n%2?S.o:S.c;
  const alive=(S,u)=>(S.army[u]||[]).filter(x=>x.hp>0);
  function build(code,b){const L=evs(code).filter(e=>e.b===b).sort((x,y)=>x.at-y.at||(x.mid<y.mid?-1:1));const inv=L.find(e=>e.j.k==='inv');if(!inv)return null;
    const S={b,c:inv.u,o:String(inv.j.o||''),cn:String(inv.j.cn||'Biri').slice(0,40),on:String(inv.j.on||'Rakip').slice(0,40),ai:inv.j.o===AI,at:inv.at,ph:'inv',army:{},rdy:{},pf:{},n:0,w:'',log:[],hits:[],last:inv.at};
    if(!S.o||S.o===S.c)return null;const P=[S.c,S.o],T=new Map(),idx=new Map(),ms=msgsOf(code);ms.forEach((m,i)=>idx.set(m.id,i));S.idx=idx;S.ms=new Map(ms.map(m=>[m.id,m]));
    const drain=()=>{while(S.ph==='war'&&T.has(S.n)){const p=turnOf(S),x=T.get(S.n);T.delete(S.n);for(const a of x)act(S,p,a,S.n);S.n++;}};
    for(const e of L){const k=e.j.k;S.last=e.at;if(!P.includes(e.u))continue;
      if(k==='acc'&&e.u===S.o&&S.ph==='inv')S.ph='set';
      else if(k==='no'&&e.u===S.o&&S.ph==='inv'){S.ph='end';S.no=1}
      else if(k==='x'&&S.ph!=='end'){S.ph='end';S.q=e.u;if(S.rdy[S.c]||S.rdy[S.o]||S.n)S.w=other(S,e.u)}
      else if(k==='rdy'&&S.ph==='set'&&!S.rdy[e.u]){S.army[e.u]=army(S,e.u,e.j.a);S.rdy[e.u]=1;
        if(S.rdy[S.c]&&S.rdy[S.o]){S.ph='war';for(const u of P)for(const x of S.army[u])if(!S.pf[x.m]){const m=S.ms.get(x.m);S.pf[x.m]={u,hp:hpOf(m),max:hpOf(m)}}
          if(!alive(S,S.c).length||!alive(S,S.o).length){S.ph='end';S.w=alive(S,S.c).length?S.c:alive(S,S.o).length?S.o:''}}}
      else if(k==='trn'&&Number.isInteger(e.j.n)&&Array.isArray(e.j.x)&&e.u===(e.j.n%2?S.o:S.c)&&!T.has(e.j.n)&&e.j.n>=S.n)T.set(e.j.n,e.j.x.slice(0,12));
      drain()}
    return S}
  function army(S,u,a){const out=[],per={};let cost=0;for(const r of Array.isArray(a)?a.slice(0,12):[]){const t=r?.[0],m=String(r?.[1]||''),U=UT[t];if(!U)continue;
      if(cost+U.c>BUD||(per[m]|0)>=PER||!ownerOK(S,S.ms.get(m),u))continue;cost+=U.c;per[m]=(per[m]|0)+1;out.push({t,m,hp:U.hp})}return out}
  const dist=(S,a,b)=>{const x=S.idx.get(a),y=S.idx.get(b);return x==null||y==null?99:Math.abs(x-y)};
  /* tek atış: a=[birlik,'u',hedefBirlik] | [birlik,'m',mesaj] → isabet kaydı ya da null */
  function canHit(S,p,i,a){const A=(S.army[p]||[])[i];if(!A||A.hp<=0)return null;const U=UT[A.t],e=other(S,p);
    if(a[0]==='u'){const T=(S.army[e]||[])[a[1]];if(!T||T.hp<=0)return null;if(UT[T.t].fly&&!U.air)return null;if(dist(S,A.m,T.m)>U.r)return null;return{A,U,T,dmg:Math.max(1,U.d-(UT[T.t].ar?1:0))}}
    const F=S.pf[a[1]];if(!F||F.u!==e||F.hp<=0||dist(S,A.m,a[1])>U.r)return null;return{A,U,F,dmg:U.d*(U.pf||1)}}
  function act(S,p,x,n){if(!Array.isArray(x))return null;const i=x[0]|0;S.done=S.done||{};const key=n+':'+p+':'+i;if(S.done[key])return null;
    const h=canHit(S,p,i,x.slice(1));if(!h)return null;S.done[key]=1;const e=other(S,p),nm=u=>u===S.c?S.cn:S.on;
    const hit={n,p,i,k:x[1],ref:x[2],dmg:h.dmg,kill:0,brk:0,lost:[]};
    if(h.T){h.T.hp=Math.max(0,h.T.hp-h.dmg);hit.kill=h.T.hp<=0;S.log.push(`${nm(p)}: ${UT[h.A.t].n} → ${UT[h.T.t].n} −${h.dmg}${hit.kill?' · düştü':''}`)}
    else{h.F.hp=Math.max(0,h.F.hp-h.dmg);if(h.F.hp<=0){hit.brk=1;(S.army[e]||[]).forEach((u,j)=>{if(u.m===x[2]&&u.hp>0){u.hp=0;hit.lost.push(j)}})}
      S.log.push(`${nm(p)}: ${UT[h.A.t].n} → balon −${h.dmg}${hit.brk?` · KIRILDI${hit.lost.length?' ('+hit.lost.length+' birlik)':''}`:''}`)}
    S.hits.push(hit);if(!alive(S,e).length){S.ph='end';S.w=p}return hit}
  const clone=S=>{const c={...S,army:{},pf:{},log:S.log.slice(),hits:S.hits.slice(),done:{...(S.done||{})}};for(const k in S.army)c.army[k]=S.army[k].map(x=>({...x}));for(const k in S.pf)c.pf[k]={...S.pf[k]};return c};

  /* görünen savaş: bu sohbetteki en yeni (bitmişler kapatılınca listeye döner) */
  function cur(code){const bs=[...new Set(evs(code).filter(e=>e.j.k==='inv').sort((x,y)=>y.at-x.at).map(e=>e.b))];
    for(const b of bs.slice(0,6)){if(V.dis.includes(b))continue;const S=build(code,b);if(!S)continue;const part=S.c===me()||S.o===me(),age=Date.now()-S.last;
      if(S.ph==='inv'&&age>864e5)continue;if(S.ph!=='end'&&age>3*864e5)continue;if(S.ph==='end'&&age>6*36e5&&!part)continue;if(S.no&&S.c!==me())continue;return S}return null}
  /* ekranda gösterilen = kurulan durum + bu turda henüz gönderilmemiş kendi atışların */
  function view(code){let S=cur(code);if(!S)return null;const k=S.b+':'+S.n;if(V.key!==k){V.key=k;V.pend=[];V.sel=null}
    if(S.ph==='set'&&V.place.b!==S.b){V.place=[];V.place.b=S.b}
    if(V.pend.length&&S.ph==='war'&&turnOf(S)===me()){S=clone(S);for(const a of V.pend)act(S,me(),a,S.n)}return S}

  /* ── gönderme ── */
  function send(code,S,j){const id=S?S.b:newId(S);if(S?.ai||j.o===AI){const t=JSON.stringify(j);ev(code,{id,t,u:me(),at:Date.now(),mid:'l'+Math.random().toString(36).slice(2,12)});return}
    W().sendW(code,id,j)}
  const newId=()=>(Date.now().toString(36)+Math.random().toString(36).slice(2,8)).slice(0,14);
  function invite(code,u,n,ai){const id=newId(),j={k:'inv',o:ai?AI:u,on:ai?'Bilgisayar':String(n||'Rakip').slice(0,40),cn:String(W().myName()||'Biri').slice(0,40)};
    if(ai){const t=JSON.stringify(j);ev(code,{id,t,u:me(),at:Date.now(),mid:'l'+id});ev(code,{id,t:'{"k":"acc"}',u:AI,at:Date.now()+1,mid:'l'+id+'a'});return}
    W().sendW(code,id,j);say(`⚔️ ${j.on} çağrıldı — kabul edince ordunu kurarsın`)}

  /* ── bilgisayar ── */
  function aiArmy(code,S){const pool=msgsOf(code).filter(m=>!W().mine(m.u)).slice(-40);if(!pool.length)return[];
    const pf=pool.map(m=>[m,hpOf(m)+Math.random()*2]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0].id);
    const buy=[['t','g','a','a','a','a'],['u','g','a','a','a'],['t','t','a','a','a','a'],['u','t','a','a','a']][Math.random()*4|0],out=[],per={};let i=0;
    for(const t of buy){let k=0;while(k<pf.length&&(per[pf[(i+k)%pf.length]]|0)>=PER)k++;if(k>=pf.length)break;const m=pf[(i+k)%pf.length];per[m]=(per[m]|0)+1;out.push([t,m]);i++}return out}
  function aiTurn(S){const T=clone(S),x=[],e=other(T,AI);
    (T.army[AI]||[]).forEach((A,i)=>{if(A.hp<=0||T.ph!=='war')return;let best=null,bs=-1;
      (T.army[e]||[]).forEach((u,j)=>{const h=canHit(T,AI,i,['u',j]);if(!h)return;const s=(h.dmg>=u.hp?10+UT[u.t].c*2:h.dmg*2+UT[u.t].c)+Math.random();if(s>bs){bs=s;best=['u',j]}});
      for(const m in T.pf){const h=canHit(T,AI,i,['m',m]);if(!h)continue;const on=(T.army[e]||[]).filter(u=>u.m===m&&u.hp>0),val=on.reduce((a,u)=>a+UT[u.t].c,0),s=(h.dmg>=T.pf[m].hp?8+val*3:h.dmg+val)+Math.random();if(s>bs){bs=s;best=['m',m]}}
      if(best){const a=[i,...best];if(act(T,AI,a,T.n))x.push(a)}});return x}
  function aiTick(code){const S=cur(code);if(!S||!S.ai||S.c!==me()||V.busy)return;
    if(S.ph==='set'&&S.rdy[S.c]&&!S.rdy[AI]){V.busy=1;setTimeout(()=>{V.busy=0;ev(code,{id:S.b,t:JSON.stringify({k:'rdy',a:aiArmy(code,S)}),u:AI,at:Date.now(),mid:'l'+newId()})},600);return}
    if(S.ph==='war'&&turnOf(S)===AI){V.busy=1;setTimeout(()=>{V.busy=0;const T=cur(code);if(!T||T.ph!=='war'||turnOf(T)!==AI||T.n!==S.n)return;ev(code,{id:S.b,t:JSON.stringify({k:'trn',n:T.n,x:aiTurn(T)}),u:AI,at:Date.now(),mid:'l'+newId()})},900)}}

  /* ── görünüm: sohbet her çizildiğinde (chat.js paint → War.decorate) ── */
  function clear(L){const host=L?.closest('.ch-lw')?.parentNode;$$('.wr-st,.wr-bh',L||document).forEach(x=>x.remove());
    $$('.wr-pf,.wr-slot,.wr-tg,.wr-me,.wr-en,.wr-c1,.wr-c2,.wr-br',L||document).forEach(x=>x.classList.remove('wr-pf','wr-slot','wr-tg','wr-me','wr-en','wr-c1','wr-c2','wr-br'));
    if(!on()){$$('.wr-pan').forEach(x=>x.remove());$$('.wr-on').forEach(x=>x.classList.remove('wr-on','wr-nar'))}}
  function decorate(code,L){V.code=code;clear(L);if(!on()||!L||!L.isConnected)return;const lw=L.closest('.ch-lw');if(!lw)return;
    lw.classList.add('wr-on');lw.classList.toggle('wr-nar',lw.clientWidth<700);
    let pan=$('.wr-pan',lw);if(!pan){pan=document.createElement('aside');pan.className='wr-pan';pan.setAttribute('aria-label','Mesaj Savaşı');lw.append(pan)}
    const S=view(code),my=me();paint(pan,code,S);if(!S)return;
    const els=new Map($$('.ch-m[data-id]',L).map(e=>[e.dataset.id,e]));const part=S.c===my||S.o===my,meSide=part?my:S.c;
    if(S.ph==='set'&&part&&!S.rdy[my]){const per={};V.place.forEach(([t,m])=>per[m]=(per[m]||[]).concat(t));
      for(const [id,e] of els){const m=S.ms.get(id);if(!ownerOK(S,m,my))continue;e.classList.add('wr-slot');if(per[id])stack(e,per[id].map((t,i)=>({t,hp:UT[t].hp,k:'p:'+id+':'+i})),'me')}return}
    if(S.ph!=='war'&&S.ph!=='end')return;
    const myT=S.ph==='war'&&turnOf(S)===my,sel=myT&&V.sel!=null?V.sel:null;
    for(const id in S.pf){const e=els.get(id);if(!e)continue;const F=S.pf[id],side=F.u===meSide?'me':'en',r=F.hp/F.max;
      e.classList.add('wr-pf','wr-'+side);if(F.hp<=0)e.classList.add('wr-br');else if(r<=.4)e.classList.add('wr-c2');else if(r<1)e.classList.add('wr-c1');
      const bw=$('.ch-bw',e);if(bw)bw.insertAdjacentHTML('beforeend',`<div class="wr-bh" role="img" aria-label="Balon ${F.hp}/${F.max}"><i style="--w:${Math.round(r*100)}%"></i><span>${F.hp>0?F.hp+'/'+F.max:'kırıldı'}</span></div>`);
      const us=[];(S.army[F.u]||[]).forEach((u,i)=>{if(u.m===id)us.push({...u,k:F.u+':'+i,i,own:F.u})});
      stack(e,us.map(u=>{const c=[];if(u.own===my&&myT){if(u.hp>0&&!S.done?.[S.n+':'+my+':'+u.i])c.push('wr-ok');else c.push('wr-dn')}
        if(sel!=null&&u.own!==my&&u.hp>0&&canHit(S,my,sel,['u',u.i]))c.push('wr-tg');if(sel===u.i&&u.own===my)c.push('wr-sel');return{...u,c}}),side);
      if(sel!=null&&F.u!==my&&canHit(S,my,sel,['m',id]))e.classList.add('wr-tg')}}
  function stack(e,us,side){const bw=$('.ch-bw',e);if(!bw||!us.length)return;
    bw.insertAdjacentHTML('beforeend',`<div class="wr-st ${side}">${us.map(u=>`<button type="button" class="wr-u wr-${u.t}${u.hp<=0?' wr-x':''} ${(u.c||[]).join(' ')}" data-wu="${esc(u.k)}" aria-label="${UT[u.t].n}, can ${u.hp}/${UT[u.t].hp}" title="${UT[u.t].n} · can ${u.hp}/${UT[u.t].hp} · hasar ${UT[u.t].d} · menzil ${UT[u.t].r>50?'sınırsız':UT[u.t].r}">${icon(u.t)}<i style="--h:${u.hp/UT[u.t].hp}"></i></button>`).join('')}</div>`)}

  function paint(pan,code,S){const my=me(),dm=W().isDM(code),h=[];const nm=u=>u===S?.c?S.cn:S?.on;
    h.push(`<header class="wr-h"><b>⚔️ Mesaj Savaşı</b><button type="button" class="wr-x" data-wa="off" aria-label="Savaş modunu kapat" title="Modu kapat — sohbet eski hâline döner">✕</button></header>`);
    if(!S){h.push(`<p class="wr-p">Askerlerini <b>kendi mesajlarına</b> yerleştir, sırayla ateş et. Rakibin balonlarını kır — üstündeki birlikler de gider. Birliği kalmayan kaybeder.</p>`);
      if(dm){const o=W().opponent(code);if(o?.u)h.push(`<button type="button" class="wr-btn pri" data-wa="inv" data-u="${esc(o.u)}" data-n="${esc(o.n||'Arkadaşın')}">⚔️ ${esc(o.n||'Arkadaşına')} meydan oku</button>`)}
      else{const pp=W().people().slice(0,8);h.push(`<small class="wr-k">Rakip seç</small>`+(pp.length?`<div class="wr-pp">${pp.map(([u,n])=>`<button type="button" class="wr-btn" data-wa="inv" data-u="${esc(u)}" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>`:'<p class="wr-p sm">Grupta henüz başka yazan yok.</p>'))}
      h.push(`<button type="button" class="wr-btn" data-wa="ai">🤖 Bilgisayara karşı</button>`)}
    else if(S.ph==='inv'){if(S.c===my)h.push(`<p class="wr-p">${esc(S.on)} cevap veriyor…</p><button type="button" class="wr-btn" data-wa="x">Daveti geri al</button>`);
      else if(S.o===my)h.push(`<p class="wr-p"><b>${esc(S.cn)}</b> seni savaşa çağırdı.</p><div class="wr-row"><button type="button" class="wr-btn pri" data-wa="acc">Kabul et</button><button type="button" class="wr-btn" data-wa="no">Reddet</button></div>`);
      else h.push(`<p class="wr-p">${esc(S.cn)}, ${esc(S.on)}'i çağırdı.</p>`)}
    else if(S.ph==='set'){const part=S.c===my||S.o===my;
      if(part&&!S.rdy[my]){const used=V.place.reduce((a,[t])=>a+UT[t].c,0),own=msgsOf(code).some(m=>ownerOK(S,m,my));
        h.push(`<div class="wr-bud"><span>Ordunu kur</span><b>${BUD-used}<small>/${BUD}</small></b></div><div class="wr-cards">${Object.entries(UT).map(([k,U])=>`<button type="button" class="wr-card${V.pick===k?' on':''}" data-wa="pick" data-t="${k}" aria-pressed="${V.pick===k}"${used+U.c>BUD?' disabled':''}><span class="wr-ci wr-${k}">${icon(k)}</span><b>${U.n}</b><em>${U.c}</em><small>♥${U.hp} · ✦${U.d} · ↔${U.r>50?'∞':U.r}</small><small class="wr-ii">${U.i}</small></button>`).join('')}</div>
          <p class="wr-p sm">${own?'Kart seç → <b>kendi mesajına</b> dokun. Birliğe dokun → geri al. Balon başına en çok 3.':'Önce birkaç mesaj yaz — balonların senin üssün.'}</p>
          <div class="wr-row"><button type="button" class="wr-btn pri" data-wa="rdy"${V.place.length?'':' disabled'}>Hazırım</button><button type="button" class="wr-btn" data-wa="x">Vazgeç</button></div>`)}
      else h.push(`<p class="wr-p">${part?'Ordun hazır. ':''}${esc(S.rdy[S.c]?S.on:S.cn)} ordusunu kuruyor…</p>`+(part?'<button type="button" class="wr-btn" data-wa="x">Vazgeç</button>':''))}
    else if(S.ph==='war'){const t=turnOf(S),myT=t===my,part=S.c===my||S.o===my,ma=alive(S,part?my:S.c).length,ea=alive(S,part?other(S,my):S.o).length;
      h.push(`<div class="wr-tn${myT?' me':''}"><b>${myT?'Sıra sende':esc(nm(t))+' oynuyor…'}</b><small>Tur ${S.n+1}</small></div><div class="wr-sc"><span class="me">${part?'Sen':esc(S.cn)} <b>${ma}</b></span><span class="en">${part?esc(nm(other(S,my))):esc(S.on)} <b>${ea}</b></span></div>`);
      if(myT){const left=alive(S,my).filter(u=>!S.done?.[S.n+':'+my+':'+S.army[my].indexOf(u)]).length;
        if(V.sel!=null){const A=S.army[my][V.sel];h.push(`<p class="wr-p sm"><b>${UT[A.t].n}</b> seçili — parlayan hedefe dokun. ${UT[A.t].i}.</p>`)}
        else h.push(`<p class="wr-p sm">Birliğine dokun → parlayan hedefe dokun. Her birlik turda bir kez ateş eder.</p>`);
        h.push(`<button type="button" class="wr-btn pri" data-wa="end">${left?`Turu bitir · ${left} birlik bekliyor`:'Turu bitir'}</button>`)}
      h.push(logH(S));if(part)h.push(`<button type="button" class="wr-lnk" data-wa="x">Pes et</button>`)}
    else{const part=S.c===my||S.o===my,won=S.w===my;
      h.push(`<div class="wr-end${won?' won':''}"><b>${S.no?'Davet reddedildi':!S.w?'Savaş bitti':part?(won?'🏆 Kazandın!':'Kaybettin'):esc(nm(S.w))+' kazandı'}</b>${S.q&&S.w?`<small>${esc(nm(S.q))} pes etti</small>`:''}</div>`+logH(S)+
        `<div class="wr-row">${part&&!S.no?`<button type="button" class="wr-btn pri" data-wa="re">Rövanş</button>`:''}<button type="button" class="wr-btn" data-wa="dis">Kapat</button></div>`)}
    pan.innerHTML=h.join('');pan.dataset.ph=S?.ph||'lobi';if(S)aiTick(code)}
  const logH=S=>S.log.length?`<ol class="wr-log">${S.log.slice(-5).reverse().map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:'';

  /* ── etkileşim (yakalama aşaması: sadece savaş işi olan tıklamaları yutar) ── */
  function eat(e){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation()}
  document.addEventListener('click',e=>{if(!on())return;const pan=e.target.closest('.wr-pan');if(pan){panClick(e,pan);return}
    const L=W()?.listEl();if(!L||!L.contains(e.target))return;const code=W().code(),S=view(code);if(!S)return;const my=me(),wu=e.target.closest('[data-wu]'),row=e.target.closest('.ch-m[data-id]');
    if(S.ph==='set'&&!S.rdy[my]&&(S.c===my||S.o===my)){
      if(wu){const [,m,i]=wu.dataset.wu.split(':');let n=-1;V.place=Object.assign(V.place.filter(([t,x])=>!(x===m&&++n===+i)),{b:V.place.b});eat(e);W().repaint();return}
      if(row&&row.classList.contains('wr-slot')&&V.pick){eat(e);const id=row.dataset.id,used=V.place.reduce((a,[t])=>a+UT[t].c,0);
        if(used+UT[V.pick].c>BUD){say('Bütçe yetmiyor — bir birliği geri al ya da daha ucuzunu seç');return}
        if(V.place.filter(([,m])=>m===id).length>=PER){say('Bir balona en çok 3 birlik');return}V.place.push([V.pick,id]);boom(row,0);W().repaint()}return}
    if(S.ph!=='war'||turnOf(S)!==my)return;
    if(wu){const [u,i]=wu.dataset.wu.split(':');eat(e);
      if(u===my){const A=S.army[my][+i];if(A.hp<=0||S.done?.[S.n+':'+my+':'+i]){say(A.hp<=0?'Bu birlik düştü':'Bu birlik bu turda ateş etti');return}V.sel=V.sel===+i?null:+i;W().repaint();return}
      if(V.sel!=null)fire(code,S,['u',+i],wu);else say('Önce kendi birliğine dokun');return}
    if(row&&S.pf[row.dataset.id]&&S.pf[row.dataset.id].u!==my&&V.sel!=null){eat(e);fire(code,S,['m',row.dataset.id],row)}},true);
  document.addEventListener('dblclick',e=>{if(on()&&e.target.closest('.wr-st,.wr-pan'))eat(e)},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&on()&&V.sel!=null){V.sel=null;W()?.repaint()}});
  function fire(code,S,tg,el){const my=me(),i=V.sel,h=canHit(S,my,i,tg);if(!h){say(tg[0]==='u'&&UT[S.army[other(S,my)][tg[1]]?.t]?.fly&&!UT[S.army[my][i].t].air?'Uçağı sadece asker ve uçak vurabilir':'Menzil dışında — daha yakın bir birlik seç');return}
    const a=[i,...tg],src=$(`[data-wu="${my}:${i}"]`);V.pend.push(a);V.sel=null;
    const T=clone(S);const hit=act(T,my,a,T.n);anim(src,el,hit,()=>{W().repaint();const left=alive(T,my).filter((u)=>!T.done?.[T.n+':'+my+':'+T.army[my].indexOf(u)]).length;if(T.ph==='end'||!left)endTurn(code)})}
  function endTurn(code){const S=cur(code);if(!S||S.ph!=='war'||turnOf(S)!==me())return;const x=V.pend.slice();V.pend=[];V.sel=null;send(code,S,{k:'trn',n:S.n,x})}
  function panClick(e,pan){const b=e.target.closest('[data-wa]');if(!b)return;const a=b.dataset.wa,code=W().code(),S=cur(code),my=me();
    if(a==='off'){setOn(false);return}
    if(a==='inv'){invite(code,b.dataset.u,b.dataset.n);return}
    if(a==='ai'){if(!msgsOf(code).some(m=>!W().mine(m.u))){say('Bilgisayarın üssü olacak başka mesaj yok — önce birinin yazması lazım');return}
      if(!msgsOf(code).some(m=>W().mine(m.u))){say('Önce birkaç mesaj yaz — balonların senin üssün');return}invite(code,'',0,1);return}
    if(!S)return;
    if(a==='acc'){send(code,S,{k:'acc'});return}
    if(a==='no'){send(code,S,{k:'no'});return}
    if(a==='x'){send(code,S,{k:'x'});return}
    if(a==='pick'){V.pick=b.dataset.t;W().repaint();return}
    if(a==='rdy'){if(!V.place.length)return;send(code,S,{k:'rdy',a:V.place.map(([t,m])=>[t,m])});V.place=[];return}
    if(a==='end'){endTurn(code);return}
    if(a==='dis'){V.dis.push(S.b);V.dis=V.dis.slice(-60);put('toplanti:warx',V.dis);W().repaint();return}
    if(a==='re'){V.dis.push(S.b);put('toplanti:warx',V.dis);const o=other(S,my);invite(code,o,o===S.c?S.cn:S.on,S.ai);return}}

  /* ── hareket: mermi → isabet, rakibin turu gelince sırayla oynatılır ── */
  function anim(src,dst,hit,done){if(RM()||!src||!dst||!hit){boom(dst,hit);done?.();return}
    const a=src.getBoundingClientRect(),b=(dst.querySelector?.('.ch-b')||dst).getBoundingClientRect(),s=document.createElement('i');s.className='wr-shot';document.body.append(s);
    const x0=a.left+a.width/2,y0=a.top+a.height/2,x1=b.left+b.width/2,y1=b.top+b.height/2,mx=(x0+x1)/2,my=Math.min(y0,y1)-60;
    s.animate([{translate:`${x0}px ${y0}px`,scale:.6},{translate:`${mx}px ${my}px`,scale:1},{translate:`${x1}px ${y1}px`,scale:.8}],{duration:420,easing:'cubic-bezier(.3,.1,.6,1)'}).finished.then(()=>{s.remove();boom(dst,hit);setTimeout(()=>done?.(),hit?.brk?420:180)},()=>{s.remove();done?.()})}
  function boom(el,hit){if(!el)return;sfx(hit);if(RM())return;const t=el.querySelector?.('.ch-b')||el;
    t.animate([{translate:'0 0'},{translate:'-5px 0'},{translate:'4px 0'},{translate:'-2px 0'},{translate:'0 0'}],{duration:hit?.brk?520:260});
    if(hit){const r=t.getBoundingClientRect(),d=document.createElement('b');d.className='wr-dmg'+(hit.brk?' brk':'');d.textContent=hit.brk?'KIRILDI!':'−'+hit.dmg;d.style.left=r.left+r.width/2+'px';d.style.top=r.top+'px';document.body.append(d);
      d.animate([{opacity:0,translate:'-50% 0',scale:.7},{opacity:1,translate:'-50% -18px',scale:1.1,offset:.25},{opacity:0,translate:'-50% -44px',scale:1}],{duration:900,easing:'ease-out'}).finished.then(()=>d.remove(),()=>d.remove())}}
  let AC=null;function sfx(hit){try{if(typeof Bil!=='undefined'&&Bil.cfg&&!Bil.cfg().on)return;AC=AC||new AudioContext();const t=AC.currentTime,n=AC.createBufferSource(),buf=AC.createBuffer(1,AC.sampleRate*.4,AC.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,hit?.brk?1.4:3);n.buffer=buf;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=hit?.brk?1600:900;const g=AC.createGain();g.gain.value=hit?.brk?.5:hit?.3:.12;n.connect(f).connect(g).connect(AC.destination);n.start(t)}catch{}}
  /* rakibin turu geldiyse isabetleri sırayla oynat (yeniden çizimden sonra) */
  function replay(code){const S=cur(code);if(!S)return;const my=me(),k=S.b,seen=V.seenN[k];V.seenN[k]=S.hits.length;if(seen==null||S.hits.length<=seen)return;
    const l=S.hits.slice(seen).filter(h=>h.p!==my);let i=0;const L=W()?.listEl();const next=()=>{const h=l[i++];if(!h||!L)return;
      const src=$(`[data-wu="${h.p}:${h.i}"]`,L),e=other(S,h.p),dst=h.k==='u'?$(`[data-wu="${e}:${h.ref}"]`,L):$(`.ch-m[data-id="${CSS.escape(String(h.ref))}"]`,L);anim(src,dst,h,()=>setTimeout(next,120))};next()}

  function setOn(v){put('toplanti:war:on',v?1:0);if(!v){V.sel=null;V.pend=[];clear(document.querySelector('.ch-list'));$$('.wr-shot,.wr-dmg').forEach(x=>x.remove())}
    else say('⚔️ Savaş modu açık — sağdaki panelden başla. Kapatınca sohbet eski hâline döner.');W()?.repaint()}
  return{ev,decorate(code,L){try{decorate(code,L);if(on())setTimeout(()=>replay(code),30)}catch(e){console.warn('savaş',e)}},toggle:()=>setOn(!on()),get on(){return on()},setOn,UT,_build:build,_cur:cur}})();
window.War=War;
