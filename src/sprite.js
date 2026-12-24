// Makes the 64 by 64 sprite from the light reading of render.js, one step after the other. All of it works on plain lists with one
// entry per pixel: rows holds the material, codes the color as ramp * 16 + shade. Colors only come in at the very end.
import {POINTS as K,READ as W} from './render'
import {shadePlaces,rgb} from './shade'
import {covered,fillMask,owners} from './fill'
import {evenBorders,evenOutline} from './clean-lines'
import {AROUND,NEXT,braidStrands,dropCrumbs,flattenCrown,flattenLight,fringeRim,lockLines,patchOf,shapeLines,tidyPatches} from './tidy'
import {drawSeams} from './seams'
import {drawLines} from './outline'
import {characterPalette,lineShade,strongLine} from './palette'
import {borderOf,levelOf,levelShade} from './borders'
const SIZE=64,N=SIZE*SIZE,MID=K>>1
const rowsAt=new Int16Array(W*W),light=new Float32Array(W*W),blocked=new Float32Array(W*W),flip=p=>(W-1-(p/W|0))*W+p%W
// Material and light of every point, from the top left.
function sort(raw){
 for(let y=0,p=0;y<W;y++)for(let x=0,q=(W-1-y)*W*4;x<W;x++,p++,q+=4){const packed=raw[q+2];rowsAt[p]=packed<0?-1:packed>>16;light[p]=raw[q];blocked[p]=raw[q+1]}
}
// The light at every second point, for choosing the light limits, outside and inside cast shadows.
export function brightness(raw){
 const out={free:[],cast:[]};for(let y=0;y<W;y+=2)for(let x=0;x<W;x+=2){const q=(y*W+x)*4;if(raw[q+2]>=0)out[raw[q+1]>.5?'cast':'free'].push(raw[q])}
 return out
}
// How far one lock has to lie over another to get a line, in sprite pixels. locks: 0 to 100.
const lockFrom=locks=>{const less=1-locks/100;return less*(1+less)/2}
// v: the settings.   cuts: the light limits.   ramps: for every material the colors from dark to light, as hex, and numbers: the same as [r, g, b].
// about: what the materials are. limb(row), kind(row), name(row), worn: rows whose colors this character has,
// HAIR, DEEP, HEAD, KNOT, RIBBON: rows. isHair, isShape, isBraid, isCloth: tests for a row.   least: the smallest patch in the hair.
// seams: where the lines between locks are, from seams.js, or null to look for them in the pixels instead.
// crown(x,y,depth): how far a place is from the top of the head, in degrees around the middle of the head.
export function makeSprite(raw,{v,cuts,ramps,numbers,about,least=6,cool,seams,crown}){
 const {limb,isHair,isShape,isBraid,isCloth,HAIR,HEAD}=about,places=shadePlaces(v.shades),mid=places.indexOf(.5),last=v.shades-1
 const hasHair=about.hair
 // Materials with the same colors share one ramp, the one of the first of them.
 const first=new Map,rampOf=ramps.map((r,i)=>{const k=r.join();if(!first.has(k))first.set(k,i);return first.get(k)}),colorOf=c=>numbers[c>>4][c&15]
 const hairRamp=rampOf[HAIR]
 sort(raw)
 // ---- Light. The place of a point among the shades, 0 for the darkest. A cast shadow stays below the midtone.
 const place=p=>{
  let value=light[p];const b=blocked[p]
  if(mid>0){const t=v.smooth?Math.min(1,Math.max(0,(b-.4)/.6)):+(b>=.5),k=v.smooth?t*t*(3-2*t):t;value+=(Math.min(value,cuts[mid-1]-.001)-value)*k}
  let at=.5-(cuts[0]-value)/.25;for(let i=0;i<last;i++)if(value>=cuts[i])at=i+.5+(value-cuts[i])/(i<last-1?Math.max(1e-4,cuts[i+1]-cuts[i]):.25)
  return Math.min(last,Math.max(0,at))
 }
 const block=(i,f)=>{const x0=i%SIZE*K,y0=(i>>6)*K;for(let y=y0;y<y0+K;y++)for(let x=x0,p=y*W+x;x<x0+K;x++,p++)if(rowsAt[p]>=0)f(p,(x-x0-(K-1)/2)**2+(y-y0-(K-1)/2)**2)}
 const most=counts=>{let best=-1,top=0;for(const [k,n] of counts)if(n>top){top=n;best=k}return best}
 // The shade of one material inside a pixel, and the point that stands for it.
 // Gradation: light and shadow reach the next shade sooner, so more of each ramp is seen, in its own full steps.
 function shadeAt(i,row){
  let near=1e9,point=-1
  if(v.smooth){let sum=0,n=0;block(i,(p,d)=>{if(rowsAt[p]!==row)return;sum+=place(p);n++;if(d<near){near=d;point=p}});const mean=sum/n,off=Math.abs(mean-mid);return [Math.round(mean+Math.sign(mean-mid)*Math.min(.5,off)*v.grade/100),point]}
  const steps=new Map;block(i,(p,d)=>{if(rowsAt[p]!==row)return;const s=Math.floor(place(p)+.5);steps.set(s,(steps.get(s)||0)+1);if(d<near){near=d;point=p}})
  if(!v.clean)return [Math.floor(place(point)+.5),point]
  const s=most(steps);near=1e9;block(i,(p,d)=>{if(d<near&&rowsAt[p]===row&&Math.floor(place(p)+.5)===s){near=d;point=p}});return [s,point]
 }
 // ---- Shape: which pixels are filled.
 const part=covered(rowsAt,W),middle=i=>((i>>6)*K+MID)*W+i%SIZE*K+MID
 const mask=v.full?fillMask(rowsAt,W,part,v.fillFrom/100):Uint8Array.from({length:N},(_,i)=>+(rowsAt[middle(i)]>=0))
 if(v.clean&&hasHair)flattenCrown(mask,i=>{for(let k=0;k<K;k++)if(isHair(rowsAt[((i>>6)*K+k)*W+i%SIZE*K+MID]))return true;return false})
 if(v.even)evenOutline(mask,part,v.full?v.fillFrom/100:.5,v.evenness)
 // ---- Material and shade of every filled pixel.
 const rows=new Int16Array(N).fill(-1),codes=new Int16Array(N).fill(-1),points=new Int32Array(N).fill(-1),owner=owners(rowsAt,W,mask,limb)
 const put=(i,row)=>{const [s,p]=shadeAt(i,row);rows[i]=row;codes[i]=rampOf[row]*16+s;points[i]=p}
 for(let i=0;i<N;i++){
  if(!mask[i])continue
  const own=owner.get(i),fits=row=>own===undefined||limb(row)===own;let row=-1
  if(v.clean){const m=new Map;block(i,p=>{if(fits(rowsAt[p]))m.set(rowsAt[p],(m.get(rowsAt[p])||0)+1)});row=most(m)}
  else if(own===undefined)row=rowsAt[middle(i)]
  else{let near=1e9;block(i,(p,d)=>{if(d<near&&fits(rowsAt[p])){near=d;row=rowsAt[p]}})}
  if(row>=0)put(i,row)
 }
 if(v.clean){dropBurrs();joinSpecks(v.cluster)}
 if(v.even){
  // Locks of hair count as one color, and so do the bare parts of one limb. Every piece of cloth is its own.
  const ids=new Map,groups=about.groups,groupOf=row=>{if(row<0)return -1;const k=groups(row);if(!ids.has(k))ids.set(k,ids.size);return ids.get(k)},group=Int16Array.from(rows,groupOf)
  const moved=evenBorders(group,i=>{const m=new Map;block(i,p=>{const g=groupOf(rowsAt[p]);m.set(g,(m.get(g)||0)+1)});return m},v.evenness)
  for(const i of moved.keys()){let near=1e9,row=-1;block(i,(p,d)=>{if(d<near&&groupOf(rowsAt[p])===group[i]){near=d;row=rowsAt[p]}});if(row>=0)put(i,row)}
 }
 const depth=new Float32Array(N),normals=new Float32Array(N*3)
 for(let i=0;i<N;i++)if(points[i]>=0){const q=flip(points[i])*4,packed=raw[q+2],x=(packed>>8&255)/127.5-1,y=(packed&255)/127.5-1;depth[i]=raw[q+3];normals.set([x,y,Math.sqrt(Math.max(0,1-x*x-y*y))],i*3)}
 // ---- Clothes, face and hair.
 if(v.clean){tidyPatches(codes,rows,isCloth,5);joinSpecks(2,isHair)} // Evening the lines may have left a pixel on its own again.
 if(hasHair){
  // All locks count as one while the patches are tidied, but buns, tails and braids keep their own light.
  const at=rows.map(r=>isHair(r)&&!isShape(r)?HAIR:r),ribbon=r=>r===about.RIBBON
  if(v.clean){tidyPatches(codes,at,r=>r===HAIR,least);tidyPatches(codes,at,isShape,3);flattenLight(codes,at,HEAD,mid);tidyPatches(codes,at,r=>r===HEAD,4)}
  if(v.hairLines&&seams)seamLines()
  else if(v.hairLines)lockLines(codes,rows,{isHair:r=>isHair(r)&&!isShape(r),own:hairRamp,step:overlap,from:lockFrom(v.locks),bare:i=>crown(i%SIZE,i>>6,depth[i])<v.clearTop,least:5})
  if(v.clean){dropCrumbs(codes,at,ribbon,3);for(let i=0;i<N;i++)if(ribbon(rows[i])&&!ribbon(at[i]))rows[i]=at[i];tidyPatches(codes,at,r=>r===HAIR,2)}
  if(v.hairLines){shapeLines(codes,rows,depth,r=>r===about.KNOT,isHair,hairRamp);braidStrands(codes,rows,depth,isBraid,isHair,hairRamp,v.shades);fringeRim(codes,at.map(r=>r===HAIR?hairRamp:r===hairRamp?-1:r),hairRamp,HEAD)}
 }
 const shares=Array(v.shades).fill(0);let filled=0;for(const c of codes)if(c>=0){shares[c&15]++;filled++}
 // ---- Lines. All hair counts as one color here, from the locks to the dark layer below them.
 let lines=new Map
 if(v.outline||v.partLines){
  const main=row=>isHair(row)?HAIR:row,parts=new Map,part=row=>{const r=main(row);if(!parts.has(r)){const base=ramps[r][mid],name=about.name(r);parts.set(r,{id:name+base,name,base,row:r})}return parts.get(r)}
  const met=new Map,border=(a,b)=>{const key=a<<8|b;if(!met.has(key))met.set(key,borderOf(...[a,b].map(r=>({name:about.name(r),limb:limb(r),torso:about.torso(r)}))));return met.get(key)}
  const near=new Map,shadeIn=i=>{const c=codes[i],r=rampOf[main(rows[i])];if(c>>4===r)return c&15;const k=c*1e3+r;if(!near.has(k)){const px=colorOf(c),off=numbers[r].map(q=>q.reduce((s,n,j)=>s+Math.abs(n-px[j]),0));near.set(k,off.indexOf(Math.min(...off)))}return near.get(k)}
  const drawn=drawLines({rows,depth,normals,color:i=>colorOf(codes[i])},{part,level:i=>places[shadeIn(i)],piece:row=>isHair(row)?'hair':limb(row),hair:row=>isShape(row)?2:isHair(row)?1:0,face:HEAD,
   lighter:i=>{const k=shadeIn(i);return k<mid?rampOf[main(rows[i])]*16+k+1:null},border,shown:at=>v[at],cool,reds:v.warmSkin},{outline:v.outline,around:v.around,partLines:v.partLines,dark:v.lineDark,most:v.lineColors,step:v.lineStep})
  lines=drawn.lines;for(const [i,c] of drawn.lifted)codes[i]=c
 }
 // ---- Colors. All colors that this character can have, whatever the pose or direction, become one small palette.
 const seen=new Set,palette=v.small?characterPalette(about.worn.filter(r=>r>=0).map(r=>({name:about.name(r),colors:ramps[r]})).filter(r=>{const k=r.colors.join();return !seen.has(k)&&seen.add(k)}),v.most,v.alike):null
 const inPalette=h=>palette?.of.get(h)??h,hex=c=>inPalette(ramps[c>>4][c&15]),shown=new Map,used=new Set,data=new Uint8ClampedArray(N*4)
 // What a line is compared with: the pixels beside it that are no line. Lines between parts do not look at the outline, so it never changes them.
 const beside=(i,own)=>NEXT[i].filter(j=>codes[j]>=0&&!(own?lines.get(j)?.at:lines.has(j)))
 for(let i=0;i<N;i++){
  const line=lines.get(i),level=line?.at?v[levelOf(line.at)]:0;let c
  if(codes[i]<0&&!line)continue // An outline around the figure lies on empty pixels.
  if(!line)c=hex(codes[i])
  else if(level)c=strongLine(ramps[about.inkRow(line.p)],levelShade(level,mid),inPalette,beside(i,true).filter(j=>codes[j]>>4===rampOf[line.p.row]).map(j=>hex(codes[j])))
  else if(palette)c=lineShade(line.ink,ramps[about.inkRow(line.p)],palette,beside(i,!!line.at).map(j=>hex(codes[j])));else c=line.ink
  const key=String(c);if(!shown.has(key))shown.set(key,typeof c==='string'?rgb(c):c);const px=shown.get(key);used.add(px.join());data.set(px,i*4);data[i*4+3]=255
 }
 return {data,rows,codes,seams:!!seams,depth,normals,mask,lines,palette:palette?.colors??null,used,shares:shares.map(n=>n/(filled||1))}
 // The lines between locks from the 3D hair. A place of a seam is in view if nothing lies clearly in front of it.
 function seamLines(){
  const lock=r=>isHair(r)&&!isShape(r),many=Math.ceil(seams.length*v.locks/100)
  drawSeams(codes,seams.slice(0,many),{own:hairRamp,free:i=>lock(rows[i])&&NEXT[i].every(j=>rows[j]>=0),seen:(x,y,far)=>{
   const a=Math.floor(x*K),b=Math.floor(y*K);if(a<1||b<1||a>W-2||b>W-2||crown(x-.5,y-.5,far)<v.clearTop)return false
   for(const q of [b*W+a,b*W+a-1,b*W+a+1,(b-1)*W+a,(b+1)*W+a])if(lock(rowsAt[q])&&raw[flip(q)*4+3]>far-.9*v.zoom)return true
   return false}})
 }
 // How far pixel i lies over its neighbor j, to the right or below, in sprite pixels. Below zero, j is the upper one. The surface itself
 // falls away on a round head, so its own slope is taken off, and only the step between the two is left. A groove between them counts too.
 function overlap(i,j){
  const by=j===i+1?1:W,side=by===1?W:1,start=(i>>6)*K*W+i%SIZE*K,last=2*K-1,at=k=>raw[flip(k)*4+3];let sum=0,deep=0,n=0
  for(let lane=0;lane<K;lane++){
   const p=start+lane*side,falls=[],d=[];let ok=true
   for(let k=0;k<=last;k++){const q=p+k*by;if(rowsAt[q]<0){ok=false;break}d.push(at(q));if(k&&rowsAt[q]===rowsAt[q-by])falls.push(d[k]-d[k-1])}
   if(!ok||!falls.length)continue
   falls.sort((a,b)=>a-b);const slope=falls[falls.length>>1],off=d.map((z,k)=>z-d[0]-slope*k);sum+=off[last];deep+=Math.max(...off)-Math.max(0,off[last]);n++
  }
  if(!n)return 0
  return Math.abs(sum)>=deep?sum/n:sum<0?-deep/n:deep/n
 }
 // A pixel that hangs on by one side only is a burr on the outline.
 function dropBurrs(){const burrs=[];for(let i=0;i<N;i++)if(codes[i]>=0&&NEXT[i].filter(j=>codes[j]>=0).length<=1)burrs.push(i);for(const i of burrs)codes[i]=rows[i]=points[i]=-1}
 // Patches smaller than the limit join the most similar patch next to them, of the same material if they can.
 function joinSpecks(limit,skip=()=>false){
  const apart=(a,b)=>{const p=colorOf(a),q=colorOf(b);return Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])+Math.abs(p[2]-q[2])}
  for(let size=1;size<limit;size++){
   const seen=new Uint8Array(N)
   for(let i=0;i<N;i++){
    if(codes[i]<0||seen[i]||skip(rows[i]))continue
    const code=codes[i],patch=patchOf(i,AROUND,j=>codes[j]===code,seen);if(patch.length>size)continue
    let best=-1,score=1e9;for(const p of patch)for(const j of NEXT[p])if(codes[j]>=0&&codes[j]!==code){const s=apart(codes[j],code)+(rows[j]===rows[i]?0:1000);if(s<score){score=s;best=j}}
    if(best>=0){const c=codes[best],r=rows[best];for(const p of patch){codes[p]=c;rows[p]=r}}
   }
  }
 }
}
