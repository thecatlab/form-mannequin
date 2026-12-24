// Marks on the 64 by 64 sprite: chosen pixels, rectangles and circles, each with a note about what looks off.
// A mark belongs to the view it was made in, so it hides when the object turns and comes back with that view.
const SIZE=64,STORE='form-marks',TOOLS=[['','Turn'],['pixel','Pixels'],['rectangle','Rectangle'],['circle','Circle']],NAMES={pixel:'Pixels',rectangle:'Rectangle',circle:'Circle'}
const clamp=v=>Math.min(SIZE-1,Math.max(0,v)),span=(a,b)=>a===b?a:a+'–'+b
const node=(name,attributes,...children)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',name);for(const k in attributes)e.setAttribute(k,attributes[k]);e.append(...children);return e}
const button=(text,label,onclick)=>Object.assign(document.createElement('button'),{type:'button',textContent:text,ariaLabel:label,onclick})
// Every pixel inside a mark, as [column, row] from the top left.
export function cells({type,pixels,box}){
 if(type==='pixel')return pixels
 const [a,b,c,d]=box,out=[],w=(c-a+1)/2,h=(d-b+1)/2
 for(let y=b;y<=d;y++)for(let x=a;x<=c;x++)if(type==='rectangle'||((x+.5-a-w)/w)**2+((y+.5-b-h)/h)**2<=1)out.push([x,y])
 return out
}
// view() gives what decides the picture, go(view) returns to it, describe(view) puts it in words and
// settings() lists the changed settings. Marks show on every one of the views, and can be made on any of them.
// grid() tells whether the pixel grid shows. switched() runs when a tool is picked.
export function markTool({sprite,views,panel,view,go,describe,settings,grid,switched}){
 let list=[],tool='',picked=null,removed=null,drag=null,at=null
 try{const saved=JSON.parse(localStorage.getItem(STORE));if(Array.isArray(saved))list=saved.filter(m=>NAMES[m?.type]&&m.view&&(m.type==='pixel'?m.pixels?.length:m.box?.length===4))}catch{}
 const save=()=>{try{localStorage.setItem(STORE,JSON.stringify(list))}catch{}}
 const here=m=>{const now=view();return Object.keys(now).every(k=>m.view[k]===now[k])}
 const where=({type,pixels,box})=>type==='pixel'?'pixels '+pixels.map(([x,y])=>`(${x}, ${y})`).join(' '):`${type}, columns ${span(box[0],box[2])}, rows ${span(box[1],box[3])}`
 const report=()=>list.map(m=>`${m.n}. ${m.note||'(no note)'}\n   ${where(m)}\n   ${describe(m.view)}. Settings: ${m.settings}`).join('\n')
 // ---- The panel
 const tools=document.createElement('div'),read=document.createElement('p'),rows=document.createElement('div'),end=document.createElement('div')
 tools.className='tools';tools.setAttribute('role','group');tools.setAttribute('aria-label','Pointer');read.className='read';end.className='ends'
 for(const [value,text] of TOOLS){const b=button(text,text,()=>{tool=value;picked=null;switched();draw()});b.value=value;tools.append(b)}
 const fresh=button('New mark','New mark',()=>{picked=null;draw()}),copy=button('Copy all','Copy all marks',copyAll),undo=button('Undo delete','Undo delete',()=>{list=removed;removed=null;build()}),clear=button('Delete all','Delete all marks',()=>{removed=list;list=[];picked=null;build()})
 end.append(fresh,copy,clear,undo);panel.append(tools,read,rows,end)
 async function copyAll(){
  const text=report();let done=false
  try{await navigator.clipboard.writeText(text);done=true}catch{const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();try{done=document.execCommand('copy')}catch{}t.remove()}
  copy.textContent=done?'Copied':'Copy failed';setTimeout(()=>copy.textContent='Copy all',1500)
 }
 // One row per mark. Built again only when marks come or go, so typing is never interrupted.
 function build(){
  save();rows.replaceChildren(...list.map(m=>{
   const row=document.createElement('div'),note=document.createElement('input'),place=document.createElement('small');row.className='mark';row.dataset.n=m.n
   Object.assign(note,{value:m.note,placeholder:'What looks off?',maxLength:400,autocomplete:'off'});note.setAttribute('aria-label','Note for mark '+m.n)
   note.oninput=()=>{m.note=note.value;save()};note.onfocus=()=>{if(picked!==m&&here(m)){picked=m;draw()}}
   // Enter finishes the mark, so the next pixel starts a new one.
   note.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){picked=null;note.blur();draw()}}
   row.append(button(m.n,'Show mark '+m.n,()=>{picked=m;go(m.view);draw()}),note,button('×','Delete mark '+m.n,()=>{removed=list;list=list.filter(o=>o!==m);if(picked===m)picked=null;build()}),place);return row
  }));draw()
 }
 // ---- Drawing over the views
 const spots=views.map(()=>node('rect',{width:1,height:1,class:'at'}))
 function draw(){
  const unit=SIZE/(views[0].svg.clientWidth||SIZE),out=[]
  if(grid()&&unit<1/3){let d='';for(let i=0;i<=SIZE;i++)d+=`M${i} 0V${SIZE}M0 ${i}H${SIZE}`;out.push(node('path',{d,class:'grid'}))}
  for(const m of list){
   if(!here(m))continue
   const g=node('g',{class:m===picked?'picked':''}),all=cells(m),left=Math.min(...all.map(c=>c[0])),top=Math.min(...all.map(c=>c[1])),shapes=[]
   if(m.type==='pixel')for(const [x,y] of m.pixels)shapes.push(['rect',{x,y,width:1,height:1}])
   else{const [a,b,c,d]=m.box,w=c-a+1,h=d-b+1;shapes.push(m.type==='rectangle'?['rect',{x:a,y:b,width:w,height:h}]:['ellipse',{cx:a+w/2,cy:b+h/2,rx:w/2,ry:h/2}])}
   for(const c of ['halo','line'])for(const [name,v] of shapes)g.append(node(name,{...v,class:c}))
   if(m.type==='pixel')for(const [x,y] of m.pixels)g.append(node('circle',{cx:x+.5,cy:y+.5,r:.16,class:'dot'}))
   g.append(node('text',{x:Math.max(0,left-5*unit),y:Math.max(13*unit,top-5*unit),'font-size':14*unit,'stroke-width':4*unit},String(m.n)));out.push(g)
  }
  views.forEach(({canvas,svg},i)=>{svg.replaceChildren(...out.map(e=>i?e:e.cloneNode(true)),spots[i]);canvas.style.cursor=tool?'crosshair':''})
  for(const b of tools.children)b.setAttribute('aria-pressed',b.value===tool)
  for(const row of rows.children){const m=list.find(o=>o.n===+row.dataset.n),shown=here(m);row.classList.toggle('picked',m===picked);row.classList.toggle('away',!shown);row.lastChild.textContent=shown?where(m).replace(/^pixels .*/,`${m.pixels?.length} pixel${m.pixels?.length>1?'s':''}`):'Other view: '+describe(m.view)}
  fresh.hidden=picked?.type!=='pixel'||tool!=='pixel';copy.hidden=clear.hidden=!list.length;undo.hidden=!removed
  readout()
 }
 function readout(){
  for(const e of spots){e.toggleAttribute('hidden',!tool||!at);if(at){e.setAttribute('x',at[0]);e.setAttribute('y',at[1])}}
  if(!tool){read.textContent=list.length?'Pick a shape to add another mark.':'Pick a shape, then mark what looks off on either picture.';return}
  if(!at){read.textContent=tool==='pixel'?'Click or drag over pixels. Click one again to remove it.':`Drag over either picture to draw a ${tool}.`;return}
  const [x,y]=at,d=sprite.getContext('2d').getImageData(x,y,1,1).data,box=drag?.mark.box
  read.textContent=`Column ${x}, row ${y}, ${d[3]?'#'+[...d.slice(0,3)].map(v=>v.toString(16).padStart(2,'0')).join(''):'empty'}${box?`, ${box[2]-box[0]+1} × ${box[3]-box[1]+1} px`:''}`
 }
 // ---- Pointer
 const cell=e=>{const r=e.currentTarget.getBoundingClientRect();return [clamp(Math.floor((e.clientX-r.left)/r.width*SIZE)),clamp(Math.floor((e.clientY-r.top)/r.height*SIZE))]}
 function add(mark){const m={n:Math.max(0,...list.map(o=>o.n))+1,note:'',view:view(),settings:settings(),...mark};removed=null;list=[...list,m];picked=m;return m}
 // Fast drags skip pixels, so fill the way between two of them.
 function paint([x,y]){
  const [a,b]=drag.last,steps=Math.max(1,Math.abs(x-a),Math.abs(y-b)),m=drag.mark
  for(let i=0;i<=steps;i++){const p=[Math.round(a+(x-a)*i/steps),Math.round(b+(y-b)*i/steps)],k=m.pixels.findIndex(q=>q[0]===p[0]&&q[1]===p[1]);if(drag.on&&k<0)m.pixels.push(p);if(!drag.on&&k>=0)m.pixels.splice(k,1)}
  drag.last=[x,y]
 }
 for(const {canvas} of views){
 canvas.addEventListener('pointerdown',e=>{
  if(!tool||e.button)return
  e.preventDefault();canvas.setPointerCapture(e.pointerId);const p=at=cell(e)
  if(tool==='pixel'){const m=picked?.type==='pixel'&&here(picked)?picked:add({type:'pixel',pixels:[]});drag={mark:m,last:p,on:!m.pixels.some(q=>q[0]===p[0]&&q[1]===p[1])};paint(p)}
  else drag={mark:add({type:tool,box:[...p,...p]}),from:p}
  draw()
 })
 canvas.addEventListener('pointermove',e=>{
  if(!tool)return
  at=cell(e)
  if(drag?.from){const [a,b]=drag.from,[x,y]=at;drag.mark.box=[Math.min(a,x),Math.min(b,y),Math.max(a,x),Math.max(b,y)]}else if(drag)paint(at)
  if(drag)draw();else readout()
 })
 canvas.addEventListener('lostpointercapture',()=>{
  if(!drag)return
  const m=drag.mark;drag=null;if(m.pixels&&!m.pixels.length){list=list.filter(o=>o!==m);picked=null}
  if(rows.children.length!==list.length)build();else{save();draw()}
  rows.querySelector(`[data-n="${m.n}"] input`)?.focus({preventScroll:true})
 })
 canvas.addEventListener('pointerleave',()=>{if(!drag){at=null;readout()}})
 }
 build()
 // read gives the marks with the colors now under them, for whoever answers them.
 return {draw,active:()=>!!tool,stop:()=>{if(tool){tool='';picked=null;draw()}},read:()=>({text:report(),marks:list.map(m=>{const shown=here(m),d=shown&&sprite.getContext('2d').getImageData(0,0,SIZE,SIZE).data;return {...m,shown,cells:cells(m).map(([x,y])=>shown?[x,y,d[(y*SIZE+x)*4+3]?'#'+[0,1,2].map(k=>d[(y*SIZE+x)*4+k].toString(16).padStart(2,'0')).join(''):'empty']:[x,y])}})})}
}
