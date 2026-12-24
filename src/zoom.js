// Zooms and moves both pictures together, so the same spot is always in both windows.
// Sizes stay a whole number of screen pixels per sprite pixel, which keeps the pixels and the grid even.
const SIZE=64,MOST=48 // The largest sprite pixel, in CSS pixels.
const ICONS={out:'−',in:'+'}
export function zoomTool({area,panes,bar,changed}){
 let size=null,exact=0,center=[32,32],space=false,hand=false,free=false // size is in screen pixels, or null to fit the window.
 const ratio=()=>devicePixelRatio||1,box=()=>[panes[0].clientWidth,panes[0].clientHeight]
 const fitted=()=>Math.max(1,Math.floor((Math.min(...box())-24)*ratio()/SIZE)),now=()=>size??fitted(),limit=v=>Math.min(MOST*ratio(),Math.max(ratio(),v))
 // A window without the line at its edge.
 const inside=pane=>{const r=pane.getBoundingClientRect();return [r.left+pane.clientLeft,r.top+pane.clientTop,pane.clientWidth,pane.clientHeight]}
 function place(){
  const r=ratio(),k=now()/r
  // A picture that fits stays in the middle until it is dragged. It always covers the middle of the window, so it cannot get lost.
  center=center.map(c=>now()<=fitted()&&!free?32:Math.min(SIZE-4,Math.max(4,c)))
  for(const pane of panes){
   const [left,top,w,h]=inside(pane),stage=pane.firstElementChild;stage.style.width=stage.style.height=k*SIZE+'px'
   stage.style.left=Math.round((left+w/2-center[0]*k)*r)/r-left+'px';stage.style.top=Math.round((top+h/2-center[1]*k)*r)/r-top+'px'
   pane.classList.toggle('sharp',now()>=24)
  }
  level.textContent=Math.round(k*100)+'%';fit.disabled=size===null&&!free;less.disabled=now()<=limit(0);more.disabled=now()>=limit(1e9);changed()
 }
 // x and y are the point that stays where it is, from the middle of its window.
 function zoom(to,x=0,y=0){const r=ratio(),before=now()/r,next=Math.round(limit(to));if(next===now())return;size=next;center=center.map((c,i)=>c+[x,y][i]*(1/before-r/next));place()}
 const step=way=>{const k=now();exact=0;zoom(way>0?Math.max(k+1,Math.round(k*1.25)):Math.min(k-1,Math.round(k/1.25)))},reset=()=>{size=null;free=false;exact=0;center=[32,32];place()}
 const move=(x,y)=>{const k=now()/ratio();center=[center[0]-x/k,center[1]-y/k];place()}
 // ---- Buttons
 const button=(text,label,title,onclick)=>Object.assign(document.createElement('button'),{type:'button',textContent:text,ariaLabel:label,title,onclick})
 const less=button(ICONS.out,'Zoom out','Zoom out (−)',()=>step(-1)),more=button(ICONS.in,'Zoom in','Zoom in (+)',()=>step(1)),fit=button('Fit','Fit to window','Fit to window (0)',reset),level=document.createElement('output')
 const grab=button('Move','Move the picture','Drag to move the picture instead of turning it',()=>take(!hand)),take=on=>{hand=on;grab.setAttribute('aria-pressed',on);area.classList.toggle('movable',on||space)}
 level.setAttribute('aria-label','Zoom');bar.firstElementChild.before(grab);bar.children[1].after(less,level,more,fit) // Move, the play button of the page, then the zoom.
 // ---- Pinch, or Command or Control with scrolling, zooms at the pointer. Plain scrolling moves the picture.
 area.addEventListener('wheel',e=>{
  const pane=e.target.closest?.('.pane');if(!pane)return
  e.preventDefault();const unit=e.deltaMode===1?16:1
  if(!e.ctrlKey&&!e.metaKey){move(-e.deltaX*unit,-e.deltaY*unit);return}
  const [left,top,w,h]=inside(pane);if(Math.round(exact)!==now())exact=now()
  exact=limit(exact*Math.exp(-Math.max(-24,Math.min(24,e.deltaY*unit))*.01));zoom(exact,e.clientX-left-w/2,e.clientY-top-h/2)
 },{passive:false})
 // ---- With Move on, dragging moves the picture. So does Space or the middle button. It comes before turning and marking.
 area.addEventListener('pointerdown',e=>{
  const pane=e.target.closest('.pane');if(!pane||!((space||hand)&&!e.button||e.button===1))return
  e.preventDefault();e.stopPropagation();let {clientX:x,clientY:y}=e;pane.setPointerCapture(e.pointerId);area.classList.add('moving')
  pane.onpointermove=m=>{m.stopPropagation();free||=now()<=fitted();move(m.clientX-x,m.clientY-y);x=m.clientX;y=m.clientY}
  pane.onlostpointercapture=()=>{pane.onpointermove=pane.onlostpointercapture=null;area.classList.remove('moving')}
 },true)
 area.addEventListener('dblclick',e=>{if(hand)e.stopPropagation()},true)
 const hold=on=>{space=on;area.classList.toggle('movable',on||hand)}
 addEventListener('keydown',e=>{
  if(e.target.matches?.('input:not([type=checkbox]),textarea')||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key===' '&&area.matches(':hover')){e.preventDefault();document.activeElement?.blur();hold(true)}
  else if(e.key==='+'||e.key==='=')step(1);else if(e.key==='-')step(-1);else if(e.key==='0')reset()
 })
 addEventListener('keyup',e=>{if(e.key===' ')hold(false)});addEventListener('blur',()=>hold(false))
 take(false);place()
 return {place,take}
}
