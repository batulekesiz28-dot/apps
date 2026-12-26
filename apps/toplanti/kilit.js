/* ── Şifreli gruplar (2026-12-22, kullanıcı: “şifreli gruplar ekle, sadece şifreyle girilebilsin”) ──
   Sunucu kuralı değişmeden gerçek kilit: grubun şifresi hiçbir yere gönderilmez. Şifreden PBKDF2 ile anahtar üretilir; mesaj metni, yanıt alıntısı,
   dosya adı, küçük resim ve dosyanın kendisi bu anahtarla AES-GCM ile şifrelenip öyle yazılır → şifreyi bilmeyen (grup kodunu bilse, veritabanını
   okusa da) sadece anlamsız harf görür. Şifresiz kalanlar: grup adı/fotoğrafı, kim ne zaman yazdı, tepkiler, arama ve oyun kartları.
   Kilit bilgisi (tuz + doğrulama parçası) ⁣L⁣ kontrol mesajında; her şifreli mesaj kendi kilidinin kimliğini de taşır (sonradan şifre değişirse
   eskiler eski anahtarla okunur). Anahtar bu cihazda toplanti:kk:<kod> içinde durur; başka cihazda şifre bir kez daha sorulur. */
const Kilit=(()=>{
  const MK='\u2066',HD='🔒 Şifreli mesaj (görmek için uygulamayı yenile)\n',IT=250000,te=new TextEncoder(),td=new TextDecoder();
  const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  /* 15 bit = 1 harf (U+3400…U+B3FF): mesaj alanı 4000 harf; base64 olsaydı uzun Türkçe mesaj sığmazdı */
  function enc15(u){let o='',b=0,n=0;for(const x of u){b=b<<8|x;n+=8;if(n>=15){n-=15;o+=String.fromCharCode(0x3400+(b>>n&0x7fff));b&=(1<<n)-1}}if(n)o+=String.fromCharCode(0x3400+(b<<15-n&0x7fff));return u.length+'.'+o}
  function dec15(s){const p=s.indexOf('.'),L=+s.slice(0,p),o=new Uint8Array(L);let b=0,n=0,j=0;for(let i=p+1;i<s.length&&j<L;i++){b=b<<15|s.charCodeAt(i)-0x3400;n+=15;while(n>=8&&j<L){n-=8;o[j++]=b>>n&255;b&=(1<<n)-1}}if(j<L)throw new Error('kısa');return o}
  const CK=new Map(),TX=new Map();
  const KC=new Map(),keys=code=>{let o=KC.get(code);if(!o)KC.set(code,o=get('toplanti:kk:'+code,{})||{});return o},has=(code,id)=>!!keys(code)[id];
  const imp=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
  async function key(code,id){if(CK.has(id))return CK.get(id);const k=keys(code)[id];if(!k)return null;const c=await imp(un64(k));CK.set(id,c);return c}
  async function derive(code,pass,salt,it){const m=await crypto.subtle.importKey('raw',te.encode(String(pass).normalize('NFKC').trim()),'PBKDF2',false,['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode(code+'|'+salt),iterations:it||IT},m,256))}
  async function box(k,u){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,u)),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return o}
  const unbox=async(k,u)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},k,u.subarray(12)));
  /* yeni kilit: kontrol mesajının metni + anahtar */
  async function make(code,pass){const s=b64(crypto.getRandomValues(new Uint8Array(12))),raw=await derive(code,pass,s,IT),k=await imp(raw);return{raw,t:JSON.stringify({s,i:IT,v:b64(await box(k,te.encode('tamam')))})}}
  function keep(code,id,raw){const o=keys(code);o[id]=b64(raw);put('toplanti:kk:'+code,o);CK.delete(id)}
  /* şifre doğru mu → doğruysa anahtarı sakla */
  async function open(code,lk,pass){const raw=await derive(code,pass,lk.s,Math.min(2e6,Math.max(1e4,lk.i|0))),k=await imp(raw);try{if(td.decode(await unbox(k,un64(lk.v)))!=='tamam')return false}catch{return false}keep(code,lk.id,raw);return true}
  const is=t=>typeof t==='string'&&t[0]===MK,idOf=t=>{const r=/\n([a-z0-9]{12,32})\|/.exec(String(t).slice(0,120));return r?r[1]:''},got=t=>TX.get(t)||null;
  function memo(t,p){TX.set(t,p);if(TX.size>4000)TX.delete(TX.keys().next().value)}
  async function seal(code,id,o){const k=await key(code,id);if(!k)throw Object.assign(new Error('kilitli'),{code:'locked'});const t=MK+HD+id+'|'+enc15(await box(k,te.encode(JSON.stringify(o))));if(t.length>4000)throw Object.assign(new Error('uzun'),{code:'too-long'});memo(t,o);return t}
  async function read(code,t){if(TX.has(t))return TX.get(t);const id=idOf(t),k=id&&await key(code,id);if(!k)return null;try{const o=JSON.parse(td.decode(await unbox(k,dec15(t.slice(t.indexOf('|')+1)))));o.lk=id;memo(t,o);return o}catch(e){console.warn('kilit',e);return null}}
  /* küçük resim: data:image/webp;base64,<şifreli bayt> (kural biçimi aynı kalsın) */
  async function sealTh(code,id,th){const r=/^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(th||'');if(!r)return['',''];const o='data:image/webp;base64,'+b64(await box(await key(code,id),un64(r[2])));return o.length>61000?['','']:[o,r[1]]}
  async function openTh(code,id,th,ty){try{return'data:image/'+(ty||'jpeg')+';base64,'+b64(await unbox(await key(code,id),un64(th.slice(th.indexOf(',')+1))))}catch{return''}}
  const part=async(code,id,u)=>box(await key(code,id),u),unpart=async(code,id,u)=>unbox(await key(code,id),u);
  return{enc15,dec15,box,unbox,b64,make,keep,open,has,is,idOf,got,seal,read,sealTh,openTh,part,unpart,drop:(code)=>{try{localStorage.removeItem('toplanti:kk:'+code)}catch{}KC.delete(code);CK.clear();TX.clear()}}})();
