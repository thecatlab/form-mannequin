// Draws the pictures on the hair tiles, the sprite's own pixels with every step on, into hair-thumbs.json.
// Run build.cjs before, when a hairstyle has changed, and again afterwards to put the tiles on the page.
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']}),p=await browser.newPage();p.on('pageerror',e=>{throw e})
 await p.goto('file://'+path.resolve(__dirname,'../docs/index.html'));await p.waitForFunction(()=>window.studio)
 const all=await p.evaluate(()=>Object.assign(studio.values,studio.allSteps(true))&&Object.fromEntries([...document.querySelectorAll('.hair')].map(({value})=>{
  studio.hair.style=value;studio.eyes.design='';studio.render();const c=Object.assign(document.createElement('canvas'),{width:32,height:30});c.getContext('2d').drawImage(document.querySelector('#sprite'),-16,0);return [value,c.toDataURL()]
 })));await browser.close()
 fs.writeFileSync(path.join(__dirname,'hair-thumbs.json'),JSON.stringify(all));console.log(Object.keys(all).length+' hairstyles')
})()
