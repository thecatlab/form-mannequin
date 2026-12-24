// Draws every frame of the standing poses and animations with Character Studio's own pixels and every step on, checks that they fit the
// sprite in all eight directions, and keeps the front-right one for the tiles in the panel (idle-thumbs.json).
// Run build.cjs before, when the mannequin has changed, and again afterwards to put the tiles on the page.
// node bake-animations.cjs [id,id] draws only those. --sheets file.json also saves every direction: a row for each, from
// the front (0 degrees) on in steps of 45, a column for each frame.
const {chromium}=require('playwright-core'),{buildSync}=require('esbuild'),fs=require('fs'),path=require('path')
const args=process.argv.slice(2),at=args.indexOf('--sheets'),SHEETS=at<0?null:args.splice(at,2)[1],only=args[0]?.split(','),TILES=path.join(__dirname,'idle-thumbs.json'),CHEST=1.6
const code=buildSync({stdin:{contents:"export * from './motion';export * from './idles';export * from './poses'",resolveDir:__dirname},bundle:true,write:false,format:'iife',globalName:'motion',minify:true}).outputFiles[0].text
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']}),p=await browser.newPage({viewport:{width:1280,height:800}});p.on('pageerror',e=>{throw e})
 await p.goto('file://'+path.resolve(__dirname,'../docs/index.html'));await p.waitForFunction(()=>window.studio);await p.addScriptTag({content:code})
 const {ids,sheets,thumbs,notes}=await p.evaluate(({chest,only})=>{
  const T=studio;Object.assign(T.values,T.allSteps(true));const {IDLES:idles,STANDS,applyFrame,clearFrame,drawDrops}=motion,IDLES=[...STANDS,...idles],man=T.man,pose=man.pose,{pitch}=T.values;let frame=null
  const e=document.querySelector('[data-body="chest.size"] input');e.value=chest;e.dispatchEvent(new Event('change'))
  man.pose=(...a)=>{pose(...a);if(frame)applyFrame(man,frame);else clearFrame(man)}
  const list=IDLES.filter(a=>!only||only.includes(a.id)).map(a=>({a,sheet:Object.assign(document.createElement('canvas'),{width:a.frames.length*64,height:512})})),notes=[]
  for(let d=0;d<8;d++){
   T.values.angle=d*45;frame=null;T.render() // The shades are measured standing, once per direction, so they never flicker.
   for(const {a,sheet} of list)a.frames.forEach((f,i)=>{
    frame=f;T.render();const x=sheet.getContext('2d'),s=document.getElementById('sprite');x.drawImage(s,i*64,d*64);drawDrops(x,s,f,{angle:d*45,pitch},i*64,d*64)
    const data=s.getContext('2d').getImageData(0,0,64,64).data;let edge=0;for(let k=0;k<64;k++)for(const [m,n] of [[k,0],[0,k],[63,k],[k,63]])edge+=data[(n*64+m)*4+3]>0;if(edge)notes.push(a.id+' frame '+i+' direction '+d+' touches the edge')
   })
  }
  const row=(sheet,d)=>{const c=Object.assign(document.createElement('canvas'),{width:sheet.width,height:64});c.getContext('2d').drawImage(sheet,0,-64*d);return c.toDataURL()}
  return {ids:IDLES.map(a=>a.id),notes,thumbs:Object.fromEntries(list.map(({a,sheet})=>[a.id,row(sheet,1)])),sheets:Object.fromEntries(list.map(({a,sheet})=>[a.id,sheet.toDataURL()]))}
 },{chest:CHEST,only});await browser.close()
 const kept=fs.existsSync(TILES)?JSON.parse(fs.readFileSync(TILES)):{};fs.writeFileSync(TILES,JSON.stringify(Object.fromEntries(ids.map(id=>[id,thumbs[id]??kept[id]]))))
 if(SHEETS)fs.writeFileSync(SHEETS,JSON.stringify(sheets))
 console.log(notes.length?notes.slice(0,12).join('\n')+`\n${notes.length} in all`:'every frame fits')
})()
