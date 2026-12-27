const $=id=>document.getElementById(id), ctx=$('pair').getContext('2d')
const models=await fetch('models.json').then(r=>r.json())
models.forEach(([body,head,style,name],k)=>$('model').add(new Option(body+' · '+head.split(' ').slice(1).join(' ')+' · '+name,k)))
const names=['Ink','Local','Sunlight','Silhouette','No line','Daybreak']
const notes=['One dark ink traces the silhouette and overlapping forms.','Each material has its own dark edge, including skin and hair.','Sunlit edges lighten. The shadow side and overlaps hold a darker line.','Only the outer silhouette gets ink. Color separates the limbs.','Light and shadow define the shape. Check the hands against the scenery.','A broken highlight follows the hair. Contact shadows separate the hands from the body.']
const grounds=['#e6dcca','#718d4b','#282837'], clips=['stand','everyday','dash'], count=[1,12,8]
let model=0,atlas,daybreak,mode=1,frame=2,angle=45,style=6,ground=0,photo,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,native=false,live=false,spin=false,drawLive,last=0
const storageKey='form-outline-style'
try{
 const saved=Number(localStorage.getItem(storageKey))
 if(Number.isInteger(saved)&&saved>=1&&saved<=names.length)style=saved
}catch{}
// A shared study can open in a specific style without changing the stored selection.
const requested=Number(new URLSearchParams(location.search).get('style'))
if(Number.isInteger(requested)&&requested>=1&&requested<=names.length)style=requested
const press=(b,on)=>b.setAttribute('aria-pressed',!!on)
async function load(){
 const k=model,image=new Image(),extra=new Image()
 $('message').textContent='Loading poses…'
 image.src=k+'.png?v=7';extra.src='daybreak-'+k+'.png?v=7'
 try{await Promise.all([image.decode(),extra.decode()])}catch{$('message').textContent='Could not load poses. Reload to retry.';return}
 if(model!==k)return
 atlas=image;daybreak=extra;$('message').textContent='';update()
}
function update(){
 press($('live'),live);press($('baked'),!live)
 $('spin').hidden=!live;press($('spin'),spin)
 $('angle').step=live?1:45;$('angle').max=live?359:315;$('angle').value=angle
 $('deg').value=angle+'°';$('scrub').max=count[mode]-1;$('scrub').value=frame
 $('reference').options[0].disabled=style===3
 $('reference').options[1].textContent=live?'A · Nearest direction':'Studio'
 $('left').textContent=+$('reference').value?'03 Sunlight':live?'A · '+(Math.round(angle/45)*45%360)+'°':'Studio'
 $('right').textContent='0'+style+' '+names[style-1]+(live?' · '+angle+'°':'')
 $('play').textContent=paused?'Play':'Pause'
 for(const id of ['play','prev','next','scrub'])$(id).disabled=!mode
 $('zoom').textContent=native?'Fit':'1×';press($('zoom'),native)
 $('note').textContent=notes[style-1]
 $('about').textContent=live?(+$('reference').value?'Both styles draw the same live pose.':'Left follows the closest baked direction. Right turns freely.')+' Choose Stand and Spin to inspect the edges.':'Eight directions, baked at 15 fps. Tap 1× to check the native pixels. Your scene stays on this device.'
 for(let i=0;i<3;i++){press($('motion').children[i],mode===i);press($('colors').children[i],ground===i)}
 for(let i=0;i<names.length;i++)press($('styles').children[i],style===i+1)
 $('stage').style.background=ground===2?'#413a51':'#e6dcca';$('stage').style.color=ground===2?'white':'inherit'
 draw()
}
function draw(){
 if(!atlas)return
 const canvas=ctx.canvas,w=canvas.clientWidth,h=Math.round(w*.55)
 if(w<10)return
 if(canvas.width!==w){canvas.width=w;canvas.height=h}
 ctx.imageSmoothingEnabled=false
 const z=native?1:Math.max(1,Math.floor(h/64)),x=64*([0,1,13][mode]+frame),row=Math.round(angle/45)%8*6
 $('scrub').value=frame;$('frame').value=(frame+1)+' / '+count[mode]
 const reference=+$('reference').value
 const sheet=s=>s===6?daybreak:atlas,sy=s=>64*(s===6?row/6:row+s)
 const result=live&&drawLive(model,clips[mode],frame,angle,style,reference)
 for(let n=0;n<2;n++){
  const cx=Math.round(w*(.25+n/2)),cy=Math.round(h/2)
  ctx.save();ctx.beginPath();ctx.rect(Math.round(n*w/2),0,Math.ceil(w/2),h);ctx.clip()
  ctx.fillStyle=grounds[ground]||grounds[0];ctx.fillRect(0,0,w,h)
  if(ground===3&&photo)ctx.drawImage(photo,cx-Math.round(photo.width*.45*z),cy-Math.round((photo.height*.64-25)*z),photo.width*z,photo.height*z)
  const s=n?style:live?style:reference
  if(live&&(n||reference))ctx.drawImage(n?result:result.reference,cx-32*z,cy-32*z,64*z,64*z)
  else ctx.drawImage(sheet(s),x,sy(s),64,64,cx-32*z,cy-32*z,64*z,64*z)
  ctx.restore()
 }
 for(let i=1;i<=names.length;i++){
  const c=$('styles').children[i-1].firstChild.getContext('2d');c.clearRect(0,0,64,64);c.drawImage(sheet(i),x,sy(i),64,64,0,0,64,64)
 }
}
names.forEach((name,i)=>{
 const b=document.createElement('button'),c=document.createElement('canvas');c.width=c.height=64
 b.append(c,name);b.onclick=()=>{
  style=i+1
  const url=new URL(location.href)
  if(url.searchParams.has('style')){url.searchParams.delete('style');history.replaceState(null,'',url)}
  if(style===3)$('reference').value=0
  try{localStorage.setItem(storageKey,String(style))}catch{}
  update()
 };$('styles').append(b)
})
if(style===3)$('reference').value=0
$('reference').onchange=update
$('model').onchange=e=>{model=+e.target.value;atlas=null;load()}
for(let i=0;i<3;i++){
 $('motion').children[i].onclick=()=>{mode=i;frame=0;paused=!mode;update()}
 $('colors').children[i].onclick=()=>{ground=i;update()}
}
$('photo').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 photo=await createImageBitmap(file);ground=3;update()
}
$('zoom').onclick=()=>{native=!native;update()}
$('play').onclick=()=>{paused=!paused;update()}
function step(k){paused=true;frame=(k+count[mode])%count[mode];update()}
$('scrub').oninput=e=>step(+e.target.value)
$('prev').onclick=()=>step(frame-1);$('next').onclick=()=>step(frame+1)
function turn(a){spin=false;angle=(a+360)%360;update()}
$('angle').oninput=e=>turn(+e.target.value)
$('ccw').onclick=()=>turn(angle-45);$('cw').onclick=()=>turn(angle+45)
$('spin').onclick=()=>{spin=!spin;update()}
$('baked').onclick=()=>{live=false;turn(Math.round(angle/45)*45)}
$('live').onclick=async()=>{
 $('message').textContent='Preparing the 3D model…'
 try{drawLive=(await import('./turn.js?v=7')).draw;live=true;update();$('message').textContent=''}
 catch(e){live=false;update();$('message').textContent='Live mode needs WebGL 2. The eight directions are still available.';console.error(e)}
}
function tick(t){
 if(t-last>=1000/15){
  last=t-(t-last)%(1000/15)
  if(!paused&&mode)frame=(frame+1)%count[mode]
  if(live&&spin){angle=(angle+4)%360;update()}else if(!paused&&mode)draw()
 }
 requestAnimationFrame(tick)
}
window.onresize=draw
update();await load()
if(location.hash==='#turn'){
 mode=0;frame=0;spin=!paused;paused=true
 await $('live').onclick()
}
requestAnimationFrame(tick)
