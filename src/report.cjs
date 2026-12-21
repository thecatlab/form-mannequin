const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:1200,height:965}})
 await p.goto('file://'+require('path').resolve('../docs/index.html'))
 await p.waitForFunction(()=>document.querySelector('#dims').textContent.length>0)
 console.log(await p.evaluate(async()=>{
 const el=id=>document.getElementById(id)
 let rows='',scores=[]
 for(let i=1;i<=8;i++){
 el('pose').children[i].click()
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 const [a,b]=['pixel','ref'].map(id=>el(id).getContext('2d').getImageData(0,0,64,64).data)
 let overlap=0,total=0,ys=[],rs=[],col=new Set()
 const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d')
 for(let j=0;j<4096;j++){
 const m=a[j*4+3],r=b[j*4+3]
 if(m){ys.push(j>>6);col.add(a[j*4])}if(r)rs.push(j>>6)
 if(!m&&!r)continue
 total++;if(m&&r)overlap++
 ctx.fillStyle=m&&r?'#87919d':m?'#f6ad80':'#7dd9d1';ctx.fillRect(j%64,j>>6,1,1)
 }
 const h=v=>v.at(-1)-v[0]+1
 scores.push([h(rs),h(ys),ys[0]-rs[0],ys.at(-1)-rs.at(-1),overlap/total,col.size])
 rows+='<section><strong>0'+i+'</strong><div>'+[el('ref'),el('pixel'),c].map(x=>'<img src="'+x.toDataURL()+'">').join('')+'</div><footer>'+h(rs)+' → '+h(ys)+' px &nbsp; · &nbsp; '+(overlap/total*100).toFixed(1)+'% overlap</footer></section>'
 }
 document.body.innerHTML='<style>body{background:#101317;padding:38px 45px;color:#eef1f6}h1{font-size:32px;letter-spacing:-1px;margin:8px 0}p{font-size:16px;color:#b7c1cb;line-height:1.55;margin:10px 0 20px}article{display:grid;grid-template-columns:1fr 1fr;gap:10px;background:none;border:none;border-radius:0}section{padding:11px 18px;background:#20242a;border-radius:12px;display:block;position:relative}section div{display:flex;justify-content:space-around}img{image-rendering:pixelated;width:144px;height:144px}footer{font:13px monospace;text-align:center;color:#ccd5df}strong{position:absolute;top:14px;color:#c2ef85;font:14px monospace}</style><small>FORM &nbsp; / &nbsp; SE WALK STUDY &nbsp; / &nbsp; 64 × 64</small><h1>Silhouette comparison</h1><p>Source &nbsp; → &nbsp; Mannequin &nbsp; → &nbsp; Overlay &nbsp; &nbsp; · &nbsp; &nbsp; <span style="color:#7dd9d1">Source only</span> &nbsp; / &nbsp; <span style="color:#f6ad80">Mannequin only</span> &nbsp; / &nbsp; Shared in gray</p><article>'+rows+'</article><p>Heights include hair, clothing and shoes on the source. Overlap measures shared foreground pixels divided by their union.<br>All frames use the same crop and camera. No individual rescaling or alignment.</p>'
 return scores
 }))
 await p.screenshot({path:'../docs/Comparison.png',fullPage:true})
 await b.close()
})()
