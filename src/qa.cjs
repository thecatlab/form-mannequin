const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1200,height:864}})
 p.on('pageerror',console.log);p.on('console',m=>console.log(m.text().slice(-800)))
 await p.goto('file://'+require('path').resolve('../docs/index.html'))
 await p.waitForFunction(()=>document.querySelector('#dims').textContent.length>0)
 const run=async(cmd)=>p.evaluate(async cmd=>{
 const q=s=>document.querySelector(s)
 if(cmd.startsWith('#'))q(cmd).click()
 else if(cmd){const [id,value]=cmd.split(' '),e=q(id);e.value=value;e.dispatchEvent(new Event(e.type==='range'?'input':'change'))}
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 return ['pixel','ref'].map(id=>Array.from(q('#'+id).getContext('2d').getImageData(0,0,64,64).data.filter((v,i)=>i%4===0)))
 },cmd)
 const frames=[]
 for(let i=1;i<=8;i++)frames.push(await run('#pose button:nth-child('+(i+1)+')'))
 fs.writeFileSync('frames.json',JSON.stringify(frames))
 await run('#pose button:nth-child(2)')
 await p.screenshot({path:'preview.png'})
 if(!process.argv[2])return
 let last=frames[0][0]
 for(let cmd of ['#cast','#cast','#ao','#ao','div#sun>label:first-child>input 48','div#sun>label:last-child>input 75','#vis label:nth-child(4) input','#all','select#part Head','div#sliders>label:first-child>input 1.2','div#sliders>label:last-child>input 35','#restore','#tint','#pose button:first-child',...Array.from({length:8},(_,i)=>'#directions button:nth-child('+(i+1)+')'),'select#view 26.565','select#view 45','select#view 90']){
 let [a]=await run(cmd);console.log(cmd,new Set(a).size-1,a.filter((x,i)=>x!==last[i]).length,a.filter((x,i)=>x&&last[i]&&x!==last[i]).length);last=a
 }
 }finally{await b.close()}
})()
