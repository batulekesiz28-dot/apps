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
      await page.close();
      console.log(width+' px · canlı yazı, kişisel eşleşme, düzeltme ve son sözler geçti');
    }
  }finally{await browser.close()}
}
check().catch(err=>{console.error(err);process.exitCode=1});
