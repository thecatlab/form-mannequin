// Minus and plus around a value that can also be typed. Holding a button repeats, faster over time.
export function stepper({label,min,max,by,digits=2,get,set,typed=()=>{}}){
 const input=document.createElement('input'),wrap=document.createElement('span');wrap.className='stepper'
 Object.assign(input,{type:'text',inputMode:'decimal'});input.setAttribute('aria-label',label)
 const limit=v=>set(+Math.min(max,Math.max(min,v)).toFixed(digits))
 const button=(sign,text)=>{
  const b=document.createElement('button');let timer=null;b.type='button';b.textContent=text;b.setAttribute('aria-label',(sign<0?'Decrease ':'Increase ')+label)
  const go=()=>limit(get()+sign*by),stop=()=>{clearTimeout(timer);timer=null}
  b.onpointerdown=e=>{
   if(e.button)return
   e.preventDefault();b.focus();try{b.setPointerCapture(e.pointerId)}catch{}
   stop();go();let count=0;const repeat=()=>{go();timer=setTimeout(repeat,++count>15?30:80)};timer=setTimeout(repeat,350)
  }
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=b.onblur=stop
  b.onclick=e=>{if(!e.detail)go()} // Enter or Space.
  return b
 }
 input.onfocus=()=>input.select()
 input.onchange=()=>{const v=parseFloat(input.value.replace(',','.'));if(Number.isFinite(v))limit(v);input.blur();typed()}
 input.onkeydown=e=>{const d={ArrowUp:1,ArrowDown:-1}[e.key];if(e.key==='Enter')input.blur();else if(d){e.preventDefault();limit(get()+d*by);input.value=String(get())}}
 wrap.append(button(-1,'−'),input,button(1,'+'));return [wrap,input]
}
