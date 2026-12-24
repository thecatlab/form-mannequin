// Character Studio: the 3D model on the left, the 64 by 64 sprite made from it on the right. Drag either one to turn it, double-click
// to reset the view. character.js holds the character, settings.js every setting of the picture, sprite.js the steps that make the
// sprite. This file draws them and connects them to the page.
import {CLIPS,CALM,BODY,BODY_FIELDS,FIGURES,PLACES,about,bodyKey,bodySizes,bodyValue,bordersWorn,clip,clothes,config,eyeDesign,eyeInks,eyes,figure,firstSizes,fullLook,hair,hairSeams,isPose,man,ownFrame,partColor,pickEyes,play,playing,ramps,readLook,setBody,shadesOf,skin,stand,start,state,steps,view,wearEyes,wearLook,wearSkin} from './character'
import {BASE,RANGE,START,STEPS,allSteps,fromOld,whole} from './settings'
import {brightness,makeSprite} from './sprite'
import {BORDERS,levelOf,levelsIn} from './borders'
import {shadeNames,shadeShares,shareCuts} from './shares'
import {coolOf} from './munsell-shades'
import {rgb,shadePlaces} from './shade'
import {SKINS,SKIN_START} from './defaults'
import {stepper} from './stepper'
import {markTool} from './marks'
import {presetTool} from './presets'
import {zoomTool} from './zoom'
import {drawDrops,dropPlaces} from './motion'
import {IDLES} from './idles'
import {STANDS} from './poses'
import thumbs from './idle-thumbs.json'
import hairThumbs from './hair-thumbs.json'
import {EYES,EYES_START} from './eyes'
import {drawEyes,headView} from './eye-pixels'
import {crownView} from './hair'
import {WARDROBE} from './clothes'
import {SWINGS} from './sway'
import {HAIRSTYLES,HAIR_COLORS,hairstyle} from './hairstyles'
const $=id=>document.getElementById(id),make=(tag,props={},...children)=>{const e=Object.assign(document.createElement(tag),props);e.append(...children);return e}
// ---- What was saved. Before 2026-12-24 the settings had another form. The character is taken over from there, the picture starts new.
const STORE='form-studio',OLD='form-render-settings-2',values={...START}
const stored=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}},saved=stored(STORE)??{...stored(OLD),values:null},sizes={...saved.bodies}
Object.assign(values,whole(saved.values));wearSkin(saved.skin);pickEyes(saved.eyes);wearLook(saved.look);$('grid').checked=saved.grid!==false
if(['','cube','ball','cylinder'].includes(saved.subject))state.subject=saved.subject
if(isPose(saved.pose))state.pose=saved.pose
const body=kind=>figure(kind,sizes[kind]);start(saved.anim);body(FIGURES.includes(saved.figure)?saved.figure:'male')
// ---- Drawing
// The light limits that give shadows and highlights their area. They come from the plain standing body, so the shading stays steady in
// motion. Every direction is kept, so turning back costs nothing.
const known=new Map,LIGHT=['pitch','angle','zoom','elevation','azimuth','cast','shadowLevel','shadowSoft','corners','cornerStrength','cornerReach','smooth','shades','shadow','highlight']
function limits(v){
 const key=bodyKey()+LIGHT.map(k=>v[k]);if(known.has(key))return known.get(key)
 stand(v,true);view.look(v);const cuts=shareCuts(brightness(view.read()),shadeShares(v.shades,v.shadow,v.highlight))
 if(known.size>99)known.clear();known.set(key,cuts);return cuts
}
let made=null // The last sprite, as sprite.js gives it.
function draw(v,sprite,model){
 const cool=coolOf(v.purple),colors=ramps(v,cool),numbers=colors.map(r=>r.map(rgb)),cuts=limits(v),what=about()
 stand(v);view.look(v);const seams=v.seams&&v.hairLines?hairSeams(v):null;made=makeSprite(view.read(),{v,cuts,ramps:colors,numbers,about:what,least:hairstyle(hair.style)?.least,cool,seams,crown:crownView(man.sockets.Head,view.camera(),v.zoom)})
 if(eyeDesign()&&!state.subject){
  // The sprite gets eyes of its own, drawn where the 3D ones are. The model is drawn with the solid ones.
  const {rows}=made,full=i=>i>=0&&i<4096&&rows[i]>=0,free=i=>rows[i]===what.HEAD&&full(i-1)&&full(i+1)&&full(i-64)&&full(i+64)
  drawEyes(made.data,eyes.design,headView(man.sockets.Head,view.camera()),eyeInks(v,cool),free,{down:eyeDesign().down,brows:eyes.brows,only:eyes.only});wearEyes();view.look(v)
 }
 sprite.getContext('2d',{willReadFrequently:true}).putImageData(new ImageData(made.data,64,64),0,0);view.picture(model,numbers,cuts)
 const f=playing();if(!f?.fx)return
 const seen=i=>made.data[i*4+3]>0,x=model.getContext('2d');drawDrops(sprite.getContext('2d'),sprite,f,v)
 for(const {u,v:down,near,size} of dropPlaces(f,v))if(near>=0||!seen(Math.round(down)*64+Math.round(u))){x.fillStyle='#8fd6f5';x.beginPath();x.arc(u*12+6,down*12+6,size*5+2,0,7);x.fill()}
}
let without=null // A step that is held off for a moment, to see what it does.
const render=()=>draw(without?{...values,[without]:false}:values,$('sprite'),$('model'))
let waiting=false
function refresh(){
 if(waiting)return
 waiting=true;requestAnimationFrame(()=>{waiting=false;render();sync();save()})
}
function save(){
 sizes[state.figure]=bodySizes()
 try{localStorage.setItem(STORE,JSON.stringify({values,tab,subject:state.subject,pose:state.pose,anim:play.id,skin,grid:$('grid').checked,eyes:eyes.design,look:readLook(),figure:state.figure,bodies:sizes}))}catch{}
}
// ---- Controls. One row for a number or a switch, with a button that takes it back.
const rows={},bodyRows={}
function numberRow(into,data,[key,label,hint,first,min,max,by,unit=''],get,change,full){
 // The turn goes round, so it may pass either end.
 const round=key==='angle',row=make('div',{className:'row',title:hint}),undo=make('button',{type:'button',className:'undo',textContent:'↺',title:'Back to '+first,ariaLabel:'Reset '+full})
 const [control,input]=stepper({label:full,min:round?-1:min,max:round?360:max,by,digits:3,get:()=>get(key),set:v=>change(key,v),typed:()=>sync()})
 row.dataset[data]=key;row.append(make('span',{textContent:label}),control,undo);undo.onclick=()=>change(key,into[key].first);into[key]={row,input,undo,first,unit};return row
}
const change=(key,v)=>{values[key]=key==='angle'?(v+360)%360:v;refresh()},resize=(key,v)=>{setBody(key,v);refresh()}
const setting=(field,title)=>numberRow(rows,'key',field,key=>values[key],change,title+': '+field[1].toLowerCase())
// ---- The steps, in the order they run. Each has a switch, its own few numbers, and a button that shows the picture without it.
const switches={}
for(const [i,{key,group,name,about,more}] of STEPS.entries()){
 if(group!==STEPS[i-1]?.group)$('steps').append(make('h3',{textContent:group}))
 const box=make('input',{type:'checkbox',autocomplete:'off'}),peek=make('button',{type:'button',className:'peek',textContent:'Without',title:'Hold to see the picture without this step',ariaLabel:'Hold to see the picture without '+name.toLowerCase()})
 const section=make('section',{className:'step'},make('div',{className:'row'},make('label',{title:about},box,make('span',{textContent:`${i+1}. ${name}`})),peek),make('div',{className:'more'},make('p',{textContent:about}),...more.map(f=>setting(f,name))))
 section.dataset.step=key;box.onchange=()=>{values[key]=box.checked;refresh()}
 const hold=on=>{const to=on?key:null;if(without===to)return;without=to;peek.setAttribute('aria-pressed',on);render();marks.draw()}
 peek.onpointerdown=e=>{if(e.button)return;try{peek.setPointerCapture(e.pointerId)}catch{}hold(true)};peek.onpointerup=peek.onpointercancel=peek.onlostpointercapture=peek.onblur=peek.onkeyup=()=>hold(false);peek.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();hold(true)}}
 switches[key]={section,box,peek};$('steps').append(section)
}
// Below Outline: where the line lies.
const sideOf=make('span',{className:'choice',role:'group',ariaLabel:'Outline: position'},...[['Inside','On the last pixel of the figure, which keeps its size'],['Around','On the first pixel outside, which makes the figure one pixel larger on every side']].map(([text,title],n)=>{const b=make('button',{type:'button',value:n,textContent:text,title});b.onclick=()=>change('around',!!n);return b})),sideRow=make('div',{className:'row',id:'outline-side'},make('span',{textContent:'Position'}),sideOf)
switches.outline.section.lastChild.firstChild.after(sideRow)
// In Hair lines: where the lines between locks come from. The previous way stays as the way back.
const seamsOf=make('span',{className:'choice',role:'group',ariaLabel:'Hair lines: method'},...[['3D hair','Takes the lines from the 3D hair itself, and moves the head in whole pixels, so the lines stay the same while the character moves'],['Previous','Looks for the lines in the pixels of every picture, as before. They can change when the character moves']].map(([text,title],n)=>{const b=make('button',{type:'button',value:n,textContent:text,title});b.onclick=()=>change('seams',!n);return b})),seamsRow=make('div',{className:'row',id:'hair-method'},make('span',{textContent:'Method'}),seamsOf),seamsNote=make('p',{id:'hair-method-note',hidden:true,textContent:'No lines could be found in this 3D hair, so the previous method is used.'})
switches.hairLines.section.lastChild.firstChild.after(seamsRow,seamsNote)
// Below Lines between parts, folded: every place where two parts meet, with a switch and a strength. Auto is the color that Darkness gives.
const borders={},borderList=make('div',{id:'borders',hidden:true}),borderOpen=make('button',{type:'button',className:'open',textContent:'›',ariaExpanded:'false'}),borderHead=make('div',{className:'row',title:'Switch the line off or change its strength for each place where two parts meet'},borderOpen,make('span',{textContent:'Where parts meet'}),make('output'))
borderOpen.setAttribute('aria-label','Lines for each place where parts meet');borderOpen.onclick=()=>{borderList.hidden=!borderList.hidden;borderOpen.ariaExpanded=String(!borderList.hidden)}
for(const [key,name,about] of BORDERS){
 const box=make('input',{type:'checkbox',autocomplete:'off'}),pick=make('span',{className:'choice',role:'group',ariaLabel:name+': strength'},...[['Auto','The color that Darkness gives'],['1','Light'],['2','Medium'],['3','Dark']].map(([text,title],level)=>{const b=make('button',{type:'button',value:level,textContent:text,title,ariaLabel:level?title:text});b.onclick=()=>change(levelOf(key),level);return b}))
 const row=make('div',{className:'row'},make('label',{title:about},box,make('span',{textContent:name})),pick);row.dataset.border=key;box.onchange=()=>change(key,box.checked);borders[key]={row,box,pick};borderList.append(row)
}
switches.partLines.section.lastChild.append(borderHead,borderList)
$('all-on').onclick=()=>{Object.assign(values,allSteps(true));refresh()};$('all-off').onclick=()=>{Object.assign(values,allSteps(false));refresh()}
for(const title of ['Shades','Sun','View']){const section=make('section',{},make('h2',{textContent:title}),...BASE[title].map(f=>setting(f,title)));$('base').append(section);if(title==='Shades')section.append(make('div',{id:'legend',ariaLabel:'Shades and their share of the picture'}))}
// The body: one row for the size of each part, the other measures behind a button.
for(const title in BODY){
 const [first,...rest]=BODY[title].map(([key,label,...range],i)=>numberRow(bodyRows,'body',[key,i||title==='Whole body'?label:title,'',...range],bodyValue,resize,title+' '+label.toLowerCase()))
 const more=make('div',{className:'more',hidden:true},...rest),open=make('button',{type:'button',className:'open',textContent:'›',ariaLabel:'More sizes for '+title.toLowerCase(),ariaExpanded:'false'})
 open.onclick=()=>{more.hidden=!more.hidden;open.ariaExpanded=String(!more.hidden)};open.style.visibility=rest.length?'':'hidden';first.prepend(open);$('body-controls').append(make('section',{className:'part'},first,more))
}
function syncRow({row,input,undo,first,unit=''},v,text){
 const same=v===first;undo.title='Back to '+first;if(document.activeElement!==input)input.value=text??v+unit;row.classList.toggle('set',!same);undo.disabled=same;return !same
}
// ---- Shows on the page what everything is set to now.
function sync(){
 const changed=STEPS.filter(s=>values[s.key]).map(s=>s.key),resized=[],on=changed.length,plain=!state.subject
 for(const key in switches){const {section,box,peek}=switches[key];section.classList.toggle('on',box.checked=values[key]);section.lastChild.hidden=peek.hidden=!values[key]}
 $('count').textContent=`${on} of ${STEPS.length} on`;$('all-off').disabled=!on;$('all-on').disabled=on===STEPS.length
 for(const key in rows)if(syncRow(rows[key],values[key]))changed.push(key+' '+values[key])
 for(const b of sideOf.children)b.setAttribute('aria-pressed',!!+b.value===values.around);sideRow.classList.toggle('set',values.around);if(values.around)changed.push('around')
 for(const b of seamsOf.children)b.setAttribute('aria-pressed',!+b.value===values.seams);seamsRow.classList.toggle('set',!values.seams);if(!values.seams)changed.push('previous hair lines');seamsNote.hidden=!(values.seams&&values.hairLines&&hair.style&&plain&&!made.seams)
 const worn=bordersWorn(),levels=levelsIn(shadePlaces(values.shades).indexOf(.5));let off=0,own=0
 for(const key in borders){
  const {row,box,pick}=borders[key],on=values[key],level=values[levelOf(key)],here=worn.includes(key);row.hidden=!here;box.checked=on;row.classList.toggle('set',!on||!!level);if(!on){changed.push(key+' off');if(here)off++}if(level){changed.push(levelOf(key)+' '+level);if(here)own++}
  // Few shades per color leave fewer strengths. A higher one then counts as the darkest there is.
  for(const b of pick.children){b.setAttribute('aria-pressed',+b.value===Math.min(level,levels));b.hidden=+b.value>levels;b.disabled=!on}
 }
 borderHead.hidden=!worn.length;borderHead.lastChild.textContent=[off&&off+' off',own&&own+' set'].filter(Boolean).join(', ');borderHead.classList.toggle('within',!!(off||own))
 const list=shadeNames(values.shades),tones=shadesOf(partColor(skin.on?'Head':'Torso'),values,coolOf(values.purple));$('legend').replaceChildren(...list.map((name,i)=>{const c=make('i');c.style.background=tones[i];return make('div',{},c,make('span',{textContent:name}),make('span',{textContent:Math.round(made.shares[i]*100)+'%'}))}).reverse())
 $('colors').replaceChildren(...(made.palette??[...made.used].map(c=>'rgb('+c+')')).map(c=>{const e=make('i',{title:c,className:made.palette&&!made.used.has(rgb(c).join())?'away':''});e.style.background=c;return e}));$('color-count').textContent=made.used.size+' colors in this picture'+(made.palette?`, ${made.palette.length} in all directions`:'')
 for(const key in bodyRows){const v=bodyValue(key);bodyRows[key].first=firstSizes()[key];if(syncRow(bodyRows[key],v,key==='heads'?String(+v.toFixed(2)):v.toFixed(2)))resized.push(key+' '+v)}
 for(const section of $('body-controls').querySelectorAll('.part'))section.firstChild.classList.toggle('within',!!section.lastChild.querySelector('.set'))
 $('body-changes').value=resized.join(', ')||'No changes';$('body-reset').disabled=!resized.length
 for(const b of $('figure').children){b.setAttribute('aria-pressed',b.value===state.figure);b.disabled=!plain}
 $('body-controls').hidden=$('character').hidden=!plain;$('body-note').hidden=$('character-note').hidden=plain
 for(const b of $('subject').children)b.setAttribute('aria-pressed',b.value===state.subject)
 $('changes').value=changed.join(', ')||'No changes';$('reset').disabled=!changed.length
 syncPlay();syncLook();marks.draw();bodyPresets.sync();settingPresets.sync()
}
// ---- Tabs
const TABS=['character','picture','marks'];let tab=TABS.includes(saved.tab)?saved.tab:'picture'
function show(id){tab=id;for(const b of $('tabs').children)b.setAttribute('aria-selected',b.value===id);for(const t of TABS)$(t+'-tab').hidden=t!==id;if(id!=='marks')marks.stop()}
for(const b of $('tabs').children)b.onclick=()=>{show(b.value);save()}
for(const b of $('figure').children)b.onclick=()=>{sizes[state.figure]=bodySizes();body(b.value);refresh()}
for(const b of $('subject').children)b.onclick=()=>{state.subject=b.value;refresh()}
// ---- Poses and animations, one tile each. Clicking one plays it, clicking it again goes back to the pose from before.
const tiles=CLIPS.map(a=>{
 const c=make('canvas',{width:64,height:64}),button=make('button',{type:'button',className:'tile',value:a.id,title:a.about},c,a.name)
 button.onclick=()=>{start(play.id===a.id?null:a.id);refresh()};$(a.type==='stand'?'stands':'tiles').append(button)
 return {button,x:c.getContext('2d'),list:[...a.type==='extra'?CALM.frames.map((f,i)=>[CALM.id,i,f.ms]):[],...a.frames.map((f,i)=>[a.id,i,f.ms])],shown:''}
}),strips=Object.fromEntries(CLIPS.map(({id})=>{const image=new Image;if(thumbs[id])image.src=thumbs[id];return [id,image]}))
const [frameStep,frameInput]=stepper({label:'Animation frame',min:0,max:99,by:1,digits:0,get:()=>play.id?ownFrame()+1:1,set:v=>{if(!play.id)return;const n=clip().frames.length;start(play.id,v<1?n-1:v===n+1?0:Math.min(v,n)-1,true);refresh()},typed:()=>sync()});$('pause').before(frameStep)
const [walk,walkInput]=stepper({label:'Walk frame',min:0,max:9,by:1,digits:0,get:()=>state.pose,set:v=>{state.pose=(v+7)%8+1;refresh()},typed:()=>sync()});$('walk').append(walk)
$('standing').onchange=()=>{start(null);state.pose=$('standing').checked?0:1;refresh()}
$('pause').onclick=()=>{start(play.id,ownFrame(),!play.paused);refresh()}
// The same in the bar below the pictures. With no animation chosen, it starts the last one, or calm breathing.
$('play').onclick=()=>{play.id?start(play.id,ownFrame(),!play.paused):start(play.last??CALM.id);refresh()}
function syncPlay(){
 const runs=!!play.id&&!play.paused&&!state.subject
 $('playing').hidden=!play.id;$('pause').textContent=play.paused?'Play':'Pause';$('walk').hidden=!state.pose||!!play.id;$('standing').checked=play.id?clip().type==='stand':!state.pose;if(document.activeElement!==walkInput)walkInput.value=state.pose
 $('play').disabled=!!state.subject;$('play').title=$('play').ariaLabel=runs?'Pause':'Play';$('play').firstElementChild.firstElementChild.setAttribute('d',runs?'M3 2h4v12H3zM9 2h4v12H9z':'M4 2l10 6-10 6z')
 for(const {button} of tiles)button.setAttribute('aria-pressed',button.value===play.id);showFrame()
}
const showFrame=()=>{if(play.id&&document.activeElement!==frameInput)frameInput.value=ownFrame()+1+' / '+clip().frames.length}
function tick(now){
 requestAnimationFrame(tick);if(state.subject)return
 if(tab==='character')for(const t of tiles){
  let left=now%t.list.reduce((n,[,,ms])=>n+ms,0),i=0;while(left>=t.list[i][2])left-=t.list[i++][2]
  const [id,frame]=t.list[i],key=id+frame,image=strips[id];if(t.shown===key||!image.naturalWidth)continue
  t.shown=key;t.x.clearRect(0,0,64,64);t.x.drawImage(image,frame*64,0,64,64,0,0,64,64)
 }
 if(!playing()||play.paused||now-play.since<playing().ms)return
 // After a long pause, such as a hidden window, it goes on from here instead of catching up.
 play.since=now-play.since>1000?now:play.since+playing().ms;play.at=(play.at+1)%steps(clip()).length;render();showFrame();marks.draw()
}
// ---- Skin
const [toneStep,toneInput]=stepper({label:'Skin tone',min:0,max:100,by:1,digits:0,get:()=>skin.tone,set:v=>{skin.tone=v;refresh()},typed:()=>sync()});$('tone-row').append(toneStep)
$('tone-slider').style.background=`linear-gradient(90deg,${SKINS.join()})`;$('tone-slider').oninput=()=>{skin.tone=+$('tone-slider').value;refresh()}
$('skinned').onchange=()=>{skin.on=$('skinned').checked;refresh()};$('topped').onchange=()=>{skin.top=$('topped').checked;refresh()}
// ---- Eyes, hair and clothes. A second click on a tile takes it off.
for(const e of EYES){const button=make('button',{type:'button',className:'eye',value:e.id,title:e.about},make('canvas',{width:120,height:70}),e.name);button.onclick=()=>{pickEyes(eyes.design===e.id?'':e.id);refresh()};$('eye-tiles').append(button)}
$('brows').onchange=()=>{eyes.brows=$('brows').checked;refresh()}
for(const s of HAIRSTYLES){
 const image=make('img',{width:64,height:60,alt:'',draggable:false}),button=make('button',{type:'button',className:'hair',value:s.id,title:s.about},image,s.name);if(hairThumbs[s.id])image.src=hairThumbs[s.id]
 button.onclick=()=>{hair.style=hair.style===s.id?'':s.id;refresh()};$('hair-tiles').append(button)
}
// A mouse wheel moves the tiles sideways too.
$('hair-tiles').addEventListener('wheel',e=>{const t=$('hair-tiles');if(Math.abs(e.deltaY)<=Math.abs(e.deltaX)||e.deltaY<0&&t.scrollLeft<=0||e.deltaY>0&&t.scrollLeft>=t.scrollWidth-t.clientWidth-1)return;e.preventDefault();t.scrollLeft+=e.deltaY},{passive:false})
for(const [name,color] of HAIR_COLORS){const b=make('button',{type:'button',className:'swatch',value:color,title:name,ariaLabel:'Hair color '+name.toLowerCase()});b.style.background=color;b.onclick=()=>{hair.color=color;refresh()};$('hair-colors').append(b)}
$('hair-color').oninput=()=>{hair.color=$('hair-color').value;refresh()};$('tie-color').oninput=()=>{hair.tie=$('tie-color').value;refresh()}
for(const id in SWINGS){const b=make('button',{type:'button',value:id,textContent:SWINGS[id].name,title:SWINGS[id].about});b.onclick=()=>{hair.swing=id;refresh()};$('swing').append(b)}
// One row for each place, with a color for each part of the garment.
const COLOR_NAMES={top:'Shirt',trim:'Collar and hems',bottom:'Cloth',belt:'Waistband',shoe:'Shoe',sole:'Sole and laces'}
for(const place of PLACES){
 const {title,none,items,colors}=WARDROBE[place],pick=make('span',{className:'choice',role:'group',ariaLabel:title}),row=make('div',{className:'row'},make('span',{textContent:title}),pick),inks=make('div',{className:'row inks'},make('span'));row.dataset.place=place
 for(const {id,name} of [{id:'',name:none},...items]){const b=make('button',{type:'button',value:id,textContent:name});b.onclick=()=>{clothes[place]=id;refresh()};pick.append(b)}
 for(const slot in colors){const i=make('input',{type:'color',title:COLOR_NAMES[slot],ariaLabel:title+' color: '+COLOR_NAMES[slot].toLowerCase(),autocomplete:'off'});i.dataset.slot=slot;i.oninput=()=>{clothes.colors[slot]=i.value;refresh()};inks.append(i)}
 $('clothes').append(row,inks)
}
const press=(list,value)=>{for(const b of list)b.setAttribute('aria-pressed',b.value===value)}
function syncLook(){
 $('skinned').checked=skin.on;$('tone').hidden=!skin.on;$('top-row').hidden=!skin.on||state.figure!=='male';$('topped').checked=skin.top;$('tone-slider').value=skin.tone;if(document.activeElement!==toneInput)toneInput.value=skin.tone
 press($('eye-tiles').children,eyes.design);$('brows').checked=eyes.brows;$('brow-row').hidden=!eyes.design
 press($('hair-tiles').children,hair.style);press($('hair-colors').querySelectorAll('.swatch'),hair.color.toLowerCase());$('hair-color').value=hair.color;$('tie-color').value=hair.tie
 $('tie-row').hidden=!hairstyle(hair.style)?.tied;$('swing-row').hidden=!hairstyle(hair.style)?.sway;press($('swing').children,hair.swing)
 for(const row of $('clothes').querySelectorAll('[data-place]')){const id=clothes[row.dataset.place];press(row.lastChild.children,id);row.nextSibling.hidden=!id}
 for(const i of $('clothes').querySelectorAll('[data-slot]'))i.value=clothes.colors[i.dataset.slot]
}
// ---- Resets, the body panel, and named presets. A body preset belongs to the mannequin it was made on.
$('grid').onchange=refresh;$('changes').onfocus=$('body-changes').onfocus=e=>e.target.select()
$('reset').onclick=()=>{Object.assign(values,START);refresh()}
$('body-reset').onclick=()=>{for(const key in bodyRows)setBody(key,firstSizes()[key]);refresh()}
const showBody=on=>{document.body.classList.toggle('folded',!on);$('body-toggle').textContent=on?'Hide':'Body';$('body-toggle').setAttribute('aria-expanded',on)}
$('body-toggle').onclick=()=>showBody(document.body.classList.contains('folded'))
const bodyPresets=presetTool({kind:'body',title:'Body presets',parent:$('body-presets'),scope:()=>state.figure,scopes:{male:'Male',female:'Female'},
 read:()=>({figure:state.figure,sizes:bodySizes()}),
 load:({figure:kind,sizes:s})=>{if(FIGURES.includes(kind))body(kind);for(const [key,,,low,high] of BODY_FIELDS){const v=s?.[key];setBody(key,typeof v==='number'&&v>=low&&v<=high?v:firstSizes()[key])}refresh()}})
// Everything in the right panel but the object and the marks. Presets from before 2026-12-24 still load.
const anyValues=v=>v&&'cluster' in v&&!('smooth' in v)?fromOld(v):whole(v)
const settingPresets=presetTool({kind:'settings',title:'Presets',parent:$('presets'),
 whole:({values,skin,eyes=EYES_START,look,...rest})=>({values:anyValues(values),skin,eyes,look:fullLook(look),...rest}),
 read:()=>({values:{...values},skin:{on:skin.on,tone:skin.tone,top:skin.top},eyes:eyes.design,look:readLook(),pose:state.pose,...play.id&&{anim:play.id}}),
 load:({values:v,skin:look,eyes:design,look:worn,pose,anim})=>{Object.assign(values,anyValues(v));wearSkin(look);pickEyes(design);wearLook(worn);start(anim);if(isPose(pose))state.pose=pose;refresh()}})
// ---- Marks on the sprite. A mark belongs to the view it was made in: figure, pose and camera.
const CAMERA=['pitch','angle','zoom'],marks=markTool({sprite:$('sprite'),views:[{canvas:$('model'),svg:$('model-overlay')},{canvas:$('sprite'),svg:$('overlay')}],panel:$('marks-tab'),grid:()=>$('grid').checked,switched:()=>{zoom.take(false);if(play.id&&!play.paused&&marks.active()){start(play.id,ownFrame(),true);refresh()}},
 // A frame of an animation is a pose of its own, such as wait 4.
 view:()=>({...state,...play.id&&{pose:play.id+' '+ownFrame()},...Object.fromEntries(CAMERA.map(k=>[k,values[k]]))}),
 go:({subject,pose,figure:kind='male',...camera})=>{const [id,frame]=String(pose).split(' ');if(clip(id)){start(id,+frame,true);pose=state.pose}else start(null);Object.assign(state,{subject,pose});if(kind!==state.figure)body(kind);for(const k of CAMERA)if(k in camera)values[k]=camera[k];render();sync();refresh()},
 describe:v=>[v.subject||(v.figure?v.figure+' ':'')+'mannequin',`turn ${v.angle}°`,...v.subject?[]:[typeof v.pose==='string'?`${clip(v.pose.split(' ')[0])?.name??'animation'} frame ${+v.pose.split(' ')[1]+1}`:v.pose?'frame '+v.pose:'standing'],`camera height ${v.pitch}°`,...v.zoom!==1?['size '+v.zoom]:[]].join(', '),
 settings:()=>[$('changes').value,$('body-changes').value].filter(t=>t!=='No changes').join(', ')||'No changes',
})
// ---- The two views
for(const id of ['model','sprite']){
 $(id).onpointerdown=e=>{
  if(marks.active()||e.button)return
  const c=e.currentTarget,{clientX:x,clientY:y}=e,{angle,pitch}=values;c.setPointerCapture(e.pointerId);document.activeElement?.blur()
  c.onpointermove=m=>{values.angle=((Math.round(angle+(m.clientX-x)/2)%360)+360)%360;values.pitch=Math.min(90,Math.max(0,Math.round(pitch+(m.clientY-y)/4)));refresh()}
  c.onlostpointercapture=()=>c.onpointermove=null
 }
 $(id).ondblclick=()=>{if(marks.active())return;values.angle=START.angle;values.pitch=START.pitch;refresh()}
}
// Side by side, or one above the other where that makes them clearly larger.
const arrange=()=>{const w=$('views').clientWidth,h=$('views').clientHeight-$('zoom').offsetHeight;$('views').classList.toggle('tall',Math.min(w,h/2)>Math.min(w/2,h)*1.15)};arrange()
const zoom=zoomTool({area:$('views'),panes:[...document.querySelectorAll('.pane')],bar:$('zoom'),changed:()=>marks.draw()})
// The tiles of the eyes show the 3D face from the front, with every step on.
function drawEyeTiles(){
 const keep=[{...skin},{...state},{...play},eyes.design],look=readLook(),v={...START,...allSteps(true),angle:0};wearLook();Object.assign(skin,SKIN_START);Object.assign(state,{subject:'',pose:0});play.id=null
 const cuts=limits(v),cool=coolOf(v.purple);stand(v);for(const b of $('eye-tiles').children){eyes.design=b.value;wearEyes();view.look(v);view.picture($('model'),ramps(v,cool).map(r=>r.map(rgb)),cuts);b.firstChild.getContext('2d').drawImage($('model'),276,102,216,126,0,0,120,70)}
 [skin,state,play].forEach((o,i)=>Object.assign(o,keep[i]));eyes.design=keep[3];wearLook(look)
}
drawEyeTiles();show(tab);new ResizeObserver(()=>{arrange();zoom.place()}).observe($('views'));render();sync();requestAnimationFrame(tick)
const wornTile=$('hair-tiles').querySelector('[aria-pressed=true]');if(wornTile)$('hair-tiles').scrollLeft=wornTile.offsetLeft-$('hair-tiles').offsetLeft-120
// For the tests and the scripts that draw the tiles.
window.studio={values,state,skin,hair,clothes,eyes,play,start,render,sync,show,figure:body,allSteps,START,RANGE,idles:IDLES,stands:STANDS,marks:marks.read,camera:view.camera,about,get made(){return made},get man(){return man},get adjustments(){return config},ramps:()=>ramps(values,coolOf(values.purple)),limits:()=>limits(values),tones:hex=>shadesOf(hex,values,coolOf(values.purple))}
