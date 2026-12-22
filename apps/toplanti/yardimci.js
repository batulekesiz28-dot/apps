/* ── Toplu mesaj + Yardımcı (2026-12-22, kullanıcı: “toplu mesaj atabilme”, “mini yardımcı: grup kur, şunu engelle vs diyince yapabilsin”) ──
   Toplu.open(metin?): seçilen herkese AYRI AYRI özel mesaj gider (WhatsApp toplu mesaj listesi gibi — kimse listeyi görmez). Son seçim toplanti:toplu.
   Yardim.open(): yazılanı bu cihazda kurallarla anlar (yapay zekâ servisi yok → hiçbir şey dışarı gitmez, anında çalışır, kotası yok).
   Geri alınamayan / başkasına giden her iş (mesaj, engelle, grup kur, ara) önce özetlenir, düğmeye basınca yapılır. */
const Toplu=(()=>{
  const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
  const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
  function open(text=''){Chat.closePop();if(!People.signed){toast('Toplu mesaj için giriş yap');return}$('.sh-bg')?.remove();
    const fr=People.okFriends().map(u=>({k:People.dmKey(u),t:People.nameOf(u)||'Arkadaş',a:avatar(People.nameOf(u),u,u),s:'@'+(People.handle(u)||'')})),
      gr=Chat.rooms().filter(r=>!r.c.startsWith('dm:')&&r.c!==Chat.CL&&r.c!==Chat.SIK&&!Chat.locked(r.c)).map(r=>({k:r.c,t:Chat.titleOf(r.c)||'Grup',a:Chat.gpAv(r.c,avatar(Chat.titleOf(r.c),r.c)),s:'Grup'}));
    if(!fr.length&&!gr.length){toast('Önce bir arkadaş ekle ya da grup kur');return}const last=new Set(get('toplanti:toplu',[])||[]);
    const row=x=>`<label class="gp-r"><input type="checkbox" value="${esc(x.k)}"${last.has(x.k)?' checked':''}><span class="gp-av">${x.a}</span><span class="gp-n">${esc(x.t)}<small>${esc(x.s)}</small></span><span class="gp-ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span></label>`;
    const bg=document.createElement('div');bg.className='sh-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Toplu mesaj');
    bg.innerHTML=`<div class="sh gp tpl"><div class="sh-h"><h2>Toplu mesaj</h2><button class="sd-x" data-tp="x" aria-label="Kapat">${ic('x')}</button></div><div class="sh-b">
      <textarea class="in tpl-t" rows="3" maxlength="4000" placeholder="Mesajını yaz" aria-label="Mesaj">${esc(text)}</textarea><p class="tpl-n">Herkese ayrı ayrı gider; kimse başkasına da gönderdiğini görmez.</p>
      <div class="tpl-h"><b>Kime</b><small class="gp-c" aria-live="polite"></small><button type="button" class="lnk" data-tp="all">Tümünü seç</button></div>${fr.length+gr.length>7?'<input class="in gp-q" placeholder="Ara" aria-label="Kişi ara">':''}
      <div class="gp-l">${fr.map(row).join('')}${gr.map(row).join('')}</div><button class="btn pri pf-go" data-tp="go">Gönder</button></div></div>`;
    document.body.append(bg);if(!RM())$('.sh',bg).animate([{opacity:0,scale:.96,translate:'0 10px'},{opacity:1,scale:1,translate:'0 0'}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'});
    const ta=$('.tpl-t',bg),sel=()=>$$('.gp-r input:checked',bg).map(x=>x.value),cnt=()=>{const n=sel().length;$('.gp-c',bg).textContent=n?n+' seçili':'';$('[data-tp=go]',bg).disabled=!n||!ta.value.trim();$('[data-tp=go]',bg).textContent=n>1?n+' sohbete gönder':'Gönder'};cnt();bg.addEventListener('input',cnt);bg.addEventListener('change',cnt);
    $('.gp-q',bg)?.addEventListener('input',e=>{const q=e.target.value.toLocaleLowerCase('tr');$$('.gp-r',bg).forEach(r=>r.hidden=!!q&&!r.textContent.toLocaleLowerCase('tr').includes(q))});
    bg.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();bg.remove()}});
    bg.addEventListener('click',e=>{const a=e.target===bg?'x':e.target.closest('[data-tp]')?.dataset.tp;if(!a)return;if(a==='x'){bg.remove();return}
      if(a==='all'){const v=$$('.gp-r:not([hidden]) input',bg),on=v.every(x=>x.checked);v.forEach(x=>x.checked=!on);cnt();return}
      const t=ta.value.trim(),to=sel();if(!t||!to.length)return;try{localStorage.setItem('toplanti:toplu',JSON.stringify(to.slice(0,60)))}catch{}bg.remove();to.forEach((k,i)=>setTimeout(()=>Chat.send(k,t),i*120));toast(to.length>1?`Mesaj ${to.length} sohbete gönderildi`:'Mesaj gönderildi')});
    setTimeout(()=>ta.focus(),60)}
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-toplu]')){e.preventDefault();setTimeout(open,30)}});
  return{open}})();

const Yardim=(()=>{
  const $=(s,r=document)=>r.querySelector(s);
  const F=s=>String(s||'').toLocaleLowerCase('tr').replace(/[çğıöşüâîû’`]/g,c=>({ç:'c',ğ:'g',ı:'i',ö:'o',ş:'s',ü:'u',â:'a',î:'i',û:'u','’':"'",'`':"'"}[c]));/* harf sayısı aynı → konumlar metinle birebir */
  const rx=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),SUF="(?:'?(?:y[iu]|n[iu]n|[iu]n|y[ea]|[dt][ea]n?|yl[ae]|l[ae]|n[iu]|[iuea]))?";
  /* metinde geçen arkadaşlar: [{u,n,a,b}] — uzun ad önce; ek (Ali'yi, Ayşe'ye, Cem'le) ayrılır */
  function who(t){const f=F(t),L=[];const add=(u,n,blk)=>{const N=[n,n.split(/\s+/)[0],People.handle(u)].filter(x=>x&&x.length>1);for(const x of N){const r=new RegExp('(^|[^\\p{L}\\p{N}])@?('+rx(F(x))+')'+SUF+'(?=[^\\p{L}\\p{N}]|$)','u').exec(f);if(r){const a=r.index+r[1].length;L.push({u,n,a,b:r.index+r[0].length,w:F(x).length,blk});break}}};
    for(const u of People.okFriends())add(u,People.nameOf(u)||'');for(const x of People.blkList())if(!L.some(y=>y.u===x.u))add(x.u,x.n||'',1);
    /* aynı yerde birden çok kişi (iki Ali): uzun eşleşme kazanır, eşitse hepsi kalır */
    return L.filter(x=>!L.some(y=>y!==x&&y.a<x.b&&y.b>x.a&&y.w>x.w)).sort((a,b)=>a.a-b.a)}
  const group=t=>{const f=F(t);return Chat.rooms().filter(r=>!r.c.startsWith('dm:')&&r.c!==Chat.CL).map(r=>({k:r.c,n:Chat.titleOf(r.c)||''})).filter(x=>F(x.n).length>2&&f.includes(F(x.n))).sort((a,b)=>b.n.length-a.n.length)[0]||null};
  const quoted=t=>(/["“”«]([^"“”»]{1,3000})["“”»]/.exec(t)||[])[1]||'';
  const EX=['Ali ve Ayşe ile grup kur','Ayşe’ye “yoldayım” yaz','Cem’i engelle','Ali’yi görüntülü ara','Arka planı yağmurlu cam yap','Herkese toplu mesaj','Galaksiyi izle','İlk mesaja git'];
  /* → {say, go?:[düğme, iş], pick?:[[ad, iş]]} */
  function parse(raw){const t=raw.trim(),f=F(t),W=who(t),q=quoted(t),me=People.signed,need={say:'Bunun için önce giriş yapman gerekiyor.'},code=Chat.code;const is=(...r)=>r.some(x=>x.test(f));
    const one=(fn,ask)=>{if(!me)return need;if(!W.length)return{say:ask};if(W.length>1&&W.every(x=>x.a===W[0].a))return{say:'Hangisi?',pick:W.map(x=>[x.n,()=>show(fn(x))])};return fn(W[0])};
    if(!f)return{say:''};
    if(is(/^(yardim|help|ne yapabil|neler yap|\?)/))return{say:'Şunları yapabilirim:',ex:1};
    if(is(/engel\S* (kaldir|ac)/,/engeli? kaldir/,/blog?ku? kaldir/))return one(x=>({say:`${x.n} kişisinin engelini kaldırayım mı?`,go:['Engeli kaldır',()=>{People.unblock(x.u);return`${x.n} artık engelli değil. Yeniden arkadaş eklemen gerekir.`}]}),'Kimin engelini kaldırayım? Örn. “Cem’in engelini kaldır”');
    if(is(/engelle/,/blokla/,/\bblock\b/))return one(x=>x.blk?{say:`${x.n} zaten engelli.`}:{say:`${x.n} engellensin mi? Sana yazamaz ve arayamaz, arkadaşlıktan da çıkar.`,go:['Engelle',()=>{People.block(x.u,x.n);return`${x.n} engellendi.`},1]},'Kimi engelleyeyim? Örn. “Cem’i engelle”');
    if(is(/toplu (mesaj|yaz|gonder)/,/herkese\b.*(yaz|gonder|mesaj|soyle|de\b)/))return{run:()=>Toplu.open(q||(/herkese\s+(.+?)\s+(?:yaz|gönder|söyle|de)\s*$/i.exec(t)||[])[1]||'')};
    if(is(/\bgrup\S*\b.*\b(kur|olustur|yap|baslat)/,/\b(kur|olustur|yeni)\b.*\bgrup/,/\bgrup ac\b/))return mkGroup(t,f,W,q);
    if(is(/(arka ?plan|sahne|tema)/,/\b(yap|ac|koy|gec)\b/)&&bgOf(f)&&is(/arka ?plan|sahne|yap|koy|gec/)){const b=bgOf(f);return{run:()=>{Look.set({anim:b[0],...(innerWidth<=760?{ph:'z'}:{})});return`Arka plan: ${b[1]}`}}}
    if(is(/arka ?plan\S* (kapat|kaldir|sil)/))return{run:()=>{Look.set({anim:''});return'Arka plan kapatıldı.'}};
    if(is(/\b(galaksi|arka ?plan|yildiz|manzara)\S*\b.*\b(izle|seyret|bak)/,/her ?sey\S* (gizle|kaldir)/,/\bzen\b/))return{run:()=>{close();Zen.on()}};
    if(is(/gecici sohbet/,/kaybolan mesaj/)){const x=W[0],k=x?People.dmKey(x.u):code;if(!k)return{say:'Hangi sohbette? Önce sohbeti aç ya da adını yaz.'};const on=!is(/kapat/);return{run:()=>{if(k!==code)go(k);setTimeout(()=>Chat.vanish(k,on),k!==code?600:0);return on?'Geçici sohbet açıldı.':'Geçici sohbet kapandı.'}}}
    if(is(/ilk mesaj/))return code||W.length?{run:()=>{close();if(W.length){go(People.dmKey(W[0].u));setTimeout(()=>Chat.goFirst(),900)}else Chat.goFirst()}}:{say:'Önce bir sohbet aç, sonra “ilk mesaja git” yaz.'};
    if(is(/\bciz/))return code?{run:()=>{close();setTimeout(()=>Cizim.open(code),200)}}:{say:'Çizmek için önce bir sohbet aç.'};
    if(is(/favori/))return{run:()=>{close();Fav.sheet()}};
    if(is(/\b(sessize|sustur|bildirim\S* kapat)/)){const g=group(t),k=W[0]?People.dmKey(W[0].u):g?.k||code,on=!is(/(kaldir|\bac\b)/);if(!k)return{say:'Hangi sohbeti sessize alayım?'};return{run:()=>{Chat.setMute(k,on?-1:0);return(Chat.titleOf(k)||'Sohbet')+(on?' sessize alındı.':' bildirimleri açıldı.')}}}
    if(is(/\b(goruntulu|sesli|video\w*|telefon\w*)?\s*(ara|arama yap|telefon et)\b\s*$/)&&W.length){const v=is(/sesli|telefon/);return one(x=>({say:`${x.n} ${v?'sesli':'görüntülü'} aransın mı?`,go:['Ara',()=>{close();Chat.call?.(People.dmKey(x.u),v?{voice:1}:{})}]}),'')}
    if(is(/arkadas\S* ekle/,/\bekle\b/)){const h=(/@?([a-z0-9_.]{3,20})\s+(?:arkadas|ekle)/.exec(f)||/@([a-z0-9_.]{3,20})/.exec(f)||[])[1];if(!me)return need;return h&&!/^(arkadas|olarak|kisi)/.test(h)?{run:()=>{close();People.addLink(h);return`@${h} aranıyor.`}}:{say:'Kullanıcı adını yaz: “@fluxus ekle”'}}
    if(is(/(etkinlik|plan|bulusma)\S* (yap|olustur|kur|ekle|ayarla)/,/toplanti planla/))return code?{run:()=>{close();setTimeout(()=>Chat.planPicker(document.querySelector('.ch-f')||Chat.ptAt(innerWidth/2,innerHeight/2)),200)}}:{say:'Etkinliği göndereceğin sohbeti aç, sonra tekrar yaz.'};
    if(is(/(yeni )?toplanti\S* (baslat|ac|kur)/))return{run:()=>{close();const b=document.createElement('button');b.dataset.a='new';b.hidden=true;document.body.append(b);b.click();b.remove()}};
    if(is(/ayar/))return{run:()=>{close();People.go('ayarlar/kis')}};if(is(/yenilik|ne degisti/))return{run:()=>{close();News.open(true)}};if(is(/kaydedilen|yildizli/))return{run:()=>{close();Chat.saved()}};
    /* mesaj: “Ayşe'ye yoldayım yaz”, “Ali'ye mesaj at: selam”, “Ali'ye selam de” */
    if(is(/\b(yaz|yolla|gonder|soyle|ilet|de|mesaj at)\b/)&&W.length)return one(x=>{let m=q||(/:\s*([\s\S]+)$/.exec(t)||[])[1]||'';if(!m)m=t.slice(x.b).replace(/^\s*(mesaj\s*(at|gönder|yaz)?\s*[,:]?)?\s*/i,'').replace(/\s*(diye)?\s*(yaz|yolla|gönder|söyle|ilet|de|mesaj at)\s*[.!]?\s*$/i,'').trim();
        return m?{say:`${x.n} kişisine: “${m}”`,go:['Gönder',()=>{Chat.send(People.dmKey(x.u),m);return'Gönderildi.'}]}:{run:()=>{close();People.openDM(x.u)}}},'');
    const g=group(t);if(g&&is(/\b(ac|git|gir|goster)\b/))return{run:()=>{close();go(g.k)}};if(W.length&&(is(/\b(ac|git|gir|goster|sohbet)\b/)||t.length-(W[0].b-W[0].a)<3))return one(x=>({run:()=>{close();People.openDM(x.u)}}),'');
    return{say:'Bunu anlayamadım. Şöyle deneyebilirsin:',ex:1}}
  const go=k=>k.startsWith('dm:')?People.openDM(k.slice(3).split('_').find(x=>x!==People.uid)):People.go('sohbet='+k);
  function bgOf(f){const L=[...(Look.FX||[]),...(Look.ANIM||[])].filter(x=>Array.isArray(x)&&x[0]);let b=null;for(const[k,n]of L){const w=F(n);for(const c of[w,F(k)])if(c.length>2&&new RegExp('(^|\\s)'+rx(c)).test(f)&&(!b||c.length>b[2]))b=[k,n,c.length]}
    if(!b){const S={yagmur:'camda',cam:'camda',deniz:'okyanus',kar:'kar',orman:'bocek',uzay:'galaksi',yildiz:'kume',ates:'ates'};for(const k in S)if(f.includes(k)){const x=L.find(y=>y[0]===S[k]);if(x)return x}}return b}
  function mkGroup(t,f,W,q){if(!People.signed)return{say:'Grup kurmak için giriş yap.'};
    const pw=(/şifre(?:si|li|sini)?\s*(?:olsun|:|=)?\s*["“]?([^\s"”,]{4,64})/i.exec(t)||[])[1],lock=/sifre/.test(f);let n=q&&q!==pw?q:(/(?:adı|ismi|adını|ismini)\s*[:=]?\s*(.+?)(?:\s+(?:olsun|olan|koy|şifre\S*|ve şifre\S*)\b.*)?$/i.exec(t)||[])[1]||(/([\p{L}\p{N} ]{2,40}?)\s+(?:adlı|isimli|adında|isminde)(?=\s|$)/iu.exec(t)||[])[1]||'';{const x=W.find(x=>{const p=n?t.indexOf(n):-1;return p>=0&&x.a>=p&&x.a<=p+n.length&&/^\s*(ile|ve|,)(\s|$)/i.test(t.slice(x.b))});if(x)n=t.slice(t.indexOf(n),x.a)}n=n.replace(/[.,!]+$/,'').trim();
    const us=[...new Map(W.filter(x=>!x.blk).map(x=>[x.u,x])).values()],txt=[n?`“${n}”`:'Yeni grup',us.length?us.map(x=>x.n).join(', '):'henüz kimse yok',lock?pw?'şifreli':'şifre soracağım':''].filter(Boolean).join(' · ');
    if(lock&&!pw)return{say:'Şifresi ne olsun? (en az 4 harf)',ans:p=>p.trim().length<4?{say:'En az 4 harf olsun.'}:mk(n,us,p.trim())};return{say:txt,go:['Grubu kur',()=>fin(n,us,pw)]}}
  const mk=(n,us,p)=>({say:`${n?`“${n}”`:'Yeni grup'} · ${us.map(x=>x.n).join(', ')||'henüz kimse yok'} · şifreli`,go:['Grubu kur',()=>fin(n,us,p)]});
  const fin=(n,us,pass)=>{close();People.makeGroup({n,sel:us.map(x=>x.u),pass:pass||''})};
  let BG=null,ANS=null;
  function say(h,cls=''){const l=$('.ya-l',BG),d=document.createElement('div');d.className='ya-m '+cls;d.append(...(typeof h==='string'?[document.createTextNode(h)]:[h]));l.append(d);l.scrollTop=l.scrollHeight;if(!RM())d.animate([{opacity:0,translate:cls==='me'?'10px 6px':'-10px 6px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.9,.3,1)'});return d}
  function show(r){if(!BG||!r)return;BG.querySelectorAll('.ya-b').forEach(x=>x.remove());ANS=r.ans||null;if(r.run){const s=r.run();if(s&&BG)say(s);else if(s)toast(s);return}
    if(r.say)say(r.say);const b=document.createElement('div');b.className='ya-b';const btn=(t,fn,c='')=>{const x=document.createElement('button');x.type='button';x.className=c;x.textContent=t;x.addEventListener('click',fn);b.append(x)};
    if(r.go){btn(r.go[0],()=>{b.remove();const s=r.go[1]();if(s&&BG)say(s)},'btn sm '+(r.go[2]?'dan':'pri'));btn('Vazgeç',()=>{b.remove();say('Tamam, vazgeçtim.')},'btn sm sec')}
    for(const[n,fn]of r.pick||[])btn(n,()=>{b.remove();fn()},'btn sm sec');if(r.ex)for(const x of EX)btn(x,()=>ask(x.replace(/[“”]/g,'"')),'ya-x');
    if(b.children.length){$('.ya-l',BG).append(b);$('.ya-l',BG).scrollTop=1e6}}
  function ask(t){t=String(t||'').trim();if(!t)return;say(t,'me');const a=ANS;ANS=null;setTimeout(()=>{if(!BG)return;let r;try{r=a?a(t):parse(t)}catch(e){console.warn('yardımcı',e);r={say:'Bir şey ters gitti, tekrar dener misin?'}}show(r)},RM()?0:180)}
  function close(){if(!BG)return;removeEventListener('keydown',kd,true);const b=BG;BG=null;ANS=null;if(RM()){b.remove();return}b.style.pointerEvents='none';$('.ya',b).animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 14px'}],{duration:150,fill:'forwards'});setTimeout(()=>b.remove(),150)}
  const kd=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();close()}};
  function open(t){Chat.closePop();if(BG){$('input',BG).focus();return}BG=document.createElement('div');BG.className='sh-bg ya-bg';BG.setAttribute('role','dialog');BG.setAttribute('aria-modal','true');BG.setAttribute('aria-label','Yardımcı');
    BG.innerHTML=`<div class="ya"><div class="ya-h">${Chat.ti('bot')}<b>Yardımcı</b><button class="sd-x" data-ya="x" aria-label="Kapat">${ic('x')}</button></div><div class="ya-l" aria-live="polite"></div><form class="ya-f"><input class="in" maxlength="600" placeholder="Ne yapayım?" aria-label="Yardımcıya yaz" autocomplete="off" enterkeyhint="send"><button class="ya-s" aria-label="Gönder">${ic('send')}</button></form></div>`;
    document.body.append(BG);addEventListener('keydown',kd,true);BG.addEventListener('click',e=>{if(e.target===BG||e.target.closest('[data-ya=x]'))close()});const i=$('input',BG);$('form',BG).addEventListener('submit',e=>{e.preventDefault();ask(i.value);i.value=''});
    if(!RM())$('.ya',BG).animate([{opacity:0,scale:.96,translate:'0 16px'},{opacity:1,scale:1,translate:'0 0'}],{duration:280,easing:'cubic-bezier(.2,.9,.3,1)'});show({say:'Yaz, yapayım. Örneğin:',ex:1});setTimeout(()=>i.focus(),60);if(t)ask(t)}
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-yardim]')){e.preventDefault();setTimeout(open,30)}});
  addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='j'){e.preventDefault();BG?close():open()}});
  return{open,close,parse}})();
