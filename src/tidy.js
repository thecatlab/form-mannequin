// Rules for hair, face and clothes in the finished sprite. Each works on a pixel's material and its color.
// rows: the material of every pixel, -1 where empty. codes: its color as ramp * 16 + shade, 0 for the darkest shade.
const SIZE=64,N=SIZE*SIZE,SIDE=[[1,0],[-1,0],[0,1],[0,-1]],RING=[-1,0,1].flatMap(b=>[-1,0,1].filter(a=>a||b).map(a=>[a,b]))
const NEXT=[],AROUND=[];for(let i=0;i<N;i++)for(const [out,ways] of [[NEXT,SIDE],[AROUND,RING]])out.push(ways.flatMap(([a,b])=>{const x=i%SIZE+a,y=(i>>6)+b;return x<0||y<0||x>=SIZE||y>=SIZE?[]:[y*SIZE+x]}))
export {NEXT,AROUND}
// All pixels that hang together with i. near: NEXT for sides only, AROUND for corners too.
export function patchOf(i,near,same,seen){const patch=[i];seen[i]=1;for(let k=0;k<patch.length;k++)for(const j of near[patch[k]])if(!seen[j]&&same(j)){seen[j]=1;patch.push(j)}return patch}
const top=votes=>[...votes].sort((a,b)=>b[1]-a[1])[0][0],vote=(votes,k)=>votes.set(k,(votes.get(k)||0)+1)
const ramp=code=>code>>4,shade=code=>code&15
// Pixel artists shade in a few large patches. A patch of fewer pixels than least joins the shade around it.
export function tidyPatches(codes,rows,wanted,least){
 for(let size=1;size<least;size++){
  const seen=new Uint8Array(N)
  for(let i=0;i<N;i++){
   if(seen[i]||rows[i]<0||!wanted(rows[i]))continue
   const row=rows[i],code=codes[i],patch=patchOf(i,NEXT,j=>rows[j]===row&&codes[j]===code,seen);if(patch.length>size)continue
   const votes=new Map;for(const p of patch)for(const j of NEXT[p])if(rows[j]===row&&codes[j]!==code)vote(votes,codes[j])
   if(votes.size){const to=top(votes);for(const p of patch)codes[p]=to}
  }
 }
}
// One or two pixels alone on top of a wide row are a pimple on the outline of the head, not a lock. counts(i): is it hair?
export function flattenCrown(mask,counts){
 for(let y=0;y<SIZE-1;y++)for(let x=0;x<SIZE;x++){
  const on=(a,b)=>a>=0&&a<SIZE&&b>=0&&mask[b*SIZE+a]>0;if(!on(x,y)||on(x-1,y))continue
  let end=x;while(on(end+1,y))end++
  if(end-x>1||[...Array(end-x+3)].some((_,k)=>on(x-1+k,y-1))||!counts(y*SIZE+x))continue
  let a=x,b=end;if(!on(a,y+1))continue;while(on(a-1,y+1))a--;while(on(b+1,y+1))b++
  if(b-a-(end-x)>=5)for(let k=x;k<=end;k++)mask[y*SIZE+k]=0
 }
}
// Under a hairstyle only corners of the light on the forehead are left. The face takes its plain color there.
export function flattenLight(codes,rows,row,mid){for(let i=0;i<N;i++)if(rows[i]===row&&shade(codes[i])>mid)codes[i]+=mid-shade(codes[i])}
// The lower edge of the hair over the face gets the next darker shade, a thin rim that keeps a fringe apart from the skin.
export function fringeRim(codes,rows,hair,face){for(let i=0;i<N-SIZE;i++)if(rows[i]===hair&&rows[i+SIZE]===face&&ramp(codes[i])===hair&&shade(codes[i])>1)codes[i]--}
// Where one lock lies over another, the pixel of the lower one gets the next darker shade, or two where the step is deep. own: the
// ramp of the locks. step(i,j): how far one of two neighbors lies over the other in sprite pixels, below zero if j is the upper one.
// from: the smallest step that gets a line. A line is judged as a whole, by its mean step, so it never falls apart into dots.
// bare(i): is it on the top of the head, which stays free?   Lines shorter than least are left out.
export function lockLines(codes,seenRows,{isHair,own,step,from,bare,least}){
 // Near a parting many thin ends meet. A pixel without company takes the lock most of its neighbors belong to.
 const rows=Array.from(seenRows)
 for(let pass=0;pass<3;pass++){
  const old=rows.slice()
  for(let i=0;i<N;i++){if(!isHair(old[i]))continue;const votes=new Map;for(const j of AROUND[i])if(isHair(old[j]))vote(votes,old[j]);if((votes.get(old[i])||0)<3&&votes.size)rows[i]=top(votes)}
 }
 // How much of each lock is seen in one piece. Slivers draw no line.
 const size=new Uint16Array(N),line=new Uint8Array(N),been=new Uint8Array(N),seen=new Uint8Array(N),pairs=new Map
 for(let i=0;i<N;i++)if(!been[i]&&isHair(rows[i])){const p=patchOf(i,NEXT,j=>rows[j]===rows[i],been);for(const j of p)size[j]=p.length}
 for(let i=0;i<N;i++)if(isHair(rows[i])&&size[i]>9)for(const j of [i+1,i+SIZE])if(j<N&&size[j]>9&&(j!==i+1||j%SIZE)&&isHair(rows[j])&&rows[j]!==rows[i]){
  const s=step(i,j),k=s<0?i:j,key=Math.min(rows[i],rows[j])*256+Math.max(rows[i],rows[j]);if(!pairs.has(key))pairs.set(key,new Map)
  const steps=pairs.get(key);steps.set(k,Math.max(steps.get(k)||0,Math.abs(s)))
 }
 for(const steps of pairs.values()){
  const done=new Uint8Array(N)
  for(const i of steps.keys())if(!done[i]){const patch=patchOf(i,AROUND,j=>steps.has(j),done);if(patch.reduce((s,p)=>s+steps.get(p),0)/patch.length>=from)for(const p of patch)if(!bare(p))line[p]=Math.max(line[p],steps.get(p)>1.2?2:1)}
 }
 for(let i=0;i<N;i++)if(line[i]&&!seen[i]){const patch=patchOf(i,AROUND,j=>line[j],seen);if(patch.length>=least)for(const p of patch)if(ramp(codes[p])===own)codes[p]-=Math.min(shade(codes[p]),line[p])}
}
// Buns and tails are shapes of their own. Each gets a closed line where it lies over other hair.
export function shapeLines(codes,seen,depth,isShape,isHair,own){
 // Single pixels that stick out of the shape or are missing from its edge are evened out first, so the line runs round.
 const rows=Array.from(seen),knot=rows.find(isShape);if(knot===undefined)return
 for(let pass=0;pass<2;pass++){const old=rows.slice();for(let i=SIZE;i<N-SIZE;i++){if(!isHair(old[i]))continue;const n=AROUND[i].filter(j=>isShape(old[j])).length;if(isShape(old[i])?n<3:n>4)rows[i]=isShape(old[i])?-2:knot}}
 // What shows of the dark layer inside the shape takes the color most of its neighbors in the shape have.
 for(let i=0;i<N;i++)if(isShape(rows[i])&&!isShape(seen[i])){const votes=new Map;for(const j of AROUND[i])if(isShape(seen[j]))vote(votes,codes[j]);if(votes.size)codes[i]=top(votes)}
 const line=[];for(let i=0;i<N;i++)if(isHair(seen[i])&&!isShape(rows[i])&&NEXT[i].some(j=>isShape(rows[j])&&depth[i]>depth[j]))line.push(i)
 for(const i of line){const s=shade(codes[i]);if(ramp(codes[i])===own&&s)codes[i]-=s>2?2:1}
}
// The strands of a braid are too small to be scaled down. The model says where the braid lies and how the light falls on it. The
// strands are drawn on that band pixel by pixel: three pixels wide, a slanted line between them, light on top, a dark line below.
export function braidStrands(codes,rows,depth,isBraid,isHair,own,count){
 const last=count-1,get=i=>ramp(codes[i])===own?shade(codes[i]):-1,set=(i,at)=>codes[i]=own*16+Math.min(last,Math.max(0,at))
 // In every column the run of the braid that is closest to the eye.
 const runs=[]
 for(let x=0;x<SIZE;x++){let best=null;for(let y=0;y<SIZE;y++){if(!isBraid(rows[y*SIZE+x]))continue;const from=y;while(y+1<SIZE&&isBraid(rows[(y+1)*SIZE+x]))y++;const near=depth[(from+y>>1)*SIZE+x];if(y>from&&(!best||near<best.near))best={x,from,to:y,near}}if(best)runs.push(best)}
 if(runs.length<6)return
 // Even borders: one column alone never steps out of the band.
 for(const side of ['from','to']){const v=runs.map(r=>r[side]);runs.forEach((r,k)=>{if(k&&k<v.length-1)r[side]=[v[k-1],v[k],v[k+1]].sort((a,b)=>a-b)[1]})}
 const middle=runs[0].x+runs.at(-1).x+1>>1,high=runs[runs.length>>1].from
 // The light along the braid, in broad steps.
 const light=runs.map(({x,from,to})=>{let s=0;for(let y=from;y<=to;y++)s+=Math.max(0,get(y*SIZE+x));return s/(to-from+1)}),base=runs.map((_,k)=>{const near=light.slice(Math.max(0,k-2),k+3);return Math.min(last-1,Math.max(1,Math.round(near.reduce((a,b)=>a+b)/near.length)))})
 runs.forEach(({x,from,to},k)=>{
  const b=base[k],dark=Math.max(b>1?1:0,b-2)
  for(let y=from;y<=to;y++){const slant=(((x-middle+y-high)%4)+4)%4;set(y*SIZE+x,slant===0?(y===from?b-1:dark):y===from||slant===1&&y===from+1?b+1:b)}
  const under=(to+1)*SIZE+x,over=(from-1)*SIZE+x
  if(to<SIZE-1&&isHair(rows[under]))set(under,dark)
  if(from&&isHair(rows[over])&&get(over)>0)set(over,get(over)-1)
 })
}
// A single pixel of a small thing, such as a ribbon, reads as dirt. It takes the color of a neighbor of another material.
export function dropCrumbs(codes,rows,wanted,least){
 const seen=new Uint8Array(N)
 for(let i=0;i<N;i++){
  if(seen[i]||!wanted(rows[i]))continue
  const patch=patchOf(i,AROUND,j=>wanted(rows[j]),seen);if(patch.length<least)for(const p of patch){const j=NEXT[p].find(j=>rows[j]>=0&&!wanted(rows[j]));if(j!==undefined){codes[p]=codes[j];rows[p]=rows[j]}}
 }
}
