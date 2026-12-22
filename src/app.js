import {rig} from './rig'
import {viewport} from './render'
import {applySpacing,buildRamp,rgbToHsv,hexToRgb} from './shade'
const $=id=>document.getElementById(id),man=rig(),draw=viewport(man.root,man.parts)
const defaults={width:1,length:1,depth:1,visible:true,bend:0,color:null},config={},state={angle:45,pose:1,pitch:21,zoom:1,elevation:90,azimuth:-45,gap:150}
// Keep the assignment stable across reloads, directions, and poses.
const defaultPartColors={
 Pelvis:'#a86139',Torso:'#467db7',Neck:'#c09842',Head:'#c37373',
 'R upper arm':'#487e4a','R forearm':'#7c9b45','R hand':'#c7a63d',
 'R thigh':'#6e5eaa','R shin':'#8a80bb','R foot':'#995887',
 'L upper arm':'#327d79','L forearm':'#4da2ab','L hand':'#478db0',
 'L thigh':'#af5646','L shin':'#ca8262','L foot':'#a46446',
}
const defaultBody={height:1,weight:1,muscle:50}
const body={...defaultBody}
const dirs=['S','SE','E','NE','N','NW','W','SW']
let pending=false
function refresh(){
 if(pending)return
 pending=true;requestAnimationFrame(()=>{pending=false;render()})
}
function shadeColors(midtone){
 const gap=state.gap/100
 const ramp=applySpacing(buildRamp(rgbToHsv(hexToRgb(midtone))),{highlight:gap,soft:gap,light:gap,dark:gap},5)
 return [ramp.dark,ramp.light,ramp.mid,ramp.soft,ramp.highlight]
}
function render(){
 const colors=$('tint').checked?shadeColors($('mid').value):['#282828','#585858','#909090','#C8C8C8','#FFFFFF']
 const partColors=Object.values(config).flatMap(part=>part.color?shadeColors(part.color):colors)
 updatePartColor()
 $('ramp').innerHTML=colors.map(c=>'<span style="background:'+c+'"></span>').join('')
 $('hex').innerHTML=colors.map(c=>'<span>'+c.slice(1)+'</span>').join('')
 $('warn').textContent=new Set(colors).size<5?'Some shades coincide. Try a midtone farther from black or white.':''
 man.pose(state.pose,config,body);man.root.rotation.y=state.angle*Math.PI/180
 draw({...state,colors:partColors,ao:$('ao').checked,cast:$('cast').checked},$('model'),$('pixel'))
 const data=$('pixel').getContext('2d').getImageData(0,0,64,64).data
 let xs=[],ys=[]
 for(let p=0;p<4096;p++)if(data[4*p+3]){xs.push(p%64);ys.push(p>>6)}
 const extent=a=>a.length?1+Math.max(...a)-Math.min(...a):0
 $('dims').textContent=extent(xs)+' × '+extent(ys)+' PX   /   '+Math.round(state.angle)+'° TURN'
 for(let id of ['pose','directions'])Array.from($(id).children).forEach((b,i)=>b.classList.toggle('on',id==='pose'?i===state.pose:i*45===state.angle))
 $('status').textContent=state.pose?'Walk study   /   0'+state.pose:'Neutral stance'
 $('refLabel').textContent='SOURCE / SE 0'+(state.pose||1);reference($('ref'),state.pose||1)
}
function reference(c,i){
 const ctx=c.getContext('2d');ctx.clearRect(0,0,64,64)
 ctx.drawImage($('sheet'),(i-1)%4*46,Math.floor((i-1)/4)*69+5,46,64,9,0,46,64)
}
function slider(id,label,obj,key,min,max,step,unit){
 let e=document.createElement('label');e.innerHTML=label+'<output></output><input type="range">'
 let el=e.lastChild;Object.assign(el,{min,max,step,value:obj[key]})
 el.setAttribute('aria-label',label)
 const show=()=>e.firstElementChild.textContent=el.value+unit
 show();el.oninput=()=>{obj[key]=+el.value;show();refresh()};$(id).append(e);return el
}
function button(id,text,fn){
 let b=document.createElement('button');b.textContent=text;b.onclick=()=>{fn();refresh()};$(id).append(b);return b
}
dirs.forEach((d,i)=>button('directions',d,()=>state.angle=i*45))
let walkTimer=null
function pauseWalk(){
 clearInterval(walkTimer)
 walkTimer=null
 $('playback').textContent='Play walk'
}
function selectPose(pose){
 pauseWalk()
 state.pose=pose
}
$('playback').onclick=()=>{
 if(walkTimer!==null){
  pauseWalk()
  return
 }
 if(state.pose===0)state.pose=1
 $('playback').textContent='Pause walk'
 refresh()
 walkTimer=setInterval(()=>{
  state.pose=state.pose%8+1
  refresh()
 },125)
}
button('pose','Stand',()=>selectPose(0))
$('sheet').decode().then(()=>{
 for(let i=1;i<=8;i++){
 let b=button('pose','0'+i,()=>selectPose(i)),c=document.createElement('canvas');c.width=c.height=64;reference(c,i);b.prepend(c)
 }
 $('playback').disabled=false
 refresh()
})
slider('sun','Elevation',state,'elevation',0,90,1,'°')
slider('sun','Azimuth',state,'azimuth',-180,180,1,'°')
slider('gap','All gaps',state,'gap',50,200,5,'%')
slider('camera','Scale',state,'zoom',.5,1.3,.01,'×')
$('view').onchange=()=>{state.pitch=+$('view').value;refresh()}
for(let id of ['cast','ao','tint','mid'])$(id).oninput=refresh
for(let name in man.parts){
 config[name]={...defaults,color:defaultPartColors[name]};$('part').add(new Option(name,name))
 let label=document.createElement('label');label.innerHTML='<input type="checkbox" checked>'+name
 label.firstChild.onchange=e=>{config[name].visible=e.target.checked;refresh()};$('vis').append(label)
}
function applyPartPalette(colors){
 for(const name in config)config[name].color=colors?.[name]??null
 refresh()
}
$('default-palette').onclick=()=>applyPartPalette(defaultPartColors)
$('global-palette').onclick=()=>applyPartPalette(null)
function updatePartColor(){
 const color=config[$('part').value].color
 $('part-color').value=color||($('tint').checked?$('mid').value:'#909090')
 $('inherit-color').disabled=color===null
}
$('part-color').oninput=()=>{
 config[$('part').value].color=$('part-color').value
 refresh()
}
$('inherit-color').onclick=()=>{
 config[$('part').value].color=null
 refresh()
}
function bodyControls(){
 $('body-sliders').replaceChildren()
 slider('body-sliders','Height',body,'height',.8,1.2,.01,'×')
 slider('body-sliders','Weight',body,'weight',.75,1.3,.01,'×')
 slider('body-sliders','Muscle intensity',body,'muscle',0,100,1,'%')
}
bodyControls()
$('reset-body').onclick=()=>{
 Object.assign(body,defaultBody)
 bodyControls()
 refresh()
}
function select(){
 updatePartColor()
 $('sliders').innerHTML=''
 let s=config[$('part').value]
 for(let k of ['Width','Length','Depth'])slider('sliders',k,s,k.toLowerCase(),.6,1.5,.01,'×')
 slider('sliders','Bend',s,'bend',-90,90,1,'°')
}
select();$('part').onchange=select
$('restore').onclick=()=>{const name=$('part').value,s=config[name];Object.assign(s,defaults,{visible:s.visible,color:defaultPartColors[name]});select();refresh()}
$('all').onclick=()=>document.querySelectorAll('#vis input').forEach(el=>{if(!el.checked)el.click()})
for(let b of $('tabs').children)b.onclick=()=>{for(let a of $('tabs').children){a.classList.toggle('on',a===b);$(a.textContent.toLowerCase()).hidden=a!==b}}
$('reset').onclick=()=>location.reload()
$('model').onpointerdown=e=>{
 let start=e.clientX,angle=state.angle,c=e.target;c.setPointerCapture(e.pointerId)
 c.onpointermove=ev=>{state.angle=((angle+ev.clientX-start)%360+360)%360;refresh()}
 c.onlostpointercapture=()=>c.onpointermove=null
}
