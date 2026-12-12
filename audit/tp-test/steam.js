// Steam'i arkadaşlara göster: A Steam'ini bağlar → profilde sm (ya da kural yoksa yedek kayıt) → B, A'nın profil kartında
// “Steam profili” düğmesini görür, açar, başarımlara bakar. node audit/tp-test/steam.js [kuralsiz]  (Steam'e internet gerekir)
const {chromium}=require('playwright');const FF=require('./fakefs.js');
const URL='http://localhost:8811/apps/toplanti/',SID='76561197968575517';
const A={uid:'useraaaaaaaaaaaa1',name:'Ali Test'},B={uid:'userbbbbbbbbbbbb2',name:'Ayşe Test'},Cu={uid:'usercccccccccccc3',name:'Cem Test'};
let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log((c?'✓ ':'✗ ')+t)};
(async()=>{const S=FF.store(),now=Date.now(),kuralsiz=process.argv[2]==='kuralsiz';
 if(kuralsiz)S.deny=w=>/^toplanti_users\/[^/]+$/.test(w.path)&&w.data&&'sm' in w.data;
 for(const u of [A,B,Cu]){S.set('toplanti_ok/'+u.uid,{at:{__fv:'ts'}});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase(),on:now});S.set('toplanti_handles/'+u.name.split(' ')[0].toLowerCase(),{u:u.uid})}
 for(const[x,y]of[[A,B],[B,A]])S.set(`toplanti_users/${x.uid}/friends/${y.uid}`,{s:'ok'});
 const b=await chromium.launch();
 const mk=async(u,ls={})=>{const ctx=await b.newContext({viewport:{width:1280,height:800}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|giphy|klipy|meme-api|wikimedia|reddit/,r=>r.abort());
  await p.addInitScript(ls=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:clk','"x"'],['toplanti:name','"Ben"'],...Object.entries(ls)])localStorage.setItem(k,v)},ls);
  await S.attach(p,u);await p.goto(URL);await p.waitForTimeout(5000);await p.evaluate(()=>document.querySelectorAll('.nws,.sh-bg').forEach(x=>x.remove()));return p};
 const pa=await mk(A,{'toplanti:steam':JSON.stringify({id:SID,at:now})});
 const prof=S.get('toplanti_users/'+A.uid);
 if(kuralsiz){ok(!prof.sm,'kural yokken profile yazılmadı');ok(S.D.size&&[...S.D.keys()].some(k=>/^toplanti\/[A-Z0-9]{6}\/meta\/info$/.test(k)&&String(S.D.get(k).n).startsWith('stm:'+SID)),'yedek kayıt yazıldı')}
 else ok(prof.sm===SID,'profilde sm='+prof.sm);
 const pb=await mk(B),pc=await mk(Cu);
 const card=async(p,u)=>{await p.evaluate(u=>People.pcard?People.pcard(u):null,u);};
 // profil kartını aç (dışa açık değilse avatara tıklama yolunu taklit et)
 const open=async(p,u)=>p.evaluate(u=>{const a=document.createElement('span');a.className='ava';a.dataset.u=u;const w=document.createElement('span');w.className='sb-av';w.append(a);document.body.append(w);a.click();w.remove()},u);
 await open(pb,A.uid);await pb.waitForTimeout(1500);
 ok(await pb.locator('.pcard .pc-stm:not([hidden])').count()===1,'arkadaş (B) kartta Steam düğmesini görüyor');
 await open(pc,A.uid);await pc.waitForTimeout(1500);
 ok(await pc.locator('.pcard .pc-stm:not([hidden])').count()===0,'arkadaş olmayan (C) görmüyor');
 await pb.locator('.pc-stm').click();await pb.waitForSelector('.stm-bg .stm-pf, .stm-bg .stm-hero',{timeout:30000});
 const nm=await pb.locator('.stm-bg .stm-pt b').textContent().catch(()=>'');ok(!!nm,'B, A’nın Steam profilini görüyor: '+nm);
 ok(await pb.locator('.stm-bg [data-stm=un], .stm-bg [data-stm=share]').count()===0,'B’de bağlantıyı kaldır/paylaş yok');
 const n=await pb.locator('.stm-bg [data-stm=ach]').count();console.log('· oyun listesi '+n+(n?'':' (bu deneme hesabında son oynanan oyun yok)'));
 if(n){await pb.locator('.stm-bg [data-stm=ach]').first().click();await pb.waitForFunction(()=>{const b=document.querySelector('.stm-bg .stm-al');return b&&!/yükleniyor/.test(b.textContent)},null,{timeout:40000});
  const t=await pb.locator('.stm-bg .stm-al').first().innerText();ok(/başarım/.test(t)&&!/alınamadı/.test(t),'başarımlar: '+t.split('\n').slice(0,2).join(' '))}
 await pb.screenshot({path:'/tmp/claude-0/s/231587829078/scratchpad/stm-friend.png'});
 await pb.keyboard.press('Escape');ok(await pb.locator('.stm-bg').count()===0,'Esc kapatır');
 // A paylaşımı kapatır → B artık görmez
 await pa.evaluate(()=>{localStorage.setItem('toplanti:steamshare','false');Steam.sync(true)});await pa.waitForTimeout(1200);
 await pb.evaluate(()=>location.reload());await pb.waitForTimeout(5000);await pb.evaluate(()=>document.querySelectorAll('.nws,.sh-bg').forEach(x=>x.remove()));
 await open(pb,A.uid);await pb.waitForTimeout(1500);ok(await pb.locator('.pcard .pc-stm:not([hidden])').count()===0,'paylaşım kapatınca B görmüyor');
 for(const[p,n]of[[pa,'A'],[pb,'B'],[pc,'C']])ok(!p.errs.length,n+' JS hatası yok '+p.errs.slice(0,2).join(' | '));
 await b.close();console.log(bad?`✗ ${bad} hata`:'✓ hepsi geçti');process.exit(bad?1:0)})();
