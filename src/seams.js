// The lines between locks, taken from the 3D hair. A seam is the place where one lock comes out from under another. All seams of a
// hairstyle are found once, on the hair at rest, and stay fixed to its locks. A picture only looks where they are now and which of them
// can be seen, so they stay the same lines in every frame and from every side.
import {AROUND} from './tidy'
const {sqrt,min,max,abs,round,floor,ceil,PI,atan2}=Math,SIZE=64,N=SIZE*SIZE
// ---- Finding them. The hair is spread out flat: across is the turn around the head, down is the way from the top to the widest place
// and from there straight down, and the height is the distance from the head.
const CENTER=[0,8,-.3],TURNS=280,HIGH=70,ROWS=150,DROP=.34,RING=9,LAST=7 // RING: points around a lock, the first LAST+1 of them across its top.
let out=0 // How far from the head the last place was.
function lay(x,y,z){
 x-=CENTER[0];y-=CENTER[1];z-=CENTER[2];const flat=sqrt(x*x+z*z),turn=(atan2(x,z)/(2*PI)+1)%1*TURNS,down=round(y>=0?atan2(flat,y)/(PI/2)*HIGH:HIGH-y/DROP)
 out=y>=0?sqrt(x*x+y*y+z*z):flat;return down<0||down>=ROWS?-1:down*TURNS+round(turn)%TURNS
}
const far=(a,b)=>sqrt((a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2),mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const length=line=>line.reduce((s,o,i)=>i?s+far(o.p,line[i-1].p):0,0)
const STEP=.25,SOFT=5,APART=2,FULL=9 // Between the points of a seam, how many of them on each side it is smoothed over, how close two seams may be, and from where on one is far from another.
// rest: the points of the hair as it was drawn. index: its faces. lockOf: the lock of every point, -1 for other hair and -2 for
// ribbons, tails and buns. locks: {id, base, rings}, its first point and how many rings it has. Returns seams, the clearest first:
// {line: [{k, r, c, off}], step}. A point lies between the four corners from point k on, r along the lock and c across, moved by off.
export function findSeams({rest,index,lockOf,locks}){
 const P=k=>[rest[k*3],rest[k*3+1],rest[k*3+2]],high=new Float32Array(TURNS*ROWS).fill(-1),who=new Int16Array(TURNS*ROWS).fill(-3)
 for(let f=0;f<index.length;f+=3){
  const id=lockOf[index[f]];if(id===-2)continue
  const a=index[f]*3,b=index[f+1]*3,c=index[f+2]*3,ax=rest[a],ay=rest[a+1],az=rest[a+2],bx=rest[b]-ax,by=rest[b+1]-ay,bz=rest[b+2]-az,cx=rest[c]-ax,cy=rest[c+1]-ay,cz=rest[c+2]-az
  const n=max(1,ceil(sqrt(max(bx*bx+by*by+bz*bz,cx*cx+cy*cy+cz*cz,(bx-cx)**2+(by-cy)**2+(bz-cz)**2))/.17))
  for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const u=i/n,v=j/n,q=lay(ax+bx*u+cx*v,ay+by*u+cy*v,az+bz*u+cz*v);if(q>=0&&out>high[q]){high[q]=out;who[q]=id}}
 }
 const runs=[]
 for(const lock of locks){
  const {id,base,rings}=lock,rows=[];for(let ring=0;ring<=rings-1;ring+=.125){const r=min(rings-2,floor(ring));rows.push(Array.from({length:LAST+1},(_,c)=>mix(P(base+r*RING+c),P(base+(r+1)*RING+c),ring-r)))}
  for(const side of [-1,1]){
   let run=[],gap=0;const end=()=>{if(run.length)runs.push(run);run=[];gap=0}
   for(let ring=0;ring<=rings-1;ring+=.125){
    const row=rows[ring*8],at=j=>{const c=min(LAST-1,floor(j));return mix(row[c],row[c+1],j-c)}
    // Toward this side, the last place where the lock lies on top. Past it there has to be another lock, or it is a border of the hair.
    let last=null;for(let j=LAST/2;j>=0&&j<=LAST;j+=side*.1){const p=at(j),q=lay(...p);if(q>=0&&who[q]===id&&out>high[q]-.2)last={p,j}}
    let found=null
    if(last){
     const {p,j}=last,b=at(min(LAST,max(0,j-side))),l=far(p,b)||1,next=k=>lay(...p.map((v,i)=>v+(v-b[i])/l*k)),past=next(.8),inside=next(-.8),here=lay(...p)
     if(past>=0&&who[past]!==id&&who[past]>-3)found={p,lock,ring,j,step:inside<0?0:abs(high[inside]-high[past])+max(0,(high[inside]+high[past])/2-high[here])}
    }
    if(found){run.push(found);gap=0}else if(run.length&&++gap>8)end()
   }
   end()
  }
 }
 // Points at even distances, with the small steps of the search smoothed away.
 const even=run=>{
  const line=[];let to=0,way=0;run.forEach((o,i)=>{if(i)way+=far(o.p,run[i-1].p);if(way>=to){line.push(o);to=way+STEP}})
  let p=line.map(o=>o.p);for(let pass=0;pass<2;pass++)p=p.map((_,i)=>{const w=min(SOFT,i,p.length-1-i),near=p.slice(i-w,i+w+1);return [0,1,2].map(c=>near.reduce((s,q)=>s+q[c],0)/near.length)})
  return line.map((o,i)=>({...o,p:p[i]}))
 }
 const clear=s=>s.long*(.4+s.step),order=list=>list.sort((a,b)=>clear(b)-clear(a)),made=line=>({line,long:length(line),step:line.reduce((s,o)=>s+o.step,0)/line.length})
 // Both locks see the seam between them, so every seam is found twice. What runs right beside a clearer one is left out.
 const kept=[];for(const {line} of order(runs.map(run=>made(even(run))))){
  const add=[];let part=[];const put=()=>{if(length(part)>=4)add.push(made(part));part=[]}
  for(const o of line)if(kept.some(k=>k.line.some(q=>abs(q.p[0]-o.p[0])<APART&&abs(q.p[1]-o.p[1])<APART&&far(q.p,o.p)<APART)))put();else part.push(o)
  put();kept.push(...add)
 }
 // Spread over the whole head: what lies far from the seams before it comes earlier, so that few lines are not all on one side.
 const spread=[],left=kept.map(s=>({s,near:FULL}));while(left.length){
  let best=0;const worth=({s,near})=>sqrt(clear(s))*min(near,FULL);left.forEach((o,i)=>{if(worth(o)>worth(left[best]))best=i})
  const [{s}]=left.splice(best,1);spread.push(s);for(const o of left)for(const k of [.25,.5,.75])for(const q of s.line)o.near=min(o.near,far(q.p,o.s.line[floor(o.s.line.length*k)].p))
 }
 return spread.map(({line,step})=>({step,line:line.map(({p,lock:{base,rings},ring,j})=>{
  const r=min(rings-2,floor(ring)),c=min(LAST-1,floor(j)),k=base+r*RING+c,o={k,r:ring-r,c:j-c},q=on(P,o);return {...o,off:p.map((v,i)=>v-q[i])}
 })}))
}
const on=(P,{k,r,c})=>mix(mix(P(k),P(k+1),c),mix(P(k+RING),P(k+RING+1),c),r)
// Where the seams are in the picture now, as lists of [x, y, depth] in sprite pixels. points: the hair as it hangs in this frame.
export function seamsNow(seams,points,matrix,zoom){
 const P=k=>[points[k*3],points[k*3+1],points[k*3+2]],m=matrix
 return seams.map(({line})=>line.map(o=>{const [a,b,c]=on(P,o),x=a+o.off[0],y=b+o.off[1],z=c+o.off[2];return [32+(m[0]*x+m[4]*y+m[8]*z+m[12])*zoom,32-(m[1]*x+m[5]*y+m[9]*z+m[13])*zoom,-(m[2]*x+m[6]*y+m[10]*z+m[14])*zoom]}))
}
// ---- Drawing them, one pixel wide, a shade darker than the hair they cross.
const LEAST=4,LONG=7 // Shorter lines are left out. A line that others cut in pieces keeps the longest one, and more only if they are long too, or it would look dashed.
// seams: from seamsNow, the clearest first. seen(x,y,depth): is this place of a seam in view?   free(i): may pixel i hold a line?
export function drawSeams(codes,seams,{seen,free,own}){
 const taken=new Int16Array(N).fill(-1)
 seams.forEach((line,id)=>{
  const parts=[];let way=[],miss=0
  const put=()=>{
   // A line goes from pixel to pixel over their corners, so it never gets two pixels wide in a bend.
   for(let k=1;k<way.length-1;k++){const a=way[k-1],c=way[k+1];if(abs(a%SIZE-c%SIZE)===1&&abs((a>>6)-(c>>6))===1)way.splice(k--,1)}
   // Between two lines there is always hair to see. The clearer one stays.
   const pieces=[];let part=[];const add=()=>{if(part.length)pieces.push(part);part=[]}
   for(const p of way)if(free(p)&&AROUND[p].every(j=>taken[j]<0||taken[j]===id))part.push(p);else add()
   add();way=[];parts.push(...pieces)
  }
  for(const [x,y,depth] of line){
   if(seen(x,y,depth)){const p=floor(y)*SIZE+floor(x);if(way.at(-1)!==p)way.push(p);miss=0}else if(way.length&&++miss>4)put()
  }
  put()
  const most=max(0,...parts.map(p=>p.length));for(const p of parts)if(p.length>=max(LEAST,p.length===most?0:LONG))for(const i of p)taken[i]=id
 })
 for(let i=0;i<N;i++)if(taken[i]>=0&&codes[i]>>4===own&&codes[i]&15)codes[i]--;else taken[i]=-1
 return taken
}
