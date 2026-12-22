import {project,valid,Stroke} from './motion.js'
const $=id=>document.getElementById(id)
const stage=$('stage'),board=$('board'),video=document.querySelector('video'),editor=document.querySelector('textarea')
const labels={back:'Sil',enter:'Yeni satır',shift:'Üst karakter',space:'Boşluk',left:'Sola',right:'Sağa',caps:'Büyük harf kilidi'}
const icons={back:'M9 5h12v14H9l-7-7z M12 9l6 6m0-6-6 6',enter:'M20 5v10H4m5-5-5 5 5 5',shift:'M3 13l9-10 9 10h-5v7H8v-7z',left:'M20 12H4m6-6-6 6 6 6',right:'M4 12h16m-6-6 6 6-6 6',caps:'M4 13l8-9 8 9h-5v3H9v-3zM8 20h8'}
let shift=false,caps=false,undo=null
const rows=[
 [...'1234567890*-',['back',1.6]],
 [...'QWERTYUIOPĞÜ',','],
 [['caps',1.25],...'ASDFGHJKLŞİ',['enter',1.55]],
 [['shift',1.85],...'ZXCVBNMÖÇ.', ['shift',1.85]],
 [['left',1.5],'?', ['space',8], '!', ['right',1.5]]
]
const keys=[]
for(const items of rows){
  const row=document.createElement('div')
  row.className='row'
  board.append(row)
  for(const item of items){
    const [k,width]=Array.isArray(item)?item:[item,1]
    const b=document.createElement('button')
    b.className='key'+(labels[k]?' special':'')+(k==='enter'?' accent':'')+(k==='space'?' space':'')
    b.style.setProperty('--weight',width)
    b.dataset.key=k
    b.title=labels[k]||k
    b.setAttribute('aria-label',b.title)
    if(icons[k]) b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'
    else b.textContent=labels[k]||k
    b.onpointerdown=e=>e.preventDefault()
    b.onclick=()=>press(b)
    row.append(b)
    keys.push(b)
  }
}
function refresh(){
  const n=Array.from(editor.value).length
  $('count').textContent=n+' karakter'
  $('copy').disabled=!n
  $('clear').disabled=!n&&!undo
  $('clear').title=undo?'Geri al':'Metni temizle'
  $('clear').setAttribute('aria-label',$('clear').title)
  $('clear').innerHTML=undo?'Geri al':clearIcon
  for(const b of keys){
    const k=b.dataset.key
    if(k==='shift'||k==='caps'){
      const on=k==='caps'?caps:shift
      b.classList.toggle('lock',on)
      b.setAttribute('aria-pressed',on)
    }
  }
}
const clearIcon=$('clear').innerHTML
editor.oninput=()=>{undo=null;refresh()}
refresh()
let timer
function notify(s){
  $('message').textContent=s
  $('message').hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>$('message').hidden=true,2400)
}
function press(b){
  if(editing||document.querySelector('dialog[open]'))return
  const k=b.dataset.key
  b.classList.add('hit')
  clearTimeout(b.timer)
  b.timer=setTimeout(()=>b.classList.remove('hit'),165)
  let a=editor.selectionStart,z=editor.selectionEnd
  const prev=a-(Array.from(editor.value.slice(0,a)).at(-1)?.length||0)
  const next=z+(Array.from(editor.value.slice(z))[0]?.length||0)
  if(k==='shift')shift=!shift
  else if(k==='caps')caps=!caps
  else if(k==='left'||k==='right'){
    const pos=k==='left'?(a===z?prev:a):(a===z?next:z)
    editor.setSelectionRange(pos,pos)
  }else{
    let ch={back:'',space:' ',enter:'\n'}[k]??(shift!==caps?k:k.toLocaleLowerCase('tr'))
    if(k==='back'&&a===z)a=prev
    editor.setRangeText(ch,a,z,'end')
    shift=false
    undo=null
    if(editor.selectionEnd===editor.value.length)editor.scrollTop=editor.scrollHeight
  }
  refresh()
}
$('clear').onclick=()=>{
  const old=editor.value
  editor.value=undo||''
  undo=old||null
  refresh()
}
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(editor.value);notify('Metin kopyalandı')}
  catch{editor.focus();editor.select();notify('Metin seçildi. Kopyala komutunu kullan.')}
}
$('help').onclick=()=>$('info').showModal()
$('settings').onclick=()=>{$('prefs').showModal();sources()}
const defaults=[[.105,.37],[.895,.37],[.96,.92],[.04,.92]]
let points=defaults,editing=false,live=false
const options=['mirror','flip','sensitivity','alpha']
try{
  const cfg=JSON.parse(localStorage.getItem('klavye:settings')||'{}')
  if(cfg.points && valid(cfg.points))points=cfg.points
  for(const id of options)if(id in cfg)$(id)[$(id).type==='checkbox'?'checked':'value']=cfg[id]
}catch{}
function save(){
  const cfg={points}
  for(const id of options)cfg[id]=$(id).type==='checkbox'?$(id).checked:$(id).value
  try{localStorage.setItem('klavye:settings',JSON.stringify(cfg))}catch{}
  video.style.transform='scale('+($('mirror').checked?-1:1)+','+($('flip').checked?-1:1)+')'
  stage.style.setProperty('--opacity',1-$('alpha').value/100)
}
options.forEach(id=>$(id).oninput=save)
save()
const grips=points.map((_,i)=>{
  const grip=document.createElement('button')
  grip.className='grip'
  grip.setAttribute('aria-label',['Sol üst','Sağ üst','Sağ alt','Sol alt'][i])
  function move(x,y){
    const test=points.slice()
    test[i]=[Math.max(.03,Math.min(.97,x)),Math.max(.19,Math.min(.96,y))]
    if(valid(test)){points=test;draw()}
  }
  grip.onpointerdown=e=>grip.setPointerCapture(e.pointerId)
  grip.onpointermove=e=>{
    if(!grip.hasPointerCapture(e.pointerId))return
    const r=stage.getBoundingClientRect()
    move((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
  }
  grip.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return
    e.preventDefault()
    const [x,y]=points[i]
    move(x+.01*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),y+.01*((e.key==='ArrowDown')-(e.key==='ArrowUp')))
  }
  $('handles').append(grip)
  return grip
})
function draw(){
  const w=stage.clientWidth,h=stage.clientHeight
  const small=w<580
  const left=small ? .014 : .105
  const p=live?points:[[left,small ? .427 : .39],[1-left,small ? .427 : .39],[small ? .986 : .955,.89],[small ? .014 : .045,.89]]
  board.style.width=Math.round(w*.88)+'px'
  board.style.height=Math.round(h*(live ? .55 : .5))+'px'
  board.style.transform=project(p.map(([x,y])=>[x*w,y*h]),board.offsetWidth,board.offsetHeight)
  grips.forEach((g,i)=>{g.style.left=p[i][0]*100+'%';g.style.top=p[i][1]*100+'%'})
}
new ResizeObserver(draw).observe(stage)
function edit(on){
  editing=on
  $('handles').hidden=$('guide').hidden=!on
  $('align').textContent=on?'Bitti':'Hizala'
  $('align').classList.toggle('active',on)
  if(!on)save()
}
$('align').onclick=()=>edit(!editing)
$('reset').onclick=()=>{points=defaults;save();draw();$('prefs').close();if(live)edit(true)}

const cdn='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304'
let model,session=0,lastFrame=-1,frameId,tracks=[]
async function loadModel(){
  if(!model){
    const {FilesetResolver,HandLandmarker}=await import(cdn+'/vision_bundle.mjs')
    const vision=await FilesetResolver.forVisionTasks(cdn+'/wasm')
    model=await HandLandmarker.createFromOptions(vision,{
      baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},
      runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.55,minTrackingConfidence:.5
    })
  }
  return model
}
async function sources(){
  try{
    const all=await navigator.mediaDevices.enumerateDevices()
    const selected=video.srcObject?.getVideoTracks()[0]?.getSettings().deviceId||$('source').value
    $('source').length=1
    for(const d of all.filter(d=>d.kind==='videoinput'&&d.deviceId)){
      $('source').add(new Option(d.label||'Kamera '+$('source').length,d.deviceId,false,d.deviceId===selected))
    }
  }catch{}
}
const tips=[0,1].map(()=>{
  const el=document.createElement('div')
  el.className='tip'
  el.hidden=true
  $('tips').append(el)
  return el
})
function resetTracking(){
  for(const b of board.querySelectorAll('.aim'))b.classList.remove('aim')
  tips.forEach(t=>t.hidden=true)
}
function track(hands,t){
  resetTracking()
  const r=stage.getBoundingClientRect(),next=[]
  const paused=editing||document.querySelector('dialog[open]')
  const state=editing?'Hizalama':hands.length?'El algılandı':'El bekleniyor'
  if($('status').textContent!==state)$('status').textContent=state
  for(const [i,hand] of hands.entries()){
    const x=($('mirror').checked?1-hand[8].x:hand[8].x)*r.width
    const y=($('flip').checked?1-hand[8].y:hand[8].y)*r.height
    const base=($('flip').checked?1-hand[5].y:hand[5].y)*r.height
    const size=Math.max(.07*r.width,Math.hypot((hand[5].x-hand[17].x)*r.width,(hand[5].y-hand[17].y)*r.height))
    const tip=tips[i]
    tip.hidden=false
    tip.style.left=x+'px'
    tip.style.top=y+'px'
    if(paused)continue
    const key=document.elementFromPoint(x+r.left,y+r.top)?.closest('.key')
    key?.classList.add('aim')
    const dist=o=>Math.hypot(x-o.x,y-o.y)
    tracks.sort((a,b)=>dist(a)-dist(b))
    const stroke=tracks.length && dist(tracks[0])<size*.8?tracks.shift().stroke:new Stroke()
    next.push({x,y,stroke})
    const hit=stroke.push({x,y,t,key,base,size},+$('sensitivity').value)
    if(hit){press(hit);tip.classList.add('pulse');clearTimeout(tip.flash);tip.flash=setTimeout(()=>tip.classList.remove('pulse'),180)}
  }
  tracks=next
}
function loop(){
  if(!live)return
  if(video.readyState>=2&&lastFrame!==video.currentTime){
    lastFrame=video.currentTime
    const now=performance.now()
    try{track(model.detectForVideo(video,now).landmarks,now)}
    catch{stop('Takip durdu. Kamerayı yeniden aç.');return}
  }
  frameId=requestAnimationFrame(loop)
}
function stop(reason){
  session++
  live=false
  cancelAnimationFrame(frameId)
  video.srcObject?.getTracks().forEach(t=>t.stop())
  video.srcObject=null
  tracks=[]
  lastFrame=-1
  resetTracking()
  edit(false)
  stage.classList.remove('live')
  stage.style.aspectRatio=''
  $('status').textContent='Kamera kapalı'
  $('intro').hidden=$('layout').hidden=$('start').disabled=false
  $('stop').hidden=$('align').hidden=true
  $('start').querySelector('span').textContent='Kamerayı aç'
  $('hint').textContent=reason||'Masaya dokunarak yazmak için kamerayı aç.'
  draw()
}
async function start(){
  const id=++session
  $('start').disabled=true
  $('layout').hidden=true
  $('stop').hidden=false
  $('start').querySelector('span').textContent='Kamera açılıyor…'
  $('hint').textContent='Tarayıcıdan kamera izni ver.'
  let loading=false
  try{
    const deviceId=$('source').value
    const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:1280},height:{ideal:720},...(deviceId?{deviceId:{exact:deviceId}}:{})}})
    if(id!==session||document.hidden){if(id===session)stop();stream.getTracks().forEach(t=>t.stop());return}
    video.srcObject=stream
    stream.getVideoTracks()[0].onended=()=>{if(id===session)stop('Kamera bağlantısı kesildi.')}
    await video.play()
    if(id!==session)return
    loading=true
    $('status').textContent='Kamera açık'
    $('start').querySelector('span').textContent='El takibi yükleniyor…'
    $('hint').textContent='İlk açılış biraz sürebilir.'
    await loadModel()
    if(id!==session)return
    stage.style.setProperty('--ratio',video.videoWidth/video.videoHeight)
    stage.style.aspectRatio=video.videoWidth+'/'+video.videoHeight
    stage.classList.add('live')
    $('intro').hidden=true
    $('align').hidden=false
    live=true
    draw()
    loop()
  }catch(e){
    if(id===session)stop(loading?'El takibi yüklenemedi. İnterneti kontrol et.':e.name==='NotAllowedError'?'Site ayarlarından kamera izni ver.':'Kamera açılamadı. Bağlantıyı ve kamera seçimini kontrol et.')
  }
}
$('start').onclick=start
$('stop').onclick=()=>stop()
$('source').onchange=()=>{if(video.srcObject){stop();start()}}
addEventListener('pagehide',()=>stop())
document.addEventListener('visibilitychange',()=>{if(document.hidden&&video.srcObject)stop()})
/* AppShell'de başka uygulamaya geçince iframe gizlenebilir. */
if(window!==window.top)new IntersectionObserver(([entry])=>{
  if(!entry.boundingClientRect.width&&video.srcObject)stop()
}).observe(stage)
