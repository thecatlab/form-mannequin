// Gives hair weight. Every lock hangs on a line of points. Where it lies on the skull it moves with the head; below that it falls to
// the ground whichever way the head leans, trails behind quick moves, keeps its length and rests on the head, the body and the arms.
// Standing at ease it has exactly the shape it was drawn in. An animation is worked out once, as a loop, so a frame always looks the same.
import {Matrix4,Vector3} from 'three'
import {FIGURES} from './figures'
const {hypot,min,max,abs,floor,round,ceil}=Math,STEP=1/60
// The ways to swing, the first one to start with.
//  calm  how soon a swing dies down: low swings past its place a few times     lift  how much sooner it follows up and down
//  far   how far it may fly aside, and rise how far up, for each unit of hair
export const SWINGS={
 bouncy:{name:'Bouncy',about:'Lively: tips fly out and swing past before they settle',calm:.5,lift:1.35,far:.62,rise:.24},
 realistic:{name:'Realistic',about:'Calm: hair trails a little and settles at once',calm:1.3,lift:1.7,far:.38,rise:.1},
}
export const SWING_START='bouncy'
// ---- How far a point is from a body part, looked up in a grid that is filled once.
const join=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25},CELL=.75,grids={}
const BOX={Head:[-11,-3,-11,11,19,11],Neck:[-5,-4,-5,5,6,5],Torso:[-11,-4,-8,11,17,9],Pelvis:[-9,-8,-8,9,5,8]}
function grid(kind,part){
 return grids[kind+part]??=(()=>{
  const both=FIGURES[kind].volumes[part].filter(v=>!v.cut&&!v.line&&(part!=='Head'||v.reach>1.7)).flatMap(v=>v.at[0]>.01?[v,{...v,d:(x,y,z)=>v.d(-x,y,z)}]:[v])
  const [x0,y0,z0,x1,y1,z1]=BOX[part],n=[x1-x0,y1-y0,z1-z0].map(v=>ceil(v/CELL)+1),data=new Float32Array(n[0]*n[1]*n[2])
  for(let i=0,c=0;i<n[0];i++)for(let j=0;j<n[1];j++)for(let k=0;k<n[2];k++){let d=1e3;for(const v of both)d=join(d,v.d(x0+i*CELL,y0+j*CELL,z0+k*CELL),v.k);data[c++]=d}
  return {n,data,x0,y0,z0}
 })()
}
// Distance and slope at a place, in G. Outside the grid nothing is near.
const G=[0,0,0]
function look({n,data,x0,y0,z0},x,y,z){
 x=(x-x0)/CELL;y=(y-y0)/CELL;z=(z-z0)/CELL;const i=floor(x),j=floor(y),k=floor(z);if(i<0||j<0||k<0||i>=n[0]-1||j>=n[1]-1||k>=n[2]-1)return 1e3
 const a=x-i,b=y-j,c=z-k,s=n[2],r=n[1]*s,o=i*r+j*s+k,A=1-a,B=1-b,C=1-c,d0=data[o],d1=data[o+1],d2=data[o+s],d3=data[o+s+1],d4=data[o+r],d5=data[o+r+1],d6=data[o+r+s],d7=data[o+r+s+1]
 G[0]=((d4-d0)*B*C+(d5-d1)*B*c+(d6-d2)*b*C+(d7-d3)*b*c)/CELL;G[1]=((d2-d0)*A*C+(d3-d1)*A*c+(d6-d4)*a*C+(d7-d5)*a*c)/CELL;G[2]=((d1-d0)*A*B+(d3-d2)*A*b+(d5-d4)*a*B+(d7-d6)*a*b)/CELL
 return A*(B*(d0*C+d1*c)+b*(d2*C+d3*c))+a*(B*(d4*C+d5*c)+b*(d6*C+d7*c))
}
// ---- One moment of the body: the head's hair socket, the solid parts and the joints of the arms, seen from the ground it stands on.
const SOLID=['Head','Neck','Torso','Pelvis'],ARMS=[['R upper arm','R forearm',2.1],['L upper arm','L forearm',2.1],['R forearm','R hand',1.8],['L forearm','L hand',1.8]],BONES=['R upper arm','L upper arm','R forearm','L forearm','R hand','L hand']
const place=new Matrix4(),size=new Matrix4()
export function moment(man){
 man.root.updateMatrixWorld(true);const {x,z}=man.root.scale;place.copy(man.root.matrixWorld).invert().premultiply(size.makeScale(x,man.tall,z))
 const of=o=>new Matrix4().multiplyMatrices(place,o.matrixWorld).elements.slice()
 return [of(man.sockets.Head),...SOLID.slice(1).map(n=>of(man.parts[n])),...BONES.map(n=>of(man.pivots[n]).slice(12,15))].flat()
}
const JOINT=n=>64+BONES.indexOf(n)*3,m4=new Matrix4(),v3=new Vector3()
const inverse=(m,o,out)=>{m4.fromArray(m,o).invert();for(let i=0;i<16;i++)out[i]=m4.elements[i];return out}
// ---- The hanging points of one hairstyle on one body.
function hanging({strands},rest,kind){
 const M=rest,list=[],world=p=>{const [x,y,z]=p;return [M[0]*x+M[4]*y+M[8]*z+M[12],M[1]*x+M[5]*y+M[9]*z+M[13],M[2]*x+M[6]*y+M[10]*z+M[14]]}
 const solids=solidsAt(rest,kind)
 for(const s of strands){
  const at=s.points.map(world),n=at.length
  // What is drawn closer to the body than hair can lie, or inside it, may stay there.
  let sum=0;const long=at.map((p,i)=>i?max(1e-3,hypot(...p.map((v,k)=>v-at[i-1][k]))):0)
  // down: how much hair there is between a point and where the line is fixed.
  list.push({...s,n,long,down:long.map((l,i)=>i>s.pin?sum+=l:0),room:at.map(p=>solids.map((f,w)=>w<SOLID.length||s.arms!==false?min(s.room??.8,f(p[0],p[1],p[2])):-1e3)),
   way:at.map((p,i)=>i?p.map((v,k)=>v-at[i-1][k]):[0,0,0]),x:new Float32Array(n*3),old:new Float32Array(n*3),goal:new Float32Array(n*3)})
 }
 return list
}
// Distance to every solid part at a moment. Leaves the way out in P.
const P=[0,0,0]
function solidsAt(M,kind){
 const parts=SOLID.map((name,q)=>{
  const g=grid(kind,name),o=q*16,I=inverse(M,o,new Float32Array(16)),wide=hypot(M[o],M[o+1],M[o+2])
  return (x,y,z)=>{const d=look(g,I[0]*x+I[4]*y+I[8]*z+I[12],I[1]*x+I[5]*y+I[9]*z+I[13],I[2]*x+I[6]*y+I[10]*z+I[14]);if(d>50)return d
   const a=I[0]*G[0]+I[1]*G[1]+I[2]*G[2],b=I[4]*G[0]+I[5]*G[1]+I[6]*G[2],c=I[8]*G[0]+I[9]*G[1]+I[10]*G[2],l=hypot(a,b,c)||1;P[0]=a/l;P[1]=b/l;P[2]=c/l;return d*wide}
 }),build=hypot(M[16],M[17],M[18])
 return [...parts,...ARMS.map(([from,to,r])=>{
  const a=JOINT(from),b=JOINT(to),ax=M[a],ay=M[a+1],az=M[a+2],dx=M[b]-ax,dy=M[b+1]-ay,dz=M[b+2]-az,l2=dx*dx+dy*dy+dz*dz||1
  return (x,y,z)=>{x-=ax;y-=ay;z-=az;const t=min(1,max(0,(x*dx+y*dy+z*dz)/l2));x-=dx*t;y-=dy*t;z-=dz*t;const d=hypot(x,y,z)||1e-3;P[0]=x/d;P[1]=y/d;P[2]=z/d;return d-r*build}
 })]
}
// Puts a point of a line at x, y, z, as far from the one before it as it always is, and out of everything solid.
function reach(line,o,long,x,y,z,solids,room){
 for(let pass=0;pass<2;pass++){
  const dx=x-line[o-3],dy=y-line[o-2],dz=z-line[o-1],q=long/(hypot(dx,dy,dz)||1);x=line[o-3]+dx*q;y=line[o-2]+dy*q;z=line[o-1]+dz*q
  for(let w=0;w<solids.length;w++){if(room[w]<-99)continue;const d=solids[w](x,y,z)-room[w];if(d<0){x-=P[0]*d;y-=P[1]*d;z-=P[2]*d}}
 }
 line[o]=x;line[o+1]=y;line[o+2]=z
}
// ---- Plays the loop and returns, for every frame, where all points are on the head. frames: [{ms, body}] with body from moment().
export function swing(style,kind,rest,frames,how=SWING_START){
 const {calm,lift,far:aside,rise}=SWINGS[how]
 const list=hanging(style,rest,kind),total=frames.reduce((n,f)=>n+f.ms,0),R0=inverse(rest,0,new Float32Array(16)),out=frames.map(()=>null),now=new Float32Array(rest.length)
 // The body moves on in the last moments before a new frame, then holds still. The hair is taken a little after that.
 const starts=[];frames.reduce((t,f)=>(starts.push(t),t+f.ms),0);const take=frames.map((f,i)=>starts[i]+min(f.ms*.45,140))
 const bodyAt=t=>{t=((t%total)+total)%total;let i=frames.length-1;while(starts[i]>t)i--;const f=frames[i],g=frames[(i+1)%frames.length],go=min(110,f.ms*.6),k=max(0,(t-starts[i]-f.ms+go)/go),e=k*k*(3-2*k);for(let q=0;q<now.length;q++)now[q]=f.body[q]+(g.body[q]-f.body[q])*e;return now}
 const warm=ceil(min(total*2,max(1500,total*.5))/1000/STEP),first=-warm
 const D=new Float32Array(9),turn=new Float32Array(9)
 for(let step=first,next=0;next<frames.length;step++){
  const t=step*STEP*1000,M=bodyAt(t),solids=solidsAt(M,kind)
  // How the head has turned since it stood at ease, and that turn without its leaning.
  for(let r=0;r<3;r++)for(let c=0;c<3;c++)turn[c*3+r]=M[r]*R0[c*4]+M[4+r]*R0[c*4+1]+M[8+r]*R0[c*4+2]
  const fx=turn[6],fz=turn[8],fl=hypot(fx,fz)||1,sy=fx/fl,cy=fz/fl;D[0]=cy;D[2]=-sy;D[4]=1;D[6]=sy;D[8]=cy
  for(const s of list){
   const {x,old,goal,n,pin,points,way,long,flex,rate,room}=s
   for(let i=0;i<n;i++){
    const o=i*3
    if(i<=pin){const [a,b,c]=points[i];for(let r=0;r<3;r++)old[o+r]=x[o+r]=goal[o+r]=M[r]*a+M[4+r]*b+M[8+r]*c+M[12+r];continue}
    // Where this point would come to rest if the body stood still now: below the one before it, on whatever is in the way.
    const [a,b,c]=way[i],f=flex[i];reach(goal,o,long[i],goal[o-3]+(turn[0]*a+turn[3]*b+turn[6]*c)*(1-f)+(D[0]*a+D[6]*c)*f,goal[o-2]+(turn[1]*a+turn[4]*b+turn[7]*c)*(1-f)+b*f,goal[o-1]+(turn[2]*a+turn[5]*b+turn[8]*c)*(1-f)+(D[2]*a+D[8]*c)*f,solids,room[i])
    if(step===first){for(let r=0;r<3;r++)old[o+r]=x[o+r]=goal[o+r];continue}
    // It swings to that place, the tip later than the root, and stiff hair at once. Up and down it follows sooner, as its weight pulls it.
    const w=rate*(1+1.4*(1-(i-pin)/(n-1-pin)))*STEP,to=[0,0,0]
    for(let r=0;r<3;r++){const q=r===1?w*lift:w,k=min(.9,q*q),go=k+(1-k)*(1-f)**2,p=x[o+r],v=p+(p-old[o+r])*max(0,1-calm*q);to[r]=v+(goal[o+r]-v)*go;old[o+r]=p}
    // Its weight keeps it from flying far off, least of all upward.
    const far=s.down[i],side=hypot(to[0]-goal[o],to[2]-goal[o+2]),most=far*aside,cut=side>most?most/side:1;to[0]=goal[o]+(to[0]-goal[o])*cut;to[2]=goal[o+2]+(to[2]-goal[o+2])*cut;to[1]=min(goal[o+1]+far*rise,to[1])
    reach(x,o,long[i],to[0],to[1],to[2],solids,room[i])
   }
  }
  while(next<frames.length&&t>=take[next]){
   const I=inverse(frames[next].body,0,new Float32Array(16))
   out[next++]=list.map(({x,n})=>{const p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=x[i*3],b=x[i*3+1],c=x[i*3+2];for(let r=0;r<3;r++)p[i*3+r]=I[r]*a+I[4+r]*b+I[8+r]*c+I[12+r]}return p})
  }
 }
 return out
}
// ---- Bends the mesh along its lines. shape: one frame of swing(), or null for the shape it was drawn in.
const a3=new Vector3(),b3=new Vector3(),c3=new Vector3()
export function bend(geometry,shape){
 const d=geometry.userData.sway,at=geometry.attributes.position,to=geometry.attributes.normal
 d.at??=at.array.slice();d.to??=to.array.slice();at.array.set(d.at);to.array.set(d.to);at.needsUpdate=to.needsUpdate=true
 if(!shape)return
 // Every point of a line turns from its old direction to its new one.
 const moves=d.strands.map(({points,pin},s)=>{const p=shape[s],n=points.length;return points.map((q,i)=>{
  if(i<pin)return null
  const lo=max(0,i-1)*3,hi=min(n-1,i+1);a3.fromArray(points[hi]).sub(b3.fromArray(points[lo/3])).normalize();b3.set(p[hi*3]-p[lo],p[hi*3+1]-p[lo+1],p[hi*3+2]-p[lo+2]).normalize()
  c3.crossVectors(a3,b3);const w=1+a3.dot(b3),l=hypot(c3.x,c3.y,c3.z,w)||1;return [c3.x/l,c3.y/l,c3.z/l,w/l,q[0],q[1],q[2],p[i*3],p[i*3+1],p[i*3+2]]
 })})
 const turn=(m,v)=>{const [x,y,z,w]=m,tx=2*(y*v.z-z*v.y),ty=2*(z*v.x-x*v.z),tz=2*(x*v.y-y*v.x);v.set(v.x+w*tx+y*tz-z*ty,v.y+w*ty+z*tx-x*tz,v.z+w*tz+x*ty-y*tx)}
 const {hold,u}=d,A=at.array,N=to.array
 for(let i=0;i<hold.length;i++){
  if(hold[i]<0)continue
  const line=moves[hold[i]],k=min(line.length-1,floor(u[i])),f=u[i]-k,one=line[k],two=f>.01?line[min(line.length-1,k+1)]:null;if(!one&&!two)continue
  let px=0,py=0,pz=0,nx=0,ny=0,nz=0
  for(const [m,w] of two?[[one,1-f],[two,f]]:[[one,1]]){
   v3.set(A[i*3],A[i*3+1],A[i*3+2]);c3.set(N[i*3],N[i*3+1],N[i*3+2])
   if(m){v3.x-=m[4];v3.y-=m[5];v3.z-=m[6];turn(m,v3);v3.x+=m[7];v3.y+=m[8];v3.z+=m[9];turn(m,c3)}
   px+=v3.x*w;py+=v3.y*w;pz+=v3.z*w;nx+=c3.x*w;ny+=c3.y*w;nz+=c3.z*w
  }
  const l=hypot(nx,ny,nz)||1;A[i*3]=px;A[i*3+1]=py;A[i*3+2]=pz;N[i*3]=nx/l;N[i*3+1]=ny/l;N[i*3+2]=nz/l
 }
}
