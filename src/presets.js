// Named presets for one panel. Choosing one loads it. Save keeps the panel under the name in the box.
// kind: which list this is. read: what the panel holds now. load: puts a saved one back.
// scope: presets with different scopes may share a name and are listed apart, such as male and female.
const STORE='form-presets'
const stored=()=>{try{const all=JSON.parse(localStorage.getItem(STORE));return all&&typeof all==='object'?all:{}}catch{return {}}}
// whole fills in what a preset from before a new setting does not hold.
export function presetTool({kind,title,parent,read,load,scope=()=>'',scopes={},whole=data=>data}){
 const make=(tag,props)=>Object.assign(document.createElement(tag),props),section=make('section',{className:'presets'})
 const list=make('select',{ariaLabel:title,autocomplete:'off'}),name=make('input',{type:'text',placeholder:'Preset name',maxLength:40,autocomplete:'off',spellcheck:false,ariaLabel:title+': name'})
 const button=textContent=>make('button',{type:'button',textContent}),save=button('Save'),rename=button('Rename'),remove=button('Delete'),note=make('p',{role:'status'}),line=make('div',{className:'preset-line'}),line2=make('div',{className:'preset-line'})
 line.append(name,save);line2.append(rename,remove);section.append(make('h2',{textContent:title}),list,line,line2,note);parent.append(section)
 // The list is read again each time, so a second window never loses the presets of the first.
 const all=()=>(Array.isArray(stored()[kind])?stored()[kind]:[]).filter(p=>p&&typeof p.name==='string'&&p.data&&typeof p.data==='object')
 const chosen=()=>stored().chosen?.[kind+scope()]??null
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),called=(items,text)=>items.find(p=>(p.scope||'')===scope()&&p.name.toLowerCase()===text.toLowerCase())
 let shown,sure=false
 function write(items,id){
  const now=stored();now[kind]=items;now.chosen={...now.chosen,[kind+scope()]:id}
  try{localStorage.setItem(STORE,JSON.stringify(now));return true}catch{note.textContent='Could not save. The browser has no room left or blocks saving.';return false}
 }
 function sync(){
  const items=all(),at=items.find(p=>p.id===chosen()&&(p.scope||'')===scope()),changed=at&&!same(whole(at.data),read()),key=scope()+(at?.id??'')+(at?.name??'')
  // The name box follows the chosen preset, but never while someone types a new name.
  if(shown!==key){shown=key;name.value=at?.name??'';sure=false}
  if(changed)note.textContent=''
  const option=(value,text)=>make('option',{value,textContent:text}),options=[]
  if(!at)options.push(Object.assign(option('',items.length?'Choose a preset':'No presets yet'),{disabled:true}));else if(changed)options.push(Object.assign(option('',at.name+' (changed)'),{disabled:true}))
  const groups=Object.keys(scopes);if(groups.length)for(const g of groups){const own=items.filter(p=>p.scope===g);if(own.length){const e=make('optgroup',{label:scopes[g]});e.append(...own.map(p=>option(p.id,p.name)));options.push(e)}}
  else options.push(...items.map(p=>option(p.id,p.name)))
  const sign=JSON.stringify([items.map(p=>[p.id,p.name]),at?.id,changed]);if(list.dataset.sign!==sign){list.dataset.sign=sign;list.replaceChildren(...options)}
  list.value=at&&!changed?at.id:'';list.disabled=!items.length
  const text=name.value.trim(),taken=text&&called(items,text)
  save.textContent=!taken?'Save':taken.id===at?.id?'Update':'Replace';save.disabled=!text||!!taken&&same(whole(taken.data),read())
  rename.disabled=!at||!text||text===at.name||!!taken&&taken.id!==at.id;remove.disabled=!at;remove.textContent=sure?'Really delete?':'Delete'
 }
 const say=text=>{sure=false;note.textContent=text;sync()}
 list.onchange=()=>{const p=all().find(p=>p.id===list.value);if(!p)return;load(p.data);write(all(),p.id);say('')}
 name.oninput=()=>{sure=false;note.textContent='';sync()}
 name.onkeydown=e=>{if(e.key==='Enter'&&!save.disabled)save.click()}
 save.onclick=()=>{
  const text=name.value.trim(),items=all(),old=called(items,text),id=old?.id??Date.now().toString(36)+Math.random().toString(36).slice(2,6),entry={id,name:old?.name??text,scope:scope(),data:read()}
  if(text&&write(old?items.map(p=>p===old?entry:p):[...items,entry],id))say((old?'Updated ':'Saved ')+entry.name)
 }
 rename.onclick=()=>{const text=name.value.trim(),items=all(),id=chosen();if(write(items.map(p=>p.id===id?{...p,name:text}:p),id))say('Renamed to '+text)}
 remove.onclick=()=>{
  if(!sure){sure=true;return sync()}
  const id=chosen(),items=all(),old=items.find(p=>p.id===id);if(write(items.filter(p=>p.id!==id),null))say('Deleted '+old.name)
 }
 remove.onblur=()=>{if(sure){sure=false;sync()}}
 return {sync}
}
