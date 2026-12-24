/* 👴 Toplantı'nın eski telefon sürümünü üretir: apps/toplanti/index.html + ?v='li dosyalar → apps/toplanti/eski.html + eski/ + kökte sw-eski.js
   node tools/toplanti-eski/derle.js            üret
   node tools/toplanti-eski/derle.js --kontrol  güncel mi bak (değilse çıkış 1)
   Kaynak yalnız index.html ve dosyalarıdır; eski/ altına ELLE DOKUNMA. Yeni telefonlar bunları hiç indirmez. */
const es=require('esbuild'),fs=require('fs'),path=require('path'),cr=require('crypto');const{cevir}=require('./css.js');
const KOK=path.join(__dirname,'../..'),T=path.join(KOK,'apps/toplanti'),E=path.join(T,'eski'),oku=f=>fs.readFileSync(f,'utf8');
const HD={target:['chrome61','ios12'],supported:{destructuring:true},minify:true,legalComments:'none',charset:'utf8',logLevel:'silent'};
const html=oku(T+'/index.html'),YOL=[['../../shared/cors.js','eski/cors.js'],["'emoji-tr.js","'eski/emoji-tr.js"],["'hf-worklet.js","'eski/hf-worklet.js"],["'vox-worklet.js","'eski/vox-worklet.js"],["'./vendor/ns/index.js'","'./eski/ns/index.js'"],['../../sw.js','../../sw-eski.js']];
/* \p{Extended_Pictographic} Chrome <71'de yok → aralıklar */
const EPI='\\u{1F000}-\\u{1FAFF}\\u{2190}-\\u{21FF}\\u{2300}-\\u{23FF}\\u{25A0}-\\u{27BF}\\u{2900}-\\u{297F}\\u{2B00}-\\u{2BFF}\\u{A9}\\u{AE}\\u{203C}\\u{2049}\\u{2122}\\u{2139}\\u{3030}\\u{303D}\\u{3297}\\u{3299}',EKO='#*0-9\\u{200D}\\u{20E3}\\u{FE0F}\\u{1F1E6}-\\u{1F1FF}\\u{1F3FB}-\\u{1F3FF}\\u{E0020}-\\u{E007F}';
const resim=s=>s.replace(/\\p\{(Extended_Pictographic|Emoji_Component|RGI_Emoji)\}/g,(m,a,i)=>{const o=s.slice(Math.max(0,i-200),i),ic=o.lastIndexOf('[')>o.lastIndexOf(']'),r=a==='Emoji_Component'?EKO:EPI;return ic?r:'['+r+']'});
const js=(f,s)=>{s=resim(s);if(/skin\.js$/.test(f))for(const[a,b]of SKIN)s=s.split(a).join(b);for(const[a,b]of YOL)s=s.split(a).join(b);const r=es.transformSync(s,{...HD,sourcefile:f});for(const w of r.warnings)console.log('uyarı',f,w.text);if(/new RegExp\("[^"]*","[a-z]*[dvs]/.test(r.code)&&!/new RegExp\("[^"]*","[a-z]*[dvs]/.test(s))console.log('uyarı: çevrilemeyen düzenli ifade',f);return r.code};
const SKIN=[['color-mix(in srgb,var(--ink) 82%,var(--bg))','var(--ink)'],['color-mix(in srgb,var(--ink) 18%,transparent)','rgba(128,132,145,.4)'],['color-mix(in srgb,var(--ink) 26%,transparent)','rgba(128,132,145,.55)'],['color-mix(in srgb,currentColor 22%,transparent)','rgba(128,132,145,.45)'],['color-mix(in srgb,currentColor 34%,transparent)','rgba(128,132,145,.6)']];
const cik={},ekle=(f,s)=>{cik[f]=s};
/* betikler */
let govde=html;const DOS=[...html.matchAll(/<script src="([^"?]+)(?:\?v=[^"]*)?"><\/script>/g)].map(m=>m[1]);for(const f of DOS)ekle('eski/'+path.basename(f),js(f,oku(path.join(T,f))));
for(const f of['emoji-tr.js','hf-worklet.js','vox-worklet.js','lookfx-worker.js','../../shared/cors.js','../../shared/motion.js','../../shared/install.js'])ekle('eski/'+path.basename(f),js(f,oku(path.join(T,f))));
const tuval=oku(__dirname+'/yama-tuval.js');cik['eski/lookfx-worker.js']=js('yama-tuval.js',tuval)+cik['eski/lookfx-worker.js'];
for(const f of fs.readdirSync(T+'/vendor/ns').filter(f=>f==='index.js'))ekle('eski/ns/'+f,js(f,oku(T+'/vendor/ns/'+f)));
ekle('eski/skin.css',es.transformSync(oku(KOK+'/shared/skin.css'),{...HD,loader:'css'}).code);
/* stil: satır içi + bağlantılar, sayfadaki sırayla */
let css='';const KB=govde.indexOf('</head>');/* yalnız <head>: betiklerin içindeki <style> metinlerine dokunma */govde=govde.slice(0,KB).replace(/<style>([\s\S]*?)<\/style>|<link rel="stylesheet" href="([^"?]+)(?:\?v=[^"]*)?">/g,(m,ic,f)=>{let s=ic!==undefined?ic:oku(path.join(T,f));if(f&&/\//.test(f)){const d=path.dirname(f);s=s.replace(/url\((['"]?)(?!data:|https?:|\/|#)/g,`url($1${d}/`)}css+=s+'\n';return css.length===s.length+1?'<!--STIL-->':''})+govde.slice(KB);
css=css.replace(/url\((['"]?)(?!data:|https?:|\/|#)/g,'url($1../');
const O=cevir(css,'orta'),L=cevir(css,'eski'),DG=cevir(css,'dugme');if(JSON.stringify(O.cm)!==JSON.stringify(L.cm)||JSON.stringify(O.has)!==JSON.stringify(L.has))throw Error('iki stilin listeleri ayrıştı');
const cs=(s,t)=>es.transformSync(s,{loader:'css',minify:true,legalComments:'none',charset:'utf8',target:t,logLevel:'silent'}).code;ekle('eski/orta.css',cs(O.css,['chrome95','ios14.5']));ekle('eski/eski.css',cs(L.css,['chrome61','ios12']));ekle('eski/enski.css',cs(DG.gap+DG.css,['chrome61','ios12']));
const ozet=()=>cr.createHash('sha1').update(Object.keys(cik).sort().map(k=>k+cik[k]).join()).digest('hex').slice(0,10);
/* sayfa */
govde=govde.replace(/<script src="([^"?]+)(?:\?v=[^"]*)?"><\/script>/g,(m,f)=>`<script src="eski/${path.basename(f)}?v=@V"></script>`).replace(/<script>([\s\S]*?)<\/script>/g,(m,s)=>`<script>${js('index.html',s).trim().replace(/<\/script/gi,'<\\/script')}</script>`).replace(/<!--(?!STIL)[\s\S]*?-->/g,'');
const veri={cm:L.cm,has:L.has,ar:L.ar};const yama=js('yama-tuval.js',tuval)+`var YAMA=${JSON.stringify(veri)};YAMA.v=(document.currentScript&&(document.currentScript.src.split('v=')[1]))||'';`+js('yama.js',oku(__dirname+'/yama.js'));ekle('eski/yama.js',yama);
govde=govde.replace('<!--STIL-->','<script src="eski/yama.js?v=@V"></script>');ekle('sw',js('sw.js',oku(KOK+'/sw.js')));const V=ozet();
ekle('eski.html',govde.replace(/@V/g,V));
const yer=k=>k==='sw'?KOK+'/sw-eski.js':path.join(T,k);
if(process.argv.includes('--kontrol')){const f=Object.keys(cik).filter(k=>!fs.existsSync(yer(k))||oku(yer(k))!==cik[k]);console.log(f.length?'ESKİ KALMIŞ: '+f.join(', ')+'\n→ node tools/toplanti-eski/derle.js':'güncel');process.exit(f.length?1:0)}
fs.mkdirSync(E+'/ns',{recursive:true});for(const f of fs.readdirSync(E))if(fs.statSync(E+'/'+f).isFile()&&!cik['eski/'+f])fs.unlinkSync(E+'/'+f);
for(const k in cik)fs.writeFileSync(yer(k),cik[k]);
console.log('sürüm',V,'· renk',L.cm.length,'· :has',L.has.length,'· oran',L.ar.length,'·',JSON.stringify(L.say),'· yerel renk',L.uyari.length);if(process.argv.includes('-v'))console.log(L.uyari.join('\n'),'\n',L.has.map(x=>x.join(' ⊃ ')).join('\n'));
