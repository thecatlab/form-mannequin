const frames=require('./frames.json')
function box(a){let x=[],y=[];a.forEach((v,i)=>{if(v){x.push(i%64);y.push(i>>6)}});return [Math.min(...x),Math.max(...x),Math.min(...y),Math.max(...y)]}
for(let [a,r] of frames)console.log(box(a),box(r),(a.filter((x,i)=>x&&r[i]).length/a.filter((x,i)=>x||r[i]).length).toFixed(3))
