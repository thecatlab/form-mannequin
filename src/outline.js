// Outlines, known among pixel artists as selective outlining. Skin, hair and each piece of clothing get a line in their own color, on
// the last pixel inside the figure, or around it on the first pixel outside. The line has up to five shades: normal, lighter where light touches it, darker in shadow. The light
// is followed along the edge, so a shade holds for a while before it changes, instead of flickering with every patch inside.
// Lines between parts are drawn in the same way where one part lies over another, and where two parts touch. They come first: the outline
// never takes a pixel of theirs, so they look the same with and without it.
import {munsellDarker} from './munsell-shades'
import {rgb} from './shade'
import {AROUND,NEXT,patchOf} from './tidy'
const SIZE=64,N=SIZE*SIZE,SIDE=[[1,0],[-1,0],[0,1],[0,-1]],LEAST=5 // The shortest stretch of one shade, in pixels.
const NORMAL=0,LIT=1,SHADOW=2,SOFT_LIT=3,SOFT_SHADOW=4
// Which shades a line uses, for one to five colors.
const USED=[[],[NORMAL],[NORMAL,SHADOW],[LIT,NORMAL,SHADOW],[LIT,NORMAL,SOFT_SHADOW,SHADOW],[LIT,SOFT_LIT,NORMAL,SOFT_SHADOW,SHADOW]]
// How many fewer colors than set the lines of smaller or calmer things have.
const FEWER={Ribbon:2,Trim:2,Belt:2,Skin:1,Underwear:1,Shoe:1,Sole:1},countOf=(most,name)=>Math.min(5,Math.max(1,most-(FEWER[name]??0)))
const luma=c=>.299*c[0]+.587*c[1]+.114*c[2]
// What is worn on top draws its own edge where two parts meet: hair over the top, the top over the trousers, all of them over skin.
const LAYER={Skin:1,Sole:2,Shoe:2,Underwear:3,Bottom:4,Belt:4,Top:5,Trim:5,Hair:6}
// ---- The edge as closed walks. Every step holds the pixel inside and the one outside of it, -1 beyond the picture.
function walks(solid){
 const DX=[1,0,-1,0],DY=[0,1,0,-1],on=(x,y)=>x>=0&&y>=0&&x<SIZE&&y<SIZE&&solid[y*SIZE+x]>0,seen=new Uint8Array(65*65*4),out=[]
 // Ahead of a corner, on the right and on the left of each direction.
 const right=[[0,0],[-1,0],[-1,-1],[0,-1]],left=[[0,-1],[0,0],[-1,0],[-1,-1]]
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
  if(!on(x,y)||on(x,y-1)||seen[(y*65+x)*4])continue
  const steps=[];let px=x,py=y,d=0
  do{
   seen[(py*65+px)*4+d]=1;const p=px+left[d][0],q=py+left[d][1];steps.push([(py+right[d][1])*SIZE+px+right[d][0],p>=0&&q>=0&&p<SIZE&&q<SIZE?q*SIZE+p:-1]);px+=DX[d];py+=DY[d]
   if(on(px+left[d][0],py+left[d][1]))d=(d+3)%4;else if(!on(px+right[d][0],py+right[d][1]))d=(d+1)%4
  }while(!(px===x&&py===y&&d===0)&&steps.length<9000)
  out.push(steps)
 }
 return out
}
// ---- One shade for every step of a stretch. light: 0 to 1 along it. Stretches shorter than LEAST join the neighbor closer in light.
// count: how many shades there are to choose from.
function shadesAlong(light,round=false,count=3){
 const n=light.length,wide=LEAST*.6,soft=light.map((_,i)=>{let s=0,w=0;const r=Math.ceil(wide*2);for(let k=-r;k<=r;k++){let j=i+k;if(round)j=((j%n)+n)%n;else if(j<0||j>=n)continue;const g=Math.exp(-k*k/(2*wide*wide));s+=light[j]*g;w+=g}return s/w})
 const up=.6,down=.4,middle=(up+down)/2,used=USED[count],pick=v=>v<=down?SHADOW:v>=up?LIT:v<middle-(middle-down)*.35?SOFT_SHADOW:v>middle+(up-middle)*.35?SOFT_LIT:NORMAL,out=soft.map(v=>{const k=pick(v);return used.includes(k)?k:k===SOFT_LIT||k===LIT||k===SOFT_SHADOW||count===1?NORMAL:SHADOW})
 for(let guard=0;guard<n;guard++){
  const runs=[];out.forEach((k,i)=>{const r=runs.at(-1);if(r&&r.k===k)r.to=i;else runs.push({k,from:i,to:i})})
  if(runs.length<2)break
  const first=runs[0],last=runs.at(-1),size=r=>round&&first.k===last.k&&(r===first||r===last)?first.to-first.from+last.to-last.from+2:r.to-r.from+1
  let small=null;for(const r of runs)if(size(r)<LEAST&&(!small||size(r)<size(small)))small=r
  if(!small||round&&runs.length===2&&first.k===last.k)break
  const at=runs.indexOf(small),near=[runs[at-1]??(round?last:null),runs[at+1]??(round?first:null)].filter(r=>r&&r.k!==small.k);if(!near.length)break
  const mean=soft.slice(small.from,small.to+1).reduce((a,b)=>a+b)/(small.to-small.from+1),want={[LIT]:up+.1,[NORMAL]:(up+down)/2,[SHADOW]:down-.1,[SOFT_LIT]:(up+middle)/2,[SOFT_SHADOW]:(down+middle)/2}
  near.sort((a,b)=>Math.abs(want[a.k]-mean)-Math.abs(want[b.k]-mean)||size(b)-size(a));const k=near[0].k
  for(const r of small===first||small===last?(round&&first.k===last.k?[first,last]:[small]):[small])for(let i=r.from;i<=r.to;i++)out[i]=k
 }
 return out
}
// rows, depth and normals: material, distance and direction of every pixel.   color(i): what it looks like now, as [r, g, b].
// part(row): {id, name, base} of a material, base as hex.   level(i): how light a pixel is within its own shades, 0 to 1.
// piece(row): which piece of the body it belongs to.   hair(row): 0 no hair, 1 a lock, 2 a tail, bun or braid.   face: the row of the head.
// border(a, b): which border two rows make, and shown(border): whether it gets a line.
// lighter(i): the next lighter color of a pixel in shadow, or null where it is light enough.
// outline, partLines: which lines to draw.   around: the outline lies outside the figure.   dark: how dark they are, in percent.   most: colors for each line.   step: from how many
// pixels of depth one part lies over another.
// Returns lines, from a pixel to its line color as [r, g, b] with the part it belongs to and, between parts, its border, and lifted, from a pixel to its lighter color.
export function drawLines({rows,depth,normals,color},{part,level,piece,hair,face,lighter,border,shown,cool,reds},{outline,around,partLines,dark,most,step:STEP}){
 const solid=new Uint8Array(N),of=new Array(N),lights=new Float32Array(N),inks=new Map
 for(let i=0;i<N;i++)if(rows[i]>=0){solid[i]=1;of[i]=part(rows[i]);lights[i]=level(i)}
 const DARK=[0,-20,20,-10,10].map(d=>Math.min(95,Math.max(5,dark+d)))
 const ink=(p,k)=>{const key=p.id+k;if(!inks.has(key))inks.set(key,rgb(munsellDarker(p.base,DARK[k],cool,reds)));return inks.get(key)}
 // The light around a pixel, from its own part only.
 const lightAt=i=>{let s=0,w=0;const x=i%SIZE,y=i>>6;for(let b=-2;b<3;b++)for(let a=-2;a<3;a++){const j=(y+b)*SIZE+x+a;if(x+a<0||y+b<0||x+a>=SIZE||y+b>=SIZE||!solid[j]||of[j].id!==of[i].id)continue;const g=1/(1+a*a+b*b);s+=lights[j]*g;w+=g}return s/w}
 const shade=new Map,lifted=new Map
 const give=(i,k,p)=>{const old=shade.get(i);if(old?.at)return;if(!old||luma(ink(p,k))<luma(ink(old.p,old.k)))shade.set(i,{k,p})}
 if(partLines)between()
 if(outline)for(const steps of walks(solid)){
  const way=[];for(const [i,o] of steps){const at=around?o:i;if(at>=0&&way.at(-1)?.at!==at)way.push({at,i})}
  if(!way.length)continue
  if(way.length>1&&way[0].at===way.at(-1).at)way.pop()
  // Start where one part ends and the next begins.
  const same=(a,b)=>of[a.i].id===of[b.i].id;let from=way.findIndex((s,k)=>!same(s,way[(k+way.length-1)%way.length]));const round=from<0;if(round)from=0
  const line=[...way.slice(from),...way.slice(0,from)]
  for(let a=0;a<line.length;){let b=a+1;while(b<line.length&&same(line[b],line[a]))b++
   const bit=line.slice(a,b),ks=shadesAlong(bit.map(s=>lightAt(s.i)),round,countOf(most,of[bit[0].i].name));bit.forEach((s,k)=>give(s.at,ks[k],of[s.i]));a=b}
 }
 const lines=new Map;for(const [i,{k,p,at}] of shade)lines.set(i,{p,ink:ink(p,k),at});return {lines,lifted}
 // ---- Where one piece lies over another, on the piece behind. Over the face the hair carries the line, so the face stays clear.
 // Hair up to THIN pixels wide would vanish under its own line, so there the line lies beside it. owner: whose color such a pixel gets.
 function between(){
  const inner=new Set,met=new Set,owner=new Map,places=new Map,THIN=6,strand=i=>rows[i]>=0&&(hair(rows[i])>0||of[i].name==='Ribbon')
  const wide=i=>{let a=i,b=i;while(a%SIZE&&strand(a-1))a--;while(b%SIZE<SIZE-1&&strand(b+1))b++;return b-a+1}
  // The tips of wide hair are narrow too, so the rows above count as well.
  const thin=i=>[0,1,2,3,4].every(k=>{const j=i-k*SIZE;return j<0||!strand(j)||wide(j)<=THIN})
  // A pixel where several borders come together belongs to the first of them.
  const add=(i,at)=>{inner.add(i);if(!places.has(i))places.set(i,at)}
  for(let i=0;i<N;i++){
   if(!solid[i])continue
   SIDE.forEach(([a,b])=>{
    const x=i%SIZE+a,y=(i>>6)+b,j=y*SIZE+x;if(x<0||y<0||x>=SIZE||y>=SIZE||!solid[j]||rows[i]===rows[j])return
    const at=border(rows[i],rows[j]);if(!shown(at))return
    const li=LAYER[of[i].name],lj=LAYER[of[j].name];if(li&&lj&&li!==lj){if(li>lj){
     const over=li===LAYER.Hair&&rows[j]!==face&&depth[i]<=depth[j]+.5;if(over)met.add(i)
     if(over&&thin(i)){add(j,at);owner.set(j,of[i])}else add(i,at)}return}
    const hi=hair(rows[i]),hj=hair(rows[j]),step=depth[i]-depth[j]
    if(hi&&hj){if(hi!==hj&&step>.2)add(i,at);return} // Tails, buns and braids.
    if(piece(rows[i])===piece(rows[j]))return
    if(hj&&rows[i]===face){add(j,at);return}
    // A steep surface also gets nearer by itself, which is no overlap.
    const climb=normals[i*3+1]*b-normals[i*3]*a,z=normals[i*3+2],slope=climb<=0?0:z<.1?Infinity:climb/z
    if(step-slope>STEP)add(i,at)
   })
  }
  // Hair in shadow is as dark as its line. Where it hangs over the body, such a patch gets one shade lighter, so the line shows.
  let chin=0;for(let i=0;i<N;i++)if(solid[i]&&rows[i]===face)chin=i>>6
  // Lines between strands are one pixel wide, and stay.
  const dim=i=>solid[i]&&hair(rows[i])>0&&lighter(i)!==null,broad=i=>[-1,1].some(a=>[-SIZE,SIZE].some(b=>[a,b,a+b].every(o=>dim(i+o))))
  for(const from of met){
   if(lifted.has(from)||(from>>6)<chin-1)continue
   const patch=[],been=new Set([from]);for(const i of been){const c=lighter(i);if(c!==null&&broad(i))patch.push([i,c]);else if(i!==from)continue
    for(const j of NEXT[i])if(!been.has(j)&&(j>>6)>=chin-1&&dim(j)&&broad(j))been.add(j)}
   if(patch.length>=8)for(const [i,c] of patch)lifted.set(i,c)
  }
  // One pixel wide: the pixel inside a corner goes. Specks of one or two are no line.
  const on=(x,y)=>x>=0&&y>=0&&x<SIZE&&y<SIZE&&inner.has(y*SIZE+x)
  for(const i of [...inner]){const x=i%SIZE,y=i>>6;if(on(x-1,y)===on(x+1,y)||on(x,y-1)===on(x,y+1))continue;const a=on(x+1,y)?1:-1,b=on(x,y+1)?1:-1;if(!on(x-a,y-b)&&!on(x+a,y+b))inner.delete(i)}
  const seen=new Uint8Array(N);for(const i of [...inner])if(!seen[i]){const run=patchOf(i,AROUND,j=>inner.has(j),seen);if(run.length<3)for(const k of run)inner.delete(k)}
  // A pixel of the body shut in between hair and its line reads as dirt.
  if(shown('hairBody'))for(let i=0;i<N;i++)if(solid[i]&&!inner.has(i)&&!strand(i)&&rows[i]!==face){const by=NEXT[i].filter(j=>solid[j]&&(strand(j)||owner.has(j)&&inner.has(j)));if(by.length>2){add(i,'hairBody');owner.set(i,owner.get(by.find(j=>owner.has(j)))??of[by.find(j=>of[j].name==='Hair')]??of[i])}}
  // A line is darker than what it is drawn on, where its part has a second color.
  for(const i of inner){const p=owner.get(i)??of[i];shade.set(i,{k:countOf(most,p.name)===1||!met.has(i)&&!owner.has(i)&&luma(ink(of[i],NORMAL))<luma(color(i))*.8?NORMAL:SHADOW,p,at:places.get(i)})}
 }
}
