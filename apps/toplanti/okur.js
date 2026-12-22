/* ── Gönderi okuyucu (2026-12-23b, kullanıcı: “tam boyuta alınca ya da yorumları açınca hâlâ siteye atıyor, her işimi önizlemeden halledebileyim”) ──
   Reddit ve X'in resmî gömme kutusunun HER yeri siteye bağlantıdır; yorum da göstermez. Bu yüzden gönderi + yorumlar burada kendi görünümümüzle çizilir.
   Okur.frame(v, yedek) → Sosyal.frame'in kullandığı kutu. Veri (anahtarsız, tarayıcıdan): Reddit → reddit .json, olmazsa Arctic Shift arşivi; X → FxTwitter v2 conversation.
   İkisi de gelmezse `yedek()` = resmî gömme kutusu. Hepsi `esc`'den geçer; site HTML'i sayfaya hiç konmaz.
   Okur.big(resimler, i) = resmi tam ekranda büyüt (dokun: yakınlaş, kaydır/ok: sonraki, Esc/geri: kapat). ── */
const Okur=(()=>{
  const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),dec=t=>String(t??'').replace(/&(amp|lt|gt|quot|#39|#x200B|nbsp);/g,(m,k)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'",'#x200B':'',nbsp:' '}[k]));
  const ok=v=>!!v&&(v.p==='rd'||v.p==='x'&&!!v.tid),url=u=>{u=dec(u||'');return/^https?:\/\/[^\s"<>]+$/i.test(u)?u:''},RM=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  const NF=new Intl.NumberFormat('tr',{notation:'compact',maximumFractionDigits:1}),nf=n=>NF.format(+n||0);
  const ago=s=>{const d=Math.max(0,Date.now()/1000-s);return!s?'':d<3600?Math.max(1,Math.round(d/60))+' dk.':d<86400?Math.round(d/3600)+' sa.':d<2592e3?Math.round(d/86400)+' g.':new Date(s*1000).toLocaleDateString('tr',{day:'numeric',month:'short',year:'numeric'})};
  const J=async(u,ms=9000)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}};
  const JC=u=>J(u).catch(()=>Chat.cors().then(C=>C.get(u,{rss:false})).then(r=>JSON.parse(r.xml)));
  const IMG=/^https:\/\/(?:i|preview|external-preview)\.redd\.it\/|^https:\/\/i\.imgur\.com\/\w+\.(?:jpe?g|png|webp|gif)|^https:\/\/[^\s?]+\.(?:jpe?g|png|webp|gif)(?:\?|$)/i;
  /* bağlantı: buradan açılabiliyorsa yine burada, değilse yeni sekme */
  const lnk=(u,t)=>{const v=Sosyal.of(u);return ok(v)&&v.src?`<a href="${esc(u)}" data-ok="git">${t}</a>`:`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`};
  const pic=(u,o={})=>`<button type="button" class="ok-m" data-ok="big" data-u="${esc(o.full||u)}" aria-label="Resmi büyüt"><img src="${esc(u)}" alt="${esc(o.alt||'')}" loading="lazy" referrerpolicy="no-referrer"${o.w&&o.h?` width="${+o.w}" height="${+o.h}"`:''}></button>`;
  /* Reddit yazı biçimi (markdown'ın kullanılan kısmı) */
  function md(t,mm){const S=[],k=h=>'\u0001'+(S.push(h)-1)+'\u0001',inl=s=>s
      .replace(/`([^`]+)`/g,(_,c)=>k(`<code>${c}</code>`))
      .replace(/!\[[^\]]*\]\(([^)\s]+)[^)]*\)/g,(_,a)=>{const g=/^giphy\|([\w-]+)/.exec(a),m=mm?.[dec(a)]?.s,u=g?`https://media.giphy.com/media/${g[1]}/giphy.gif`:url(m?.u||m?.gif||a);return u?k(pic(u)):''})
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)[^)]*\)/g,(_,a,b)=>{const u=url(b);return u?k(IMG.test(u)&&/redd\.it/.test(u)?pic(u):lnk(u,a)):a})
      .replace(/https?:\/\/[^\s<>\u0001]+[^\s<>\u0001.,!?;:)*]/g,b=>{const u=url(b);return u?k(IMG.test(u)?pic(u):lnk(u,esc(u.replace(/^https?:\/\/(www\.)?/,'').slice(0,60)))):b})
      .replace(/&gt;!(.+?)!&lt;/g,'<button type="button" class="ok-sp" data-ok="sp" aria-label="Gizli yazıyı göster">$1</button>')
      .replace(/\*\*(.+?)\*\*|__(.+?)__/g,(_,a,b)=>`<b>${a||b}</b>`).replace(/(^|[\s(])[*_](\S(?:.*?\S)?)[*_](?=$|[\s).,!?])/g,'$1<i>$2</i>').replace(/~~(.+?)~~/g,'<s>$1</s>').replace(/\\([*_~#>.\-])/g,'$1');
    return esc(dec(t).trim()).split(/\n\s*\n/).map(b=>{const L=b.split('\n');
      if(L.every(l=>/^\s*([*+-]|\d+[.)])\s+/.test(l)))return`<ul>${L.map(l=>`<li>${inl(l.replace(/^\s*([*+-]|\d+[.)])\s+/,''))}</li>`).join('')}</ul>`;
      if(L.every(l=>/^&gt;(?!!)/.test(l)))return`<blockquote>${inl(L.map(l=>l.replace(/^&gt;\s?/,'')).join('\n'))}</blockquote>`;
      return`<p>${inl(L.map(l=>l.replace(/^#{1,6}\s+(.*)/,'**$1**')).join('\n'))}</p>`}).join('').replace(/\u0001(\d+)\u0001/g,(_,i)=>S[i]).replace(/\u0001(\d+)\u0001/g,(_,i)=>S[i])}
  const txt=t=>`<p>${esc(dec(t)).replace(/https?:\/\/[^\s<>]+/g,b=>{const u=url(b);return u?lnk(u,esc(u.replace(/^https?:\/\/(www\.)?/,'').slice(0,60))):b})}</p>`;

  /* ── Reddit ── */
  const kids=x=>!x?[]:Array.isArray(x)?x:x.data?.children||x.children||[];
  const RC=L=>{const o=[];let more=0;for(const c of kids(L)){const d=c.data||c;if(c.kind==='more'){more+=+d.count||d.children?.length||0;continue}if(!d||d.body==null)continue;const r=RC(d.replies);o.push({id:d.id,n:d.author,h:/^\[(deleted|removed)\]$/.test(String(d.body).trim())?'<p class="ok-x">Bu yorum silinmiş</p>':md(d.body,d.media_metadata),s:d.score_hidden?null:d.score,at:+d.created_utc,op:!!d.is_submitter,st:!!d.stickied,r:r.l,more:r.more})}
    o.sort((a,b)=>b.st-a.st||(b.s??0)-(a.s??0));return{l:o,more}};
  function RP(p){const x=p.crosspost_parent_list?.[0]||p,u=url(x.url_overridden_by_dest||x.url),pv=x.preview?.images?.[0]?.source,o={src:'r/'+p.subreddit,by:'u/'+p.author,at:+p.created_utc,ti:dec(p.title),s:p.score,c:p.num_comments,nsfw:!!p.over_18,h:p.selftext||x.selftext?md(p.selftext||x.selftext,x.media_metadata):'',m:[],a:url(p.permalink?'https://www.reddit.com'+p.permalink:'')};
    if(/^<p>\[(deleted|removed)\]<\/p>$/.test(o.h))o.h='<p class="ok-x">Gönderinin yazısı silinmiş</p>';
    const vd=x.secure_media?.reddit_video||x.media?.reddit_video||x.preview?.reddit_video_preview;
    if(x.gallery_data?.items)for(const g of x.gallery_data.items){const m=x.media_metadata?.[g.media_id],s=m?.s,w=url(s?.u||s?.gif);if(w)o.m.push({u:w,w:s.x,h:s.y,alt:g.caption})}
    else if(vd){const b=url(vd.fallback_url);o.v={mp4:b,hls:url(vd.hls_url),aud:!vd.is_gif&&vd.has_audio!==false?b.replace(/\/[^/]*$/,''):'',po:url(pv?.url),w:vd.width,h:vd.height,gif:vd.is_gif}}
    else if(/imgur\.com\/\w+\.(gifv|mp4)/i.test(u))o.v={mp4:u.replace(/\.gifv/i,'.mp4'),gif:1,w:pv?.width,h:pv?.height};
    else if(u&&(IMG.test(u)||x.post_hint==='image'))o.m.push({u,w:pv?.width,h:pv?.height});
    else if(u&&!x.is_self&&!/reddit\.com\/(r|user)\/[^/]+\/comments\//.test(u)){const y=Chat.vidOf?.(u);if(y?.k==='yt')o.yt=y.id;else o.l={u,img:url(pv?.url)}}return o}
  async function reddit(v){let id=v.rid;if(!id){const f=await Sosyal.full(v);id=f?.rid}if(!id)throw new Error('adres');id=id.toLowerCase();const A='https://arctic-shift.photon-reddit.com/api/',tree=(q='')=>JC(A+`comments/tree?link_id=t3_${id}&limit=500&start_breadth=60&start_depth=6${q}`).then(j=>RC(j.data));
    const dir=J(`https://www.reddit.com/comments/${id}.json?raw_json=1&limit=300`,2500).then(j=>{const p=j[0].data.children[0].data;return{p:RP(p),c:RC(j[1])}}).catch(()=>null),ar=JC(A+'posts/ids?ids='+id).then(j=>j.data?.[0]&&RP(j.data[0])).catch(()=>null);
    const d=await dir,p=d?.p||await ar;if(!p)throw new Error('gönderi');
    return{k:'rd',p,c:async()=>d?.c||tree(),alt:async cid=>{const r=await tree('&parent_id=t1_'+cid);return r.l.find(x=>x.id===cid)?.r||r.l}}}

  /* ── X ── */
  const XP=s=>{const a=s.author||{},V=s.media?.videos||[],o={id:s.id,nm:a.name,src:'@'+(a.screen_name||''),av:url(a.avatar_url),at:+s.created_timestamp,s:s.likes,c:s.replies,nsfw:!!s.possibly_sensitive,h:s.text?txt(s.text):'',m:(s.media?.photos||[]).map(p=>({u:url(p.url),w:p.width,h:p.height,alt:p.altText})).filter(p=>p.u),a:url(s.url)};
    if(V[0]?.url)o.v={mp4:url(V[0].url),po:url(V[0].thumbnail_url),w:V[0].width,h:V[0].height,gif:V[0].type==='gif'};if(s.quote?.author)o.q=XP(s.quote);
    if(s.poll?.choices)o.pl=s.poll.choices.map(c=>[c.label,+c.percentage||0]);return o};
  async function tweet(v){const U='https://api.fxtwitter.com/2/conversation/'+v.tid,j=await JC(U);if(!j?.status?.author)throw new Error('gönderi');const t=(j.thread||[]).filter(x=>x?.author&&x.id!==j.status.id),at=+j.status.created_timestamp;
    const RX=L=>(L||[]).filter(x=>x?.author).map(x=>({...XP(x),n:x.author.name}));let first={l:RX(j.replies),cur:j.cursor?.bottom};
    return{k:'x',p:XP(j.status),up:t.filter(x=>+x.created_timestamp<at).map(XP),dn:t.filter(x=>+x.created_timestamp>=at).map(XP),c:async()=>first,next:async cur=>{const n=await JC(U+'?cursor='+encodeURIComponent(cur));return{l:RX(n.replies),cur:n.cursor?.bottom}}}}

  /* ── çizim ── */
  const vid=v=>`<div class="ok-v"${v.w&&v.h?` style="--r:${+v.w}/${+v.h}"`:''}><video ${v.gif?'autoplay muted loop':'controls'} playsinline preload="metadata" src="${esc(v.mp4)}"${v.po?` poster="${esc(v.po)}"`:''} data-hls="${esc(v.hls||'')}" data-aud="${esc(v.aud||'')}"></video></div>`;
  const med=o=>{const g=o.m.length>1?`<div class="ok-g" tabindex="0" aria-label="${o.m.length} resim, yana kaydır">${o.m.map(x=>pic(x.u,x)).join('')}</div><small class="ok-gn">${o.m.length} resim · yana kaydır</small>`:o.m[0]?pic(o.m[0].u,o.m[0]):'';
    const h=(o.v?vid(o.v):'')+g+(o.yt?`<div class="ok-v"><iframe src="https://www.youtube-nocookie.com/embed/${esc(o.yt)}?rel=0&playsinline=1" sandbox="allow-scripts allow-same-origin allow-presentation" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy" title="YouTube videosu"></iframe></div>`:'')+(o.l?`<a class="ok-l" href="${esc(o.l.u)}" target="_blank" rel="noopener noreferrer">${o.l.img?`<img src="${esc(o.l.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}<span>${esc(o.l.u.replace(/^https?:\/\/(www\.)?/,'').slice(0,80))}</span></a>`:'');
    return o.nsfw&&(o.v||o.m.length)?`<div class="ok-18"><button type="button" class="ok-b" data-ok="18">18+ · Göster</button><div inert>${h}</div></div>`:h};
  const who=o=>`${o.av?`<img class="ok-a" src="${esc(o.av)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}<span><b>${esc(o.nm||o.src)}</b><small>${esc([o.nm?o.src:o.by,ago(o.at)].filter(Boolean).join(' · '))}</small></span>`;
  const post=(o,sub)=>`<article class="ok-p${sub?' sub':''}"><header class="ok-h">${who(o)}</header>${o.ti?`<h3>${esc(o.ti)}</h3>`:''}<div class="ok-t">${o.h}</div>${med(o)}${o.pl?`<div class="ok-pl">${o.pl.map(([t,y])=>`<p style="--y:${y}%"><span>${esc(t)}</span><b>%${y}</b></p>`).join('')}</div>`:''}${o.q?`<a class="ok-q" href="${esc(o.q.a)}" data-ok="git">${`<header class="ok-h">${who(o.q)}</header><div class="ok-t">${o.q.h.replace(/<\/?a\b[^>]*>/g,'')}</div>`}${o.q.m[0]?`<img src="${esc(o.q.m[0].u)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}</a>`:''}${sub?'':`<p class="ok-n"><span>${o.ti?'▲':'♥'} ${nf(o.s)}</span><span>${nf(o.c)} yorum</span></p>`}</article>`;
  const com=(c,d=0)=>`<div class="ok-k${d>5?' dp':''}" data-c="${esc(c.id)}"><button type="button" class="ok-kh" data-ok="kapa" aria-expanded="true">${c.av?`<img class="ok-a" src="${esc(c.av)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}<b>${esc(c.n)}</b>${c.op?'<i>Yazan</i>':''}${c.st?'<i>Sabit</i>':''}<small>${esc([ago(c.at),c.s==null?'':(c.av!=null?'♥ ':'▲ ')+nf(c.s)].filter(Boolean).join(' · '))}</small></button><div class="ok-kb"><div class="ok-t">${c.h}</div>${c.m?.length||c.v?med(c):''}${c.r?.length||c.more?`<div class="ok-r">${(c.r||[]).map(x=>com(x,d+1)).join('')}${c.more?`<button type="button" class="ok-b" data-ok="alt" data-c="${esc(c.id)}">${nf(c.more)} yanıt daha</button>`:''}</div>`:''}${c.a&&c.c>0?`<a class="ok-b" href="${esc(c.a)}" data-ok="git">${nf(c.c)} yanıtı göster</a>`:''}</div></div>`;

  /* ses: Reddit videosunda ses ayrı dosyadadır. HLS destekleniyorsa o (sesli), değilse sessiz mp4 + eşlenen ses */
  function wire(root){root.querySelectorAll('video').forEach(v=>{if(v._w)return;v._w=1;const{hls,aud}=v.dataset,mp4=v.src;
      const split=()=>{if(!aud)return;const a=new Audio(),L=['CMAF_AUDIO_128.mp4','DASH_AUDIO_128.mp4','DASH_audio.mp4'];let i=0;a.preload='none';a.src=aud+'/'+L[0];a.onerror=()=>{if(++i<L.length){a.src=aud+'/'+L[i];if(!v.paused)a.play().catch(()=>{})}};const sy=()=>{if(Math.abs(a.currentTime-v.currentTime)>.25)a.currentTime=v.currentTime};
        v.addEventListener('playing',()=>{sy();a.play().catch(()=>{})});for(const e of['pause','waiting','ended','emptied'])v.addEventListener(e,()=>a.pause());v.addEventListener('seeked',sy);v.addEventListener('timeupdate',()=>{if(!v.isConnected)a.pause();else if(!a.paused)sy()});v.addEventListener('volumechange',()=>{a.volume=v.volume;a.muted=v.muted});v.addEventListener('ratechange',()=>{a.playbackRate=v.playbackRate});v._a=a};
      if(hls&&v.canPlayType('application/vnd.apple.mpegurl')){v.src=hls;v.addEventListener('error',()=>{v.src=mp4;split()},{once:true})}else{split();
        /* video.twimg.com başka siteden gelen isteği (referrer) geri çevirebiliyor → adresi göndermeyen küçük bir çerçevede dene */
        v.addEventListener('error',()=>{const f=document.createElement('iframe');f.title='Video';f.allow='autoplay; fullscreen; picture-in-picture';f.allowFullscreen=true;f.setAttribute('sandbox','allow-scripts');f.srcdoc=`<meta name="referrer" content="no-referrer"><body style="margin:0;background:#000"><video src="${esc(mp4)}" ${v.poster?`poster="${esc(v.poster)}"`:''} controls playsinline style="width:100%;height:100vh"></video>`;v.replaceWith(f)},{once:true})}})}
  const quiet=root=>root.querySelectorAll('video').forEach(v=>{v.pause();v._a?.pause()});

  function frame(v,alt){const w=document.createElement('div');w.className='so-w ok-w so-'+v.p;w.tabIndex=0;w.setAttribute('role','region');w.setAttribute('aria-label',v.n+' gönderisi');const ST=[];let D=null,tur=0;
    const fit=()=>requestAnimationFrame(()=>{const i=w.firstElementChild;if(i&&w.isConnected)Chat.lkFit?.(w,i.scrollHeight)});
    async function show(x,back){const t=++tur;w.innerHTML='<i class="so-ld" role="status" aria-label="Yükleniyor"></i>';let d;try{d=x.D||(x.v.p==='rd'?await reddit(x.v):await tweet(x.v))}catch{d=null}if(t!==tur)return;
      if(!d){if(ST.length){ST.pop();toast('Bu gönderi açılamadı');show(ST[ST.length-1],1);return}w.className='so-w ch-lvf so-'+v.p+(v.post?' post':'');w.removeAttribute('tabindex');w.innerHTML='';alt(w);return}
      x.D=D=d;w.innerHTML=`<div class="ok-i">${ST.length>1?'<button type="button" class="ok-b ok-bk" data-ok="geri">‹ Geri</button>':''}${(d.up||[]).map(o=>post(o,1)).join('')}${post(d.p)}${(d.dn||[]).map(o=>post(o,1)).join('')}<section class="ok-c" aria-label="Yorumlar"><p class="ok-x" role="status">Yorumlar yükleniyor…</p></section></div>`;wire(w);w.scrollTop=back?x.y||0:0;await coms(x,t);if(t===tur){if(back)w.scrollTop=x.y||0;fit()}}
    async function coms(x,t){const S=w.querySelector('.ok-c');let r;try{r=x.C||(x.C=await x.D.c())}catch{r=null}if(t!==tur||!S.isConnected)return;
      if(!r){S.innerHTML='<p class="ok-x">Yorumlar alınamadı.</p><button type="button" class="ok-b" data-ok="yeni">Tekrar dene</button>';return}
      if(!r.l.length){S.innerHTML='<p class="ok-x">Henüz yorum yok.</p>';return}x.n=x.n||20;S.innerHTML='';put(x,0)}
    function put(x,from){const S=w.querySelector('.ok-c'),L=x.C.l;S.querySelector(':scope>[data-ok=daha]')?.remove();S.insertAdjacentHTML('beforeend',L.slice(from,x.n).map(c=>com(c)).join('')+(L.length>x.n||x.C.cur?'<button type="button" class="ok-b" data-ok="daha">Daha fazla yorum</button>':''));wire(S)}
    const top=()=>ST[ST.length-1];
    w.addEventListener('click',async e=>{e.stopPropagation();const b=e.target.closest('[data-ok]');if(!b||!w.contains(b))return;const a=b.dataset.ok,x=top();
      if(a==='git'){const v2=Sosyal.of(b.href);if(!ok(v2))return;e.preventDefault();quiet(w);x.y=w.scrollTop;ST.push({v:v2});show(top())}
      else if(a==='geri'){ST.pop();show(top(),1)}
      else if(a==='kapa'){const k=b.parentNode.classList.toggle('kp');b.setAttribute('aria-expanded',String(!k))}
      else if(a==='sp')b.classList.add('on');
      else if(a==='18'){b.nextElementSibling.inert=false;b.parentNode.classList.add('on');b.remove()}
      else if(a==='big'){const g=[...(b.closest('.ok-g')||b.parentNode).querySelectorAll(':scope>.ok-m')];big(g.map(m=>m.dataset.u),g.indexOf(b))}
      else if(a==='yeni'){w.querySelector('.ok-c').innerHTML='<p class="ok-x" role="status">Yorumlar yükleniyor…</p>';coms(x,tur)}
      else if(a==='daha'){const f=Math.min(x.n,x.C.l.length);if(x.C.l.length<=x.n&&x.C.cur){b.disabled=true;b.textContent='Yükleniyor…';try{const n=await x.D.next(x.C.cur),has=new Set(x.C.l.map(c=>c.id)),nw=n.l.filter(c=>!has.has(c.id));x.C.l.push(...nw);x.C.cur=nw.length?n.cur:null}catch{b.disabled=false;b.textContent='Tekrar dene';return}if(top()!==x)return}x.n=f+20;put(x,f)}
      else if(a==='alt'){b.disabled=true;b.textContent='Yükleniyor…';try{const L=await x.D.alt(b.dataset.c),box=b.parentNode;if(!L.length)throw 0;const has=new Set([...box.children].map(c=>c.dataset.c));b.insertAdjacentHTML('beforebegin',L.filter(c=>!has.has(c.id)).map(c=>com(c,1)).join(''));b.remove();wire(box)}catch{b.disabled=false;b.textContent='Tekrar dene'}}});
    /* gömme kutusu gibi: içindeki dokunuşlar sohbetin kaydırarak yanıtla / uzun bas / çift dokun hareketlerini tetiklemesin */
    for(const n of['pointerdown','mousedown','touchstart','touchmove','touchend','dblclick','contextmenu'])w.addEventListener(n,e=>{if(w.classList.contains('ok-w'))e.stopPropagation()},{passive:true});
    w._off=()=>{tur++;quiet(w)};ST.push({v});show(top());return w}

  /* ── resmi büyüt ── */
  function big(L,i=0){document.querySelector('.ok-big')?._x();const B=document.createElement('div');B.className='ok-big';B.setAttribute('role','dialog');B.setAttribute('aria-modal','true');B.setAttribute('aria-label','Resim');const was=document.activeElement;
    B.innerHTML=`<div class="ok-bv"><img alt="" referrerpolicy="no-referrer"></div><button type="button" class="ok-bx" aria-label="Kapat">${Chat.ti('x')}</button>${L.length>1?'<button type="button" class="ok-bo l" aria-label="Önceki resim">‹</button><button type="button" class="ok-bo r" aria-label="Sonraki resim">›</button><b class="ok-bc" aria-live="polite"></b>':''}`;
    const V=B.querySelector('.ok-bv'),I=B.querySelector('img'),go=d=>{i=(i+d+L.length)%L.length;V.classList.remove('z');I.src=L[i];const c=B.querySelector('.ok-bc');if(c)c.textContent=(i+1)+' / '+L.length};
    const x=B._x=()=>{removeEventListener('keydown',kd,true);B.remove();try{was?.focus({preventScroll:true})}catch{}},kd=e=>{if(e.key==='Escape')x();else if(L.length>1&&e.key==='ArrowRight')go(1);else if(L.length>1&&e.key==='ArrowLeft')go(-1);else return;e.preventDefault();e.stopImmediatePropagation()};
    let p=null;V.addEventListener('pointerdown',e=>{p=[e.clientX,e.clientY]});V.addEventListener('click',e=>{const dx=p?e.clientX-p[0]:0;p=null;if(Math.abs(dx)>10)return;if(e.target!==I){x();return}const r=I.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width,fy=(e.clientY-r.top)/r.height;if(V.classList.toggle('z')){V.scrollLeft=fx*V.scrollWidth-V.clientWidth/2;V.scrollTop=fy*V.scrollHeight-V.clientHeight/2}});
    let tx=null;V.addEventListener('touchstart',e=>{tx=e.touches.length===1&&!V.classList.contains('z')?e.touches[0].clientX:null},{passive:true});V.addEventListener('touchend',e=>{if(tx==null||L.length<2)return;const d=e.changedTouches[0].clientX-tx;tx=null;if(Math.abs(d)>50)go(d<0?1:-1)});
    B.querySelector('.ok-bx').onclick=x;B.querySelectorAll('.ok-bo').forEach(b=>b.onclick=()=>go(b.classList.contains('r')?1:-1));addEventListener('keydown',kd,true);document.body.append(B);if(B.showPopover){B.setAttribute('popover','manual');try{B.showPopover()}catch{}}go(0);if(!RM())V.animate([{opacity:0,scale:.96},{opacity:1,scale:1}],{duration:180,easing:'ease-out'});B.querySelector('.ok-bx').focus({preventScroll:true})}
  return{ok,frame,big,md}})();
