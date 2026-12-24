// Clean pixel lines, after "Constructing Lines and Curves in Pixel Art" by Brandon James Greer. Steps in a mixed order, such as
// 2, 3, 1, 3, are jaggies. A straight slope repeats one step length; a curve gets steadily shorter steps, then longer ones along the
// other side. The same goes for the outside of the figure and for the borders between two colors.
import {NEXT} from './tidy'
const SIZE=64,N=SIZE*SIZE,STRAIGHT=6,REACH=11
// move: how far a pixel may stray from what the 3D shape covers, 0 to 100. bump: dents and bumps up to this many pixels are leveled.
const MOVE=50,BUMP=2
// ---- How uneven a border is. The border runs along the pixel edges, with the shape on its right. Its straight parts are the steps.
// The part of the picture that is looked at is copied to a small grid first, 1 where the shape is, with an empty rim around it.
const SPAN=68,STEP=[1,SPAN,-1,-SPAN],grid=new Uint8Array(SPAN*SPAN),seen=new Uint8Array(SPAN*SPAN*4),runs=new Int16Array(4096),ways=new Uint8Array(4096)
// The two cells ahead of a corner, on the left and on the right, for each direction.
const LEFT=[-SPAN,0,-1,-SPAN-1],RIGHT=[0,-1,-SPAN-1,-SPAN]
const cost={sum:0,count:0,bumps:0}
let wide=0,high=0
function copy(label,g,x0,y0,x1,y1){wide=x1-x0+1;high=y1-y0+1;for(let y=0;y<=high+1;y++){const to=y*SPAN;grid.fill(0,to,to+wide+2);if(y&&y<=high)for(let x=1,i=(y0+y-1)*SIZE+x0;x<=wide;x++,i++)if(label[i]===g)grid[to+x]=1}}
function unevenness(){
 cost.sum=cost.count=cost.bumps=0;for(let y=1;y<=high+1;y++)seen.fill(0,y*SPAN*4,(y*SPAN+wide+2)*4)
 for(let y=1;y<=high;y++)for(let x=1,at=y*SPAN+1;x<=wide;x++,at++){
  // Start at a top edge that nothing has passed yet.
  if(!grid[at]||grid[at-SPAN]||seen[at*4])continue
  let p=at,d=0,n=0,long=0
  do{
   seen[p*4+d]=1;p+=STEP[d];long++
   const go=grid[p+LEFT[d]]?(d+3)&3:grid[p+RIGHT[d]]?d:(d+1)&3
   if(go!==d){runs[n]=long;ways[n++]=d;long=0;d=go}
  }while(!(p===at&&d===0)&&n<4000)
  if(long)runs[0]+=long
  if(n>4)score(n)
 }
 return cost.sum
}
// A long step sideways counts above zero, a long step up or down below, and the diagonal is zero. Along a good curve this value only
// goes one way; along a straight slope it stays the same. Every small there-and-back is a jag.
const VALUE=Array.from({length:65},(_,l)=>Math.log2(Math.max(1,l)))
function score(n){
 const at=i=>(i+n)%n,turn=i=>(ways[at(i)]-ways[at(i-1)]+4)%4
 let a=NaN,b=NaN
 const first=(()=>{for(let i=0;i<n;i++)if(turn(i)===turn(i+1))return i;return 0})()
 for(let k=0;k<=n;k++){
  const i=at(first+k),l=runs[i],before=runs[at(i-1)],after=runs[at(i+1)]
  if(turn(i)===turn(i+1)){
   // The top of a curve. One that is tiny and only one pixel high is a bump, or a dent.
   if(k<n&&l<3&&Math.min(before,after)===1&&Math.max(before,after)<4){cost.bumps++;if(l<=BUMP){cost.sum+=l===1?2:1.2;cost.count++}}
   a=b=NaN;continue
  }
  // Between longer steps, a single pixel is only the way from one step to the next.
  if(l===1&&(before>1||after>1))continue
  const c=ways[i]%2?-VALUE[l]:VALUE[l]
  // A long straight part between two slopes belongs to the shape. What comes after it is a new turn.
  if(a===a&&b===b){const up=b-a,down=c-b;if(up*down<0){const jag=Math.min(Math.abs(up),Math.abs(down));cost.sum+=jag;if(jag>.4)cost.count++}}
  a=l>=STRAIGHT?NaN:b;b=c
 }
}
const clip=v=>Math.min(SIZE-1,Math.max(0,v))
// May the middle of the grid change sides without cutting the shape in two or closing a gap? at: its place in the grid.
const TURN=[-SPAN,-SPAN+1,1,SPAN+1,SPAN,SPAN-1,-1,-SPAN-1]
function simple(at){let n=0,last=grid[at+TURN[7]];for(const o of TURN){const now=grid[at+o];if(now&&!last)n++;last=now}return n===1}
// Moves pixels from one side of a border to the other as long as that makes it more even. offers(i): [label, how much it strays from
// the 3D shape, 0 to 1]. views(a, b): the shapes whose border changes when a pixel goes from label a to label b. The best move goes first.
function settle(label,offers,views,strength){
 const moved=new Map,price=3.2-2.4*strength/100,need=.75-.55*strength/100,most=.06+.9*MOVE/100,stamp=new Int32Array(N),known=new Map;let now=1
 const gain=(i,to,stray)=>{
  // Nothing changed around this pixel since it was last looked at.
  const key=i*256+to,old=known.get(key);if(old&&old.at>=stamp[i])return old.better-stray*price-need
  const x=i%SIZE,y=i>>6,from=label[i],x0=clip(x-REACH),y0=clip(y-REACH),x1=clip(x+REACH),y1=clip(y+REACH),at=(y-y0+1)*SPAN+x-x0+1;let better=0,bumps=0;const after=[]
  for(const s of views(from,to)){copy(label,s,x0,y0,x1,y1);if(!simple(at)){better=-1e9;break}better+=unevenness();bumps+=cost.bumps;grid[at]=+(to===s);after.push(unevenness());bumps-=cost.bumps}for(const v of after)better-=v
  if(bumps<0)better=-1e9 // Never a new bump or dent.
  known.set(key,{at:now,better});return better-stray*price-need
 }
 const touch=i=>{now++;const x=i%SIZE,y=i>>6;for(let b=clip(y-REACH);b<=clip(y+REACH);b++)stamp.fill(now,b*SIZE+clip(x-REACH),b*SIZE+clip(x+REACH)+1)}
 for(let pass=0;pass<4;pass++){
  const list=[];for(let i=0;i<N;i++)for(const [to,stray] of offers(i))if(stray<=most){const g=gain(i,to,stray);if(g>0)list.push([g,i,to,stray])}
  if(!list.length)break
  list.sort((a,b)=>b[0]-a[0]);let any=false
  for(const [,i,to,stray] of list){if(label[i]===to||moved.has(i)&&moved.get(i)===to||gain(i,to,stray)<=0)continue;if(!moved.has(i))moved.set(i,label[i]);label[i]=to;any=true;touch(i)}
  if(!any)break
 }
 for(const [i,was] of moved)if(label[i]===was)moved.delete(i)
 return moved
}
// ---- 1. The outside of the figure. mask changes in place. part: how much of each pixel the 3D shape covers. least: where filled starts.
// strength: how strongly it is evened out, 0 to 100. Returns the pixels that changed.
export function evenOutline(mask,part,least,strength){
 return settle(mask,i=>part[i]>0&&NEXT[i].some(j=>!mask[j]!==!mask[i])?[[mask[i]?0:1,Math.max(0,mask[i]?part[i]-least:least-part[i])]]:[],()=>[1],strength)
}
// ---- 2. Borders between two materials. group[i]: which one a pixel belongs to, -1 for none. share(i): Map of how many points of each
// lie in the pixel. Returns the pixels that changed; group holds the new material.
export function evenBorders(group,share,strength){
 const known=new Map,shares=i=>{if(!known.has(i))known.set(i,share(i));return known.get(i)}
 return settle(group,i=>{
  if(group[i]<0)return []
  const near=[...new Set(NEXT[i].map(j=>group[j]))].filter(g=>g>=0&&g!==group[i]);if(!near.length)return []
  const s=shares(i),own=s.get(group[i])||0,total=[...s.values()].reduce((a,b)=>a+b,0)||1
  return near.filter(g=>s.get(g)).map(g=>[g,Math.max(0,(own-s.get(g))/total)])
 },(a,b)=>[a,b],strength)
}
