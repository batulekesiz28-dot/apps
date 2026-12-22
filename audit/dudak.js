/* python3 -m http.server 8766 ardından node audit/dudak.js
   Kayıt ve gerçek mikrofon gerekmez. Bu test doğruluk ölçümü değildir. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

async function check(){
  const browser=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
  try{
    for(const width of [390,1366]){
      const page=await browser.newPage({viewport:{width,height:844}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('https://**',r=>r.abort());
      await page.addInitScript(()=>{
        window.SpeechRecognition=class{
          start(){}
          abort(){}
          stop(){this.onend()}
        };
      });
      await page.goto('http://localhost:8766/apps/dudak/?local');
      await page.evaluate(async()=>{
        const {S,retune}=window.__dudak;
        S.fl={detectForVideo:()=>({})};
        const sample=n=>Array.from({length:18},(_,k)=>Array.from({length:19},(_,i)=>i?0:Math.round(n*Math.sin(Math.PI*k/17))));
        S.words=[{id:'tr',text:'merhaba',s:[40,45,50].map(sample)}];
        retune();
        window.utter=(done,list)=>{
          const r=list.map(([transcript,confidence])=>({transcript,confidence}));
          r.isFinal=done;
          S.rec.onresult({resultIndex:0,results:[r]});
        };
        window.lips=()=>{
          S.faceT=performance.now();
          window.__dudak.SEG.act=Array(5).fill(S.faceT);
          S.segs=[{q:sample(46),t0:S.faceT-1000,t1:S.faceT-100}];
        };
      });
      for(const mode of ['ai','s','v']){
        await page.click('[data-mode='+mode+']');
        assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
      }
      await page.click('#go');
      await page.waitForFunction(()=>window.__dudak.S.recOn);
      await page.evaluate(()=>window.utter(false,[['merha',.7]]));
      assert.equal(await page.innerText('#live'),'merha');
      await page.evaluate(()=>{
        window.lips();
        window.utter(true,[['merhaban',.92],['merhaba',.89]]);
      });
      assert.equal(await page.innerText('#out .w'),'merhaba');
      await page.click('#out .w');
      await page.click('[data-p=alt]');
      assert.equal(await page.innerText('#out .w'),'merhaban');
      await page.evaluate(()=>window.utter(false,[['bir daha',.7]]));
      await page.click('#go');
      assert.equal(await page.innerText('#out .o'),'bir daha');
      await page.click('#out .o');
      await page.click('[data-p=keep]');
      await page.reload();
      assert.equal(await page.innerText('#count'),'3 kelime');
      assert.deepEqual(errors,[]);
      /* Düzeltme yalnız aynı dil ve aynı ilk sonuçta, iki ayrı onaydan
         sonra belirsiz adayların sırasını değiştirmeli. */
      await page.evaluate(()=>{
        const {S}=window.__dudak;
        S.fl={detectForVideo:()=>({})};
        S.log.push(...[1,2].map(()=>({m:'v',l:'tr-TR',x:'Defne',from:'defter',t:Date.now()})));
      });
      await page.click('#go');
      await page.waitForFunction(()=>window.__dudak.S.recOn);
      const chosen=await page.evaluate(()=>{
        const {S,SEG}=window.__dudak;
        S.faceT=performance.now();SEG.act=Array(6).fill(S.faceT);
        const results=[];
        for(const confidence of [.55,.95]){
          const r=[{transcript:'defter',confidence},{transcript:'Defne',confidence:.41}];
          r.isFinal=true;results.push(r);
          S.rec.onresult({resultIndex:results.length-1,results});
        }
        return S.log.slice(-2).map(x=>x.x);
      });
      assert.deepEqual(chosen,['Defne','defter']);
      const phrase=await page.evaluate(()=>{
        const {S}=__dudak;
        for(const prefix of ['dün','bugün']){
          S.log.push({m:'v',l:S.lang,from:prefix+' defter geldi',x:prefix+' Defne geldi',t:Date.now()});
        }
        S.faceT=performance.now();__dudak.SEG.act=Array(6).fill(S.faceT);
        const previous=S.log.length;
        const final=[{transcript:'yarın defter gelecek',confidence:.44},{transcript:'yarın Defne gelecek',confidence:.4}];
        final.isFinal=true;
        for(let i=0;i<2;i++)S.rec.onresult({resultIndex:0,results:[final]});
        return [S.log.length-previous,S.log.at(-1).x,S.log.at(-1).alternatives[0]];
      });
      assert.deepEqual(phrase,[1,'yarın Defne gelecek','yarın defter gelecek']);
      await page.click('#go');
      const cuts=await page.evaluate(()=>{
        const {S,SEG,pushFrame}=window.__dudak;
        S.mode='s';
        const f=Array(19).fill(0),out=[];
        for(let i=0;i<60;i++){
          const a=f.slice();
          if(i>=8&&i<=22)a[0]=.5*Math.sin((i-8)*Math.PI/14);
          if(pushFrame(a,i*40))out.push(i*40-SEG.last);
        }
        return out;
      });
      assert.equal(cuts.length,1);
      assert(cuts[0]<=400);
      assert.deepEqual(errors,[]);
      await page.reload();
      await page.click('[data-mode=s]');
      await page.click('[data-reader=tr]');
      assert.equal(await page.innerText('#go'),'Başlat');
      assert.match(await page.innerText('#modeHint'),/afiyet olsun/);
      const test=await page.evaluate(async()=>{
        const {vector,match}=await import('./phrases.mjs');
        const {phrases:tr}=await (await fetch('./tr.json')).json();
        const v=vector(Float32Array.from({length:768*7},(_,i)=>Math.sin(i)));
        const inverse=vector(Float32Array.from({length:768*7},(_,i)=>-Math.sin(i)));
        const words=[{text:'a',vectors:[v,v]},{text:'b',vectors:[inverse,inverse]}];
        return [tr.length,tr.every(w=>match(w.center,tr,true).word===w),
          match(v,words).ok,match(v,words).word.text,
          match(v,[words[0],{text:'c',vectors:[v,v]}]).ok,
          __dudak.S.run,document.body.scrollWidth<=innerWidth];
      });
      assert.deepEqual(test,[10,true,true,'a',false,false,true]);
      await page.click('[data-reader=light]');
      await page.reload();
      assert.equal(await page.getAttribute('[data-reader=light]','aria-pressed'),'true');
      await page.click('[data-mode=ai]');
      await page.click('[data-reader=basic]');
      await page.reload();
      assert.equal(await page.getAttribute('[data-reader=basic]','aria-pressed'),'true');
      const rerank=await page.evaluate(async()=>{
        const {rank,tokenizer}=await import('./context.mjs');
        const encode=tokenizer({model:{vocab:{I:1,'Ġ':2,a:3,'.':4},merges:[]}});
        const draft={text:'a',candidates:[['a',0],['b',-.1]]};
        const fake={run:async()=>({logits:{dims:[2,2,3],data:new Float32Array([5,0,0,0,0,0,0,0,5,0,0,0])}})};
        const r=await rank({Tensor:class{}},fake,s=>[0,s==='a'?1:2],draft);
        return [encode('i a'),r.text,r.alternatives[0],r.weak];
      });
      assert.deepEqual(rerank,[[50256,1,2,3,4],'b','a',true]);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(width+' px · canlı yazı, kişisel eşleşme, düzeltme ve son sözler geçti');
    }
  }finally{await browser.close()}
}
check().catch(err=>{console.error(err);process.exitCode=1});
