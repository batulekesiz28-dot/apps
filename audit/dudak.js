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
        const {vector,match}=await import('./phrases.mjs?v=4');
        const {phrases:tr}=await (await fetch('./tr.json?v=4')).json();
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
        const {rank,tokenizer}=await import('./context.mjs?v=6');
        const encode=tokenizer({model:{vocab:{I:1,'Ġ':2,a:3,'.':4},merges:[]}});
        const draft={text:'a',candidates:[['a',0],['b',-.1]]};
        const fake={run:async()=>({logits:{dims:[2,2,3],data:new Float32Array([5,0,0,0,0,0,0,0,5,0,0,0])}})};
        const r=await rank({Tensor:class{}},fake,s=>[0,s==='a'?1:2],draft);
        return [encode('i a'),r.text,r.alternatives[0],r.weak];
      });
      assert.deepEqual(rerank,[[50256,1,2,3,4],'b','a',true]);
      const accent=await page.evaluate(async()=>{
        const {learnEnglish,loadEnglish,voiceEnglish,preferTerms,hints,accentCandidates}=await import('./english.mjs?v=6');
        const dict=await loadEnglish();
        const edits=['i sink so','you sink so'].map(from=>({m:'ai',from,x:from.replace('sink','think')}));
        function attempt(entries,weak=true){
          const e={m:'ai',x:'i sink we can',weak,alternatives:[]};
          learnEnglish(e,entries,dict);
          return [e.x,e.alternatives[0]];
        }
        const voice={m:'v',l:'en-US',x:'i sink we can',weak:true,alternatives:['i think we can']};
        learnEnglish(voice,edits,dict);
        const first=voice.x;
        voiceEnglish(voice,.95,dict);
        const confident=voice.x;
        voiceEnglish(voice,.55,dict);
        const options={weak:true,candidates:[['we can',0],['we think',-.4]]};
        const hint=preferTerms(options,hints([],edits)).candidates[0][0];
        const near=t=>accentCandidates({candidates:[[t,0]]},dict).map(r=>r[0]);
        return [attempt(edits),attempt(edits,false)[0],attempt([])[0],
          attempt([...edits,{m:'ai',from:'i sink',x:'i sing'}])[0],
          first,confident,voice.x,hint,near('tank you for coming')[0],
          near('the tank was full'),near('tree years ago')[0],near('the tree is green')];
      });
      assert.deepEqual(accent,[['i think we can','i sink we can'],'i sink we can','i sink we can',
        'i sink we can','i sink we can','i sink we can','i think we can','we think',
        'thank you for coming',[],'three years ago',[]]);
      await page.click('#wordsBtn');
      await page.click('[data-pk="İngilizce telaffuz"]');
      assert(await page.evaluate(()=>__dudak.S.words.some(w=>w.text==='three')));
      await page.click('#shX');
      /* Sahte model yalnız özellik döndürür. Ham kamerayı kaydetme. */
      await page.evaluate(async()=>{
        const {S}=__dudak;
        S.fl={detectForVideo:()=>({})};
        const {vector}=await import('./phrases.mjs?v=4');
        const motion=vector(Float32Array.from({length:768*8},(_,j)=>Math.cos(j)));
        window.Worker=class{
          postMessage(msg){
            if(msg==='reset')return;
            const data=msg.load?{ready:true,streaming:true}:{text:'tank you',weak:true,alternatives:[],motion,frames:10,t0:msg.t0};
            queueMicrotask(()=>this.onmessage({data}));
          }
          terminate(){}
        };
      });
      await page.click('#go');
      await page.waitForFunction(()=>__dudak.S.run);
      await page.evaluate(async()=>{
        const v=await import('./vision.js?v=6');
        const frame=document.createElement('canvas');
        frame.width=frame.height=frame.videoWidth=frame.videoHeight=88;
        const L=Array.from({length:478},()=>({x:.5,y:.1}));
        L[33]=L[133]={x:.2,y:.1};L[263]=L[362]={x:.8,y:.1};
        for(let j=0;j<10;j++)v.capture(frame,L,100+j*40);
        __dudak.onSeg({t0:100,t1:460,q:Array.from({length:10},()=>Array(19).fill(1))});
      });
      await page.waitForFunction(()=>__dudak.S.log.at(-1)?.x==='tank you');
      await page.click('#go');
      assert(!await page.evaluate(()=>!!__dudak.S.log.at(-1).en));
      await page.locator('#out .w').last().click();
      await page.locator('#pop form input').fill('thank you');
      await page.locator('#pop form button').click();
      await page.reload();
      assert.deepEqual(await page.evaluate(()=>{
        const e=__dudak.S.log.at(-1);
        return [e.x,e.from,e.en?.motion.length,e.en?.frames,!!e.pixels];
      }),['thank you','tank you',5120,10,false]);
      await page.click('#clr');
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dudak:log')).length),0);
      /* Aynı hareketi iki farklı ifadeye öğretince karar verme.
         Düzeltmeden sonra yalnız açıkta kalan örnek yeniden çözülür. */
      await page.click('[data-mode=s]');
      await page.click('[data-reader=mine]');
      await page.evaluate(async()=>{
        const {S,retune,renderAll}=__dudak;
        const {vector}=await import('./phrases.mjs?v=4');
        const sample=i=>vector(Float32Array.from({length:768*8},(_,j)=>i*Math.cos(j)));
        const q=n=>Array.from({length:10},()=>Array(19).fill(n));
        S.log=[];renderAll();S.fl={detectForVideo:()=>({})};
        S.words=['evet','hayır'].map((text,i)=>({text,id:String(i),s:[q(1),q(2)],vectors:[sample(1),sample(1)]}));
        retune();
        window.Worker=class{
          postMessage(msg){
            if(msg==='reset')return;
            const data=msg.load?{ready:true,streaming:true}:{sample:sample(msg.t0===100?1:-1),t0:msg.t0};
            queueMicrotask(()=>this.onmessage({data}));
          }
          terminate(){}
        };
        window.trial=async t=>{
          const v=await import('./vision.js?v=6');
          const frame=document.createElement('canvas');
          frame.width=frame.height=frame.videoWidth=frame.videoHeight=88;
          const L=Array.from({length:478},()=>({x:.5,y:.5}));
          L[33]=L[133]={x:.2,y:.1};L[263]=L[362]={x:.8,y:.1};
          for(let j=0;j<10;j++)v.capture(frame,L,t+40*j);
          __dudak.onSeg({t0:t,t1:t+360,q:q(t===100?4:5)});
        };
      });
      await page.click('#go');
      await page.waitForFunction(()=>__dudak.S.run);
      await page.evaluate(async()=>{await trial(100);await trial(900)});
      await page.waitForFunction(()=>__dudak.S.log.length===2);
      assert.equal(await page.locator('#out .unk').count(),2);
      await page.locator('#out .unk').last().click();
      await page.click('[data-p="w"][data-id="1"]');
      await page.waitForFunction(()=>__dudak.S.log[0].x==='evet',{},{timeout:5000});
      assert.deepEqual(await page.evaluate(()=>__dudak.S.log.map(e=>[e.x,e.c])),[['evet','visual'],['hayır','me']]);
      await page.click('#go');
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(width+' px · canlı yazı, kişisel eşleşme, düzeltme ve son sözler geçti');
    }
  }finally{await browser.close()}
}
check().catch(err=>{console.error(err);process.exitCode=1});
