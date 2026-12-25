/* node audit/tp-test/miniler.js — localhost:8811, gerçek arayüz ve iki ayrı kullanıcı, test veritabanı */
const {chromium,devices}=require('playwright'),assert=require('node:assert/strict')
const {store,A}=require('./telefon')
const {S,us}=store(),code='CATI42',errs=[]
const png=process.env.MINI_SHOTS
const shot=async(p,n)=>{if(png)await p.screenshot({path:png+'/'+n+'.png'})}
for(let i=0;i<16;i++)S.set('toplanti/'+code+'/msgs/h'+i,{u:i%2?A.uid:us[0].uid,n:i%2?A.name:us[0].name,t:['Selam!','Bu akşam kimler geliyor?','Ben varım 🌙','Çatıda buluşalım mı?'][i%4],re:{},at:{__ts:Date.now()-(16-i)*60000}})
async function start(browser,u,phone){
 const page=await browser.newPage(phone?devices['Pixel 7']:{viewport:{width:1270,height:824}})
 page.setDefaultTimeout(6000)
 await page.route('https://**',r=>r.abort())
 page.on('pageerror',e=>{errs.push(e.message);console.error(e.stack?.slice(0,250))})
 await page.addInitScript(()=>{for(const [k,v]of Object.entries({onb:2,tour:1,trailer:1,news:'2099.12.31.99',clk:'x',name:'Ben',intro:'off',theme:{v:4,p:'gece',mode:'dark',ph:'z'}}))localStorage.setItem('toplanti:'+k,JSON.stringify(v))})
 await S.attach(page,u)
 await page.goto('http://localhost:8811/apps/toplanti/#sohbet='+code)
 await page.waitForSelector('.ch-list .ch-b')
 await page.waitForFunction(()=>!!window.Pets)
 await page.waitForTimeout(800)
 return page
}
async function add(p,i){
 assert.equal(await p.evaluate(()=>!!window.MiniCast),false)
 await p.evaluate(()=>Pets.create('chat',Chat.cur))
 await p.waitForSelector('[data-mini-id]')
 assert.equal(await p.locator('[data-mini-id]').count(),16)
 await p.click('[data-mini-id="'+i+'"]')
 await p.waitForTimeout(200)
 await shot(p,'editor'+i)
 await p.check('[data-mini-share]')
 await p.click('[data-mke=ok]')
 await p.waitForSelector('.mk-mini')
}
const self='.mk-mini:not(.mk-guest)',other='.mk-guest'
async function drag(p,to){
 const box=await p.locator(self).boundingBox()
 let x=box.x+box.width/2,y=box.y+box.height/2
 await p.mouse.move(x,y);await p.mouse.down()
 await p.mouse.move(to.x,to.y,{steps:10});await p.mouse.up()
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']})
 let p,q
 try{
 ;[p,q]=await Promise.all([start(b,A,false),start(b,us[0],true)])
 await Promise.all([add(p,0),add(q,2)])
 await Promise.all([p,q].map(x=>x.waitForSelector(other)))
 console.log('İki karakter paylaşıldı.')
 const r=await p.locator(self).boundingBox()
 await drag(p,{x:Math.round(p.viewportSize().width/2),y:105})
 await p.waitForTimeout(180);assert((await p.locator(self).boundingBox()).y<r.y-100);await shot(p,'havada')
 await p.waitForTimeout(800);await shot(p,'dusme')
 const msg=p.locator('.ch-list .ch-m .ch-b').last()
 const m=await msg.boundingBox()
 await drag(p,{x:m.x+m.width/2,y:m.y+m.height/2})
 await Promise.all([p,q].map(x=>x.waitForSelector('.mk-roost')))
 await p.waitForTimeout(1300)
 await shot(p,'mesaj');await shot(q,'telefon')
 const remoteBottom=await q.evaluate(()=>document.querySelector('.mk-guest').getBoundingClientRect().bottom-document.querySelector('.ch-list').getBoundingClientRect().bottom)
 assert(remoteBottom<=1)
 const gap=()=>p.evaluate(()=>Math.abs(document.querySelector('.mk-roost .ch-b').getBoundingClientRect().top-document.querySelector('.mk-mini:not(.mk-guest)').getBoundingClientRect().bottom))
 assert(await gap()<4)
 await p.evaluate(()=>document.querySelector('.ch-list').scrollTop-=42);await p.waitForTimeout(180);assert(await gap()<4)
 await p.evaluate(()=>{const e=document.querySelector('.ch-list');e.scrollTop=e.scrollHeight})
 await p.waitForTimeout(200)
 console.log('Balon takibi geçti.')
 await p.locator(self).click({button:'right'});await p.click('[data-mkm=pair]')
 await p.locator('.mk-m button').getByText('Sarıl',{exact:true}).click()
 await p.waitForTimeout(2800);await shot(p,'saril');await shot(q,'saril-tel')
 for(const tab of [p,q])assert(await tab.locator('.mk-mini[data-tip*="Sarıl"]').count()===2)
 await p.waitForTimeout(4100)
 await p.locator(self).click({button:'right'});await p.click('[data-mkm=moves]')
 await p.locator('.mk-m button').getByText('Günlük',{exact:true}).click()
 await p.locator('.mk-m button').getByText('Uyu',{exact:true}).click()
 await p.waitForTimeout(5600);await shot(p,'uyku')
 assert((await p.locator(self).boundingBox()).height<55)
 await p.locator(self).click();await p.waitForTimeout(400)
 assert((await p.locator(self).getAttribute('data-tip')).includes('Uyan'))
 await p.locator(self).click({button:'right',force:true});await p.click('[data-mkm=share]')
 await q.waitForSelector(other,{state:'detached'})
 assert.deepEqual(errs,[])
 console.log('Sarılma, uyku, uyanma ve paylaşımı kapatma geçti.')
 }catch(e){if(p)await shot(p,'failure');if(q)await shot(q,'failure-tel');throw e}finally{await b.close()}
})()
