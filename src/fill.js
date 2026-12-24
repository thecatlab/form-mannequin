// Decides which pixels of the 64 by 64 sprite are filled, by how much of each one the shape covers. Looking at the middle point
// alone, a pixel that is more than half covered can stay empty.
// rows: the material of every point that was read, W by W from the top left, -1 where empty.
const SIZE=64,N=SIZE*SIZE,LIMB=6 // The widest limb, in sprite pixels.
// The covered part of every sprite pixel, 0 to 1.
export function covered(rows,W){
 const K=W/SIZE,part=new Float32Array(N);for(let y=0,p=0;y<W;y++){const line=(y/K|0)*SIZE;for(let x=0;x<W;x++,p++)if(rows[p]>=0)part[line+(x/K|0)]++}
 for(let i=0;i<N;i++)part[i]/=K*K
 return part
}
// least: the part of a pixel that has to be covered.
export function fillMask(rows,W,part,least){
 const mask=new Uint8Array(N);for(let i=0;i<N;i++)mask[i]=+(part[i]>0&&part[i]>=least)
 widths(rows,W,part,mask,least);gaps(part,mask,least);return mask
}
// A limb 2.7 pixels wide becomes 3, not 2 or 4, wherever its two sides happen to fall between the pixels.
// Wide shapes, such as the head, go by area alone, so their two sides stay alike.
// It only takes a weaker side away. Nothing below the threshold is ever filled, and two sides that are covered alike
// are treated alike.
function widths(rows,W,part,mask,least){
 const K=W/SIZE
 let above=[]
 for(let y=0;y<SIZE;y++){
  const at=x=>x<0||x>=SIZE?0:part[y*SIZE+x],sides=[]
  for(let x=0;x<SIZE;x++){
   if(at(x)<.02)continue
   // One shape: up to an empty pixel, or to the narrowest point between two shapes that nearly touch.
   let end=x;while(at(end+1)>=.02&&!(at(end+1)<.5&&at(end+2)>at(end+1)&&at(end)>at(end+1)))end++
   const from=x,to=end;x=at(end+1)>=.02?end+1:end
   if(part.subarray(y*SIZE+from,y*SIZE+to+1).reduce((a,b)=>a+b,0)>LIMB)continue
   // Only where the shape runs through the whole row. At a tip, a pixel is filled by its area alone.
   let through=true;for(let v=0;v<K&&through;v++){let any=false;for(let u=from*K;u<(to+1)*K&&!any;u++)any=rows[(y*K+v)*W+u]>=0;through=any}
   if(!through)continue
   let left=-1,right=-1;for(let q=from;q<=to;q++)if(at(q)>.97){if(left<0)left=q;right=q}
   if(left<0){left=from;for(let q=from;q<=to;q++)if(at(q)>at(left))left=q;right=left}
   let rest=left===right&&at(left)<=.97?at(left)-1:0;for(let q=from;q<left;q++)rest+=at(q);for(let q=right+1;q<=to;q++)rest+=at(q)
   let more=Math.max(0,Math.floor(rest+1-least+1e-6)),a=left,b=right,side=0;const before=above.find(s=>s.from<=to&&s.to>=from)?.side||0
   while(more-->0){
    const l=a>from?at(a-1):0,r=b<to?at(b+1):0;if(Math.max(l,r)<.1)break
    // Nearly equal sides follow the row above, so the edge does not zigzag.
    const goLeft=Math.abs(l-r)<.12&&before&&more===0?before<0:l>r
    if(goLeft&&l>0){a--;side=-1}else{b++;side=1}
   }
   const even=left-a+b-right===1&&Math.abs(at(left-1)-at(right+1))<.12
   for(let q=from;q<left;q++)if(q<a&&!(even&&q===left-1))mask[y*SIZE+q]=0
   for(let q=right+1;q<=to;q++)if(q>b&&!(even&&q===right+1))mask[y*SIZE+q]=0
   sides.push({from,to,side:left-a===b-right?0:side})
  }
  above=sides
 }
}
// A narrow gap is open or closed, without lone pixels in it, and an edge has no notch or bump one pixel tall.
function gaps(part,mask,least){
 const old=mask.slice(),on=(x,y)=>x>=0&&y>=0&&x<SIZE&&y<SIZE&&old[y*SIZE+x]>0
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
  const i=y*SIZE+x,left=on(x-1,y),right=on(x+1,y),up=on(x,y-1),down=on(x,y+1)
  if(!old[i]){if(up&&down&&(left||right)&&part[i]>=least||left&&right&&(up||down)&&part[i]>=least)mask[i]=1}
  else if(!up&&!down&&left&&right&&part[i]<.9&&on(x-1,y-1)&&on(x+1,y-1)&&on(x-1,y+1)&&on(x+1,y+1))mask[i]=0
  else if(!up&&!down&&left!==right&&part[i]<.5)mask[i]=0
 }
}
// The body part that every filled pixel belongs to, where its middle is empty. group(row) tells which part a row is of.
export function owners(rows,W,mask,group){
 const K=W/SIZE,mid=K>>1,out=new Map,open=i=>mask[i]&&rows[((i>>6)*K+mid)*W+i%SIZE*K+mid]<0
 const share=i=>{const m=new Map,x0=i%SIZE*K,y0=(i>>6)*K;for(let y=y0;y<y0+K;y++)for(let x=x0;x<x0+K;x++){const r=rows[y*W+x];if(r>=0){const g=group(r);m.set(g,(m.get(g)||0)+1)}}return m}
 for(let i=0;i<N;i++){
  if(!open(i))continue
  // Between two parts, the pixels above and below have a say too, so a closed gap gets one color all along.
  const total=share(i);if(total.size>1)for(const j of [i-SIZE,i+SIZE])if(j>=0&&j<N&&open(j))for(const [g,n] of share(j))if(total.has(g))total.set(g,total.get(g)+n)
  if(total.size)out.set(i,[...total].sort((a,b)=>b[1]-a[1])[0][0])
 }
 return out
}
