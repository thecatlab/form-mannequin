const $=id=>document.getElementById(id), ctx=$('pair').getContext('2d')
const models=await fetch('models.json').then(r=>r.json())
models.forEach(([body,head,style,name],k)=>$('model').add(new Option(body+' · '+head.split(' ').slice(1).join(' ')+' · '+name,k)))
const names=['Ink','Local','Sunlight','Silhouette','No line']
const notes=['One dark ink traces the silhouette and overlapping forms.','Each material has its own dark edge, including skin and hair.','Sunlit edges lighten. The shadow side and overlaps hold a darker line.','Only the outer silhouette gets ink. Color separates the limbs.','Light and shadow define the shape. Check the hands against the scenery.']
const grounds=['#e6dcca','#718d4b','#282837'], clips=['stand','everyday','dash'], count=[1,12,8]
let model=0,atlas,mode=1,frame=2,angle=45,style=3,ground=0,photo,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,native=false,live=false,spin=false,drawLive,last=0
const press=(b,on)=>b.setAttribute('aria-pressed',!!on)
async function load(){
 const k=model,image=new Image()
 $('message').textContent='Loading poses…'
 image.src=k+'.png'
 try{await image.decode()}catch{$('message').textContent='Could not load poses. Reload to retry.';return}
 if(model!==k)return
 atlas=image;$('message').textContent='';update()
}
function update(){
 press($('live'),live);press($('baked'),!live)
 $('spin').hidden=!live;press($('spin'),spin)
 $('angle').step=live?1:45;$('angle').max=live?359:315;$('angle').value=angle
 $('deg').value=angle+'°';$('scrub').max=count[mode]-1;$('scrub').value=frame
 $('left').textContent=live?'A · '+(Math.round(angle/45)*45%360)+'°':'Studio'
 $('right').textContent=live?'B · '+angle+'°':'0'+style+' '+names[style-1]
 $('play').textContent=paused?'Play':'Pause'
 for(const id of ['play','prev','next','scrub'])$(id).disabled=!mode
 $('zoom').textContent=native?'Fit':'1×';press($('zoom'),native)
 $('note').textContent=notes[style-1]
 $('about').textContent=live?'Left follows the nearest baked direction. Right draws from the 3D pose at the exact angle. Drag to turn or tap Spin. Speed depends on your device.':'Both sides show the same pose. The right side uses a new palette, grouped shadows and the selected outline. These are precomputed loops at 15 fps. Your scene stays on this device.'
 for(let i=0;i<3;i++){press($('motion').children[i],mode===i);press($('colors').children[i],ground===i)}
 for(let i=0;i<5;i++)press($('styles').children[i],style===i+1)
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
 let result
 if(live)result=drawLive(model,clips[mode],frame,angle,style)
 for(let n=0;n<2;n++){
  const cx=Math.round(w*(.25+n/2)),cy=Math.round(h/2)
  ctx.save();ctx.beginPath();ctx.rect(Math.round(n*w/2),0,Math.ceil(w/2),h);ctx.clip()
  ctx.fillStyle=grounds[ground]||grounds[0];ctx.fillRect(0,0,w,h)
  if(ground===3&&photo)ctx.drawImage(photo,cx-Math.round(photo.width*.45*z),cy-Math.round((photo.height*.64-25)*z),photo.width*z,photo.height*z)
  if(n&&live)ctx.drawImage(result,cx-32*z,cy-32*z,64*z,64*z)
  else ctx.drawImage(atlas,x,64*(row+(n||live?style:0)),64,64,cx-32*z,cy-32*z,64*z,64*z)
  ctx.restore()
 }
 for(let i=1;i<=5;i++){
  const c=$('styles').children[i-1].firstChild.getContext('2d');c.clearRect(0,0,64,64);c.drawImage(atlas,x,64*(row+i),64,64,0,0,64,64)
 }
}
names.forEach((name,i)=>{
 const b=document.createElement('button'),c=document.createElement('canvas');c.width=c.height=64
 b.append(c,name);b.onclick=()=>{style=i+1;update()};$('styles').append(b)
})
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
 try{drawLive=(await import('./turn.js')).draw;live=true;update();$('message').textContent=''}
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
update();await load();requestAnimationFrame(tick)
