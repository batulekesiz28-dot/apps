/* Toplantı — sohbette mini oyunlar (Games): XOX, Dört Bağla, Taş Kağıt Makas, Kibrit (Nim), Kutu Kapmaca.
   Kibrit: b = 4 sıranın kalan kibrit sayısı ("1357"); bir sıradan istediğin kadar al; SON kibriti alan kaybeder.
   Kutu Kapmaca: 4×4 nokta; b = 24 çizgi (0–11 yatay r*3+c, 12–23 dikey 12+r*4+c; '.' boş, '0'/'1' çizen) + 9 kare (sahibi);
   kareyi kapatan bir daha oynar, çok kare alan kazanır (9 kare → berabere olmaz).
   Oyun bir mesajdır: k:'game', g:{t tür, p:[uidA,uidB], n:[adA,adB], b tahta, x sıra (0|1), w kazanan uid | 'd' berabere | '', sc skor, m seçimler (TKM)}.
   Hamle = aynı mesajın g alanını Firestore işlemiyle (transaction) güncellemek → iki tarafta da anında görünür (Chat.gameTx).
   Grupta ikinci oyuncu “Katıl”a basan ilk kişi olur. Bitince kazanan kartta kalır; sohbetin skoru = en son biten oyunun sc'si
   (her sonuç bir öncekinin üstüne eklenir: {uid: galibiyet, d: berabere}). Global const (window'a yazılmaz); chat.js'ten sonra yüklenir. */
const Games=(()=>{
  const T={xox:{n:'XOX',d:'Üç taşı yan yana diz',ic:'⭕',b:'.........'},c4:{n:'Dört Bağla',d:'Dört taşı hizala',ic:'🔴',b:'.'.repeat(42)},tkm:{n:'Taş Kağıt Makas',d:'İkiniz aynı anda seçin',ic:'✊',b:''},
    nim:{n:'Kibrit',d:'Sırayla kibrit al — sonuncuyu alan kaybeder',ic:'🔥',b:'1357'},dab:{n:'Kutu Kapmaca',d:'Çizgi çek, kareyi kapatan alır',ic:'🟦',b:'.'.repeat(33)}};
  /* kutu kapmaca: karenin 4 kenarı */
  const DAB=[0,1,2,3,4,5,6,7,8].map(k=>{const r=Math.floor(k/3),c=k%3;return[r*3+c,(r+1)*3+c,12+r*4+c,12+r*4+c+1]});
  const K={r:['✊','Taş'],p:['✋','Kağıt'],s:['✌️','Makas']},BEAT={r:'s',p:'r',s:'p'};
  const L3=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const me=()=>Chat.uid,clone=g=>JSON.parse(JSON.stringify(g||{}));
  function xoxWin(b){for(const [a,c,d] of L3)if(b[a]!=='.'&&b[a]===b[c]&&b[a]===b[d])return[b[a],[a,c,d]];return b.includes('.')?null:['d',[]]}
  function c4Win(b){const at=(r,c)=>r>=0&&r<6&&c>=0&&c<7?b[r*7+c]:'';
    for(let r=0;r<6;r++)for(let c=0;c<7;c++){const v=at(r,c);if(v==='.')continue;
      for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){const L=[0,1,2,3].map(k=>[r+dr*k,c+dc*k]);if(L.every(([y,x])=>at(y,x)===v))return[v,L.map(([y,x])=>y*7+x)]}}
    return b.includes('.')?null:['d',[]]}
  const mark=(t,i)=>t==='xox'?'XO'[i]:'RY'[i];
  const valid=g=>g&&T[g.t]&&Array.isArray(g.p)&&g.p.length===2&&Array.isArray(g.n);
  /* skor: sohbetteki en son biten oyunun sc'si (bu oyun hariç) */
  function lastScore(code,exceptId){let best=null;for(const m of Chat.msgs(code))if(m.k==='game'&&m.id!==exceptId&&valid(m.g)&&m.g.w&&m.g.sc&&(!best||m.at>best.at))best=m;return best?clone(best.g.sc):{}}
  function finish(code,id,g,w){g.w=w;const sc=lastScore(code,id);if(w==='d')sc.d=(sc.d|0)+1;else sc[w]=(sc[w]|0)+1;
    const keep=Object.keys(sc).filter(k=>k!=='d').sort((a,b)=>sc[b]-sc[a]).slice(0,8);g.sc=Object.fromEntries([...keep.map(k=>[k,sc[k]]),...(sc.d?[['d',sc.d]]:[])]);return g}

  /* ── yeni oyun ── */
  function create(code,t,opp){const o=opp||Chat.opponent(code);const g={t,p:[me(),o?.u||''],n:[Chat.myName().slice(0,40),(o?.n||'').slice(0,40)],b:T[t].b,x:0,w:''};if(t==='tkm')g.m={};
    Chat.send(code,`🎮 ${T[t].n} — oynamak için dokun`,null,{k:'game',g});Bil?.play?.('sent')}
  function picker(anchor,code){const p=Chat.pop(`<div class="gm-pk" role="menu" aria-label="Oyun seç"><div class="gm-pkh">Mini oyunlar</div>${Object.entries(T).map(([k,v])=>`<button role="menuitem" data-gnew="${k}"><span class="gm-pki">${v.ic}</span><span><b>${v.n}</b><small>${v.d}</small></span></button>`).join('')}<p class="gm-pkn">Kim kazanırsa sohbette skora yazılır 🏆</p>${typeof Mayin==='object'?`<div class="gm-pkh gm-pks">Tek kişilik</div><button role="menuitem" data-gsolo="mayin"><span class="gm-pki">💣</span><span><b>Mayın Tarlası</b><small>Klasik kurallar · bayrak, akor, rekor süre</small></span></button>`:''}</div>`,anchor,'gm-pop');
    p.addEventListener('click',e=>{const s=e.target.closest('[data-gsolo]');if(s){Chat.closePop();Mayin.open();return}const b=e.target.closest('[data-gnew]');if(!b)return;Chat.closePop();create(code,b.dataset.gnew)});setTimeout(()=>p.querySelector('[data-gnew]')?.focus(),30);return p}

  /* ── hamleler (saf: g → yeni g ya da null) ── */
  const seat=g=>g.p.indexOf(me());
  function join(g){if(g.p[1]||g.p[0]===me())return null;g.p[1]=me();g.n[1]=Chat.myName().slice(0,40);return g}
  function move(code,id,g,i){const s=seat(g);if(g.w||s<0||!g.p[1]||g.x!==s)return null;
    if(g.t==='xox'){if(g.b[i]!=='.')return null;g.b=g.b.slice(0,i)+mark('xox',s)+g.b.slice(i+1);const r=xoxWin(g.b);if(r)return finish(code,id,g,r[0]==='d'?'d':g.p['XO'.indexOf(r[0])])}
    else if(g.t==='c4'){let r=-1;for(let y=5;y>=0;y--)if(g.b[y*7+i]==='.'){r=y;break}if(r<0)return null;const k=r*7+i;g.b=g.b.slice(0,k)+mark('c4',s)+g.b.slice(k+1);const w=c4Win(g.b);if(w)return finish(code,id,g,w[0]==='d'?'d':g.p['RY'.indexOf(w[0])])}
    else if(g.t==='nim'){const r=Math.floor(i/8),j=i%8,n=+g.b[r];if(!(r>=0&&r<4)||!(j>=0&&j<n))return null;g.b=g.b.slice(0,r)+j+g.b.slice(r+1);
      if(/^0+$/.test(g.b))return finish(code,id,g,g.p[1-s])} /* sonuncuyu alan kaybeder */
    else if(g.t==='dab'){if(!(i>=0&&i<24)||g.b[i]!=='.')return null;const ch=String(s);let b=g.b.slice(0,i)+ch+g.b.slice(i+1),got=0;
      DAB.forEach((e,k)=>{if(b[24+k]==='.'&&e.every(x=>b[x]!=='.')){b=b.slice(0,24+k)+ch+b.slice(25+k);got++}});g.b=b;
      if(!b.slice(0,24).includes('.')){const a=[...b.slice(24)].filter(x=>x==='0').length;return finish(code,id,g,a>4?g.p[0]:g.p[1])}
      if(got)return g} /* kare kapattı → sıra yine onda */
    else return null;
    g.x=1-s;return g}
  function pick(code,id,g,v){const s=seat(g);if(g.w||s<0||!g.p[1]||!K[v])return null;g.m={...(g.m||{})};if(g.m[me()])return null;g.m[me()]=v;
    const a=g.m[g.p[0]],b=g.m[g.p[1]];if(a&&b)return finish(code,id,g,a===b?'d':BEAT[a]===b?g.p[0]:g.p[1]);return g}
  function act(code,id,fn){return Chat.gameTx(code,id,g=>valid(g)?fn(clone(g)):null)}

  /* ── kart ── */
  /* son çizilen tahta (oyun başına): sohbet listesi her değişiklikte baştan çizildiği için animasyon SADECE yeni konan taşta oynar
     — yoksa her yeniden çizimde bütün taşlar yeniden düşüyor, oyun baştan başlıyor gibi görünüyordu */
  const DRAWN=new Map();
  function card(m,code){const g=m.g;if(!valid(g))return`<span class="ch-t">${esc(m.t)}</span>`;
    const pv=DRAWN.get(m.id);DRAWN.set(m.id,{b:g.b,w:g.w});const nw=i=>pv&&pv.b[i]!==g.b[i]?' nw':'';
    const s=seat(g),you=s>=0,wait=!g.p[1],nm=i=>g.p[i]===me()?'Sen':esc(g.n[i]||'Rakip'),done=!!g.w;
    let st;if(wait)st=g.p[0]===me()?'Rakip bekleniyor…':`${nm(0)} meydan okuyor`;
      else if(done)st=g.w==='d'?'Berabere 🤝':g.w===me()?'🏆 Kazandın!':`🏆 ${esc(g.n[g.p.indexOf(g.w)]||'Rakip')} kazandı`;
      else if(g.t==='tkm')st=you?(g.m?.[me()]?'Seçtin ✓ — rakip seçiyor…':'Seçimini yap'):'Seçiyorlar…';
      else st=you&&g.x===s?'Sıra sende':`${nm(g.x)} oynuyor…`;
    const myTurn=you&&!done&&!wait&&g.x===s;let board='';
    if(g.t==='xox'){const r=xoxWin(g.b),win=new Set(r?.[1]||[]);
      board=`<div class="gm-b gm-xox" role="grid" aria-label="XOX tahtası">${[...g.b].map((c,i)=>`<button data-gm="mv" data-i="${i}" class="${c==='X'?'x':c==='O'?'o':''}${c!=='.'?nw(i):''}${win.has(i)?' w':''}" ${myTurn&&c==='.'?'':'disabled'} aria-label="${c==='.'?'Boş kare '+(i+1):c+' '+(i+1)}">${c==='X'?'✕':c==='O'?'◯':''}</button>`).join('')}</div>`}
    else if(g.t==='c4'){const r=c4Win(g.b),win=new Set(r?.[1]||[]);
      /* her sütun tek düğme (büyük dokunma alanı), içinde 6 taş */
      board=`<div class="gm-b gm-c4" aria-label="Dört Bağla tahtası">${[0,1,2,3,4,5,6].map(c=>`<button data-gm="mv" data-i="${c}" ${myTurn&&g.b[c]==='.'?'':'disabled'} aria-label="Sütun ${c+1}">${[0,1,2,3,4,5].map(r=>{const k=r*7+c,v=g.b[k];return`<i class="${v==='R'?'r':v==='Y'?'y':''}${v!=='.'?nw(k):''}${win.has(k)?' w':''}"></i>`}).join('')}</button>`).join('')}</div>`}
    else if(g.t==='nim'){const left=[...g.b].reduce((a,x)=>a+ +x,0);
      board=`<div class="gm-b gm-nim" aria-label="Kibrit: ${left} kibrit kaldı">${[1,3,5,7].map((mx,r)=>`<div class="gm-nr">${Array.from({length:mx},(_,j)=>{const on=j<+g.b[r],was=pv&&j<+pv.b[r];
          return on?`<button data-gm="mv" data-i="${r*8+j}" ${myTurn?'':'disabled'} aria-label="${r+1}. sıradan ${+g.b[r]-j} kibrit al"><i></i></button>`:`<span class="gone${was?' nw':''}"><i></i></span>`}).join('')}</div>`).join('')}<p class="gm-nl">${left} kibrit kaldı · son kibriti alan kaybeder</p></div>`}
    else if(g.t==='dab'){const cls=v=>v==='0'?' a':v==='1'?' b':'',cnt=k=>[...g.b.slice(24)].filter(x=>x===k).length;let cells='';
      for(let y=0;y<7;y++)for(let x=0;x<7;x++){const ev=y%2===0,ex=x%2===0;
        if(ev&&ex)cells+='<i class="d"></i>';
        else if(ev){const k=(y/2)*3+(x-1)/2,v=g.b[k];cells+=v==='.'?`<button class="h" data-gm="mv" data-i="${k}" ${myTurn?'':'disabled'} aria-label="Yatay çizgi ${k+1}"></button>`:`<b class="h${cls(v)}${nw(k)}"></b>`}
        else if(ex){const k=12+((y-1)/2)*4+x/2,v=g.b[k];cells+=v==='.'?`<button class="v" data-gm="mv" data-i="${k}" ${myTurn?'':'disabled'} aria-label="Dikey çizgi ${k-11}"></button>`:`<b class="v${cls(v)}${nw(k)}"></b>`}
        else{const k=24+((y-1)/2)*3+(x-1)/2,v=g.b[k];cells+=`<span class="q${cls(v)}${v!=='.'?nw(k):''}">${v==='.'?'':esc((g.n[+v]||'?').trim().charAt(0).toUpperCase())}</span>`}}
      board=`<div class="gm-b gm-dab" aria-label="Kutu Kapmaca">${cells}</div><p class="gm-nl"><span class="gm-da">${nm(0)} ${cnt('0')}</span> · <span class="gm-db">${nm(1)} ${cnt('1')}</span></p>`}
    else{const a=g.m?.[g.p[0]],b=g.m?.[g.p[1]];
      board=done?`<div class="gm-tr${pv&&!pv.w?' nw':''}"><span><i>${K[a]?.[0]||'?'}</i><small>${nm(0)}</small></span><b>vs</b><span><i>${K[b]?.[0]||'?'}</i><small>${nm(1)}</small></span></div>`
        :`<div class="gm-tk">${Object.entries(K).map(([k,[e,n]])=>`<button data-gm="pk" data-v="${k}" class="${g.m?.[me()]===k?'on':''}" ${you&&!wait&&!g.m?.[me()]?'':'disabled'} aria-label="${n}"><i>${e}</i><small>${n}</small></button>`).join('')}</div>`}
    const sc=done&&g.sc?Object.entries(g.sc).filter(([k])=>k==='d'||g.p.includes(k)).map(([k,v])=>k==='d'?`Berabere ${v}`:`${k===me()?'Sen':esc(g.n[g.p.indexOf(k)]||'')} ${v}`).join(' · '):'';
    const foot=wait&&g.p[0]!==me()?`<button class="gm-go" data-gm="join">Katıl ve oyna</button>`:done&&you?`<button class="gm-go" data-gm="again">Rövanş</button>`:'';
    return`<div class="gm-c gm-t-${g.t}${done?' done':''}${myTurn||you&&g.t==='tkm'&&!done&&!wait&&!g.m?.[me()]?' turn':''}" data-gid="${esc(m.id)}" data-code="${esc(code)}">
      <div class="gm-h"><span class="gm-i" aria-hidden="true">${T[g.t].ic}</span><span class="gm-ht"><b>${T[g.t].n}</b><small aria-live="polite">${st}</small></span></div>${board}
      ${sc||foot?`<div class="gm-f">${sc?`<span class="gm-sc">🏆 ${sc}</span>`:''}${foot}</div>`:''}</div>`}

  /* ── olaylar ── */
  document.addEventListener('click',e=>{const b=e.target.closest('[data-gm]');if(!b||b.disabled)return;const c=b.closest('.gm-c');if(!c)return;
    const id=c.dataset.gid,code=c.dataset.code,k=b.dataset.gm;e.stopPropagation();
    if(k==='join')act(code,id,g=>join(g));
    else if(k==='mv')act(code,id,g=>move(code,id,g,+b.dataset.i));
    else if(k==='pk')act(code,id,g=>pick(code,id,g,b.dataset.v));
    else if(k==='again'){const m=Chat.msgs(code).find(x=>x.id===id);if(!m)return;const g=m.g,o=g.p.find(x=>x!==me());create(code,g.t,{u:o,n:g.n[g.p.indexOf(o)]})}},true);
  /* sıra sana geçince yumuşak ses */
  function changed(code,m,old){if(!valid(m.g)||!valid(old?.g))return;const g=m.g,o=old.g,s=seat(g);if(s<0)return;
    const turn=!g.w&&g.p[1]&&g.x===s&&(o.x!==s||!o.p[1]),end=g.w&&!o.w;
    if((turn||end)&&typeof Bil!=='undefined')Bil.play(end?(g.w===me()?'join':g.w==='d'?'soft':'leave'):'soft');
    if(end&&g.w===me()&&document.visibilityState==='visible')try{toast('🏆 Kazandın! Skor sohbete yazıldı')}catch{}}
  return{card,picker,create,changed,T}})();
