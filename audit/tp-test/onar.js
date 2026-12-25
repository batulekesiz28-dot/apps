// “Sesimi düzelt” (ek 144): node onar.js [--ses=kötü.wav] [--kayit=çıktı.wav] [--png=klasör] [--hafif: iki katman atlanır, hızlı bilgisayarın gecikmesi ölçülür] [--sinir=ms: yavaş makinede motoru yine de çalıştır, 4 işçiyle]
// Tek başına çalıştır: hız ölçümü içeriyor. --ses 48 kHz mono 16 bit wav olmalı (sahte mikrofon).
const {chromium}=require('playwright'),fs=require('fs');const A=k=>(process.argv.find(x=>x.startsWith('--'+k+'='))||'').slice(k.length+3);
const ses=A('ses'),kayit=A('kayit'),png=A('png'),hafif=process.argv.includes('--hafif'),sinir=hafif?'19':A('sinir');let kotu=0;const say=(ok,m)=>{console.log((ok?'✓ ':'✗ ')+m);if(!ok)kotu++};
(async()=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',...(ses?['--use-file-for-fake-audio-capture='+ses]:[])]});
const ac=async(vp,init)=>{const c=await b.newContext(vp);const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(/onar/i.test(m.text()))console.log('  ·',m.text())});
  await p.addInitScript(x=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:clk','"x"'],['toplanti:name','"Ben"'],...x])if(localStorage.getItem(k)===null)localStorage.setItem(k,v)},init||[]);
  if(sinir)await p.route('**/onar.js*',async r=>{const q=await r.fetch();r.fulfill({response:q,body:(await q.text()).replace(/SINIR=[\d.]+/,'SINIR='+sinir).replace('pay=hc>=8','pay=hc>=4')})});
  if(hafif)await p.route('**/onar-isci.js*',async r=>{const q=await r.fetch();r.fulfill({response:q,body:(await q.text()).replace('u>0&&u<100','u===1')})});
  await p.goto('http://localhost:8811/apps/toplanti/');await p.waitForTimeout(2000);await p.evaluate(()=>{window.subscribe=async()=>({close(){}});window.sig=async()=>{}});return p};
const katil=async p=>{await p.evaluate(()=>location.hash='oda=ABCDEF');await p.waitForTimeout(1500);await p.getByText('Şimdi katıl').click();await p.waitForTimeout(1500)};
const D=p=>p.evaluate(()=>({st:Onar.st,sr:Onar.sr,ms:Onar.ms,kes:Onar.kes||0,ns:L.nsNow,neden:Onar.neden}));
const bitti=p=>p.waitForFunction(()=>['acik','olmadi'].includes(Onar.st),null,{timeout:90000});
const p=await ac({viewport:{width:1366,height:800}});await katil(p);
say(await p.evaluate(()=>L.nsNow)==='ai','kapalıyken eski temizlik');
await p.evaluate(()=>{const x=document.createElement('button');x.dataset.a='onar';x.id='t';document.body.append(x);x.click()});
say((await D(p)).st==='hazirlaniyor','açınca hazırlanıyor');await bitti(p);await p.waitForTimeout(1200);let d=await D(p);console.log('  ',JSON.stringify(d));
if(d.st==='acik'){say(d.ns==='onar','motor zincirde ('+d.sr+' Hz, en yavaş işçi '+d.ms.toFixed(1)+' ms)');
  const rec=()=>p.evaluate(async sn=>{const c=L.ctx,al=async s=>{const q=c.createMediaStreamSource(new MediaStream([s])),n=c.createScriptProcessor(4096,1,1),a=[];n.onaudioprocess=e=>a.push(new Float32Array(e.inputBuffer.getChannelData(0)));q.connect(n);n.connect(c.destination);return()=>{q.disconnect();n.disconnect();const o=new Float32Array(a.length*4096);a.forEach((x,i)=>o.set(x,i*4096));return o}};
    const i=await al(L.raw.getAudioTracks?L.raw.getAudioTracks()[0]:L.raw),o=await al(L.proc);await new Promise(r=>setTimeout(r,sn*1000));const x=i(),y=o();
    /* gecikme: zarfların çapraz ilintisi (5 ms) */const z=v=>{const h=c.sampleRate/200|0,r=[];for(let k=0;k+h<=v.length;k+=h){let s=0;for(let j=0;j<h;j++)s+=v[k+j]**2;r.push(Math.log(s/h+1e-6))}const m=r.reduce((a,b)=>a+b,0)/r.length;return r.map(t=>t-m)};const X=z(x),Y=z(y);let en=-1e9,g=0;for(let l=0;l<120;l++){let s=0;for(let k=0;k+l<Math.min(X.length,Y.length);k++)s+=X[k]*Y[k+l];if(s>en){en=s;g=l*5}}
    const R=v=>Math.sqrt(v.reduce((a,b)=>a+b*b,0)/v.length);const e16=v=>{let s='';const u=new Uint8Array(new Int16Array(v.map(t=>Math.max(-1,Math.min(1,t))*32767)).buffer);for(let k=0;k<u.length;k+=32768)s+=String.fromCharCode(...u.subarray(k,k+32768));return btoa(s)};return{g,ri:R(x),ro:R(y),sr:c.sampleRate,x:e16(x),y:e16(y)}},ses?12:6);
  const k0=(await D(p)).kes,r=await rec();d=await D(p);console.log(`   gecikme ~${r.g} ms · giriş ${r.ri.toFixed(3)} → çıkış ${r.ro.toFixed(3)} · kopma ${d.kes-k0}`);if(ses)say(r.ro>.01,'ses çıkıyor');say(r.g<=250,'gecikme makul');say(d.kes-k0<=2,'kesinti yok');
  if(kayit)for(const [n,v] of [['ham_',r.x],['',r.y]]){const w=Buffer.from(v,'base64'),h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+w.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(r.sr,24);h.writeUInt32LE(r.sr*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(w.length,40);fs.writeFileSync(require('path').join(require('path').dirname(kayit),n+require('path').basename(kayit)),Buffer.concat([h,w]))}
  const sv=()=>p.evaluate(async()=>{const s=L.ctx.createMediaStreamSource(new MediaStream([L.proc])),a=L.ctx.createAnalyser();a.fftSize=4096;s.connect(a);let m=0;const f=new Float32Array(4096);for(let i=0;i<30;i++){await new Promise(r=>setTimeout(r,100));a.getFloatTimeDomainData(f);m=Math.max(m,...f.map(Math.abs))}s.disconnect();return m});
  await p.evaluate(()=>micSet(false));await p.waitForTimeout(500);say(await sv()<1e-4,'mikrofon kapalı → sessiz');
  await p.evaluate(()=>{document.activeElement?.blur()});await p.keyboard.down('Space');await p.waitForTimeout(900);const s1=await sv();await p.keyboard.up('Space');say(!ses||s1>.01,'boşlukla konuşma çalışıyor ('+s1.toFixed(3)+')');
  await p.evaluate(()=>micSet(true));await p.waitForTimeout(900);say(!ses||await sv()>.01,'mikrofon yeniden açıldı');
}else say(!!sinir||d.neden==='yavas','motor yetişemedi, hafif temizlik: '+d.ns);
if(png)await p.screenshot({path:png+'/gorusme.png'});
await p.evaluate(()=>settings('ses'));await p.waitForTimeout(900);const sat=p.locator('#onrH');say(await sat.count()===1,'ayar satırı: '+(await sat.textContent()));say(await p.locator('#abB').count()===1,'Karşılaştır düğmesi tek');say(!await p.getByText('Stüdyo ses').count(),'“Stüdyo ses” kalmadı');
if(png){await sat.scrollIntoViewIfNeeded();await p.screenshot({path:png+'/ayar.png'})}
if(d.st==='acik'){await p.locator('#abB').click();await p.waitForTimeout(1500);say(await p.evaluate(()=>!!AB),'Karşılaştır başladı');await p.waitForFunction(()=>!AB,null,{timeout:60000});say(true,'Karşılaştır bitti');
  await p.evaluate(async()=>{S.aq='music';await buildMic()});say(await p.evaluate(()=>L.nsNow)==='off','müzik modunda karışmıyor');await p.evaluate(async()=>{S.aq='hq';await buildMic()});say(await p.evaluate(()=>L.nsNow)==='onar','geri gelince yeniden çalışıyor')}
await p.evaluate(()=>document.querySelector('#t').click());await p.waitForTimeout(1200);say(await p.evaluate(()=>!S.fix&&L.nsNow==='ai'),'kapatınca eski temizlik');
say(!p.errs.length,'betik hatası yok '+p.errs.join(' | '));await p.context().close();
// dosya inmezse: sonsuz deneme yok, ses kesilmiyor
const q=await ac({viewport:{width:1366,height:800}},[['toplanti:cfg','{"fix":true,"studio":true}']]);let n=0;await q.route('**/vendor/ses/model.bin*',r=>{n++;r.abort()});await katil(q);await q.waitForFunction(()=>Onar.st==='olmadi',null,{timeout:30000});await q.waitForTimeout(2500);
say(n<=2&&await q.evaluate(()=>L.nsNow==='ai'&&!!L.proc),'dosya inmeyince hafif temizlik ('+n+' deneme)');say(await q.evaluate(()=>!('studio' in S)),'eski ayar temizlendi');say(!q.errs.length,'betik hatası yok '+q.errs.join(' | '));await q.context().close();
// telefon: ayar yok
const t=await ac({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await katil(t);await t.evaluate(()=>settings('ses'));await t.waitForTimeout(900);say(!await t.locator('#onrH').count()&&await t.locator('#abB').count()===1,'telefonda satır yok, Karşılaştır yerinde');say(!t.errs.length,'betik hatası yok '+t.errs.join(' | '));
await b.close();console.log(kotu?kotu+' sorun':'hepsi tamam');process.exit(kotu?1:0)})().catch(e=>{console.error(e);process.exit(2)});
