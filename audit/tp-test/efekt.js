// Efektler: ses değiştirici yok, kendiliğinden tuş yok, eski hazır tuşlar bir kez silinir, elle verilen kalır, mikrofon sesi geçer
const {setup}=require('./h.js');const S=process.env.SHOT;let bad=0;const T=(n,o,x='')=>{console.log(o?'✓':'✗',n,o?'':x);if(!o)bad++};
const say=p=>p.evaluate(()=>JSON.parse(localStorage['toplanti:sfx']||'{}'));
(async()=>{for(const [ad,vp] of [['pc',{width:1100,height:760}],['tel',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}]]){
  const{b,p}=await setup(vp);const ist=[];p.on('response',r=>{if(r.status()===404)ist.push(r.url())});
  // eski kullanıcı: hazır tuşlar kayıtlı, birini kendisi değiştirmiş (tada → q), sesi robot kalmış
  await p.evaluate(()=>{localStorage['toplanti:sfx']=JSON.stringify({vol:.5,keys:{tada:'q',clap:'2',drum:'3',hurda:'0'}});localStorage['toplanti:vox']='"robot"'});await p.reload();await p.waitForTimeout(2000);await p.evaluate(()=>{window.subscribe=async()=>({close(){}});window.sig=async()=>{}});
  await p.join();
  T(ad+' mikrofon sesi geçiyor',await p.evaluate(async()=>{const a=L.ctx.createAnalyser(),d=new Float32Array(a.fftSize);L.last.connect(a);let m=0;for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,50));a.getFloatTimeDomainData(d);for(const v of d)m=Math.max(m,Math.abs(v))}L.last.disconnect(a);return m>.001}));
  await p.evaluate(()=>{const x=document.querySelector('[data-a=sfx]');if(x&&x.offsetParent)x.click();else Sfx.open(document.querySelector('.dock,.bar,#dock'))});await p.waitForTimeout(600);
  const q=await p.evaluate(()=>({pad:document.querySelectorAll('.fxp [data-fx]').length,vox:!!document.querySelector('.fxp .vx,[data-vox]')||typeof Vox!=='undefined',kbd:[...document.querySelectorAll('.fxp kbd')].map(k=>k.textContent),tas:document.querySelector('.fxp').getBoundingClientRect().top>=0&&document.querySelector('.fxp').scrollWidth<=document.querySelector('.fxp').clientWidth+1}));
  if(S)await p.screenshot({path:S+'/efekt-'+ad+'.png'});
  T(ad+' yalnız ses düğmeleri',q.pad===16&&!q.vox,JSON.stringify(q));T(ad+' hazır tuşlar silindi, elle verilen kaldı',q.kbd.join()==='Q',q.kbd.join());T(ad+' pencere ekrana sığıyor',q.tas);
  await p.keyboard.press('2');await p.waitForTimeout(300);T(ad+' 2 tuşu bir şey çalmıyor',await p.evaluate(()=>Sfx.__t.play.size===0));
  await p.keyboard.press('q');await p.waitForTimeout(400);T(ad+' Q çalıyor',await p.evaluate(()=>Sfx.__t.play.has('tada')));
  if(ad==='pc'){await p.click('[data-fxedit]');await p.click('[data-fx=clap]');await p.keyboard.press('2');await p.waitForTimeout(200);T('elle 2 verildi',(await say(p)).keys.clap==='2');
    await p.reload();await p.waitForTimeout(2000);await p.evaluate(()=>{window.subscribe=async()=>({close(){}});window.sig=async()=>{}});await p.join();await p.click('[data-a=sfx]');await p.waitForTimeout(400);
    T('yenileyince elle verilen 2 duruyor',await p.evaluate(()=>document.querySelector('[data-fx=clap] kbd')?.textContent==='2'));
    // yeni kullanıcı
    await p.evaluate(()=>localStorage.removeItem('toplanti:sfx'));await p.reload();await p.waitForTimeout(2000);await p.evaluate(()=>{window.subscribe=async()=>({close(){}});window.sig=async()=>{}});await p.join();await p.click('[data-a=sfx]');await p.waitForTimeout(400);
    T('yeni kullanıcıda hiç tuş yok',await p.evaluate(()=>!document.querySelector('.fxp kbd')))}
  T(ad+' eksik dosya / hata yok',!ist.length&&!p.errs.filter(e=>!/Transition was/.test(e)).length,ist.join()+p.errs.join('|'));await b.close()}
console.log(bad?bad+' hata':'hepsi tamam');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
