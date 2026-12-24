/* CSS'i eski tarayıcıların anladığı hâle çevirir. İki çıktı:
   orta = bireysel dönüşümler (translate/scale/rotate) var ama :has, color-mix, dvh, kap ölçüsü olmayabilir (Chrome 104–110, iOS 14.1–16.1)
   eski = onlar da yok (Chrome 61–103, iOS 12–14.0)
   Tarayıcıda hesaplanması gerekenler yama.js'e liste olarak gider: cm (color-mix), has (:has), ar (aspect-ratio). */
const P=require('postcss'),SP=require('postcss-selector-parser'),VP=require('postcss-value-parser');
const bol=(s,ay=' ')=>{const o=[];let d=0,b='';for(const c of s){if(c==='(')d++;if(c===')')d--;if(!d&&(ay===' '?/\s/.test(c):c===ay)){if(b.trim())o.push(b.trim());b=''}else b+=c}if(b.trim())o.push(b.trim());return o};
/* ── seçiciler ── */
const RISK=/:(has|focus-visible|where|user-valid|popover-open|autofill|modal|fullscreen|-webkit-full-screen|picture-in-picture|placeholder-shown|state|open)\b|::(backdrop|view-transition|details-content|picker|scroll-button)/;
function acIs(sel){/* :is(a,b) ve :where → çarpım; :not(a,b) → :not(a):not(b) */
  let out=[sel],guard=0;for(;;){let i=out.findIndex(s=>/:(is|where)\(/.test(s));if(i<0)break;if(++guard>4000||out.length>1500)throw Error('çok büyük :is '+sel.slice(0,120));
    const s=out[i],m=/:(is|where)\(/.exec(s),a=m.index+m[0].length;let d=1,j=a;for(;d;j++){if(s[j]==='(')d++;if(s[j]===')')d--}
    const ic=bol(s.slice(a,j-1),','),on=s.slice(0,m.index),ar=s.slice(j);/* :not(...:is(...)) içindeyse listeyi yerinde aç */
    let nd=0,no=-1;for(let k=0;k<on.length;k++){if(on[k]==='('){if(!nd&&/:not$/.test(on.slice(0,k)))no=k;nd++}if(on[k]===')')nd--}
    if(nd>0&&no>=0){out[i]=on.slice(0,no+1)+ic.map(x=>on.slice(no+1)+x).join(',')+ar;continue}
    out.splice(i,1,...ic.map(x=>{/* etiket adı bileşiğin başında durmalı: .a:is(b) → b.a */
      if(/^[a-z]/i.test(x)&&on&&!/[\s>+~(]$/.test(on)){const k=on.search(/[^\s>+~]*$/),t=x.match(/^[a-z][\w-]*/i)[0],bil=on.slice(k);if(/^[a-z*]/i.test(bil))return bil.startsWith(t)&&!/[\w-]/.test(bil[t.length]||'')?on+x.slice(t.length)+ar:null;return on.slice(0,k)+t+bil+x.slice(t.length)+ar}
      return on+x+ar}).filter(Boolean));if(!out.length)return[]}
  return out.map(s=>{for(let g=0;g<200;g++){const re=/:not\(/g;let m,ok=1;while(m=re.exec(s)){const a=m.index+5;let d=1,j=a;for(;d;j++){if(s[j]==='(')d++;if(s[j]===')')d--}const l=bol(s.slice(a,j-1),',');if(l.length>1){s=s.slice(0,m.index)+l.map(x=>`:not(${x})`).join('')+s.slice(j);ok=0;break}}if(ok)break}return s})}
function karmasikNot(s){/* :not(a b), :not(a>b) eski tarayıcıda geçersiz → at (o koşul yok sayılır) */const re=/:not\(/g;let m,o=s;while(m=re.exec(o)){const a=m.index+5;let d=1,j=a;for(;d;j++){if(o[j]==='(')d++;if(o[j]===')')d--}const x=o.slice(a,j-1).trim();const cok=/[\s>+~]/.test(x.replace(/\[[^\]]*\]/g,'').replace(/\([^)]*\)/g,''))||(x.match(/[.#:\[]/g)||[]).length+(/^[a-z]/i.test(x)?1:0)>1;if(cok){if(!/^\[h-/.test(x)){o=o.slice(0,m.index)+o.slice(j);re.lastIndex=m.index}}}return o}
/* ── renk karışımı ── */
const KOK=new Set('acc acc-ink ink ink2 ink3 bg bg2 sf sf2 sf3 line line2 err ok warn rf uk mc oc ta rw rl lk c2 hm lk-rp dzkcm rsel uk-me-ink uk-bub-ink'.split(' ')),YER={pk:'var(--bg2)',bi:'var(--lk-bci,#fff)',dzksb:'var(--bg2)'};
exports.cevir=(css,mod)=>{const CM=[],HAS=[],AR=[],GAP=[],uy=new Set(),say={cm:0,has:0,gap:0,tr:0};const root=P.parse(css);
  root.walkAtRules(r=>{if(/^(starting-style|view-transition|property)$/.test(r.name))r.remove();else if(r.name==='container'){r.name='media';r.params=r.params.replace(/^[\w-]+\s+(?=\()/,'')}});
  const cmAd=x=>{let i=CM.indexOf(x);if(i<0)i=CM.push(x)-1;return'--cm'+i};
  function renkler(v){if(!/color-mix\(/.test(v))return v;const t=VP(v);t.walk((n,i,ns)=>{if(n.type!=='function'||n.value!=='color-mix')return;let x=VP.stringify(n).replace(/calc\(min\(1,var\(--lk-rp,\.5\) \+ \.22\) \* 100%\)/,'76%').replace(/calc\(var\(--lk-rp,\.5\) \* 70%\)/,'42%').replace(/calc\(var\(--hm-a,\.26\) \* 100%\)/,'34%');
      const vs=[...x.matchAll(/var\(--([\w-]+)/g)].map(m=>m[1]);for(const k of Object.keys(YER))if(vs.includes(k))x=x.replace(new RegExp('var\\(--'+k+'(?:,[^()]*(?:\\([^()]*\\))?[^()]*)?\\)','g'),YER[k]);
      const yerel=/currentcolor|calc\(|attr\(/i.test(x)||vs.some(k=>!KOK.has(k)&&!YER[k]);let r;
      if(!yerel){r=`var(${cmAd(x.replace(/\s+/g,' '))},${ilk(x)})`;say.cm++}else{r=ilk(x);uy.add(x.slice(0,120))}
      ns[i]={type:'word',value:r};return false});return VP.stringify(t.nodes)}
  function ilk(x){/* karışamıyorsa: baskın renk; saydamla karışıyorsa ve az ise nötr örtü */const p=bol(x.slice(10,-1),',').slice(1),y=p.map(a=>+(a.match(/([\d.]+)%\s*$/)||[])[1]),r=p.map(a=>a.replace(/\s*[\d.]+%\s*$/,''));let a=Number.isFinite(y[0])?y[0]:Number.isFinite(y[1])?100-y[1]:50;
    if(/^transparent$/.test(r[1]))return a>=60?renkler(r[0]):`rgba(128,132,145,${(a/100).toFixed(2)})`;if(/^transparent$/.test(r[0]))return a<=40?renkler(r[1]):`rgba(128,132,145,${(1-a/100).toFixed(2)})`;return renkler(a>=50?r[0]:r[1])}
  root.walkDecls(d=>{if(d.prop.startsWith('--')&&!/color-mix|dvh|svh|lvh/.test(d.value))return;let v=d.value;
    v=v.replace(/(-?[\d.]+)(d|s|l)vh\b/g,(m,n)=>`calc(var(--vh,1vh)*${n})`).replace(/(-?[\d.]+)cq(w|i)\b/g,'$1vw').replace(/(-?[\d.]+)cq(h|b)\b/g,'calc(var(--vh,1vh)*$1)').replace(/(-?[\d.]+)\*1cqmin/g,'$1px').replace(/(-?[\d.]+)cq(min|max)\b/g,(m,n)=>(n*.5).toFixed(1)+'px');
    if(/\bclamp\(/.test(v)){const t=VP(v);t.walk(n=>{if(n.type==='function'&&n.value==='clamp'){const a=bol(VP.stringify(n.nodes),',');if(a.length===3){n.value='max';n.nodes=VP(`${a[0]},min(${a[1]},${a[2]})`).nodes}}});v=VP.stringify(t.nodes)}
    v=renkler(v);
    if(/^overflow(-[xy])?$/.test(d.prop)&&/\bclip\b/.test(v))v=v.replace(/\bclip\b/g,'hidden');
    if(/safe center|unsafe/.test(v))v=v.replace(/(un)?safe /g,'');
    if(d.prop==='width'||d.prop==='height'||/^(min|max)-/.test(d.prop))if(v==='stretch')v='100%';
    d.value=v});
  root.walkRules(r=>{if(r.parent.type==='atrule'&&/keyframes$/.test(r.parent.name))return;
    let l=r.selectors.flatMap(acIs).map(s=>{/* :has → tarayıcıda konan öznitelik */
      for(let g=0;g<6;g++){const m=/:has\(/.exec(s);if(!m)break;let j=m.index+5,d=1;for(;d;j++){if(s[j]==='(')d++;if(s[j]===')')d--}const ic=s.slice(m.index+5,j-1);if(/:(active|hover|focus)/.test(ic))return null;
        let on=s.slice(0,m.index);const nt=/:not\($/.test(on);const bas=nt?on.slice(0,-5):on,yeri=bas.replace(/:not\((\.[\w-]+|\[[^\]]*\])\)/g,'');const anah=yeri+'\n'+ic;let k=HAS.findIndex(h=>h[0]===yeri&&h[1]===ic);if(k<0)k=HAS.push([yeri,ic])-1;say.has++;s=on+`[h-${k}]`+s.slice(j)}
      return mod!=='orta'?karmasikNot(s):s}).filter(Boolean);
    if(!l.length){r.remove();return}const saf=l.filter(s=>!RISK.test(s)),ris=l.filter(s=>RISK.test(s));for(const s of ris)r.cloneBefore({selectors:[s]});if(saf.length)r.selectors=[...new Set(saf)];else r.remove()});
  if(mod!=='orta')eskit(root,{AR,GAP,say});if(mod==='dugme'){dugmele(root);sec(root)}root.prepend(P.parse('button{align-items:normal}'));/* eski tarayıcıların kendi stili düğmede flex-start diyor */
  return{css:root.toString(),gap:GAP.join(''),cm:CM,has:HAS,ar:AR,uyari:[...uy],say}};

/* ── yalnız en eskiler: translate/scale/rotate → transform; oran ve boşluk listeleri ── */
const kd0=(r,x)=>{const n=r.nodes.find(n=>n.prop==='flex-direction');return n?/column/.test(n.value):x.k};
const son=s=>{const m=s.match(/[^\s>+~]*(?:\([^)]*\)[^\s>+~]*)*$/);const k=m?m[0]:s;/* yalnız etiketse (button, span) atasıyla birlikte: başka yerin düğmesiyle karışmasın */return/^[a-z]\w*$/.test(k)&&k!==s?s.replace(/:(hover|active|focus[\w-]*)/g,'').split(/[\s>+~]+/).slice(-2).join(' '):k},BIR=['translate','rotate','scale'];
function eskit(root,{AR,GAP,say}){const IDX=[],FL=new Map();
  const parca=s=>{const k=son(s),pe=(k.match(/::?(before|after)/)||[])[1]||'';return{pe,kl:(k.replace(/:not\([^)]*\)/g,'').match(/[.#][\w-]+|\[[^\]]+\]|^[a-z]\w*/g)||[])}};
  const yaz=o=>{let t='';if(o.translate&&o.translate!=='none')t+=`translate(${bol(o.translate).slice(0,2).join(',')}) `;if(o.rotate&&o.rotate!=='none'){const a=bol(o.rotate);t+=a.length===2?`rotate${a[0].toUpperCase()}(${a[1]}) `:`rotate(${a[0]}) `}if(o.scale&&o.scale!=='none')t+=`scale(${bol(o.scale).slice(0,2).join(',')}) `;if(o.transform&&o.transform!=='none')t+=o.transform;return t.trim()||'none'};
  root.walkRules(r=>{const kf=r.parent.type==='atrule'&&/keyframes$/.test(r.parent.name);const o={};let on='';r.each(d=>{if(d.type==='decl'&&(BIR.includes(d.prop)||d.prop==='transform')){o[d.prop]=d.value;if(d.important)on='!important'}});
    if(!kf)r.each(d=>{if(d.type!=='decl')return;if(d.prop==='display'||d.prop==='flex-direction'||d.prop==='flex-wrap'||d.prop==='flex-flow')for(const s0 of r.selectors){const s=s0.trim(),k=son(s),x=FL.get(k)||{};if(d.prop==='display'){x.d=d.value;if(/flex/.test(d.value))x.f=1}else if(k===s||!x.sf){if(/column/.test(d.value))x.k=1;else if(d.prop==='flex-direction')x.k=0;if(/(^|\s)wrap/.test(d.value))x.w=1}if(k===s){x.sf=1;/* bağlı kural (.a .b) sade kuralı (.b) ezmesin */if(!r.nodes.some(n=>n.prop==='flex-direction'||n.prop==='flex-flow'))x.k=x.kd||0;else x.kd=x.k}FL.set(k,x)}});
    if(!BIR.some(k=>o[k]!==undefined))return;say.tr++;
    if(kf){r.each(d=>{if(d.type==='decl'&&BIR.includes(d.prop))d.remove()});r.walkDecls('transform',d=>d.remove());r.append({prop:'transform',value:yaz(o)});return}
    if(!o.translate&&!o.transform&&/:(hover|active|focus)/.test(r.selector)){r.each(d=>{if(d.type==='decl'&&BIR.includes(d.prop))d.remove()});return}
    /* aynı öğenin önceki kuralından eksik olanı devral (ortalama kaymasın) */
    const ps=r.selectors.map(parca),tam={};for(const k of[...BIR,'transform'])if(o[k]===undefined)for(let i=IDX.length-1;i>=0;i--){const x=IDX[i];if(x.o[k]===undefined)continue;if(x.ps.some(a=>a.kl.length&&ps.every(b=>a.pe===b.pe&&a.kl.every(c=>b.kl.includes(c))))){tam[k]=x.o[k];break}}
    IDX.push({ps,o:{...tam,...o}});r.each(d=>{if(d.type==='decl'&&(BIR.includes(d.prop)||d.prop==='transform'))d.remove()});r.append({prop:'transform',value:yaz({...tam,...o}),important:!!on})});
  root.walkDecls(d=>{if(/^transition(-property)?$/.test(d.prop)||d.prop==='will-change')d.value=bol(d.value,',').map(x=>x.replace(/^(translate|scale|rotate)(?=\s|$)/,'transform')).filter((x,i,a)=>a.findIndex(y=>y.split(' ')[0]===x.split(' ')[0])===i).join(',');
    if(d.prop==='aspect-ratio'&&!/keyframes/.test(d.parent.parent?.name||'')){const m=d.value.match(/^([\d.]+)(?:\s*\/\s*([\d.]+))?$/),has=k=>d.parent.nodes.some(n=>n.prop===k&&n.value!=='auto'),md=d.parent.parent.name==='media'?d.parent.parent.params:'';const sl=d.parent.selectors.filter(s=>!/:(hover|active|focus)|::/.test(s)).join(',');if(sl&&!(has('width')&&has('height')))AR.push([sl,m?+(m[1]/(m[2]||1)).toFixed(4):0,has('height')&&!has('width')?'w':'h',md]);}});
  /* flex boşluğu */
  root.walkDecls(/^(gap|column-gap|row-gap)$/,d=>{const r=d.parent;if(r.type!=='rule')return;const[a,b]=bol(d.value),ry=d.prop==='column-gap'?null:a,rx=d.prop==='row-gap'?null:b||a;const sar=[];for(const s of r.selectors){if(/::/.test(s))continue;const x=FL.get(son(s))||FL.get(son(s).replace(/:not\([^)]*\)|:[\w-]+$/g,''))||{};const kd=r.nodes.find(n=>n.prop==='display');if(kd&&!/flex/.test(kd.value))continue;if(x.d&&!x.f)continue;if(!x.d&&x.k===undefined&&!x.w)continue;const tek=/^\.[\w-]+$/.test(s);
      let y='';if(x.w)y=`${s}>*{${rx&&!/^0/.test(rx)?`margin-right:${rx};`:''}${ry&&!/^0/.test(ry)?`margin-bottom:${ry}`:''}}${ry&&!/^0/.test(ry)&&!r.nodes.some(n=>n.prop==='background')?(altPay(r,s,ry),''):''}`;else if(kd0(r,x)){if(ry)y=`${s}>*+*{margin-top:${ry}${tek?'':';margin-left:0'}}`}else if(rx)y=`${s}>*+*{margin-left:${rx}}`;if(y)sar.push(y)}
    if(!sar.length)return;say.gap++;let t=sar.join('');for(let p=r.parent;p&&p.type==='atrule';p=p.parent)t=`@${p.name} ${p.params}{${t}}`;GAP.push(t)})}

/* saran kutuda son satırın altındaki fazlalık: kutunun kendi alt payından düşülür */
function altPay(r,s,ry){let a='0px';r.each(n=>{if(n.type!=='decl')return;if(n.prop==='margin'){const p=bol(n.value);a=p[2]||p[0]}else if(n.prop==='margin-bottom')a=n.value;else if(n.prop==='margin-block')a=bol(n.value)[1]||n.value});if(a!=='auto')r.after(P.rule({selectors:[s],nodes:[P.decl({prop:'margin-bottom',value:`calc(${a==='0'?'0px':a} - ${ry})`})]}))}

/* Chrome <83: <button> ızgara olamıyor → ortalayan ızgaralar esnek kutuya */
function dugmele(root){root.walkRules(r=>{let g=null,pi=null,k=0;r.each(d=>{if(d.type!=='decl')return;if(d.prop==='display'&&/^(inline-)?grid$/.test(d.value))g=d;if(d.prop==='place-items'||d.prop==='justify-items')pi=d;if(/^grid-|^place-content|^align-content|^justify-content/.test(d.prop)&&!/^grid-area|^grid-(row|column)$/.test(d.prop))k=1});
  if(!g||!pi||k||!/center/.test(pi.value))return;g.value=g.value==='grid'?'flex':'inline-flex';pi.replaceWith({prop:'flex-direction',value:'column'},{prop:'align-items',value:'center'},{prop:'justify-content',value:'center'});const b=r.nodes.find(n=>n.prop==='gap');if(b&&!/^0/.test(b.value))r.after(P.rule({selectors:r.selectors.map(s=>s+'>*+*'),nodes:[P.decl({prop:'margin-top',value:bol(b.value)[0]})]}))})}

/* Chrome <79 min()/max(), <69 env() bilmez → 360×640 telefonda kazanan değer önce yazılır, bilen tarayıcı asıl satırı kullanır */
function sec(root){/* Chrome <72: sütun hâlinde kayan listede öğeler ezilir */
  const KS=new Set();root.walkDecls('overflow-y',d=>{if(/auto|scroll/.test(d.value))d.parent.selectors.forEach(s=>KS.add(s))});root.walkDecls('overflow',d=>{if(/auto|scroll/.test(d.value))d.parent.selectors.forEach(s=>KS.add(s))});root.prepend(P.parse([...KS].filter(s=>!/::/.test(s)).map(s=>s+'>*').join(',')+'{flex-shrink:0}'));
  const KV={};root.walkDecls(/^--/,d=>{if(/^(:root|html)$/.test(d.parent.selector||'')&&!(d.prop in KV))KV[d.prop]=d.value});
  const say=(x,n=0)=>{if(n>6)return NaN;x=x.replace(/var\((--[\w-]+)(?:,((?:[^()]|\([^()]*\))*))?\)/g,(m,k,y)=>'('+(KV[k]!==undefined?KV[k]:y||'NaN')+')');if(/var\(/.test(x))return say(x,n+1);x=x.replace(/calc/g,'').replace(/([\d.]+)(px|vw|vh|%|em|rem|vmin|vmax)/g,(m,a,b)=>a*({px:1,vw:3.6,vh:6.4,'%':3.6,em:15,rem:16,vmin:3.6,vmax:6.4})[b]);if(!/^[\d.\s()+*\/-]+$/.test(x))return NaN;try{return Function('return '+x)()}catch(e){return NaN}};
  const SB=[];const coz=v=>{const t=VP(v);const gez=l=>{for(let i=0;i<l.length;i++){const n=l[i];if(n.nodes)gez(n.nodes);if(n.type!=='function')continue;if(n.value==='env')l[i]={type:'word',value:'0px'};else if(n.value==='min'||n.value==='max'){const a=bol(VP.stringify(n.nodes),','),s=a.map(x=>say(x)).map((x,i)=>[x,i]).filter(x=>!isNaN(x[0]));s.sort((p,q)=>n.value==='min'?p[0]-q[0]:q[0]-p[0]);const k=a[s.length?s[0][1]:0];l[i]={type:'word',value:/\s[+*\/-]\s|\)\s*[*\/]|[\w%)][*\/]/.test(k)&&!/^(calc|var)\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)$/.test(k)?`calc(${k})`:k}}}};gez(t.nodes);return VP.stringify(t.nodes)};
  root.walkDecls(d=>{if(!/\b(min|max|env)\(/.test(d.value))return;const v=coz(d.value);if(v===d.value)return;if(d.prop.startsWith('--')){return}if(!/var\(/.test(d.value)){d.cloneBefore({value:v});return}
    /* var() içeren satır “geçerli” sayılıp boşa düşer → asıl satır @supports içine */const r=d.parent;if(r.type!=='rule'||/keyframes$/.test(r.parent.name||'')){d.value=v;return}const y=P.atRule({name:'supports',params:'(width:min(1px,2px)) and (top:env(a,0px))'}),k=P.rule({selectors:r.selectors});k.append(d.clone());y.append(k);let son=r;while(son.next()&&son.next()._sb===r)son=son.next();y._sb=r;SB.push([son,y]);d.value=v});SB.reverse().forEach(([r,y])=>r.after(y))}
