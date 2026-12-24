// Checks Character Studio. node qa.cjs [start|page|steps|borders|outline|sprite|marks|zoom|body|figure|presets|idles|feet|eyes|hair|clothes]
// Without a name it runs all of them, one after the other. hair is the longest: hair 1/2 and hair 2/2 can run side by side, and so can those of body.
// ALL has every step on, PLAIN none, as on the first start.
const {chromium}=require('playwright-core'),path=require('path'),fs=require('fs')
const FIXED={pose:1,skin:{on:false,tone:22},eyes:''}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});let ok=0,failed=0
 const check=(pass,name)=>{pass?ok++:failed++;if(!pass)console.log('FAIL',name)}
 const p=await b.newPage({viewport:{width:1200,height:640}});p.on('pageerror',e=>check(false,'page error '+e.message));p.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|fallback|swiftshader|willReadFrequently/i.test(m.text())&&check(false,'console '+m.text().slice(0,400)))
 // What is used on a closed tab, or among the closed sizes of a body part, is opened first. The page part checks the tabs themselves.
 const open=async q=>{const l=p.locator(q).first();if(await l.count())await l.evaluate(e=>{const t=e.closest('[role=tabpanel]'),m=e.closest('.part .more')??e.closest('#borders');if(t?.hidden)studio.show(t.id.replace('-tab',''));if(m?.hidden)m.parentElement.querySelector('.open').click()})}
 for(const k of ['click','fill','press','isVisible','selectOption']){const f=p[k].bind(p);p[k]=async(q,...a)=>{await open(q);return f(q,...a)}}
 await p.goto('file://'+path.resolve(__dirname,'../docs/index.html'));await p.waitForFunction(()=>window.studio)
 const STEPS=await p.evaluate(()=>studio.allSteps(true))
 const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))),frame=settle,again=async()=>{await p.reload();await p.waitForFunction(()=>window.studio)}
 const stored=async o=>{await p.evaluate(o=>{localStorage.clear();localStorage.setItem('form-studio',JSON.stringify(o))},o);await again()}
 // fixed: the walk in one color per part, with every step on, or none. clean: a new character with every step on.
 const fixed=(plain=false)=>stored({...FIXED,values:plain?{}:{...STEPS,pitch:15}}),clean=()=>stored({values:STEPS}),shot=()=>p.evaluate(()=>['model','sprite'].map(id=>document.getElementById(id).toDataURL()).join())
 await fixed()
 const half=/^[12]\/2$/.test(process.argv[3])?+process.argv[3][0]:0,part=process.argv[2],runs=name=>!part||part===name
 if(runs('start')){
 // A new page: a character, and the picture with every step off.
 await p.evaluate(()=>localStorage.clear());await again()
 check(await p.title()==='Character Studio'&&await p.innerText('h1')==='Character Studio','the name');check(await p.inputValue('#changes')==='No changes'&&await p.innerText('#count')==='0 of 11 on','no step is on');check(await p.isChecked('#standing')&&await p.isChecked('#skinned')&&await p.isChecked('#topped'),'starts standing, in skin color, with a top')
 check(await p.evaluate(()=>!studio.hair.style&&!studio.clothes.top&&!studio.clothes.bottom&&!studio.clothes.shoes),'no hair or clothes to start with')
 // From the version with a hundred settings, the character is taken over, and the picture starts new. The old entry stays.
 const old={values:{pitch:10,cluster:4,fillFrom:50,shades:7,clean:true},figure:'female',pose:3,skin:{on:true,tone:40,top:true},eyes:'cat',look:{brows:false,hair:{style:'pony',color:'#112233',tie:'#445566',swing:'realistic'},clothes:{top:'tshirt',bottom:'shorts',shoes:'shoes',colors:{top:'#2f8f5b'}}},bodies:{female:{'hand.size':1.4}}}
 await p.evaluate(o=>{localStorage.clear();localStorage.setItem('form-render-settings-2',JSON.stringify(o))},old);await again()
 const now=await p.evaluate(()=>({t:studio.state,skin:studio.skin,hair:studio.hair,clothes:studio.clothes,eyes:studio.eyes,plain:JSON.stringify(studio.values)===JSON.stringify(studio.START),hand:document.querySelector('[data-body="hand.size"] input').value,old:localStorage['form-render-settings-2']}))
 check(now.t.figure==='female'&&now.t.pose===3&&now.skin.tone===40&&now.hair.style==='pony'&&now.hair.color==='#112233'&&now.hair.swing==='realistic'&&now.clothes.bottom==='shorts'&&now.clothes.colors.top==='#2f8f5b'&&now.eyes.design==='cat'&&!now.eyes.brows&&now.hand==='1.40','the character is taken over: '+JSON.stringify(now));check(now.plain,'the picture starts new');check(now.old===JSON.stringify(old),'the old entry stays')
 // An old preset still loads, with the steps it had.
 await p.evaluate(o=>localStorage.setItem('form-presets',JSON.stringify({body:[],settings:[{id:'o',name:'Old',data:{values:{...o.values,ao:false,gapLight:1.2,shareShadow:44,shadows_enabled:true},skin:o.skin,pose:2,look:o.look}}]})),old);await again();await p.selectOption('#presets .presets select',{label:'Old'});await frame()
 const v=await p.evaluate(()=>studio.values);check(v.pitch===10&&v.shades===7&&v.cluster===4&&v.fillFrom===50&&v.contrast===120&&v.shadow===44&&v.corners===false&&v.clean&&v.full&&v.outline&&v.partLines,'an old preset loads: '+JSON.stringify(v))
 // Damaged data never stops the page.
 for(const bad of ['{','null','[]','{"values":{"pitch":"x","shades":99,"cast":1,"cluster":-1},"skin":3,"bodies":7}']){await p.evaluate(t=>{localStorage.clear();localStorage.setItem('form-studio',t)},bad);await again();check(await p.evaluate(()=>JSON.stringify(studio.values)===JSON.stringify(studio.START)),'damaged data falls back: '+bad)}
 }
 if(runs('page')){
 await fixed(true);const pics=()=>p.evaluate(()=>['model','sprite'].map(id=>document.getElementById(id).toDataURL())),same=(a,b)=>a.join()===b.join()
 check(await p.evaluate(()=>document.querySelectorAll('aside').length===2&&document.querySelectorAll('.pane canvas').length===2),'two panels, two views')
 // Three tabs, one open at a time, kept by a reload.
 for(const t of ['character','marks','picture']){await p.click(`#tabs [value=${t}]`);check(await p.evaluate(()=>[...document.querySelectorAll('[role=tabpanel]')].filter(e=>e.offsetParent).map(e=>e.id).join())===t+'-tab',t+' opens alone')}
 await p.click('#tabs [value=character]');await again();check(await p.getAttribute('#tabs [value=character]','aria-selected')==='true','the open tab survives a reload')
 check((await p.locator('#subject button').allTextContents()).join()==='Mannequin,Cube,Ball,Cylinder','the four objects')
 const start=await pics(),seen=new Set([start[1]])
 for(const id of ['model','sprite']){
  const r=await p.locator('#'+id).boundingBox();check(r.width===r.height&&r.width%64===0&&r.x>=0,id+' fits: '+r.width);await p.mouse.move(r.x+80,r.y+80);await p.mouse.down();await p.mouse.move(r.x+120,r.y+120,{steps:3});await p.mouse.up();await frame()
  check((await pics()).every((s,i)=>s!==start[i]),'dragging '+id+' turns both');check(await p.inputValue('[data-key=angle] input')==='65°','and shows in the panel');await p.mouse.dblclick(r.x+80,r.y+80);await frame();check(same(await pics(),start),'double-click resets the view')
 }
 for(const v of ['cube','ball','cylinder']){await p.click(`#subject [value=${v}]`);await frame();seen.add((await pics())[1])}
 check(seen.size===4,'every object draws its own sprite');await p.click('#subject [value=""]');await frame();check(same(await pics(),start),'back to the mannequin')
 // Hold, type, wrap, save.
 const plus=p.locator('[aria-label="Increase Sun: sun height"]'),field=p.locator('[data-key=elevation] input'),num=async()=>{await frame();return parseFloat(await field.inputValue())}
 await plus.click();check(await num()===61,'one click is one step');await plus.hover();await p.mouse.down();await p.waitForTimeout(700);await p.mouse.up();const held=await num();check(held>=63,'holding repeats: '+held);await p.waitForTimeout(150);check(await num()===held,'releasing stops')
 await field.fill('70');await field.press('Enter');check(await num()===70,'typing works');await field.fill('900');await field.press('Enter');check(await num()===90,'stops at the limit');await field.fill('x');await field.press('Enter');check(await num()===90,'ignores bad text')
 await p.fill('[data-key=angle] input','0');await p.press('[data-key=angle] input','Enter');await p.click('[aria-label="Decrease View: turn"]');await frame();check(await p.inputValue('[data-key=angle] input')==='359°','turning wraps around')
 await p.click('[aria-label="Decrease Walk frame"]');await frame();check(await p.inputValue('#walk input')==='8','walk frames wrap around');await p.click('#subject [value=cube]');await frame();check(!await p.isVisible('#walk'),'no walk frame for a cube')
 const kept=await pics(),said=await p.inputValue('#changes');await again();check(same(await pics(),kept)&&await p.inputValue('#changes')===said&&/elevation 90/.test(said),'settings survive a reload');await p.click('#reset');await frame();check(await p.inputValue('#changes')==='No changes'&&!same(await pics(),kept),'Reset picture')
 await p.click('#all-on');await p.click('#subject [value=""]');for(const [w,h] of [[390,800],[1024,700],[1260,872]])for(const t of ['character','picture','marks']){await p.setViewportSize({width:w,height:h});await p.click(`#tabs [value=${t}]`);await frame();await frame();const boxes=await Promise.all(['#model','#sprite','#panel'].map(s=>p.locator(s).boundingBox()));check(boxes.every(r=>r.x>=0&&r.x+r.width<=w&&r.y>=0&&r.y+r.height<=h)&&await p.evaluate(()=>['#controls','#panel','#body-scroll'].every(q=>{const c=document.querySelector(q);return c.scrollWidth<=c.clientWidth})),`${t} fits ${w} by ${h}`)}
 }
 if(runs('steps')){
 // Every step has a switch that changes the picture, alone and among all others. Every number does something, and only while its step is on.
 await fixed(true)
 const list=await p.evaluate(()=>[...document.querySelectorAll('.step')].map(e=>({key:e.dataset.step,numbers:[...e.querySelectorAll('[data-key]')].map(r=>r.dataset.key)}))),base=await p.evaluate(()=>[...document.querySelectorAll('#base [data-key]')].map(e=>e.dataset.key))
 check(list.length===11&&base.length===10,'eleven steps and ten settings: '+list.length+', '+base.length)
 const r=await p.evaluate(({list,base})=>{
  const T=studio,px=()=>[...document.querySelector('#sprite').getContext('2d').getImageData(0,0,64,64).data].join(),out={alone:[],among:[],numbers:[],silent:[],base:[]},views=[]
  T.eyes.design='';T.start(null);T.state.pose=1;T.skin.on=true
  for(const [figure,style,angle,o] of [['female','pony',45,{top:'tshirt',bottom:'pants',shoes:'shoes'}],['male','mop',0,{top:'tshirt',bottom:'shorts',shoes:'shoes'}],['female','bun',135,{top:'tshirt',bottom:'shorts',shoes:''}],['male','short',90,{top:'',bottom:'pants',shoes:'shoes'}]])views.push(()=>{T.figure(figure);T.hair.style=style;Object.assign(T.clothes,{top:'',bottom:'',shoes:''},o);return angle})
  const all=v=>views.map(f=>{const angle=f();Object.assign(T.values,T.START,{angle},v);T.render();return px()}),on=T.allSteps(true),plain=all({}),full=all(on),count=(a,b)=>a.filter((s,i)=>s!==b[i]).length
  const far=k=>{const [lo,hi,by]=T.RANGE[k],at=T.START[k],v=hi-at>at-lo?at+(hi-at)*.7:at-(at-lo)*.7;return k==='lineColors'?1:k==='most'?lo:k==='angle'?200:by%1?v:Math.round(v)}
  for(const {key,numbers} of list){out.alone.push([key,count(all({[key]:true}),plain)]);out.among.push([key,count(all({...on,[key]:false}),full)]);for(const k of numbers){out.numbers.push([k,count(all({...on,[k]:far(k)}),full)]);out.silent.push([k,count(all({...on,[key]:false,...key==='outline'&&{partLines:false}}),all({...on,[key]:false,...key==='outline'&&{partLines:false},[k]:far(k)}))])}}
  for(const k of base)out.base.push([k,count(all({[k]:far(k)}),plain),count(all({...on,[k]:far(k)}),full)])
  return out},{list,base})
 const dead=a=>a.filter(([,n])=>!n).map(([k])=>k).join();console.log('views of 4 that change. alone:',r.alone.join(' '),'| among all:',r.among.join(' '),'| numbers:',r.numbers.join(' '))
 check(!dead(r.alone),'every step does something alone: '+dead(r.alone));check(!dead(r.among),'and among all others: '+dead(r.among));check(!dead(r.numbers),'every number does something: '+dead(r.numbers));check(r.silent.every(([,n])=>!n),'numbers of a step that is off do nothing: '+r.silent.filter(([,n])=>n));check(r.base.every(([,a,b])=>a&&b),'every other setting does something: '+r.base.join(' '))
 // The same with the mouse: switch, its numbers, the reset of a number, and the button that shows the picture without the step.
 await fixed(true);await p.evaluate(()=>{const T=studio;T.skin.on=true;T.hair.style='pony';Object.assign(T.clothes,{top:'tshirt',bottom:'pants',shoes:'shoes'});T.render();T.sync()});const plain=await shot()
 for(const {key,numbers} of list){const q=`[data-step=${key}] `;check(!await p.isVisible(q+'.more')&&!await p.isVisible(q+'.peek'),key+' is folded while off');await p.click(q+'input');await frame();check(await p.isVisible(q+'.more')&&await p.isVisible(q+'.peek')&&await p.inputValue('#changes')===key&&await p.innerText('#count')==='1 of 11 on',key+' opens')
  for(const k of numbers){const input=`[data-key=${k}] input`,was=await p.inputValue(input),[lo,hi]=await p.evaluate(k=>studio.RANGE[k],k);await p.fill(input,String(lo===parseFloat(was)?hi:lo));await p.press(input,'Enter');await frame();check((await p.inputValue('#changes')).includes(k+' '),k+' is listed');await p.click(`[data-key=${k}] .undo`);await frame();check(await p.inputValue(input)===was&&await p.inputValue('#changes')===key,k+' resets')}
  await p.click(q+'input');await frame();check(await shot()===plain,key+' off again')}
 await p.click('#all-on');await frame();const full=await shot();check(full!==plain&&await p.innerText('#count')==='11 of 11 on'&&await p.isDisabled('#all-on'),'All on')
 for(const key of ['cast','even','outline']){const peek=p.locator(`[data-step=${key}] .peek`);await peek.hover();await p.mouse.down();const held=await shot();await p.mouse.up();check(await shot()===full,key+': letting go brings it back');await p.click(`[data-step=${key}] input`);await frame();check(await shot()===held&&held!==full,key+': Without shows the picture with the step off');await p.click(`[data-step=${key}] input`);await frame();check(await shot()===full,key+' on again')}
 await p.focus('[data-step=cast] .peek');await p.keyboard.down('Space');const held=await shot();await p.keyboard.up('Space');check(held!==full&&await shot()===full&&await p.innerText('#count')==='11 of 11 on','Without works with the keyboard')
 await again();check(await p.innerText('#count')==='11 of 11 on','the steps survive a reload');await p.click('#all-off');await frame();check(await p.innerText('#count')==='0 of 11 on'&&await p.isDisabled('#all-off'),'All off')
 // The swatches show the colors of the picture.
 for(const on of [true,false]){await p.click(on?'#all-on':'#all-off');await frame();const c=await p.evaluate(()=>{const d=document.querySelector('#sprite').getContext('2d').getImageData(0,0,64,64).data,s=new Set;for(let i=0;i<d.length;i+=4)if(d[i+3])s.add(d.slice(i,i+3).join());return [s.size,document.querySelectorAll('#colors i:not(.away)').length,parseInt(document.querySelector('#color-count').textContent)]});check(c[0]===c[1]&&c[1]===c[2],'the swatches count right: '+c)}
 }
 if(runs('borders')){
 // Lines between parts, for each place where two parts meet: a switch and three strengths.
 const keys=await p.evaluate(()=>[...document.querySelectorAll('[data-border]')].map(e=>e.dataset.border));check(keys.length===11,'eleven borders: '+keys)
 await fixed();const r=await p.evaluate(keys=>{
  const T=studio,out={seen:{},wrong:[],alone:[],extra:[],equal:[],weaker:[],steps:0,levels:{}},hex=c=>'#'+[...c].map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase(),luma=(d,i)=>.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2]
  T.eyes.design='';T.skin.on=true
  for(const [fig,style,o,anim] of [['male','plaits',{top:'tshirt',bottom:'pants',shoes:''},['cheer',3]],['female','pony',{top:'tshirt',bottom:'shorts',shoes:'shoes'},null],['male','',{top:'',bottom:'',shoes:''},['wait',4]],['female','crown',{top:'',bottom:'pants',shoes:'shoes'},['belt',2]]])for(const angle of [0,45,90,180,315]){
   T.figure(fig);T.hair.style=style;Object.assign(T.clothes,o);anim?T.start(anim[0],anim[1],true):T.start(null);T.state.pose=anim?0:3
   const draw=v=>{Object.assign(T.values,T.START,{angle,shades:6,full:true,partLines:true},v);T.render();return {data:T.made.data.slice(),lines:new Map([...T.made.lines].map(([i,l])=>[i,l.at])),used:T.made.used}},name=[fig,style||'bald',angle].join(' ')
   const all=draw({}),none=draw(Object.fromEntries(keys.map(k=>[k,false]))),bare=draw({partLines:false});if(none.lines.size||none.data.join()!==bare.data.join())out.wrong.push(name+' all off leaves lines')
   const ramps=new Set(T.ramps().flat().map(h=>h.toUpperCase()))
   for(const k of new Set(all.lines.values())){
    if(!keys.includes(k)){out.wrong.push(name+' no such border '+k);continue}
    out.seen[k]=(out.seen[k]||0)+1;const without=draw({[k]:false});if([...without.lines.values()].includes(k))out.wrong.push(name+' '+k+' stays');
    // The others stay as they are, but for a pixel or two at the ends, where two lines met.
    const mine=[...all.lines].filter(([,at])=>at===k).map(([i])=>i),lost=[...all.lines.keys()].filter(i=>all.lines.get(i)!==k&&!without.lines.has(i)).length;if(lost>4)out.alone.push([name,k,lost].join(' '))
    const set=[1,2,3].map(level=>draw({[k+'Level']:level}));set.forEach((s,n)=>{for(const i of mine)if(!ramps.has(hex(s.data.slice(i*4,i*4+3)))){out.extra.push([name,k,n+1].join(' '));break}
     for(const i of all.lines.keys())if(all.lines.get(i)!==k&&[0,1,2].some(c=>s.data[i*4+c]!==all.data[i*4+c])){out.wrong.push([name,k,n+1,'changes another line'].join(' '));break}})
    const mean=set.map(s=>mine.reduce((a,i)=>a+luma(s.data,i),0)/mine.length);out.steps++;if(!(mean[0]>=mean[1]&&mean[1]>=mean[2]&&mean[0]>mean[2]+2))out.weaker.push([name,k,mean.map(Math.round)].join(' '));else if(mean[0]<mean[1]+2||mean[1]<mean[2]+2)out.equal.push([name,k,mean.map(Math.round)].join(' '))
   }
   // Few shades leave fewer strengths, and nothing breaks. With Small palette only its colors are used.
   for(const shades of [2,3,5,9])for(const level of [1,3]){const s=draw({shades,small:true,...Object.fromEntries(keys.map(k=>[k+'Level',level]))}),pal=new Set(T.made.palette.map(h=>h.toUpperCase()));for(const c of s.used)if(!pal.has(hex(c.split(',').map(Number)))){out.extra.push([name,shades,level,c].join(' '));break}}
  }
  return out},keys)
 console.log('borders seen '+JSON.stringify(r.seen)+', '+r.steps+' with three strengths');check(keys.every(k=>r.seen[k]),'every border occurs: '+keys.filter(k=>!r.seen[k]));check(!r.wrong.length,'a switch takes away its own line only: '+r.wrong.slice(0,8));check(!r.alone.length,'the other lines stay: '+r.alone.slice(0,8));check(!r.extra.length,'a strength is a shade of the part: '+r.extra.slice(0,8));check(!r.weaker.length,'3 is darker than 1, and 2 never outside them: '+r.weaker.slice(0,8));check(r.equal.length<=r.steps*.12,'mostly three clear strengths. Two are alike only where the part is as dark as its line: '+r.equal.slice(0,12))
 // On the page: folded at first, only the borders of this character, kept by a reload, a preset, All on and Reset.
 await stored({...FIXED,skin:{on:true,tone:22,top:true},values:{partLines:true},look:{hair:{style:'plaits'},clothes:{top:'tshirt',bottom:'pants',shoes:''}}});check(await p.evaluate(()=>document.querySelector('#borders').hidden),'folded at first')
 const shown=()=>p.evaluate(()=>[...document.querySelectorAll('[data-border]')].filter(e=>!e.hidden).map(e=>e.dataset.border)),row=k=>`[data-border=${k}] `;check(!(await shown()).includes('shoes')&&(await shown()).length===10,'no row for shoes while barefoot: '+await shown())
 await p.click('[data-step=partLines] .open');check(await p.evaluate(()=>!document.querySelector('#borders').hidden),'opens');const first=await shot();await p.click(row('shirtNeck')+'input');await frame();check(await shot()!==first&&(await p.inputValue('#changes')).includes('shirtNeck off')&&await p.isDisabled(row('shirtNeck')+'button'),'switched off')
 await p.click(row('hairFace')+'button[value="1"]');await frame();check((await p.inputValue('#changes')).includes('hairFaceLevel 1')&&await p.getAttribute(row('hairFace')+'button[value="1"]','aria-pressed')==='true','a strength is picked');check(await p.innerText('[data-step=partLines] output')==='1 off, 1 set','the head of the list counts them')
 const mine=await shot();await again();check(await shot()===mine,'both survive a reload');await p.fill('#presets input','Lines');await p.click('#presets button');await p.click('#reset');await frame();check(await p.evaluate(()=>JSON.stringify(studio.values)===JSON.stringify(studio.START)),'Reset picture');await p.selectOption('#presets select',{label:'Lines'});await frame();check(await shot()===mine,'a preset brings them back')
 await p.click('#all-off');await p.click('#all-on');await frame();check(!await p.isChecked(row('shirtNeck')+'input')&&await p.evaluate(()=>studio.values.hairFaceLevel===1),'All on keeps them');await p.click(row('shirtNeck')+'input');await p.click(row('hairFace')+'button[value="0"]');await p.click('#all-off');await p.click('[data-step=partLines] input');await frame();check(await shot()===first,'and back')
 await p.fill('[data-key=shades] input','5');await p.press('[data-key=shades] input','Enter');await frame();check(await p.locator(row('hairFace')+'button:not([hidden])').count()===3,'five shades leave two strengths');await p.click('#subject [value=cube]');await frame();check(!(await shown()).length&&!await p.isVisible('[data-step=partLines] .open'),'none for a cube');await p.evaluate(()=>localStorage.clear())
 }
 if(runs('outline')){
 // The outline inside or around, and that it leaves the lines between parts alone.
 await fixed();const r=await p.evaluate(()=>{
  const T=studio,out={n:0,lines:0,shared:0,moved:[],figure:[],holes:[],loose:[],cut:[],palette:[],same:[]},near=i=>[i%64?i-1:-1,i%64<63?i+1:-1,i-64,i+64].filter(j=>j>=0&&j<4096);T.eyes.design='';T.skin.on=true
  for(const [fig,style,o,anim] of [['male','plaits',{top:'tshirt',bottom:'pants',shoes:''},['cheer',3]],['female','pony',{top:'tshirt',bottom:'shorts',shoes:'shoes'},null],['male','spiky',{top:'',bottom:'',shoes:''},['wait',4]],['female','crown',{top:'',bottom:'pants',shoes:'shoes'},['belt',2]],['female','down',{top:'tshirt',bottom:'pants',shoes:'shoes'},['stretch',5]]])for(const angle of [0,45,90,180,315])for(const more of [{},{small:true},{...T.allSteps(true)},{small:true,hairFaceLevel:1,armsLevel:2,legsLevel:3,shirtNeck:false}]){
   T.figure(fig);T.hair.style=style;Object.assign(T.clothes,o);anim?T.start(anim[0],anim[1],true):T.start(null);T.state.pose=anim?0:3;out.n++
   const draw=v=>{Object.assign(T.values,T.START,{angle,shades:6,full:true,partLines:true},more,v);T.render();return {d:T.made.data.slice(),lines:new Map(T.made.lines),used:T.made.used,palette:T.made.palette}},px=(s,i)=>s.d.slice(i*4,i*4+4).join(),name=[fig,style,angle,JSON.stringify(more).slice(0,30)].join(' ')
   const none=draw({outline:false}),inside=draw({outline:true}),around=draw({outline:true,around:true}),own=[...none.lines.keys()];out.lines+=own.length
   for(const s of [inside,around]){const now=[...s.lines].filter(([,l])=>l.at).map(([i])=>i);if(now.sort().join()!==own.slice().sort().join()||own.some(i=>px(s,i)!==px(none,i)))out.moved.push(name)}
   for(const i of own)if(near(i).some(j=>!none.d[j*4+3]))out.shared++
   // Inside, the figure keeps its shape and its whole edge is a line. Around, nothing of the figure changes, and every empty pixel beside it is a line.
   let grown=0,bare=0,holes=0,loose=0,cut=0;for(let i=0;i<4096;i++){const full=none.d[i*4+3]>0;if(!full!==!inside.d[i*4+3])grown++;if(full&&near(i).some(j=>!none.d[j*4+3])&&!inside.lines.has(i))bare++
    if(full&&px(around,i)!==px(none,i))grown++;if(!full&&near(i).some(j=>none.d[j*4+3])&&!around.d[i*4+3])holes++;if(!full&&around.d[i*4+3]&&!near(i).some(j=>none.d[j*4+3]))loose++;if(full&&(i%64===0||i%64===63||i<64||i>=4032))cut++}
   if(grown)out.figure.push(name+' '+grown);if(bare||holes)out.holes.push([name,bare,holes].join(' '));if(loose)out.loose.push(name+' '+loose);if(cut)out.cut.push(name+' '+cut);if(inside.d.join()===around.d.join())out.same.push(name)
   for(const s of [inside,around])if(s.palette){const pal=new Set(s.palette.map(h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)).join()));if([...s.used].some(c=>!pal.has(c)))out.palette.push(name)}
  }
  return out})
 console.log(`outline: ${r.n} pictures, ${r.lines} pixels of lines between parts, ${r.shared} of them on the edge of the figure. the figure touches the frame in ${r.cut.length}`)
 check(r.shared>50,'the test has pixels that both want: '+r.shared);check(!r.moved.length,'the outline never changes a line between parts: '+r.moved.slice(0,6));check(!r.figure.length,'inside keeps the shape, around keeps the figure: '+r.figure.slice(0,6));check(!r.holes.length,'no holes in the outline: '+r.holes.slice(0,6));check(!r.loose.length,'around touches the figure: '+r.loose.slice(0,6));check(!r.palette.length,'only colors of the palette: '+r.palette.slice(0,6));check(!r.same.length,'the two differ');if(r.cut.length)console.log('at the frame: '+r.cut.slice(0,6))
 await fixed(true);check(!await p.isVisible('#outline-side'),'position is folded while off');await p.click('[data-step=outline] input');await frame();const inside=await shot(),q=n=>`#outline-side button[value="${n}"]`;check(await p.getAttribute(q(0),'aria-pressed')==='true','inside to start with')
 await p.click(q(1));await frame();const around=await shot();check(around!==inside&&(await p.inputValue('#changes')).includes('around')&&await p.getAttribute(q(1),'aria-pressed')==='true','Around');await again();check(await shot()===around,'survives a reload');await p.click(q(0));await frame();check(await shot()===inside,'and back inside');await p.click(q(1));await p.click('#reset');await frame();check(await p.evaluate(()=>!studio.values.around),'Reset picture puts it inside')
 }
 if(runs('sprite')){
 // What the sprite promises, over many characters, poses and directions.
 await fixed()
 const r=await p.evaluate(()=>{
  const T=studio,out={n:0,plain:[],inside:[],alpha:[],lone:[],palette:[],stray:[],sizes:[],used:[],shares:[],repeat:[]},px=()=>document.querySelector('#sprite').getContext('2d').getImageData(0,0,64,64).data,hexes=()=>new Set(T.ramps().flat().map(h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)).join()))
  const H=['','crop','pony','plaits','down','bun','crown','spiky','mop','tails','short','slick'],C=['#6b4130','#2b2b33','#e0b04c','#a8323a','#4a76b8','#c8ccd2'],S=['#c8553d','#2f8f5b','#e8d9b0','#5b4a8a'];T.eyes.design='';T.skin.on=true
  for(let k=0;k<48;k++){
   T.figure(k%2?'female':'male');T.hair.style=H[k%12];T.hair.color=C[k%6];T.skin.tone=[10,22,45,70][k%4];Object.assign(T.clothes,{top:k%5?'tshirt':'',bottom:k%3?'pants':'shorts',shoes:k%7?'shoes':''});T.clothes.colors.top=S[k%4]
   const id=['easy','belt','wait','stretch','ready',null][k%6];T.start(id,k%4,true);T.state.pose=id?0:k%9;Object.assign(T.values,T.START,{angle:k*45%360,pitch:k%2?25:15});const name=[k,T.hair.style||'bald',id,T.values.angle].join(' ');out.n++
   // Every step off: only colors of the ramps, no line, and a pixel is filled where the middle of it is.
   T.render();{const d=px(),known=hexes();if(T.made.lines.size||T.made.palette)out.plain.push(name+' has lines');for(let i=0;i<4096;i++)if(d[i*4+3]&&!known.has([d[i*4],d[i*4+1],d[i*4+2]].join())){out.plain.push(name+' other colors');break}
    const m=document.querySelector('#model').getContext('2d').getImageData(0,0,768,768).data;let off=0;for(let i=0;i<4096;i++){const x=i%64*12+6,y=(i>>6)*12+6;if([[0,0],[-3,0],[3,0],[0,-3],[0,3]].every(([a,b])=>m[((y+b)*768+x+a)*4+3]>0===!d[i*4+3]))off++}if(off)out.plain.push(name+' '+off+' pixels off the middle')}
   // Every step on.
   Object.assign(T.values,T.allSteps(true));T.render();const a=px().slice(),{palette,used,lines,mask}=T.made;T.render();if(px().join()!==a.join())out.repeat.push(name)
   out.sizes.push(palette.length);out.used.push(used.size);if(palette.length>32)out.palette.push(name+' '+palette.length);const pal=new Set(palette.map(h=>typeof h==='string'?[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)).join():h.join()));for(const c of used)if(!pal.has(c)){out.stray.push(name+' '+c);break}
   // The outline lies inside: with it or without it, the same pixels are filled, and all of the edge is a line.
   T.values.outline=T.values.partLines=false;T.render();const b=px();let grown=0,bare=0;for(let i=0;i<4096;i++){if(!a[i*4+3]!==!b[i*4+3])grown++;if(a[i*4+3]&&[i-1,i+1,i-64,i+64].some(j=>!a[j*4+3])&&!lines.has(i))bare++}if(grown)out.alpha.push(name+' '+grown);if(bare)out.inside.push(name+' '+bare)
   // No pixel stands alone in the picture below the lines, where the locks of hair are lines too.
   Object.assign(T.values,{hairLines:false,small:false});T.render();const c=px();let lone=0;for(let i=0;i<4096;i++)if(c[i*4+3]&&![-65,-64,-63,-1,1,63,64,65].some(o=>c[(i+o)*4+3]&&[0,1,2].every(q=>c[(i+o)*4+q]===c[i*4+q])))lone++;out.lone.push(lone)
  }
  // The shadow and highlight areas follow their numbers.
  T.figure('male');T.hair.style='';Object.assign(T.clothes,{top:'',bottom:'',shoes:''});T.start(null);T.state.pose=0;for(const shadow of [15,30,50,65]){Object.assign(T.values,T.START,{shadow,angle:45});T.render();out.shares.push([shadow,Math.round((T.made.shares[0]+T.made.shares[1])*100)])}
  return out})
 const mean=a=>(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1);console.log(`${r.n} characters. palette ${Math.min(...r.sizes)} to ${Math.max(...r.sizes)}, mean ${mean(r.sizes)}. in one picture ${Math.min(...r.used)} to ${Math.max(...r.used)}. lone pixels ${mean(r.lone)}. shadow asked and got ${r.shares.join(' ')}`)
 check(!r.plain.length,'with every step off it is the plain picture: '+r.plain.slice(0,6));check(!r.repeat.length,'drawn twice, the same: '+r.repeat);check(!r.palette.length,'never more than 32 colors: '+r.palette);check(r.sizes.filter(n=>n>=14&&n<=26).length>r.n*.8,'most have about 16 to 24 colors: '+r.sizes);check(!r.stray.length,'only colors of the palette: '+r.stray.slice(0,5));check(!r.alpha.length,'the outline stays inside: '+r.alpha.slice(0,5));check(!r.inside.length,'and has no holes: '+r.inside.slice(0,8));check(+mean(r.lone)<.5,'hardly any lone pixels: '+r.lone);check(r.shares.every(([a,b])=>Math.abs(a-b)<9),'the shadow area follows its number: '+r.shares.join(' '))
 // Similarity: more of it never leaves more colors, 0 keeps the most, and the limit holds. A belt below a shirt takes no place in the palette.
 await fixed();const alike=await p.evaluate(()=>{const T=studio,out={up:[],over:[],flat:[],stray:[],belt:[],rows:[]};T.eyes.design='';T.skin.on=true
  for(const [style,o,hair,shades,most] of [['plaits',{top:'tshirt',bottom:'pants',shoes:''},'#e0b04c',6,32],['pony',{top:'tshirt',bottom:'shorts',shoes:'shoes'},'#6b4130',5,32],['mop',{top:'',bottom:'pants',shoes:'shoes'},'#a8323a',5,24]]){
   T.hair.style=style;T.hair.color=hair;Object.assign(T.clothes,o);const counts=[],name=style+' '+shades
   for(let alike=0;alike<=100;alike+=10){Object.assign(T.values,T.START,T.allSteps(true),{angle:45,shades,most,alike});T.render();const pal=T.made.palette;counts.push(pal.length);if(pal.length>most)out.over.push(name);const has=new Set(pal.map(h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)).join()));if([...T.made.used].some(c=>!has.has(c)))out.stray.push(name+' '+alike)}
   if(counts.some((n,k)=>k&&n>counts[k-1]))out.up.push(name);if(most===32&&counts[0]<counts[5]+4||counts[5]<counts[10]+3)out.flat.push(name);out.rows.push(name+': '+counts.join(' '))
   const A=T.about(),belt=A.worn.some(r=>A.name(r)==='Belt');if(belt===!!o.top)out.belt.push(name)}
  T.hair.style='';Object.assign(T.clothes,{top:'',bottom:'',shoes:''});return out})
 console.log('colors at Similarity 0 to 100. '+alike.rows.join(' | '));check(!alike.up.length,'more Similarity never adds colors: '+alike.up);check(!alike.over.length,'Never more than still holds: '+alike.over);check(!alike.flat.length,'Similarity has a clear effect: '+alike.rows);check(!alike.stray.length,'only colors of the palette at every Similarity: '+alike.stray);check(!alike.belt.length,'the belt counts only where it shows: '+alike.belt)
 // Hair lines: more Locks only adds lines, apart from a pixel or two that Clean pixels tidies afterwards, and Clear top keeps them off the top of the head.
 await fixed();const locks=await p.evaluate(()=>{const T=studio,out={lost:[],most:0,few:0,many:0,top:0,low:0,free:0};T.eyes.design=''
  for(const seams of [true,false])for(const all of [false,true])for(const h of ['plaits','mop','down','pony','short','spiky'])for(const a of [0,45,180,270]){
   T.hair.style=h;Object.assign(T.values,T.START,T.allSteps(all),{full:true,outline:false,partLines:false,angle:a,pitch:25,seams,hairLines:seams,locks:0});T.render();const bare=T.made.codes.slice()
   const lines=(locks,clearTop)=>{Object.assign(T.values,{hairLines:true,locks,clearTop});T.render();return new Set([...T.made.codes.keys()].filter(i=>T.made.codes[i]!==bare[i]))}
   let last=null;for(const n of [0,30,60,100]){const now=lines(n,0);const gone=last?[...last].filter(i=>!now.has(i)).length:0;if(gone>(all?2:0))out.lost.push([seams?'3D':'pixels',h,a,all,n,gone].join(' '));out.most=Math.max(out.most,gone);last=now;if(!n)out.few+=now.size;if(n===100)out.many+=now.size}
   // The top: the first six rows of the hair.
   const first=bare.findIndex(c=>c>=0)>>6,high=set=>[...set].filter(i=>(i>>6)<first+6).length,cleared=lines(100,40);out.top+=high(last);out.free+=high(cleared);out.low+=cleared.size-high(cleared)}
  T.hair.style='';return out})
 console.log('hair lines '+JSON.stringify(locks));check(!locks.lost.length,'more Locks never takes a line away: '+locks.lost);check(locks.many>locks.few*2,'Locks changes how many lines there are');check(locks.top>100&&locks.free<locks.top*.15,'Clear top frees the top of the head');check(locks.low>100,'and leaves the lines below')
 // The lines from the 3D hair: every hairstyle of both bodies has them (few under the crown braid, which covers the locks), and they hardly change while the character only goes up and down. The previous way is still there.
 await fixed();const held=await p.evaluate(()=>{const T=studio,A=T.about(),out={none:[],few:[],restless:[],now:0,before:0};T.eyes.design=''
  const lock=r=>A.isHair(r)&&!A.isShape(r),differ=(a,b)=>{let best=1e9;for(let d=-3;d<=3;d++){let n=0;for(let i=256;i<3840;i++)if(a[i]!==b[i+d*64])n++;best=Math.min(best,n)}return best}
  for(const figure of ['male','female']){T.figure(figure);for(const h of [...document.querySelectorAll('#hair-tiles button')].map(b=>b.value)){
   T.hair.style=h;for(const seams of [true,false]){let change=0,size=0;for(const angle of [45,180]){
    const frames=[0,1,2].map(k=>{T.start('cheer',k,true);const at=on=>{Object.assign(T.values,T.START,{angle,seams,hairLines:true,locks:on?60:0,clearTop:25});T.render();return T.made};const made=at(true),codes=made.codes.slice(),rows=made.rows.slice();if(seams&&!made.seams)out.none.push(figure+' '+h);const bare=at(false).codes;return Array.from(codes,(c,i)=>+(lock(rows[i])&&c<bare[i]))})
    for(let k=0;k<2;k++)change+=differ(frames[k],frames[k+1]);if(seams)size+=frames.flat().reduce((x,y)=>x+y,0)/3}
    out[seams?'now':'before']+=change;if(seams){if(size<(h==='crown'?1:8))out.few.push(figure+' '+h+' '+size);if(change>size*.6)out.restless.push([figure,h,change,Math.round(size)].join(' '))}}}}
  T.figure('male');T.start(null);T.hair.style='';return out})
 console.log('lines from the 3D hair '+JSON.stringify(held));check(!held.none.length,'every hairstyle has seams: '+held.none);check(!held.few.length,'and shows them: '+held.few);check(!held.restless.length,'which stay as they are when the head goes up and down: '+held.restless);check(held.now<held.before*.3,'far steadier than the previous way')
 // The choice in the panel.
 const way=n=>`#hair-method [value="${n}"]`;await p.evaluate(()=>{Object.assign(studio.values,studio.START,{hairLines:true,angle:180});studio.hair.style='mop';studio.show('picture');studio.render();studio.sync()});const from3D=await shot()
 check(await p.getAttribute(way(0),'aria-pressed')==='true','3D hair is the start');await p.click(way(1));await frame();const previous=await shot();check(previous!==from3D&&(await p.inputValue('#changes')).includes('previous hair lines')&&await p.getAttribute(way(1),'aria-pressed')==='true','Previous draws the lines the old way');await p.click(way(0));await frame();check(await shot()===from3D,'and back again');check(!await p.isVisible('#hair-method-note'),'no note while it works')
 await p.evaluate(()=>{const m=studio.man.sockets.Head.children.find(c=>c.visible&&c.geometry?.userData.locks),d=m.geometry.userData;window.keptSeams=d.seams;d.seams=[];studio.render();studio.sync()});check(await p.isVisible('#hair-method-note')&&await p.evaluate(()=>!studio.made.seams),'without seams it uses the previous way and says so');await p.evaluate(()=>{studio.man.sockets.Head.children.find(c=>c.visible&&c.geometry?.userData.locks).geometry.userData.seams=window.keptSeams;studio.hair.style='';studio.render();studio.sync()})
 // The shades are those of the color ramp skill: 150 percent between them, with the full turn at Purple 100.
 const {execFileSync}=require('child_process'),tool=path.join(require('os').homedir(),'.claude/skills/color-ramp/scripts/color-ramp.cjs')
 if(fs.existsSync(tool))for(const hex of ['#C8553D','#4A76B8','#E0B04C','#6B4130']){const want=(execFileSync('node',[tool,'ramp','--base',hex,'--method','munsell','--count','5']).toString().match(/#[0-9a-f]{6}/gi)||[]).map(h=>h.toLowerCase()),have=await p.evaluate(h=>{Object.assign(studio.values,studio.START,{purple:100});return studio.tones(h).map(c=>c.toLowerCase())},hex);check(have.every(h=>want.includes(h)),`the ramp of ${hex}: ${have} is not ${want}`)}
 // A cast shadow is never lit skin: a point that is lit without shadows and dark with black ones never shows the midtone.
 await fixed();const holes=await p.evaluate(()=>{const s=studio,out=[],c=document.querySelector('#model').getContext('2d'),row=Object.keys(s.man.parts).indexOf('R thigh'),take=v=>{Object.assign(s.values,s.START,{pitch:15,elevation:90},v);s.render();return c.getImageData(250,420,200,260).data}
  for(let n=2;n<=9;n++)for(const [id,frame] of [['wait',0],['wait',12],['calm',0]]){
   s.start(id,frame,true);const v={shades:n,cast:true},black=take({...v,shades:5,shadowLevel:0,shadow:80}),hex=s.ramps()[row][2],five=s.tones(hex).map(h=>parseInt(h.slice(1),16)),none=take({shades:5}),now=take(v),skin=s.tones(hex).map(h=>parseInt(h.slice(1),16)),mid=skin.indexOf(parseInt(hex.slice(1),16)),at=(d,i,list=five)=>d[i+3]?list.indexOf(d[i]<<16|d[i+1]<<8|d[i+2]):-1;let all=0,lit=0
   for(let i=0;i<now.length;i+=4)if(at(none,i)>=2&&at(black,i)===0){all++;if(at(now,i,skin)>=mid)lit++}
   out.push({n,id,frame,mid,all,lit})}
  s.start(null);return out})
 const most=Math.max(...holes.map(h=>h.lit)),least=Math.min(...holes.map(h=>h.all));console.log(`shadow of the hand on the leg, ${holes.length} pictures: at least ${least} points, at most ${most} of them lit`);check(least>60&&holes.every(h=>h.mid>0),'the shadow is there: '+JSON.stringify(holes.filter(h=>h.all<=60||h.mid<1)));check(!most,'no holes in the shadow of the hand: '+JSON.stringify(holes.filter(h=>h.lit)))
 }
 if(runs('marks')){
 // Marks on the sprite, made with the real pointer.
 await p.setViewportSize({width:1187,height:925});await fixed()
 const get=()=>p.evaluate(()=>studio.marks()),tool=async t=>{await p.click(`.tools [value="${t}"]`);await frame()}
 const picture=()=>p.evaluate(()=>document.querySelector('#sprite').toDataURL()),drawn=()=>p.evaluate(()=>document.querySelectorAll('#overlay g').length)
 const spot=async(x,y)=>{const r=await p.locator('#sprite').boundingBox();return [r.x+(x+.5)*r.width/64,r.y+(y+.5)*r.height/64]},click=async(x,y)=>{await p.mouse.click(...await spot(x,y));await frame()},drag=async(a,b)=>{await p.mouse.move(...await spot(...a));await p.mouse.down();await p.mouse.move(...await spot(...b),{steps:2});await p.mouse.up();await frame()}
 const start=await picture(),small=(await p.locator('#sprite').boundingBox()).width;await tool('pixel');const big=await p.locator('#sprite').boundingBox();check(big.width===small&&await p.isVisible('#model')&&await p.isVisible('#sprite'),'both pictures stay while marking: '+small+' to '+big.width)
 await click(30,14);await click(31,14);await click(33,20);await click(31,14);await p.keyboard.type('jagged edge');let m=(await get()).marks
 check(m.length===1&&JSON.stringify(m[0].pixels)==='[[30,14],[33,20]]','pixels are added and removed: '+JSON.stringify(m[0]?.pixels));check(m[0].note==='jagged edge','typing goes to the note');check(/^#[0-9a-f]{6}$/.test(m[0].cells[0][2]),'the color is read: '+m[0].cells[0])
 await p.keyboard.press('Enter');await drag([20,40],[29,40]);m=(await get()).marks;check(m.length===2&&m[1].pixels.length===10,'Enter starts a new mark, and a fast drag leaves no holes: '+m[1]?.pixels.length)
 await tool('rectangle');await drag([40,30],[36,25]);await p.keyboard.type('flat');await tool('circle');await drag([24,10],[33,19]);m=(await get()).marks
 check(m[2].box.join()==='36,25,40,30'&&m[2].cells.length===30&&m[2].note==='flat','a rectangle works in any direction');check(m[3].box.join()==='24,10,33,19'&&m[3].cells.length>70&&m[3].cells.length<90,'a circle covers what is inside: '+m[3].cells.length)
 check(await drawn()===4,'all four are drawn');const boxes=await p.evaluate(()=>{const r=document.querySelector('#sprite').getBoundingClientRect(),q=document.querySelectorAll('#overlay g')[2].querySelector('.line').getBoundingClientRect(),k=r.width/64;return [(q.x-r.x)/k,(q.y-r.y)/k,q.width/k,q.height/k]});check(boxes.every((v,i)=>Math.abs(v-[36,25,5,6][i])<.35),'the rectangle sits on its pixels: '+boxes.map(v=>v.toFixed(2)))
 check(await picture()===start,'marks leave the sprite alone')
 // Marks belong to a view.
 const said=await p.inputValue('#changes')
 await tool('');check(await p.isVisible('#model'),'Turn brings the 3D model back');await p.evaluate(()=>{const e=document.querySelector('[data-key=angle] input');e.value=90;e.dispatchEvent(new Event('change'))});await frame();check(await drawn()===0,'another view hides them');check((await p.locator('.mark small').first().innerText()).startsWith('Other view: male mannequin, turn 45°, frame 1'),'and the list says where they are')
 await p.click('[aria-label="Show mark 3"]');await frame();check(await drawn()===4&&await picture()===start,'a number returns to its view')
 await p.click('[data-step=clean] input');await frame();check(await drawn()===4,'other settings keep them');await p.click('[data-step=clean] input');await frame()
 const text=(await get()).text;check(text.includes('3. flat\n   rectangle, columns 36–40, rows 25–30\n   male mannequin, turn 45°, frame 1, camera height 15°. Settings: '+said),'the text describes a mark: '+text)
 await again();check((await get()).text===text&&await drawn()===4,'marks survive a reload')
 await p.click('[aria-label="Delete mark 2"]');await frame();check((await get()).marks.map(o=>o.n).join()==='1,3,4','delete one');await p.click('[aria-label="Undo delete"]');await p.click('[aria-label="Delete all marks"]');await frame();check((await get()).marks.length===0&&await drawn()===0,'delete all');await p.click('[aria-label="Undo delete"]');await frame();check((await get()).text===text,'and undo')
 await tool('');const r=await p.locator('#sprite').boundingBox();await p.mouse.move(r.x+80,r.y+80);await p.mouse.down();await p.mouse.move(r.x+120,r.y+80,{steps:3});await p.mouse.up();await frame();check(await p.inputValue('[data-key=angle] input')==='65°','Turn still turns the sprite');check((await get()).marks.length===4,'without marking')
 for(const [w,h] of [[390,800],[1024,700]]){await p.setViewportSize({width:w,height:h});await tool('pixel');await frame();const q=await p.locator('#sprite').boundingBox();check(q.x>=0&&q.x+q.width<=w&&q.y>=0&&q.y+q.height<=h&&await p.evaluate(()=>{const c=document.querySelector('#controls');return c.scrollWidth<=c.clientWidth}),`marking fits ${w} by ${h}`)}
 }
 if(runs('zoom')){
 await p.setViewportSize({width:1280,height:754});await fixed(true)
 const box=id=>p.locator(id).boundingBox(),grids=()=>p.evaluate(()=>['#model-overlay','#overlay'].map(s=>document.querySelectorAll(s+' .grid').length).join()),level=()=>p.innerText('#zoom output')
 const picture=()=>p.evaluate(()=>['model','sprite'].map(id=>document.getElementById(id).toDataURL()).join()),start=await picture(),angle=()=>p.inputValue('[data-key=angle] input')
 // Both pictures always show the same part, at the same size, on whole pixels.
 const pair=async name=>{const [a,b,c,d]=await Promise.all(['#model','#sprite','.pane:first-child','.pane:nth-child(2)'].map(box));check(a.width===b.width&&a.width%64===0,name+': same whole size '+a.width);check(Math.abs(a.x-c.x-c.width/2-(b.x-d.x-d.width/2))<=2&&Math.abs(a.y-c.y-c.height/2-(b.y-d.y-d.height/2))<=2,name+': same place');return a}
 check(!await p.evaluate(()=>document.querySelector('#views').classList.contains('tall')),'side by side in a nearly square window');check(await grids()==='1,1','the grid is on both pictures from the start');for(const t of ['pixel','rectangle','circle']){await p.click(`.tools [value=${t}]`);await frame();check(await p.isVisible('#model')&&await p.isVisible('#sprite')&&await grids()==='1,1','both pictures and grids stay with '+t)}
 // The grid lines up with the pixels of both pictures.
 const lines=await p.evaluate(()=>['model','sprite'].map(id=>{const a=document.getElementById(id).getBoundingClientRect(),b=document.querySelector(id==='model'?'#model-overlay':'#overlay').getBoundingClientRect();return Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y),Math.abs(a.width-b.width))}));check(Math.max(...lines)<.01,'the grid lines up: '+lines)
 // A mark made on the 3D picture lands on the same pixels of the sprite.
 await p.click('.tools [value=rectangle]');const m=await box('#model'),u=m.width/64;await p.mouse.move(m.x+30.5*u,m.y+20.5*u);await p.mouse.down();await p.mouse.move(m.x+34.5*u,m.y+25.5*u,{steps:3});await p.mouse.up();await frame()
 const made=await p.evaluate(()=>[studio.marks().marks.map(o=>o.box.join()).join(' '),...['#model-overlay','#overlay'].map(s=>document.querySelectorAll(s+' g').length)]);check(made.join('|')==='30,20,34,25|1|1','a mark on the 3D picture is on both: '+made);check(await picture()===start,'marking changes neither picture')
 // Zoom with the buttons, from the smallest to the largest and back.
 await p.click('.tools [value=""]');const fit=await level(),sizes=[];check(await p.isDisabled('[aria-label="Fit to window"]'),'starts fitted')
 for(let k=0;k<30&&!await p.isDisabled('[aria-label="Zoom in"]');k++){await p.click('[aria-label="Zoom in"]');sizes.push((await pair('in '+k)).width)}
 check(sizes.every((v,i)=>!i||v>sizes[i-1])&&sizes.at(-1)===48*64,'zooms in to the end: '+sizes);for(let k=0;k<40&&!await p.isDisabled('[aria-label="Zoom out"]');k++)await p.click('[aria-label="Zoom out"]');check((await pair('smallest')).width===64&&await level()==='100%','zooms out to real size');check(await grids()==='0,0','no grid when pixels are tiny')
 await p.click('[aria-label="Fit to window"]');check(await level()===fit,'Fit goes back')
 // Pinch zooms at the pointer: the pixel under it stays there.
 const under=async(id,x,y)=>{const r=await box(id);return [(x-r.x)/r.width*64,(y-r.y)/r.height*64]}
 for(const id of ['#model','#sprite']){const r=await box(id),x=r.x+r.width*.55,y=r.y+r.height*.5,a=await under(id,x,y);await p.mouse.move(x,y);await p.keyboard.down('Control');for(let k=0;k<8;k++)await p.mouse.wheel(0,-12);await p.keyboard.up('Control');await frame();const b=await under(id,x,y),w=(await pair('pinch')).width;check(w>r.width*1.5&&Math.hypot(a[0]-b[0],a[1]-b[1])<.2,`the pixel under the pointer stays: ${a} ${b}`)
  // Scrolling moves, and the picture cannot be lost.
  const p0=await box(id);await p.mouse.wheel(30,40);await frame();const p1=await pair('scroll'),q=await box(id);check(Math.abs(q.x-p0.x+30)<2&&Math.abs(q.y-p0.y+40)<2,'scrolling moves: '+[q.x-p0.x,q.y-p0.y]);await p.mouse.wheel(9000,9000);await frame();const e=await box(id),w2=await box(id==='#model'?'.pane:first-child':'.pane:nth-child(2)');check(e.x+e.width>=w2.x+w2.width/2&&e.y+e.height>=w2.y+w2.height/2,'the picture stays in reach');await p.click('[aria-label="Fit to window"]')}
 // Space and dragging moves instead of turning or marking. Without space it turns.
 for(let k=0;k<4;k++)await p.click('[aria-label="Zoom in"]');const a0=await angle(),r0=await box('#sprite'),v=await box('.pane:nth-child(2)'),cx=v.x+v.width/2,cy=v.y+v.height/2
 for(const t of ['','rectangle']){await p.click(`.tools [value="${t}"]`);const b0=await box('#sprite');await p.mouse.move(cx,cy);await p.keyboard.down('Space');await p.mouse.down();await p.mouse.move(cx+20,cy+10,{steps:3});await p.mouse.up();await p.keyboard.up('Space');await frame();const b1=await box('#sprite');check(Math.abs(b1.x-b0.x-20)<2&&Math.abs(b1.y-b0.y-10)<2,'space and drag moves: '+[b1.x-b0.x,b1.y-b0.y]);check(await angle()===a0&&(await p.evaluate(()=>studio.marks().marks.length))===1,'and nothing else happens')}
 // Move: dragging either picture moves both, at any zoom, and never turns, marks or resets the view.
 await p.click('.tools [value=""]');const move=p.locator('[aria-label="Move the picture"]'),on=()=>move.getAttribute('aria-pressed'),before=await picture(),many=()=>p.evaluate(()=>studio.marks().marks.length)
 check(await p.evaluate(()=>{const b=[...document.querySelectorAll('#zoom button')].map(e=>e.ariaLabel);return b[0]==='Move the picture'&&/^(Play|Pause)$/.test(b[1])&&b[2]==='Zoom out'}),'Move, then play, then zoom out');check(await on()==='false','Move starts off')
 for(const fitFirst of [true,false]){
  if(fitFirst)await p.click('[aria-label="Fit to window"]');else for(let k=0;k<4;k++)await p.click('[aria-label="Zoom in"]')
  if(await on()==='false')await move.click()
  for(const n of [1,2]){const q=await box(`.pane:nth-child(${n})`),x=q.x+q.width/2,y=q.y+q.height/2,b0=await box('#model');await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+24,y-18,{steps:4});await p.mouse.up();await frame();const b1=await pair('moved');check(Math.abs(b1.x-b0.x-24)<2&&Math.abs(b1.y-b0.y+18)<2,`Move drags ${fitFirst?'when fitted':'when zoomed'}: `+[b1.x-b0.x,b1.y-b0.y]);await p.mouse.dblclick(x,y);await frame()}
  check(await picture()===before&&await many()===1,'the mannequin keeps its rotation and nothing is marked')
 }
 await p.click('[aria-label="Fit to window"]');check(await level()===fit&&await p.isDisabled('[aria-label="Fit to window"]'),'Fit puts it back');await p.click('.tools [value=circle]');check(await on()==='false','picking a tool turns Move off')
 await p.click('.tools [value=""]');{const q=await box('#model');await p.mouse.move(q.x+99,q.y+99);await p.mouse.down();await p.mouse.move(q.x+139,q.y+99,{steps:3});await p.mouse.up();await frame()}check(await picture()!==before,'without Move, dragging turns again');await p.mouse.dblclick((await box('#model')).x+99,(await box('#model')).y+99);await frame();check(await picture()===before,'and a double-click resets')
 for(let k=0;k<4;k++)await p.click('[aria-label="Zoom in"]')
 // Marks land on the right pixel while zoomed.
 const z=await box('#model'),zu=z.width/64,[mx,my]=(await under('#model',(await box('.pane:first-child')).width/2+(await box('.pane:first-child')).x,(await box('.pane:first-child')).y+(await box('.pane:first-child')).height/2)).map(Math.floor);await p.click('.tools [value=pixel]');await p.mouse.click(z.x+(mx+.5)*zu,z.y+(my+.5)*zu);await frame();check((await p.evaluate(()=>studio.marks().marks.at(-1).pixels.join()))===mx+','+my,'a pixel is marked while zoomed')
 await p.keyboard.type('+-0');check((await p.evaluate(()=>studio.marks().marks.at(-1).note))==='+-0'&&(await box('#model')).width===z.width,'typing a note does not zoom');await p.keyboard.press('Enter')
 await p.click('.tools [value=""]');await p.keyboard.press('0');check(await level()===fit,'0 fits');await p.keyboard.press('+');check(parseInt(await level())>parseInt(fit),'+ zooms in');await p.keyboard.press('-');await p.keyboard.press('0')
 await p.click('#grid');await frame();check(await grids()==='0,0','the grid can be hidden');await again();check(await grids()==='0,0'&&!await p.isChecked('#grid'),'and stays hidden after a reload');await p.click('#grid');await frame();check(await grids()==='1,1','and comes back')
 await p.setViewportSize({width:1000,height:1000});await frame();await frame();await pair('tall window');await p.click('[aria-label="Zoom in"]');await p.click('[aria-label="Zoom in"]');await pair('tall window, zoomed');check(await p.evaluate(()=>document.querySelector('#views').classList.contains('tall')),'one above the other in a tall window')
 }
 if(runs('body')){
 await p.setViewportSize({width:1280,height:754});await fixed(true)
  const put=(key,v)=>p.evaluate(([key,v])=>{const e=document.querySelector(`[data-body="${key}"] input`);e.value=v;e.dispatchEvent(new Event('change'))},[key,v]),text=()=>p.inputValue('#body-changes')
 const keys=await p.evaluate(()=>[...document.querySelectorAll('[data-body]')].map(e=>e.dataset.body)),start=await shot();check(keys.length===45,'45 sizes: '+keys.length);check(await text()==='No changes'&&await p.isDisabled('#body-reset'),'starts untouched')
 for(const key of half?keys.filter((_,i)=>i%2===half-1):keys){
  await put(key,key==='heads'?3.4:key==='chest.size'?1.5:1.6);await frame();check(await shot()!==start,key+' changes the pictures');check(await text()!=='No changes',key+' is listed')
  const uneven=await p.evaluate(()=>{const c=studio.adjustments;return Object.keys(c).filter(n=>n.startsWith('R ')&&['size','length','width','depth'].some(k=>c[n][k]!==c['L '+n.slice(2)][k]))});check(!uneven.length,key+' keeps both sides alike: '+uneven)
  await p.click(`[data-body="${key}"] .undo`);await frame();check(await shot()===start&&await text()==='No changes',key+' resets')
 }
 // The waist changes the lower part of the upper body, never the chest or the widest part of the hips, and clothes stay outside it.
 const girth=()=>p.evaluate(()=>{const s=studio,out={};for(const [name,part,y] of [['chest','Torso',9.4],['waist','Torso',2.4],['hips','Pelvis',.6]]){const a=s.man.parts[part].children[0].geometry.attributes.position;let x=0,z=0;for(let i=0;i<a.count;i++)if(Math.abs(a.getY(i)-y)<.06){x=Math.max(x,Math.abs(a.getX(i)));z=Math.max(z,Math.abs(a.getZ(i)))}out[name]=[x,z]}return out})
 const g0=await girth();for(const [key,v,x,z] of [['waist.width',.7,.7,1],['waist.depth',1.4,1,1.4],['waist.size',.8,.8,.8]]){
  await put(key,v);await frame();const g=await girth();check(['chest','hips'].every(k=>g[k].every((n,i)=>Math.abs(n-g0[k][i])<.02*g0[k][i])),key+' leaves the chest and hips alone: '+JSON.stringify(g));check(Math.abs(g.waist[0]/g0.waist[0]-x)<.01&&Math.abs(g.waist[1]/g0.waist[1]-z)<.01,key+' changes the waist: '+JSON.stringify(g));await p.click(`[data-body="${key}"] .undo`);await frame()
 }
 await p.click('[aria-label="Increase Hand size"]');await put('thigh.width',1.5);await put('heads',3);await frame();const kept=await shot(),said=await text();check(/hand\.size 1/.test(said)&&/thigh\.width 1\.5/.test(said),'changes are named: '+said)
 await put('foot.size',99);check(await p.inputValue('[data-body="foot.size"] input')==='3.00','stops at the limit');await p.click('[data-body="foot.size"] .undo');await frame()
 await p.click('#reset',{force:true}).catch(()=>{});await frame();check(await text()===said,'Reset all leaves the body alone');await again();check(await shot()===kept&&await text()===said,'sizes survive a reload')
 await p.click('#body-reset');await frame();check(await shot()===start,'Reset body')
 await p.click('#subject [value=cube]');await frame();check(!await p.isVisible('#body-controls')&&await p.isVisible('#body-note'),'a cube has no body parts');await p.click('#subject [value=""]');await frame()
 const wide=(await p.locator('#views').boundingBox()).width;await p.click('#body-toggle');await frame();check((await p.locator('#views').boundingBox()).width>wide+150&&!await p.isVisible('#body-controls'),'the panel folds away');await p.click('#body-toggle');await frame();check(await p.isVisible('#body-controls'),'and comes back')
 for(const [w,h] of [[390,800],[1024,700],[1280,754]]){await p.setViewportSize({width:w,height:h});await frame();await frame();const q=await Promise.all(['#model','#sprite','#body','#panel'].map(s=>p.locator(s).boundingBox()));check(q.every(o=>o.x>=0&&o.x+o.width<=w+1&&o.y>=0&&o.y+o.height<=h+1),`everything fits at ${w}: `+JSON.stringify(q));check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scrolling at '+w)}
 }
 if(runs('figure')){
 await p.setViewportSize({width:1280,height:754});await fixed()
 const pressed=()=>p.evaluate(()=>[...document.querySelectorAll('#figure button')].filter(b=>b.ariaPressed==='true').map(b=>b.value).join()),size=()=>p.inputValue('[data-body="hand.size"] input')
 // The switch is on top of the left panel and remembers the body, each with its own sizes.
 check(await p.evaluate(()=>{const top=document.querySelector('#figure').getBoundingClientRect().top;return [...document.querySelectorAll('#body button,#body input')].every(e=>e.closest('#figure')||e.id==='body-toggle'||!e.getClientRects().length||e.getBoundingClientRect().top>top)}),'the switch comes before everything else in the left panel')
 check(await pressed()==='male','starts with the male body');const male=await shot();await p.click('#figure [value=female]');await frame();const female=await shot();check(await pressed()==='female'&&female!==male,'the switch changes both pictures')
 await p.evaluate(()=>{const e=document.querySelector('[data-body="hand.size"] input');e.value=1.5;e.dispatchEvent(new Event('change'))});await frame();const big=await shot();check(big!==female,'the female hands grow');await p.click('#figure [value=male]');await frame();check(await shot()===male&&await size()==='1.00','the male body keeps its own sizes')
 await p.click('#figure [value=female]');await frame();check(await shot()===big&&await size()==='1.50','so does the female body');await again();check(await pressed()==='female'&&await shot()===big,'both survive a reload');await p.click('#body-reset');await frame();check(await shot()===female,'Reset body goes back')
 await p.click('#body-toggle');await frame();check(await p.isVisible('#figure'),'the switch stays when the panel is folded');await p.click('#body-toggle');await p.click('#subject [value=cube]');await frame();check(await p.isDisabled('#figure [value=male]'),'no switch for a cube');await p.click('#subject [value=""]');await frame()
 const walk=await shot();await p.click('#standing');await frame();check(await shot()!==walk&&await p.evaluate(()=>studio.state.pose===0),'Standing');await p.click('#standing');await frame();check(await shot()===walk,'and back to the walk')
 // Skin color: off at first, then one tone for all skin from white to black, always with a top and shorts.
 check(!await p.isChecked('#skinned')&&!await p.isVisible('#tone'),'starts with one color per part');const colored=await shot();await p.click('#skinned');await frame();check(await p.isVisible('#tone-slider')&&await shot()!==colored,'skin color on')
 const tones=await p.evaluate(()=>{const T=studio,seen=[],keep=T.skin.tone,was={...T.values};Object.assign(T.values,T.allSteps(false));for(const tone of [0,22,50,100]){T.skin.tone=tone;T.render();const d=document.querySelector('#model').getContext('2d').getImageData(0,0,768,768).data,n={};for(let i=0;i<d.length;i+=4)if(d[i+3]){const c=d[i]+','+d[i+1]+','+d[i+2];n[c]=(n[c]||0)+1}seen.push({tone,colors:Object.keys(n).length,main:Object.entries(n).sort((a,b)=>b[1]-a[1])[0][0]})}T.skin.tone=keep;Object.assign(T.values,was);T.render();return seen})
 check(tones[0].main==='255,255,255'&&tones[3].main==='0,0,0','from white to black: '+JSON.stringify(tones));check(tones.every(t=>t.colors>5&&t.colors<=15),'skin, top and shorts, five shades each: '+JSON.stringify(tones))
 await p.evaluate(()=>{const e=document.querySelector('#tone-slider');e.value=70;e.dispatchEvent(new Event('input'))});await frame();const dark=await shot();check(await p.inputValue('#tone-row input')==='70','the slider and the number agree');await again();check(await shot()===dark&&await p.isChecked('#skinned'),'skin color survives a reload');await p.click('#skinned');await frame();check(await shot()===colored,'and goes off again')
 // He can take his top off, which shows the lines of the chest and belly. His shorts stay, and she always wears hers.
 await p.click('#figure [value=male]');await p.click('#skinned');await frame();check(await p.isVisible('#topped')&&await p.isChecked('#topped'),'he starts with his top on');const topOn=await shot();await p.click('#topped');await frame();const topOff=await shot();check(topOff!==topOn,'his top comes off')
 const worn=()=>p.evaluate(()=>{const T=studio,d=document.querySelector('#model').getContext('2d').getImageData(0,0,768,768).data,has=h=>{const [r,g,b]=[1,3,5].map(k=>parseInt(h.slice(k,k+2),16));for(let i=0;i<d.length;i+=4)if(d[i+3]&&Math.abs(d[i]-r)<3&&Math.abs(d[i+1]-g)<3&&Math.abs(d[i+2]-b)<3)return true;return false};return [has('#dde2e6'),has('#7f8c9b')].join()})
 check(await worn()==='false,true','shorts stay on: '+await worn());await again();check(await shot()===topOff&&!await p.isChecked('#topped'),'and that survives a reload')
 await p.click('#figure [value=female]');await frame();check(!await p.isVisible('#topped')&&await worn()==='true,true','she keeps her top and shorts: '+await worn());await p.click('#figure [value=male]');await p.click('#topped');await frame();check(await shot()===topOn,'his top goes back on');await p.click('#skinned');await frame()
 // The chest: more is more, and only the upper body changes.
 for(const kind of ['male','female']){
  await p.click(`#figure [value=${kind}]`);await frame();
  const d=await p.evaluate(()=>{const T=studio,read=()=>Object.fromEntries(Object.entries(T.man.parts).map(([k,v])=>[k,[...v.children[0].geometry.attributes.position.array]])),e=document.querySelector('[data-body="chest.size"] input'),deep=a=>{let m=0;for(let i=0;i<a.length;i+=3)if(a[i+1]>6.5&&a[i+1]<11)m=Math.max(m,a[i+2]);return m},out={deep:[],moved:{}},set=v=>{T.state.pose=1;e.value=v;e.dispatchEvent(new Event('change'));T.render()};set(1);const one=read();for(const v of [.4,1,1.6]){set(v);const r=read();out.deep.push(deep(r.Torso));for(const k in r){let m=0;for(let i=0;i<r[k].length;i++)m=Math.max(m,Math.abs(r[k][i]-one[k][i]));out.moved[k]=Math.max(out.moved[k]||0,m)}}set(1);return out})
  await frame();check(d.deep[0]<d.deep[1]-.2&&d.deep[1]<d.deep[2]-.2,kind+' chest grows: '+d.deep);check(['Head','L hand','R hand','L thigh','L shin','R foot'].every(k=>d.moved[k]<.03),kind+' chest leaves the rest alone: '+JSON.stringify(d.moved))
 }
 await p.click('#figure [value=male]');await frame()
 // The skin is closed: every edge belongs to exactly two faces, across all parts, in every pose and with extreme sizes.
 const report=await p.evaluate(ref=>{
  const T=studio,out=[],base={...T.values}
  const skin=()=>{T.man.root.updateMatrixWorld(true);const cells=new Map,edges=new Map,box=[1e9,-1e9];let bad=0,known=0
   // Points of two parts are the same point when they are less than a thousandth of a pixel apart.
   const same=q=>{const c=q.map(v=>Math.round(v*100));for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let d=-1;d<2;d++)for(const o of cells.get(((c[0]+a+4096)*8192+c[1]+b+1024)*8192+c[2]+d+4096)||[])if(Math.hypot(o[0]-q[0],o[1]-q[1],o[2]-q[2])<1e-3)return o[3];const key=((c[0]+4096)*8192+c[1]+1024)*8192+c[2]+4096;cells.has(key)||cells.set(key,[]);cells.get(key).push([...q,known]);return known++}
   for(const part of Object.values(T.man.parts)){const m=part.children[0],e=m.matrixWorld.elements,a=m.geometry.attributes.position,at=[],ix=m.geometry.index.array
    for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),q=[0,1,2].map(k=>e[k]*x+e[k+4]*y+e[k+8]*z+e[k+12]);if(!q.every(Number.isFinite))bad++;box[0]=Math.min(box[0],q[1]);box[1]=Math.max(box[1],q[1]);at.push(same(q))}
    for(let i=0;i<ix.length;i+=3){const t=[at[ix[i]],at[ix[i+1]],at[ix[i+2]]];if(new Set(t).size<3)continue;for(let k=0;k<3;k++){const u=t[k],v=t[(k+1)%3],key=u<v?u+','+v:v+','+u;edges.set(key,(edges.get(key)||0)+(u<v?1:-1))}}}
   return {bad,open:[...edges.values()].filter(v=>v).length,edges:edges.size,tall:box[1]-box[0]}}
  const px=()=>document.querySelector('#sprite').getContext('2d').getImageData(0,0,64,64).data
  for(const kind of ['male','female']){
   T.figure(kind);const poses=[],clipped=[];Object.assign(T.values,base)
   for(let pose=0;pose<9;pose++){T.state.pose=pose;for(let d=0;d<8;d++){Object.assign(T.values,{angle:d*45});T.render();const q=px();for(let i=0;i<64;i++)if(q[i*4+3]||q[(63*64+i)*4+3]||q[i*256+3]||q[(i*64+63)*4+3]){clipped.push(pose+'/'+d*45);break}}poses.push(skin())}
   const sizes=[];T.state.pose=3;for(const v of [.6,1.6])for(const key of ['size','width','depth','length']){const c=T.adjustments,keep=Object.fromEntries(Object.keys(c).filter(n=>n!=='figure').map(n=>[n,c[n][key]]));for(const n in keep)if(/arm|thigh|Torso/.test(n))c[n][key]=v;T.render();sizes.push(skin());for(const n in keep)c[n][key]=keep[n]}
   for(const v of ['0.4','1.6','1']){const e=document.querySelector('[data-body="chest.size"] input');e.value=v;e.dispatchEvent(new Event('change'));T.render();sizes.push(skin())}
   T.skin.on=true;for(let pose=0;pose<9;pose+=2){T.state.pose=pose;T.render();sizes.push(skin())}T.skin.on=false;T.render()
   // The reference in its own view, below the head: how much of both outlines overlaps, wherever the figure stands.
   T.state.pose=0;Object.assign(T.values,{angle:34,pitch:25});T.render();const q=px(),R=ref[kind];let best=0
   for(let dx=-6;dx<7;dx++)for(let dy=-6;dy<7;dy++){let both=0,any=0;for(let y=23;y<64;y++)for(let x=0;x<64;x++){const a=R[y][x]==='#',u=x-dx,v=y-dy,b=u>=0&&u<64&&v>=0&&v<64&&q[(v*64+u)*4+3]>0;both+=a&&b;any+=a||b}best=Math.max(best,both/any)}
   Object.assign(T.values,base);out.push({kind,poses,sizes,clipped,best})}
  return out},require('./reference-bodies.json'))
 for(const {kind,poses,sizes,clipped,best} of report){
  poses.forEach((s,i)=>{check(!s.bad&&s.edges>9000,`${kind} frame ${i}: every point is somewhere`);check(!s.open,`${kind} frame ${i}: ${s.open} open edges`)});sizes.forEach((s,i)=>check(!s.bad&&!s.open,`${kind} extreme size ${i}: ${s.open} open edges`))
  check(!clipped.length,`${kind} touches the border of the sprite: `+clipped);check(best>.8,`${kind} overlaps its reference by ${best.toFixed(3)}`);console.log(kind,'overlap with the reference',best.toFixed(3),'height',poses[0].tall.toFixed(1))
 }
 }
 if(runs('presets')){
 await p.setViewportSize({width:1280,height:800});await fixed()
  const L='#body-presets .presets ',R='#presets .presets ',press=async(at,text)=>{await p.click(at+`button:text-is("${text}")`);await frame()},off=(at,text)=>p.isDisabled(at+`button:text-is("${text}")`),picked=at=>p.evaluate(q=>{const e=document.querySelector(q+'select');return e.selectedOptions[0]?.textContent},at),pick=async(at,label)=>{await p.selectOption(at+'select',{label});await frame()},names=at=>p.evaluate(q=>[...document.querySelectorAll(q+'option')].filter(o=>o.value).map(o=>o.textContent).join(),at)
 const type=async(q,v)=>{await p.evaluate(([q,v])=>{const e=document.querySelector(q+' input');e.value=v;e.dispatchEvent(new Event('change'))},[q,v]);await frame()},reload=async()=>{await again();await frame()}
 check(await p.isDisabled(L+'select')&&await p.isDisabled(R+'select')&&await off(L,'Save')&&await off(L,'Delete')&&await off(R,'Rename'),'no presets at first, and none without a name')
 // The body: save two, go from one to the other.
 const plainBody=await shot();await p.fill(L+'input','Plain');await press(L,'Save');check(await picked(L)==='Plain'&&await names(L)==='Plain','saves the body as Plain')
 await type('[data-body="Torso.width"]',1.3);await type('[data-body="heads"]',4.2);const wide=await shot();check(wide!==plainBody&&await picked(L)==='Plain (changed)'&&!await off(L,'Update'),'shows that Plain has changed');await p.fill(L+'input','Wide');await p.press(L+'input','Enter');await frame();check(await names(L)==='Plain,Wide'&&await picked(L)==='Wide','Enter saves too')
 await pick(L,'Plain');check(await shot()===plainBody&&await p.inputValue(L+'input')==='Plain','Plain comes back');await pick(L,'Wide');check(await shot()===wide,'and Wide')
 // A changed preset can be loaded again, or updated.
 await type('[data-body="hand.size"]',1.8);await pick(L,'Wide');check(await shot()===wide,'a changed preset loads again');await type('[data-body="hand.size"]',1.4);const hands=await shot();await press(L,'Update');check(await picked(L)==='Wide','updates Wide');await pick(L,'Plain');await pick(L,'Wide');check(await shot()===hands,'with the new hands')
 // The female body has a list of her own, and one of his switches back to him.
 await p.click('#figure [value=female]');await frame();check(await picked(L)==='Choose a preset','nothing chosen for the female body');await type('[data-body="Head.size"]',1.2);const her=await shot();await p.fill(L+'input','Plain');await press(L,'Save');check(await names(L)==='Plain,Wide,Plain','the same name for each body: '+await names(L));await pick(L,'Wide');check(await shot()===hands&&await p.getAttribute('#figure [value=male]','aria-pressed')==='true','his preset switches to him');await p.click('#figure [value=female]');await frame();check(await picked(L)==='Plain'&&await shot()===her,'hers is still chosen');await p.click('#figure [value=male]');await frame()
 // The settings.
 await p.fill(R+'input','Day');await press(R,'Save');const day=await shot();await type('[data-key=elevation]',20);await type('[data-key=shades]',3);await type('[data-key=angle]',200);await p.click('#skinned');await p.click('#standing');await frame();await type('#tone-row',60);const night=await shot();check(night!==day&&await picked(R)==='Day (changed)','the settings changed');await p.fill(R+'input','Night');await press(R,'Save')
 await pick(R,'Day');check(await shot()===day&&!await p.isChecked('#skinned')&&!await p.isChecked('#standing'),'Day comes back whole');await pick(R,'Night');check(await shot()===night&&await p.isChecked('#skinned')&&await p.isChecked('#standing')&&await p.inputValue('#tone-row input')==='60','Night too, with skin and pose')
 check(await picked(L)==='Wide','settings leave the body preset alone');await pick(L,'Plain');check(await picked(R)==='Night','and the other way around');await pick(L,'Wide')
 await reload();check(await shot()===night&&await names(R)==='Day,Night'&&await picked(R)==='Night'&&await picked(L)==='Wide','all of it survives a reload');await p.click('#subject [value=cube]');await frame();await pick(R,'Day');check(await p.getAttribute('#subject [value=cube]','aria-pressed')==='true','settings keep the cube');await p.click('#subject [value=""]');await frame();await pick(R,'Night')
 // Names.
 await p.fill(R+'input','Day');check(await off(R,'Rename')&&!await off(R,'Replace'),'no two with one name');await p.fill(R+'input','Midnight <b>');await press(R,'Rename');check(await names(R)==='Day,Midnight <b>'&&await shot()===night,'renamed, and any text is only text')
 // Deleting asks once more, and changes nothing in the picture.
 await press(R,'Delete');check(await names(R)==='Day,Midnight <b>','asks first');await p.click(R+'input');await frame();check(await p.isVisible(R+'button:text-is("Delete")'),'and forgets it when you go on');await press(R,'Delete');await press(R,'Really delete?');check(await names(R)==='Day'&&await shot()===night&&await picked(R)==='Choose a preset','deleted');await reload();check(await names(R)==='Day'&&await names(L)==='Plain,Wide,Plain','the others stay')
 // Damaged data must never stop the page.
 await p.evaluate(()=>localStorage.setItem('form-presets',JSON.stringify({body:[null,{id:'a',name:'Odd',scope:'male',data:{figure:'male',sizes:{heads:99,'hand.size':'x','foot.size':1.5}}}],settings:'no'})));await reload();await pick(L,'Odd');check(await p.inputValue('[data-body="foot.size"] input')==='1.50'&&await p.inputValue('[data-body="hand.size"] input')==='1.00'&&await p.inputValue('[data-body=heads] input')==='4','odd values fall back');await p.evaluate(()=>localStorage.setItem('form-presets','{'));await reload();check(await p.isDisabled(L+'select'),'broken data is an empty list')
 for(const [w,h] of [[390,800],[1024,700]]){await p.setViewportSize({width:w,height:h});await frame();check(await p.evaluate(()=>[...document.querySelectorAll('.presets')].every(e=>e.scrollWidth<=e.clientWidth)),'presets fit at '+w)}
 await p.evaluate(()=>localStorage.clear())
 }
 if(runs('idles')){
 // The skull is solid. Jaw, chin and cheeks keep their shape however the head leans; only the skin below them stretches.
 const jaw=await p.evaluate(()=>{const T=studio,was=T.state.figure,out=[];for(const kind of ['male','female']){T.figure(kind);const g=T.man.parts.Head.children[0].geometry.attributes.position,at=()=>Array.from(g.array);T.start(null);T.state.pose=0;T.render();const rest=at();let far=0,where='',n=0;for(const a of [...T.stands,...T.idles])a.frames.forEach((f,i)=>{T.start(a.id,i,true);T.render();const now=at();for(let k=0;k<now.length;k+=3){if(rest[k+1]<.3)continue;n++;const d=Math.hypot(now[k]-rest[k],now[k+1]-rest[k+1],now[k+2]-rest[k+2]);if(d>far){far=d;where=a.id+' '+(i+1)}}});out.push([kind,+far.toFixed(3),where,n])}T.start(null);T.figure(was);return out})
 console.log('most a point of the skull moves out of place:',JSON.stringify(jaw));check(jaw.every(j=>j[1]<.15&&j[3]>1e5),'the skull keeps its shape: '+JSON.stringify(jaw))
 await p.setViewportSize({width:1280,height:900});await fixed()
 const now=()=>p.evaluate(()=>({...studio.play})),hold=(id,n)=>p.evaluate(([id,n])=>{studio.start(id,n,true);studio.render();studio.sync()},[id,n]),pressed=()=>p.evaluate(()=>[...document.querySelectorAll('.tile')].filter(b=>b.ariaPressed==='true').map(b=>b.value).join())
 // Six square tiles, each with a name, a moving picture and one flat green.
 const t=await p.evaluate(()=>{const all=[...document.querySelectorAll('#tiles .tile')],stands=[...document.querySelectorAll('#stands .tile')];return {stands:stands.map(b=>b.textContent).join(),fit:stands.every(b=>b.scrollWidth<=b.clientWidth+1&&Math.abs(b.offsetWidth-b.offsetHeight)<2),names:all.map(b=>b.textContent),square:all.every(b=>{const r=b.getBoundingClientRect();return Math.abs(r.width-r.height)<1&&b.scrollWidth<=b.clientWidth+1}),colors:new Set(all.map(b=>getComputedStyle(b).backgroundColor+getComputedStyle(b).backgroundImage)).size}})
 check(t.names.join()==='Calm breath,Deep breath,Ready to go,Big stretch,Wipe and flick,Waiting','six approved idles: '+t.names);check(t.stands==='Today,Easy,One hand on hip,Hands on hips,Cheerful'&&t.fit,'five approved standing poses: '+t.stands);check(t.square&&t.colors===1,'square, one green: '+JSON.stringify(t))
 await p.click('#tabs [value=character]');const pictures=()=>p.evaluate(()=>[...document.querySelectorAll('.tile canvas')].map(c=>c.toDataURL()));const seen=[await pictures()];for(let i=0;i<8;i++){await p.waitForTimeout(250);seen.push(await pictures())}check(seen[0].every((_,i)=>new Set(seen.map(s=>s[i])).size>1),'every tile moves')
 // A click plays it on the mannequin.
 const walk=await shot();await p.click('.tile[value=ready]');await frame();check(await pressed()==='ready'&&await shot()!==walk&&!await p.isVisible('#walk')&&await p.isVisible('#playing'),'Ready to go plays');const looks=new Set;for(let i=0;i<14;i++){looks.add(await shot());await p.waitForTimeout(100)}check(looks.size>=5,'and moves: '+looks.size)
 await p.click('#pause');await frame();const still=await shot(),at=(await now()).at;await p.waitForTimeout(500);check(await shot()===still&&(await now()).at===at&&await p.innerText('#pause')==='Play','Pause holds one frame');{const label=()=>p.getAttribute('#play','aria-label'),icon=()=>p.getAttribute('#play path','d'),shows=await icon();check(await label()==='Play'&&!(await p.innerText('#play')).trim(),'the bar shows a play icon, no text');await p.click('#play');await frame();check(!(await now()).paused&&await label()==='Pause'&&await icon()!==shows&&await p.innerText('#pause')==='Pause','the bar plays');await p.click('#play');await frame();check((await now()).paused&&await label()==='Play','the bar pauses');const id=(await now()).id;await p.click(`.tile[value=${id}]`);await frame();check(!(await now()).id&&await label()==='Play','no animation, a play icon');await p.click('#play');await frame();check((await now()).id===id&&!(await now()).paused,'play starts the last one');await p.click('#subject [value=cube]');await frame();check(await p.isDisabled('#play'),'nothing to play on a cube');await p.click('#subject [value=""]');await frame();await p.evaluate(at=>{studio.play.at=at;studio.play.paused=true},at);await p.evaluate(()=>studio.sync())}await p.click('[aria-label="Increase Animation frame"]');await frame();check((await now()).at===(at+1)%7&&await shot()!==still,'one frame on');await p.fill('#playing input','7');await p.press('#playing input','Enter');await frame();await p.click('[aria-label="Increase Animation frame"]');await frame();check(await p.inputValue('#playing input')==='1 / 7','goes round');await p.click('#pause');await p.waitForTimeout(400);check((await now()).at>0,'plays on')
 await p.click('.tile[value=ready]');await frame();check(await shot()===walk&&await pressed()===''&&await p.isVisible('#walk'),'a second click goes back to the walk')
 // A standing pose counts as standing, only breathes, and leads back to where one came from.
 {const seen=new Set([walk]);for(const id of ['today','easy','hand','belt','cheer']){await p.click(`.tile[value=${id}]`);await hold(id,0);await frame();check(await pressed()===id&&await p.isChecked('#standing')&&!await p.isVisible('#walk'),id+' stands');seen.add(await shot())}check(seen.size===6,'five different poses: '+seen.size)
  await p.click('#play');const breath=new Set;for(let i=0;i<14;i++){breath.add(await shot());await p.waitForTimeout(110)}check(breath.size>1&&breath.size<=4,'it breathes: '+breath.size);await again();check(await pressed()==='cheer','a standing pose survives a reload')
  await p.click('.tile[value=cheer]');await frame();check(await shot()===walk&&await pressed()==='','a second click goes back to the walk');await p.click('.tile[value=easy]');await p.click('#standing');await frame();check(await pressed()===''&&await shot()===walk,'without Standing it walks')}
 // An extra comes after a round of the calm breath, and its own frames count from one.
 await p.click('.tile[value=stretch]');await frame();check((await now()).at>=4,'an extra starts at once');await hold('stretch',8);await p.click('#pause');await p.waitForTimeout(450);check((await now()).at<4,'then a breath');await p.click('.tile[value=stretch]');await frame();check(await pressed()==='','and off')
 // The same pixels as the approved frames.
 const same=await p.evaluate(async thumbs=>{const T=studio,keep={...T.values},look={...T.skin},e=document.querySelector('[data-body="chest.size"] input'),set=v=>{e.value=v;e.dispatchEvent(new Event('change'))},px=c=>c.getContext('2d').getImageData(0,0,64,64).data,out={};set(1.6);Object.assign(T.values,T.START,T.allSteps(true));Object.assign(T.skin,{on:true,tone:20,top:true})
  for(const a of [...T.stands,...T.idles]){const im=new Image;im.src=thumbs[a.id];await im.decode();let bad=0;for(let i=0;i<a.frames.length;i++){T.start(a.id,i,true);T.render();const c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').drawImage(im,-i*64,0);const x=px(c),y=px(document.querySelector('#sprite'));for(let k=0;k<4096;k++)if(x[k*4+3]!==y[k*4+3]||x[k*4+3]&&(x[k*4]!==y[k*4]||x[k*4+1]!==y[k*4+1]||x[k*4+2]!==y[k*4+2]))bad++}out[a.id]=bad}
  T.start(null);set(1);Object.assign(T.values,keep);Object.assign(T.skin,look);T.render();T.sync();return out},JSON.parse(fs.readFileSync(path.join(__dirname,'idle-thumbs.json'))))
 check(Object.values(same).length===11&&Object.values(same).every(n=>!n),'the same pixels as the approved frames: '+JSON.stringify(same));await frame();check(await shot()===walk,'and nothing is left behind')
 // Standing, the other body, objects, reload, presets and marks.
 await p.click('.tile[value=wait]');await p.click('#standing');await frame();check(await pressed()===''&&await p.isChecked('#standing'),'Standing stops it');await p.click('#standing');await frame();check(await shot()===walk,'then the walk again')
 await p.click('#figure [value=female]');await hold('wipe',5);const her=await shot();await hold('wipe',0);check(await shot()!==her,'on the female body too');await p.evaluate(()=>studio.start(null));await p.click('#figure [value=male]');await frame();check(await shot()===walk,'and back')
 await p.click('.tile[value=calm]');await p.click('#subject [value=cube]');await frame();check(!await p.isVisible('#idles'),'no idles for a cube');const cube=await shot();await p.waitForTimeout(700);check(await shot()===cube,'and the cube holds still');await p.click('#subject [value=""]');await frame();check(await pressed()==='calm','still chosen');await again();check(await pressed()==='calm','survives a reload')
 const R='#presets .presets ';await p.fill(R+'input','Breath');await p.click(R+'button:text-is("Save")');await p.click('.tile[value=deep]');await frame();check(await p.evaluate(q=>document.querySelector(q+'select').selectedOptions[0].textContent,R)==='Breath (changed)','a preset knows its animation');await p.selectOption(R+'select',{label:'Breath'});await frame();check(await pressed()==='calm','and brings it back')
 await p.click('.tile[value=wait]');await p.click('.tools [value=pixel]');await frame();check((await now()).paused,'marking holds the frame');await hold('wait',4);const marked=await shot(),box=await p.locator('#sprite').boundingBox();await p.mouse.click(box.x+box.width/2,box.y+box.height/2);await frame();check((await p.evaluate(()=>studio.marks().text)).includes('Waiting frame 5'),'the mark names the frame');await p.click('.tools [value=""]');await p.click('.tile[value=wait]');await frame();check(await p.locator('.mark.away').count()===1,'hidden in another pose');await p.click('.mark button');await frame();check(await shot()===marked&&(await now()).paused&&await pressed()==='wait','and it leads back to that frame')
 for(const [w,h] of [[390,800],[1024,700],[1280,680],[1280,900]])for(const tab of ['character','picture']){await p.setViewportSize({width:w,height:h});await p.click(`#tabs [value=${tab}]`);await frame();await frame();check(await p.evaluate(()=>{const e=document.querySelector('#panel'),row=[...document.querySelectorAll('#controls .row')].filter(r=>r.offsetParent).pop();row.scrollIntoView({block:'center'});const seen=q=>{const r=q.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return q.contains(hit)};return e.scrollWidth<=e.clientWidth&&seen(row)&&seen(document.querySelector('#reset'))}),`every setting in ${tab} can be reached at ${w} by ${h}`)}
 await p.evaluate(()=>localStorage.clear())
 }
 if(runs('feet')){ // Every foot that carries weight lies flat on the ground, from every side. Only a step or a raised heel may tip it.
 const r=await p.evaluate(()=>{const T=studio,out={bad:[],n:0,push:[]};T.eyes.design=''
  const soles=()=>{const man=T.man;man.root.updateMatrixWorld(true);return ['R','L'].map(s=>{const e=man.pivots[s+' foot'].matrixWorld.elements,len=k=>Math.hypot(e[k],e[k+1],e[k+2]),mesh=man.parts[s+' foot'].children[0],m=mesh.matrixWorld.elements,at=man.feet[s+' foot'];let low=1e9;for(let i=0;i<at.count;i++)low=Math.min(low,m[1]*at.getX(i)+m[5]*at.getY(i)+m[9]*at.getZ(i)+m[13]);return {tip:Math.asin(e[9]/len(8))*57.3,roll:Math.asin(e[1]/len(0))*57.3,low:low-man.root.position.y}})}
  const flat=(name,feet=[0,1])=>{T.render();const all=soles();for(const k of feet){const f=all[k];out.n++;if(Math.abs(f.tip)>.6||Math.abs(f.roll)>.6||Math.abs(f.low-.22)>.2)out.bad.push(name+' '+'RL'[k]+' '+[f.tip,f.roll,f.low].map(v=>v.toFixed(2)))}return all}
  const set=(k,v)=>{const e=document.querySelector(`[data-body="${k}"] input`);e.value=v;e.dispatchEvent(new Event('change'))}
  for(const kind of ['male','female']){T.figure(kind);T.start(null)
   for(let a=0;a<360;a+=45){T.values.angle=a;T.state.pose=0;flat(kind+' stands at '+a);if(a%90)continue
    for(let i=1;i<9;i++){T.state.pose=i;const all=flat(`${kind} walk ${i} at ${a}`,[0,1].filter(k=>(i-1+k*4)%8<4));if(!a)[0,1].filter(k=>(i-1+k*4)%8===4).forEach(k=>out.push.push(all[k].tip,all[k].low))}
    T.state.pose=0;for(const c of [...T.stands,...T.idles])c.frames.forEach((f,i)=>{T.start(c.id,i,true);flat(`${kind} ${c.id} ${i} at ${a}`,[0,1].filter(k=>{const o=f[k?'FL':'FR']??{};return !o.heel&&!o.toe&&!o.y}))});T.start(null)}
  }
  T.figure('male');T.values.angle=45;for(const [k,v] of [['thigh.length',1.3],['shin.length',.8],['foot.length',1.2],['heads',2.6],['Pelvis.size',1.2]]){set(k,v);for(const i of [0,2,7]){T.state.pose=i;T.render();const all=soles();for(const j of i===0?[0,1]:i===2?[0]:[1]){out.n++;if(Math.abs(all[j].tip)>.6||Math.abs(all[j].low)>.5)out.bad.push(`${k} ${v} pose ${i} ${all[j].tip.toFixed(1)} ${all[j].low.toFixed(2)}`)}}set(k,k==='heads'?4:1)}
  out.lifted=T.stands.filter(c=>c.frames.some(f=>['FL','FR'].some(k=>f[k]?.heel||f[k]?.toe||f[k]?.y))).map(c=>c.id);return out}).catch(e=>({error:e.message}))
 check(!r.lifted?.length,'both feet down in every standing pose: '+r.lifted)
 if(r.error)check(false,r.error);else{check(!r.bad.length,`flat on the ground: ${r.bad.length} of ${r.n} are not: ${r.bad.slice(0,8).join('; ')}`);check(r.push.every((v,i)=>i%2?v>-.4&&v<.4:v<-10),'pushing off, the ball of the foot stays down: '+r.push.map(v=>v.toFixed(1)))}
 await fixed()
 }
 const lookUp=()=>p.evaluate(()=>[JSON.stringify(studio.hair),JSON.stringify(studio.clothes),studio.eyes.brows].join())
 if(runs('eyes')){
 await clean()
 const pressed=()=>p.evaluate(()=>[...document.querySelectorAll('.eye[aria-pressed=true]')].map(b=>b.value).join())
 const ids=await p.evaluate(()=>[...document.querySelectorAll('.eye')].map(b=>b.value));check(ids.length===8&&await pressed()==='','eight designs, none to start with: '+ids)
 check(new Set(await p.evaluate(()=>[...document.querySelectorAll('.eye canvas')].map(c=>c.toDataURL()))).size===8,'every tile has a picture of its own')
 // With and without eyes: only the head changes, in 3D and in the sprite, and nothing at all from behind.
 const r=await p.evaluate(ids=>{const s=studio,c=document.querySelector('#sprite').getContext('2d'),px=()=>c.getImageData(0,0,64,64).data,part=()=>{const n=s.made.rows;return Array.from({length:4096},(_,i)=>n[i])},HEAD=3,out={far:[],behind:[],least:99,seen:[],few:[],frames:0,cuts:[]}
  for(const kind of ['male','female']){s.figure(kind);s.start(null);s.state.pose=0;for(let k=0;k<8;k++){s.values.angle=k*45;s.eyes.design='';s.render();const off=px(),rows=part(),cuts=s.limits().join();for(const id of ids){s.eyes.design=id;s.render();const on=px();let n=0
   for(let i=0;i<4096;i++)if([0,1,2,3].some(q=>on[i*4+q]!==off[i*4+q])){n++;let near=false;for(let y=-2;y<3;y++)for(let x=-2;x<3;x++)near=near||rows[i+y*64+x]===HEAD;if(!near)out.far.push([kind,id,k*45,i%64,i>>6].join(' '))}
   if(s.limits().join()!==cuts)out.cuts.push(id+' '+k*45);if(k===4&&n)out.behind.push(id+' '+n);if(k<2||k===7){out.least=Math.min(out.least,n);if(n<8)out.few.push([kind,id,k*45,n].join(' '))}}}}
  s.figure('male');for(const angle of [0,45])for(const a of s.idles)for(let i=0;i<a.frames.length;i++){s.values.angle=angle;s.start(a.id,i,true);s.eyes.design='';s.render();const off=px();s.eyes.design='anime';s.render();const on=px();let n=0;for(let k=0;k<4096;k++)if([0,1,2,3].some(q=>on[k*4+q]!==off[k*4+q]))n++;out.frames++;if(n<8)out.seen.push([a.id,i+1,angle,n].join(' '))}
  s.start(null);return out},ids)
 check(!r.far.length,'only the head changes: '+r.far.slice(0,5));check(!r.behind.length,'no eyes from behind: '+r.behind);check(!r.few.length,'they show from the front and both front sides: '+r.few);check(!r.cuts.length,'the shading of the body stays the same: '+r.cuts);check(r.frames===96&&!r.seen.length,r.frames+' idle frames show them: '+r.seen);console.log('fewest eye pixels from the front:',r.least)
 // The picker, and what is remembered.
 await clean();const bare=await shot(),seen=new Set
 for(const id of ids){await p.click(`.eye[value="${id}"]`);await frame();check(await pressed()===id,id+' is picked');seen.add(await shot())}
 check(seen.size===8&&!seen.has(bare),'eight different pictures');await again();check(await pressed()===ids[7]&&seen.has(await shot()),'a reload keeps them')
 await p.click(`.eye[value=${ids[7]}]`);await frame();check(await pressed()===''&&await shot()===bare,'a second click takes them off, and the picture is as before')
 await p.click('#subject [value=cube]');await frame();check(!await p.isVisible('#eyes'),'no eyes for the cube');await p.click('#subject [value=""]');await frame()
 await p.evaluate(()=>localStorage.setItem('form-studio',JSON.stringify({eyes:'retro-2a'})));await again();check(await pressed()==='','eyes that are gone count as none')
 // A preset remembers the eyes. One from before there were eyes has none.
 const R='#presets .presets ',mark=()=>p.evaluate(()=>[...document.querySelectorAll('#presets .presets select option')].some(o=>/changed/.test(o.textContent)));await p.click('.eye[value=cat]');await p.fill(R+'input','Cat');await p.click(R+'button:text-is("Save")');await frame();check(!await mark(),'a new preset is not changed');await p.click('.eye[value=sleepy]');await frame();check(await mark(),'other eyes change it')
 await p.evaluate(()=>{const drop=o=>{if(o&&typeof o==='object'){if(o.values&&'eyes' in o)delete o.eyes;Object.values(o).forEach(drop)}};const all=JSON.parse(localStorage['form-presets']);drop(all);localStorage['form-presets']=JSON.stringify(all)});await again();check(await mark(),'an old preset with eyes on is changed');await p.click('.eye[value=sleepy]');await frame();check(!await mark(),'and without eyes it is not')
 await p.evaluate(()=>localStorage.clear())
 }
 if(runs('eyes')){
 // The eyes are as tall from the front as from both front sides, where they sit in the same rows, at most one row higher. They hold still while the character breathes.
 await clean()
 const r=await p.evaluate(()=>{const s=studio,c=document.querySelector('#sprite').getContext('2d'),px=()=>c.getImageData(0,0,64,64).data,ids=[...document.querySelectorAll('.eye')].map(b=>b.value),look=id=>{s.eyes.brows=false;s.eyes.design='';s.render();const a=px();s.eyes.design=id;s.render();const b=px(),at=[];for(let i=0;i<4096;i++)if([0,1,2].some(k=>a[i*4+k]!==b[i*4+k]))at.push(i);const x=Math.min(...at.map(i=>i%64)),y=Math.min(...at.map(i=>i>>6));return {y,low:Math.max(...at.map(i=>i>>6)),shape:at.map(i=>[i%64-x,(i>>6)-y,b[i*4],b[i*4+1],b[i*4+2]].join()).join(';')}},rows=[],drawings=[]
  for(const id of ids){const v=[0,45,315].map(a=>{s.values.angle=a;const l=look(id);return [l.y,l.low]});if(v.some(w=>Math.abs(w[0]-v[0][0])>1||w[1]-w[0]!==v[0][1]-v[0][0])||v[1][0]!==v[2][0])rows.push(id+' '+v.join('|'))}
  for(const a of [0,45,315]){s.values.angle=a;const seen=new Set;for(let i=0;i<s.idles.find(a=>a.id==='calm').frames.length;i++){s.start('calm',i,true);seen.add(look('bead').shape)}drawings.push(seen.size);s.start(null)}
  s.values.angle=0;s.eyes.design='bead';s.eyes.brows=true;s.render();const a=px();s.eyes.brows=false;s.render();const b=px();let brow=0;for(let i=0;i<4096;i++)if([0,1,2].some(k=>a[i*4+k]!==b[i*4+k]))brow++;return {rows,drawings,brow}})
 check(!r.rows.length,'the eyes stay in the same rows: '+r.rows);check(r.drawings.every(n=>n<=2),'the eyes hold still while breathing, drawings per direction: '+r.drawings);check(r.brow>=4,'bead eyes have brows: '+r.brow)
 await clean();await p.click('.eye[value=bead]');await p.click('#brows');await settle();await again();check(!await p.isChecked('#brows')&&!(await p.evaluate(()=>studio.eyes.brows)),'a reload remembers that the brows are off');await clean()
 }
 if(runs('hair')&&half!==2){
 {// From the front no background shows between the hair and the cheek, standing and breathing. Twin tails and plaits hang free.
  const open=await p.evaluate(()=>{const T=studio,m=document.querySelector('#model'),bad=[];T.eyes.design='';Object.assign(T.clothes,{top:'',shoes:''});T.values.pitch=28;const look=()=>{T.render();return m.getContext('2d').getImageData(0,0,768,768).data}
   for(const fig of ['male','female']){T.figure(fig);for(const [anim,at] of [[null,0],['calm',3]])for(const a of [0,20,340]){T.values.angle=a;T.start(anim,at,true);if(!anim)T.state.pose=0;T.hair.style='';const bare=look().slice();let top=0;while(!bare.subarray(top*3072,top*3072+3072).some(v=>v))top++
    for(const h of ['crop','undercut','slick','parted','mop','fringe','spiky','short','down','straight','pony','bun','buns','crown']){T.hair.style=h;const d=look();let n=0
     for(let y=top+60;y<top+150;y++){let L=768,R=0,l=768,q=0;for(let x=0;x<768;x++){if(bare[(y*768+x)*4+3]){L=Math.min(L,x);R=x}if(d[(y*768+x)*4+3]){l=Math.min(l,x);q=x}}for(let x=l;x<=q;x++)if(!d[(y*768+x)*4+3]&&(x<L&&x>L-60||x>R&&x<R+60))n++}
     if(n>72)bad.push([fig,h,a,anim,(n/144).toFixed(1)].join(' '))}}}
   T.start(null);return bad})
  check(!open.length,'no gap between hair and cheek: '+open.slice(0,8).join(', '));await fixed()
 }
 await clean()
 const ids=await p.evaluate(()=>[...document.querySelectorAll('.hair')].map(b=>b.value));check(ids.length===16,'sixteen hairstyles: '+ids.length)
 await p.click('#tabs [value=character]');const box=await p.evaluate(()=>{const t=document.querySelector('#hair-tiles'),b=[...t.children].map(e=>e.getBoundingClientRect());t.scrollLeft=1e4;return {rows:new Set(b.map(r=>Math.round(r.top))).size,moved:t.scrollLeft,last:t.lastChild.getBoundingClientRect().right<=t.getBoundingClientRect().right+1,pictures:new Set([...t.querySelectorAll('img')].map(i=>i.src)).size,full:[...t.querySelectorAll('img')].every(i=>i.naturalWidth===32)}});check(box.rows===2&&box.moved>0&&box.last,'two rows that scroll sideways to the last one: '+JSON.stringify(box));check(box.pictures===16&&box.full,'every tile has its own picture')
 // From the front and all front sides both eyes stay free. Only the long fringe falls half over the eye on its own side. nothing is cut off, and the body below keeps its pixels.
 const run=(kind,ids)=>p.evaluate(([kind,ids])=>{const s=studio,c=document.querySelector('#sprite').getContext('2d'),px=()=>c.getImageData(0,0,64,64).data,out={covered:[],bald:[],wide:[],cuts:[],same:[]},pics=new Set;s.figure(kind);s.eyes.brows=false
  const count=()=>{s.eyes.design='';s.render();const a=px();s.eyes.design='bead';s.render();const b=px();let n=0;for(let i=0;i<4096;i++)if([0,1,2].some(k=>a[i*4+k]!==b[i*4+k]))n++;return n}
  const base={};s.hair.style='';for(const a of [0,45,90,270,315]){s.values.angle=a;base[a]=count()}
  for(const id of ids){s.hair.style=id;for(const a of [0,45,90,270,315]){s.values.angle=a;const n=count();if(n<base[a]*(a===90&&id==='fringe'?.5:a===90||a===270?.6:.9))out.covered.push([id,a,n+'/'+base[a]].join(' '))}
   s.values.angle=180;s.render();const d=px();pics.add(d.join());let side=0;for(let y=0;y<64;y++)side+=(d[y*256+3]>0)+(d[y*256+255]>0);if(side)out.wide.push(id)
   const cuts=s.limits().join();s.hair.style='';s.render();if(s.limits().join()!==cuts)out.cuts.push(id)}
  if(pics.size!==ids.length)out.same.push(pics.size);return out},[kind,ids])
 for(const kind of ['male','female']){const r=await run(kind,ids);check(!r.covered.length,kind+' eyes stay free: '+r.covered);check(!r.wide.length,kind+' hair fits the picture: '+r.wide);check(!r.cuts.length,kind+' the shading of the body stays the same: '+r.cuts);check(!r.same.length,kind+' every style looks different: '+r.same)}
 // The skull never shows through, in any size of the head and in the highest frames.
 const bald=await p.evaluate(ids=>{const s=studio,bad=[],set=(k,v)=>{const e=document.querySelector('[data-body="'+k+'"] input');e.value=v;e.dispatchEvent(new Event('change'))},HEAD=3,look=name=>{const n=s.made.rows;let top=99;for(let y=0;y<64&&top===99;y++)for(let x=20;x<44;x++){const i=(63-y)*64+x;if(n[i*4+3]===HEAD&&document.querySelector('#sprite').getContext('2d').getImageData(x,y,1,1).data[3]){top=y;break}}for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(n[y*64+x]>16&&n[y*64+x]<28){if(top<y)bad.push(name);return}}
  s.figure('male');s.eyes.design='';for(const id of ids){s.hair.style=id;for(const [k,v] of [['Head.size',.8],['Head.size',1.25],['Head.length',1.25],['Head.width',1.3],['Head.depth',1.25]]){set(k,v);s.values.angle=180;s.render();look(id+' '+k+' '+v);set(k,1)}for(const a of ['deep','ready']){const n=s.idles.find(i=>i.id===a).frames.length;for(let i=0;i<n;i+=3){s.start(a,i,true);s.render();look(id+' '+a+' '+i)}}s.start(null)}return bad},ids)
 check(!bald.length,'no scalp above the hair: '+bald.slice(0,8))
 // The braid runs all the way around with its strands apart, and a dark ring sets the bun apart from the head behind it.
 const small=await p.evaluate(()=>{const s=studio,c=document.querySelector('#sprite').getContext('2d'),braid={},ring={},bow={};s.figure('male');s.eyes.design='';s.hair.color='#6b4130'
  const look=(id,a)=>{s.hair.style=id;s.values.angle=a;s.render();const d=c.getImageData(0,0,64,64).data,n=s.made.rows,row=(x,y)=>d[(y*64+x)*4+3]?n[y*64+x]:-1,lum=(x,y)=>{const i=(y*64+x)*4;return d[i]*.3+d[i+1]*.59+d[i+2]*.11};return {row,lum}}
  for(let a=0;a<360;a+=45){const {row,lum}=look('crown',a),columns=new Set;let steps=0;for(let y=0;y<30;y++)for(let x=0;x<63;x++)if(row(x,y)===27){columns.add(x);if(row(x+1,y)===27&&lum(x,y)-lum(x+1,y)>15)steps++}braid[a]=columns.size>12&&steps>=6?'':columns.size+' wide, '+steps+' gaps'}
  for(const a of [135,180,225]){const {row,lum}=look('bun',a);let tie=0,all=0,dark=0,sx=0,sy=0,n=0;for(let y=0;y<40;y++)for(let x=0;x<64;x++){const r=row(x,y);if(r===25)tie++;if(r===26){sx+=x;sy+=y;n++}}sx/=n;sy/=n
   // On lines out from its middle: where the bun meets the head, is there a pixel clearly darker than the head beyond it?
   for(let k=0;k<32;k++){const at=r=>[Math.round(sx+Math.cos(k*Math.PI/16)*r),Math.round(sy+Math.sin(k*Math.PI/16)*r)];let e=7;while(e>1&&row(...at(e))!==26)e-=.5;e+=.5;const beyond=[2.5,3.5].map(q=>at(e+q)),near=[-1,-.5,0,.5,1].map(q=>at(e+q)).filter(p=>row(...p)>16);if(row(...at(e))===25||!beyond.every(p=>row(...p)>16&&row(...p)<25))continue;all++;const low=Math.min(...near.map(p=>lum(...p)));if(low<45||low<lum(...beyond[0])-15)dark++}
   ring[a]=n>25&&all>4&&dark/all>.85?'':dark+' of '+all;bow[a]=tie>3?'':tie}
  s.hair.style='';return [braid,ring,bow].map(o=>Object.entries(o).filter(([,v])=>v!=='').map(e=>e.join(': ')).join('; '))})
 check(!small[0],'the crown braid shows its strands in eight directions: '+small[0]);check(!small[1],'a dark ring around the bun from behind: '+small[1]);check(!small[2],'the ribbon of the bun shows from behind: '+small[2])
 // Seen from the front, no background shows between the face and the hair beside it. Only a tail may hang free.
 for(const on of [false,true]){const apart=await p.evaluate(([ids,on])=>{Object.assign(studio.values,studio.allSteps(on),{full:true});const s=studio,c=document.querySelector('#sprite').getContext('2d'),bad=[],put=(k,v)=>{const e=document.querySelector('[data-body="Head.'+k+'"] input');e.value=v;e.dispatchEvent(new Event('change'))};s.eyes.design=''
  const look=(id,a,name)=>{s.hair.style=id;s.values.angle=a;s.render();const d=c.getImageData(0,0,64,64).data,n=s.made.rows,row=(x,y)=>d[(y*64+x)*4+3]?n[y*64+x]:-1;let gap=0
   for(let y=0;y<40;y++){const face=[...Array(64).keys()].filter(x=>row(x,y)===3);if(face.length<4)continue;for(const [from,step] of [[face[0],-1],[face.at(-1),1]]){let x=from+step,g=0;while(x>0&&x<63&&row(x,y)<0&&g<8){g++;x+=step}if(g&&g<8&&row(x,y)>16&&row(x,y)<28)gap+=g}}
   if(gap>+on)bad.push([id,a,name,gap].join(' '))}
  for(const id of ids.filter(id=>id!=='tails'))for(const a of id==='pony'?[0]:[0,45,315]){for(const kind of ['male','female']){s.figure(kind);look(id,a,kind)}}
  s.figure('male');for(const [k,v] of [['size',.85],['size',1.2],['width',1.2]]){put(k,v);for(const id of ids.filter(id=>id!=='tails'))look(id,0,k+' '+v);put(k,1)}s.hair.style='';return bad},[ids,on])
 check(!apart.length,(on?'every step on: ':'full shapes only: ')+'side hair lies against the face: '+apart.slice(0,8))
 // From the side it neither stands out over the forehead nor hangs far behind the neck. Long hair rests on the back.
 const profile=await p.evaluate(([ids,on])=>{const s=studio,c=document.querySelector('#sprite').getContext('2d'),bad=[];s.eyes.design=''
  for(const kind of ['male','female'])for(const a of [90,270]){s.figure(kind);s.values.angle=a;const edge=id=>{s.hair.style=id;s.render();const d=c.getImageData(0,0,64,64).data;return Array.from({length:40},(_,y)=>{const f=[...Array(64).keys()].filter(x=>d[(y*64+(a===90?x:63-x))*4+3]);return f.length?[f[0],f.at(-1)]:null})}
   const bare=edge(''),top=bare.findIndex(Boolean);for(const id of ids){const worn=edge(id);let front=0,behind=0;for(let y=top+4;y<40;y++){if(y<top+15)front=Math.max(front,worn[y][1]-Math.max(bare[y][1],bare[y+2][1]));if(y>top+12)behind=Math.max(behind,bare[y][0]-worn[y][0])}if(front>(on?3:1)||behind>(id==='pony'?11:id==='down'||id==='straight'?5:1))bad.push([id,kind,a,front,behind].join(' '))}}
  s.hair.style='';return bad},[ids,on])
 check(!profile.length,(on?'every step on: ':'full shapes only: ')+'hair lies close in front and behind: '+profile.slice(0,8))}
 }
 if(runs('hair')&&half!==1){
 await clean()
 // Hair has weight. In every frame loose ends point to the ground, keep their length and stay on their loop; styled hair keeps its shape.
 const weight=await p.evaluate(()=>{const s=studio,bad={fall:[],long:[],broken:[],stiff:[],loop:[],still:[]},c=document.querySelector('#sprite').getContext('2d'),V=s.man.root.position.constructor;s.eyes.design='';s.values.angle=90
  const mesh=()=>s.man.sockets.Head.children.find(m=>m.visible&&m.geometry?.userData.sway),shot=()=>{s.render();return c.getImageData(0,0,64,64).data.join()}
  const lines=m=>{m.updateWorldMatrix(true,false);const {strands}=m.geometry.userData.sway;return strands.map((q,i)=>({...q,at:q.points.map((p,k)=>{const f=m.userData.shape;return new V(...f?f[i].slice(k*3,k*3+3):p).applyMatrix4(m.matrixWorld)})}))}
  const size=l=>l.at.reduce((n,p,i)=>i?n+p.distanceTo(l.at[i-1]):0,0)
  for(const [kind,id,how] of [['female','down'],['male','straight'],['female','pony'],['male','tails'],['female','plaits'],['male','short']].flatMap(l=>['bouncy','realistic'].map(how=>[...l,how]))){
   s.hair.swing=how;s.figure(kind);s.hair.style=id;s.start(null);s.state.pose=0;s.render();const rest=lines(mesh()).map(size)
   for(const [clip,n] of [...[...s.stands,...s.idles].map(a=>[a.id,a.frames.length]),['walk',8]])for(let f=0;f<n;f++){
    s.start(clip==='walk'?null:clip,f,true);s.state.pose=clip==='walk'?f+1:0;s.render();const m=mesh(),name=[how,id,clip,f+1].join(' ')
    if(m.geometry.attributes.position.array.some(v=>!Number.isFinite(v)))bad.broken.push(name)
    lines(m).forEach((l,i)=>{const k=size(l)/rest[i];if(k<.8||k>1.25)bad.long.push(name+' '+k.toFixed(2));if(!l.tail&&l.flex.at(-1)<1||l.at.length<12)return;const a=l.at[l.at.length>>1],b=l.at.at(-1);if(a.distanceTo(b)>3&&(a.y-b.y)/a.distanceTo(b)<(how==='bouncy'?0:.5))bad.fall.push(name)})
   }
   s.state.pose=0;s.start('stretch',4,true);const one=shot();s.start('wipe',2,true);s.render();s.start('stretch',4,true);if(shot()!==one)bad.loop.push(id)
   s.start(null);const a=shot();s.start('stretch',4,true);s.render();s.start(null);if(shot()!==a)bad.still.push(id)
  }
  for(const id of ['crop','undercut','spiky']){s.hair.style=id;s.start('stretch',4,true);s.render();if(mesh().userData.shape)bad.stiff.push(id)}
  // A ponytail drops from its ribbon instead of curling in to the neck.
  s.start(null);s.hair.style='pony';s.render();const tail=mesh().geometry.userData.sway.strands.find(l=>l.points.at(-1)[1]<-3),z=tail.points.map(p=>p[2]),curl=z.at(-1)-Math.min(...z)
  s.hair.style='';s.hair.swing='bouncy';return {...bad,curl}})
 check(!weight.broken.length&&!weight.long.length,'moving hair keeps its length: '+[...weight.broken,...weight.long].slice(0,6))
 check(!weight.fall.length,'loose hair falls to the ground in every frame: '+weight.fall.slice(0,8))
 check(!weight.loop.length&&!weight.still.length,'a frame always looks the same, and standing brings the drawn shape back: '+[...weight.loop,...weight.still])
 check(!weight.stiff.length,'short and waxed hair keeps its shape: '+weight.stiff)
 check(weight.curl<.8,'the ponytail drops straight down: '+weight.curl.toFixed(2))
 // Picking, colors, reload and a second click.
 await clean();const seen=new Set,bare=await shot();for(const id of ['crop','tails','plaits']){await p.click(`.hair[value=${id}]`);await settle();seen.add(await shot())}check(seen.size===3&&!seen.has(bare),'a click puts hair on')
 check(await p.isVisible('#tie-row'),'plaits have a ribbon color');await p.click('.swatch[title=Blond]');await p.evaluate(()=>{const e=document.querySelector('#tie-color');e.value='#3366cc';e.dispatchEvent(new Event('input'))});await settle();const now=await lookUp(),picture=await shot();await again();check(await lookUp()===now&&await shot()===picture&&/plaits/.test(now)&&/e0b04c/.test(now)&&/3366cc/.test(now),'a reload keeps style and colors')
 // The movement switch: Bouncy to start with, seen in motion only, kept by a reload, and not there for hair that keeps its shape.
 {const pressed=()=>p.evaluate(()=>[...document.querySelectorAll('#swing [aria-pressed=true]')].map(b=>b.value).join()),still=await shot(),moving=()=>p.evaluate(()=>{const s=studio,at=[...s.idles.find(a=>a.id==='stretch').frames.keys()].map(i=>{s.start('stretch',i,true);s.render();return document.querySelector('#sprite').toDataURL()}).join();s.start(null);s.render();return at})
 check(await pressed()==='bouncy','hair starts bouncy');const lively=await moving();await p.click('#swing [value=realistic]');await settle();check(await pressed()==='realistic'&&await shot()===still,'the switch leaves standing hair as it is');const calm=await moving();check(calm!==lively,'the two ways to move look different')
 await again();check(await pressed()==='realistic'&&await moving()===calm,'a reload keeps the movement');await p.click('#swing [value=bouncy]');await settle();check(await moving()===lively,'and back again')
 await p.click('.hair[value=undercut]');await settle();check(!await p.isVisible('#swing-row'),'no movement switch for hair that keeps its shape');await p.click('.hair[value=plaits]');await settle()}
 await p.click('.hair[value=plaits]');await settle();check(await shot()===bare&&!await p.isVisible('#tie-row'),'a second click takes it off, and the picture is as before');await p.click('.hair[value=crop]');await settle();check(!await p.isVisible('#tie-row'),'no ribbon color for a crop')
 await p.evaluate(()=>localStorage.setItem('form-studio',JSON.stringify({look:{hair:{style:'gone',color:'red',swing:'gone'},clothes:{top:'gone'}}})));await again();check(await p.evaluate(()=>studio.hair.style===''&&studio.hair.color==='#6b4130'&&studio.hair.swing==='bouncy'&&studio.clothes.top===''),'unknown names fall back')
 await clean()
 }
 if(runs('clothes')){
 await clean()
 const all={top:'tshirt',bottom:'pants',shoes:'shoes'}
 // A T-shirt keeps the silhouette, and no skin or undershirt shows through the cloth.
 const r=await p.evaluate(()=>{const s=studio,c=document.querySelector('#sprite').getContext('2d'),px=()=>c.getImageData(0,0,64,64).data,row=()=>{const n=s.made.rows;return Array.from({length:4096},(_,i)=>n[i])},out={grown:0,body:0,most:0,holes:[],cuts:[]},put=o=>Object.assign(s.clothes,{top:'',bottom:'',shoes:''},o)
  for(const kind of ['male','female']){s.figure(kind);for(let k=0;k<8;k++){s.values.angle=k*45;put({});s.render();const a=px(),cuts=s.limits().join();put({top:'tshirt'});s.render();const b=px();let d=0;for(let i=0;i<4096;i++){out.body+=a[i*4+3]>0;d+=(a[i*4+3]>0)!==(b[i*4+3]>0)}out.grown+=d;out.most=Math.max(out.most,d);if(s.limits().join()!==cuts)out.cuts.push(kind+k)}
   // Hips and upper body are hidden, but for the skin inside the collar. All 7 kinds of motion, two directions.
   for(const bottom of ['pants','shorts']){put({top:'tshirt',bottom,shoes:'shoes'});for(const a of [0,45,180])for(const [id,n] of [...s.idles.map(i=>[i.id,i.frames.length]),['walk',9]])for(let i=0;i<n;i+=3){s.values.angle=a;s.start(id==='walk'?null:id,i,true);s.state.pose=id==='walk'?i:0;s.render();const rows=row(),shown=document.querySelector('#sprite').getContext('2d').getImageData(0,0,64,64).data;let bad=0;for(let q=0;q<4096;q++)if(shown[q*4+3]&&(rows[q]===0||rows[q]===1)){let neck=false;for(let y=-5;y<6;y++)for(let x=-5;x<6;x++)neck=neck||rows[q+y*64+x]===2||rows[q+y*64+x]===3;if(rows[q]===0||!neck)bad++}if(bad===1)bad=0 // One pixel in an armpit, beside the skin of the arm, cannot be told from it.
    ;if(bad)out.holes.push([kind,bottom,a,id,i,bad].join(' '))}s.start(null);s.state.pose=0}}
  put({});s.figure('male');return out})
 console.log('T-shirt: outline differs in',(100*r.grown/r.body).toFixed(2)+'% of the figure, at most',r.most,'pixels in one view');check(r.grown/r.body<.02&&r.most<=20,'a T-shirt keeps the shape of the body: '+r.most);check(!r.holes.length,'nothing shows through: '+r.holes.length+' '+r.holes.slice(0,6));check(!r.cuts.length,'the shading of the body stays the same: '+r.cuts)
 // A frame looks the same whatever was drawn before it.
 const lag=await p.evaluate(()=>{const s=studio,c=document.querySelector('#sprite').getContext('2d'),px=()=>c.getImageData(0,0,64,64).data.join(),bad=[],put=o=>Object.assign(s.clothes,{top:'',bottom:'',shoes:''},o),full={top:'tshirt',bottom:'shorts',shoes:'shoes'};for(const a of [0,45,180]){s.values.angle=a;for(const o of [{},full])for(const [id,i] of [[null,0],['stretch',3],['calm',0]]){put(o);s.start(id,i,true);s.render();s.render();const still=px();put(o===full?{}:full);s.start('wipe',9,true);s.render();put(o);s.start(id,i,true);s.render();if(px()!==still)bad.push([a,id,i,o===full].join(' '))}}put({});s.start(null);return bad})
 check(!lag.length,'a frame does not depend on the one before: '+lag)
 // Picking, colors, reload, presets.
 await clean();const bare=await shot(),seen=new Set([bare]);for(const [place,id] of [...Object.entries(all),['bottom','shorts']]){await p.click(`[data-place=${place}] button[value=${id}]`);await settle();seen.add(await shot())}check(seen.size===5,'every piece changes the picture')
 await p.evaluate(()=>{const e=document.querySelector('[data-slot=top]');e.value='#2f8f5b';e.dispatchEvent(new Event('input'))});await settle();const now=await lookUp(),picture=await shot();await again();check(await lookUp()===now&&await shot()===picture&&/2f8f5b/.test(now)&&/shorts/.test(now),'a reload keeps clothes and colors')
 const R='#presets .presets ',mark=()=>p.evaluate(()=>[...document.querySelectorAll('#presets .presets select option')].some(o=>/changed/.test(o.textContent)));await p.fill(R+'input','Farmer');await p.click(R+'button:text-is("Save")');await settle();check(!await mark(),'a new preset is not changed');await p.click('[data-place=top] button[value=""]');await settle();check(await mark(),'other clothes change it');await p.click('.hair[value=mop]');await settle()
 await p.evaluate(()=>{const l=document.querySelector('#presets .presets select'),o=[...l.options].find(o=>o.textContent==='Farmer');l.value=o.value;l.dispatchEvent(new Event('change'))});await settle();check(await lookUp()===now&&!await mark(),'the preset brings the outfit back')
 await clean();await p.click('#subject [value=ball]');await settle();check(!await p.isVisible('#clothes')&&!await p.isVisible('#hair'),'no hair or clothes for the ball');await clean()
 }
 await b.close();console.log((part||'all')+(half?' '+half+'/2':'')+': '+ok+' ok, '+failed+' failed');process.exitCode=+!!failed
})()
