// Builds a hairstyle straight onto the surface of the head, so it fits every head. Hair is made the way 3D artists make it:
// flat, pointed locks that overlap and flow from a parting, over a dark layer close to the skull that shows in the gaps.
// Neighboring locks have materials of their own, so the sprite can draw a line where one lies over the other.
// Places on the head are written as [turn, reach, lift]. turn: 0 is the front, 90 his left, 180 the back, in degrees.
// reach: 0 is the top of the head, 1 its widest ring, and every .125 beyond that hangs one unit lower. lift: how far off the skin.
import * as T from 'three'
import {FIGURES} from './figures'
import {ease} from './sculpt'
const {hypot,min,max,abs,sin,cos,PI}=Math,rad=PI/180,CENTER=[0,8,-.3]
// For a pixel of the sprite and its depth: how many degrees it is from the top of the head, seen from the middle of the head.
export function crownView(head,camera,zoom){
 const to=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,head.matrixWorld).invert(),p=new T.Vector3
 return (x,y,depth)=>{p.set((x-31.5)/zoom,(31.5-y)/zoom,-depth/zoom).applyMatrix4(to);const a=p.x-CENTER[0],b=p.y-CENTER[1],c=p.z-CENTER[2];return Math.atan2(hypot(a,c),b)/rad}
}
const join=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25}
// ---- The bare head without its ears, and points on it.
const heads={}
function headShape(kind){
 return heads[kind]??=(()=>{
  const list=FIGURES[kind].volumes.Head.filter(v=>v.reach>1.7),both=list.flatMap(v=>v.at[0]>.01?[v,{...v,d:(x,y,z)=>v.d(-x,y,z)}]:[v])
  const skin=(x,y,z)=>{let d=1e3;for(const v of both)d=join(d,v.d(x,y,z),v.k);return d}
  // Along a ray from the middle, the place where the skin is lift away.
  const out=(dx,dy,dz,lift)=>{let a=0,b=26;for(let i=0;i<26;i++){const m=(a+b)/2;skin(CENTER[0]+dx*m,CENTER[1]+dy*m,CENTER[2]+dz*m)<lift?a=m:b=m}return (a+b)/2}
  // in: how much hanging hair closes toward the neck, per unit.
  function on(turn,reach,lift=0,close=.035){
   const a=turn*rad,el=max(0,1-reach)*PI/2,r=out(sin(a)*cos(el),sin(el),cos(a)*cos(el),lift),c=r*cos(el)
   if(reach<=1)return [CENTER[0]+sin(a)*c,CENTER[1]+sin(el)*r,CENTER[2]+cos(a)*c]
   const drop=(reach-1)*8,k=1-close*drop*min(1,drop/4);return [CENTER[0]+sin(a)*r*k,CENTER[1]-drop,CENTER[2]+cos(a)*r*k]
  }
  // The same for any direction from the middle of the head.
  const ray=(d,lift)=>{const r=out(...d,lift);return d.map((v,i)=>CENTER[i]+v*r)}
  const E=.15,slope=(x,y,z)=>{const g=[skin(x+E,y,z)-skin(x-E,y,z),skin(x,y+E,z)-skin(x,y-E,z),skin(x,y,z+E)-skin(x,y,z-E)],l=hypot(...g)||1;return g.map(v=>v/l)}
  return {skin,on,ray,slope}
 })()
}
// ---- Meshes. A piece: {points, normals, faces, row}. Rows: 0 to LOCKS-1 are locks, then the dark layer, the ribbon,
// buns and tails, and a braid around the head.
export const LOCKS=7,DEEP=LOCKS,TIE=LOCKS+1,KNOT=LOCKS+2,BRAID=LOCKS+3,HAIR_ROWS=LOCKS+4
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)}
const spline=(points,n)=>{const c=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal');return Array.from({length:n+1},(_,i)=>c.getPoint(i/n).toArray())}
const along=(list,t)=>{const s=t*(list.length-1),i=min(list.length-2,s|0);return list[i]+(list[i+1]-list[i])*ease(0,1,s-i)}
// Turns the faces outward, the way the points look. All faces of a piece run the same way round.
function facing({points,normals,faces,row,...more}){
 let sum=0;for(let f=0;f<faces.length;f+=3){const [a,b,c]=[0,1,2].map(k=>points[faces[f+k]]);sum+=dot(cross(add(b,a,-1),add(c,a,-1)),normals[faces[f]])}
 if(sum<0)for(let f=0;f<faces.length;f+=3)[faces[f+1],faces[f+2]]=[faces[f+2],faces[f+1]]
 return {points,normals,faces,row,...more}
}
// A flat lock along a line. out(p): away from what it lies on. big(p): the round form the light sees first. form: how much.
// slim(p): how much thinner it is there, 0 to 1. ground(q): the place on the skin below it, if its inside should reach that far.
const ACROSS=8
function ribbon(line,wide,thick,row,{out,big=out,form=.4,hug=null,slim=()=>0,ground=()=>null}){
 const n=line.length-1,points=[],normals=[],faces=[]
 for(let i=0;i<=n;i++){
  const p=line[i],t=unit(add(line[min(n,i+1)],line[max(0,i-1)],-1)),up=out(p),s=unit(cross(up,t)),w=max(.04,along(wide,i/n)),h=max(.03,min(thick*(1-slim(p)),w*.75))
  for(let j=0;j<=ACROSS;j++){
   const under=j===ACROSS,a=PI*j/(ACROSS-1),x=under?0:-cos(a),y=under?-.35:sin(a);let q=add(p,s,w*x),o=up
   if(hug){const [moved,dir]=hug(q,p);q=moved;o=dir}
   const m=unit(add(o.map(v=>v*max(.12,y)/h),s,x/w)),b=big(q),e=under?o.map(v=>-v):unit(m.map((v,k)=>v*(1-form)+b[k]*form))
   points.push(under&&ground(q)||add(q,o,h*y));normals.push(e)
  }
 }
 // Both borders of a lock belong to the dark layer: a thin line that sets it apart from its neighbors.
 const R=ACROSS+1,rim=[];for(let i=0;i<n;i++)for(let j=0;j<R;j++){const a=i*R+j,b=i*R+(j+1)%R;(row!==DEEP&&(j===0||j===ACROSS-2)?rim:faces).push(a,b,a+R,b,b+R,a+R)}
 const flip=facing({points,normals,faces:[...faces],row}).faces[1]!==faces[1],turned=list=>{if(flip)for(let f=0;f<list.length;f+=3)[list[f+1],list[f+2]]=[list[f+2],list[f+1]];return list}
 const strand={points:line},hold=points.map((_,i)=>[strand,i/R|0]),lock={};return [{points,normals,faces:turned(faces),row,hold,lock,rings:n+1},{points,normals,faces:turned(rim),row:DEEP,hold,lock}]
}
// An egg. axis: its long way, r: [along, side, deep], up: which way deep looks.
function egg(at,axis,r,up,row,big=null,form=.35){
 const A=unit(axis),S=unit(cross(up,A)),U=cross(A,S),points=[],normals=[],faces=[],I=8,J=12
 for(let i=0;i<=I;i++)for(let j=0;j<J;j++){
  const a=PI*i/I,b=2*PI*j/J,c=[cos(a),sin(a)*cos(b),sin(a)*sin(b)],put=(x,y,z)=>[0,1,2].map(k=>A[k]*x+S[k]*y+U[k]*z)
  const n=unit(put(c[0]/r[0],c[1]/r[1],c[2]/r[2])),b2=big?.(at);points.push(add(at,put(c[0]*r[0],c[1]*r[1],c[2]*r[2])));normals.push(b2?unit(n.map((v,k)=>v*(1-form)+b2[k]*form)):n)
  if(i<I){const p=i*J+j,q=i*J+(j+1)%J;faces.push(p,q,p+J,q,q+J,p+J)}
 }
 return facing({points,normals,faces,row,middle:at})
}
// Hangs pieces on a line of their own, so they swing as one, like a tail. A solid piece, such as a bead of a plait, stays in shape.
function hangOn(line,pieces,more={}){
 const strand={points:line,tail:true,...more},near=p=>{let b=1e9,o=0;line.forEach((q,i)=>{const e=hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(e<b){b=e;o=i}});return o}
 return pieces.flat(3).map(p=>{const whole=p.middle&&near(p.middle);return {...p,hold:p.points.map(whole!==undefined?()=>[strand,whole]:p.hold?(_,i)=>[strand,near(p.hold[i][0].points[p.hold[i][1]])]:v=>[strand,near(v)])}})
}
// How far hair stands off the skull before any lock is laid: over the top, the forehead, the sides and the back.
export const VOLUME={top:1.9,front:.45,side:2,back:1.6}
export function tools(kind,volume={}){
 const bare=headShape(kind),{skin,slope}=bare,V={...VOLUME,...volume},puff=([x,y,z])=>V.top*max(0,y)**2+V.side*x*x+(z>0?V.front:V.back)*z*z+V.side*max(0,-y)**2
 const ray=(d,lift)=>bare.ray(d,lift+puff(d)),on=(turn,reach,lift=0,fill=1)=>{const a=turn*rad,e=max(0,1-reach)*PI/2;return bare.on(turn,reach,lift+puff([sin(a)*cos(e),sin(e),cos(a)*cos(e)])*fill,.018)}
 const away=p=>unit([p[0]-CENTER[0],(p[1]-CENTER[1])*.8,p[2]-CENTER[2]]);let count=0
 // Below the widest part of the head hair hangs, so it looks outward, not down like the jaw, and keeps its light.
 const hanging=p=>{const n=slope(...p),k=ease(8.5,4.5,p[1]);return unit([n[0],n[1]*(1-k)+.12*k,n[2]])}
 const next=()=>count++%LOCKS
 // Hair does not fall straight down from the widest part of the head. It follows the cheek, just far enough off to cover the ear, with
 // its tip almost on the skin, and at the back it follows the skull in to the nape. Hair that goes on past the chin stays a little
 // further out, so it falls in one line, and comes to rest on the back. At the temples it closes in from higher up, or it would stand
 // off beside the face like the rim of a hat. Locks keep a little of their own distance there, so they still lie over one another.
 const cling=(p,gap=1,far=false,s=0)=>{
  const turn=abs(Math.atan2(p[0],p[2]-CENTER[2]))/rad,behind=ease(98,128,turn),k=1-ease(6.4+2.6*(1-behind),10+4.5*(1-behind),p[1]);if(k<=0)return p
  const low=3.2-1.4*behind,y=max(p[1],low),want=far?gap:(gap*(.4+.6*ease(3.4,5,p[1]))+.14*max(0,skin(...p)-gap))*(1-ease(.6,.97,s))*(1-behind)+gap*(1-.7*ease(.55,1,s))*behind;let [x,,z]=p
  for(let i=0;i<4;i++){const off=skin(x,y,z)-want;if(off<=0)break;const n=slope(x,y,z),l=hypot(n[0],n[2])||1;x-=n[0]/l*off;z-=n[2]/l*off}
  return [p[0]+(x-p[0])*k,p[1],p[2]+(z-p[2])*k]
 }
 // Over the forehead all hair lies flatter, so it does not stand out like the peak of a cap.
 const flat=p=>{const turn=abs(Math.atan2(p[0],p[2]-CENTER[2]))/rad,k=.55*(1-ease(45,80,turn))*(1-ease(11.5,14.5,p[1])),off=skin(...p)-.12;return k>0&&off>0?add(p,slope(...p),-off*k):p}
 // The tip of a fringe lies on the forehead. s: how far along the lock.
 const lay=(p,s)=>{const off=skin(...p)-.12;if(off<=0)return p;const n=slope(...p);return add(p,n,-off*ease(.3,.95,s))}
 // The way from place to place over the head, as directions, then straight down where it hangs.
 const dirOf=([turn,reach])=>{const a=turn*rad,e=max(0,1-reach)*PI/2;return [sin(a)*cos(e),sin(e),cos(a)*cos(e)]}
 function route(places,lift,n){
  const legs=[];for(let i=1;i<places.length;i++){const a=dirOf(places[i-1]),b=dirOf(places[i]),angle=Math.acos(min(1,max(-1,dot(a,b)))),drop=[places[i-1],places[i]].map(p=>max(0,p[1]-1)*8);legs.push({a,b,angle,drop,long:angle*9+abs(drop[1]-drop[0])})}
  const [side,down]=places.at(-1),far=down>2.3,brow=down<1?1-ease(60,86,abs(side)):0,total=legs.reduce((s,l)=>s+l.long,0)
  return Array.from({length:n+1},(_,i)=>{
   let s=i/n*total,k=0;while(k<legs.length-1&&s>legs[k].long)s-=legs[k++].long
   const {a,b,angle,drop,long}=legs[k],t=min(1,s/(long||1)),turning=angle*9/(long||1),u=min(1,turning?t/turning:1),v=drop[0]||turning<.02?t:turning>=1?0:max(0,(t-turning)/(1-turning)),w=drop[0]?t:u
   const d=angle<1e-3?a:unit(a.map((c,q)=>c*sin((1-w)*angle)+b[q]*sin(w*angle))),l=along(lift,i/n),fall=drop[0]+(drop[1]-drop[0])*v,p=ray(d,max(-.2,l));if(fall>0){const close=1-.018*min(fall,7)*min(1,fall/4);p[0]=CENTER[0]+(p[0]-CENTER[0])*close;p[2]=CENTER[2]+(p[2]-CENTER[2])*close;p[1]-=fall}
   return brow?lay(flat(p),i/n*brow+(1-brow)*.3):cling(flat(p),far?1.2:.7,far,far?0:i/n)
  })
 }
 // Keeps the edges of a wide lock on the round head.
 const hug=(q,p)=>{const o=slope(...p),near=skin(...p);if(near>3.5+V.back||p[1]<5)return [q,hanging(p)];const g=slope(...q),d=max(-1.6,min(1.6,skin(...q)-near));return [add(q,g,-d),g]}
 // Beside the face a lock is thinner, and its inside reaches the skin, so nothing shows between the hair and the cheek.
 const beside=p=>{const turn=abs(Math.atan2(p[0],p[2]-CENTER[2]))/rad;return ease(40,62,turn)*(1-ease(10,13.5,p[1]))*(1-ease(112,140,turn))}
 const ground=q=>{const off=skin(...q);return beside(q)>.3&&q[1]>1.5&&off>0&&off<3.2?add(q,slope(...q),-off-.15):null}
 const smooth=line=>line.map((p,i)=>i&&i<line.length-1?p.map((v,k)=>(v*2+line[i-1][k]+line[i+1][k])/4):p)
 const t={skin,on,ray,slope,next,
  // A lock over the head. via: [turn, reach] from root to tip.
  lock:(via,w,{lift=.9,tip=.35,root=.35,thick=1.1,end=.05,start=.5,form=.55,row=next(),n=20}={})=>{
   const line=smooth(smooth(route(via,[root,lift,lift,(lift+tip)/2,tip],n)));return ribbon(line,[w*start,w*.95,w,w*.78,end].map(v=>v*1.16),thick,row,{out:p=>slope(...p),big:hanging,hug,form,slim:p=>.42*beside(p),ground})},
  // A free lock through points in space, lying on something round at the middle c.
  wisp:(points,wide,{c=null,thick=.8,form=.35,row=next(),n=16}={})=>ribbon(spline(points,n),wide,thick,row,{out:c?p=>unit(add(p,c,-1)):away,form,big:c?p=>unit(add(p,c,-1)):away}),
  // Closes the place where the locks start. at: [turn, reach].
  crown:(at,r=2.3,lift=.75)=>{const p=t.on(...at,lift),n=slope(...p);return egg(p,n,[.45,r,r],unit(cross(n,[1,0,.01])),0,p=>n,.6)},
  // Closes gaps between locks that are pulled together, in the color of the hair.
  fill:(edge,lift=.7)=>t.cap(lift,a=>edge(a)*.86,0),
  // A spike that stands up from the head. lean: added to its direction.
  spike:(a,r,long,w,lean=[0,0,0])=>{const p=t.on(a,r,0),n=slope(...p),d=unit(add(n,lean)),e=unit(add(d,[0,-.12,0]));return t.wisp([p,add(p,d,long*.5),add(add(p,d,long*.5),e,long*.5)],[w,w*.95,w*.6,.05],{c:add(p,[0,-9,0]),thick:1.3,n:10,form:.45})},
  egg:(at,axis,r,{up=[0,0,1],row=next(),big=null,form}={})=>egg(at,axis,r,up,row,big,form),
  // A bundle of locks around one line, ending in points. Its locks count as one, so in the sprite a line runs around the whole tail.
  tail:(points,wide,{locks=5,n=18,turn=0,row=KNOT}={})=>{
   const line=spline(points,n),out=[]
   out.push(ribbon(line.slice(0,-3),wide.map(w=>w*.7),2,row,{out:p=>away(p),form:.2}))
   for(let k=0;k<locks;k++){
    const a=2*PI*k/locks+turn,long=n-(k%2)*3,path=[]
    for(let i=0;i<=long;i++){const d=unit(add(line[min(n,i+1)],line[max(0,i-1)],-1)),s=unit(cross(abs(d[1])>.95?[0,0,1]:[0,1,0],d)),u=cross(d,s),w=along(wide,i/n)*(1-.75*ease(.6,1,i/long));path.push(add(add(line[i],s,cos(a)*w*.45),u,sin(a)*w*.45))}
    const spine=p=>{let b=1e9,o=null;for(const q of line){const e=hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(e<b){b=e;o=q}}return unit(add(p,o,-1))}
    out.push(ribbon(path,[...wide.slice(0,-1).map(w=>w*.62),wide.at(-2)*.4,.05],.9,row,{out:spine,big:p=>unit(add(spine(p),away(p),.8)),form:.45}))
   }
   return hangOn(line,out)
  },
  // Pieces that hang on one line through these points.
  hang:(points,n,pieces,more)=>hangOn(spline(points,n),pieces,more),
  // A plait of three: leaves that lean in from the left and the right by turns. face: the way it looks.
  plait:(points,w,{count:c=6,face=null,least=.7}={})=>{
   const line=spline(points,c*4),out=[]
   for(let i=0;i<c;i++){
    const at=line[i*4+2],d=unit(add(line[i*4+4],line[i*4],-1)),up=face??away(at),s=unit(cross(up,d)),side=i%2?1:-1,r=w*(1-(1-least)*i/(c-1)),step=hypot(...add(line[i*4+4],line[i*4],-1))
    out.push(egg(add(at,s,side*r*.36),add(d.map(v=>v*.9),s,-side*.75),[max(step*1.02,r*.95),r*.6,r*.72],up,i%2?1:4,away,.3))
   }
   return out
  },
  // A braid worn around the head like a wreath. at(turn): [reach, lift]. Fat strands that all lean the same way over a round core,
  // which closes the gaps. In the sprite its strands are drawn by braidStrands in tidy.js.
  wreath:(at,w,{count:c=14,lean=1.1,long=.85,thin=.42,deep=.6,core=.4}={})=>{
   const place=a=>t.on(a,...at(a)),out=[],n=72,line=Array.from({length:n+1},(_,i)=>place(360*i/n))
   for(let i=0;i<c;i++){const a=360*i/c,p=place(a),d=add(place(a+180/c),place(a-180/c),-1),up=slope(...p),s=unit(cross(up,d));out.push(egg(p,add(unit(d),s,lean),[hypot(...d)*long,w*thin,w*deep],up,BRAID,null))}
   const points=[],normals=[],faces=[],R=8
   for(let i=0;i<=n;i++){const p=line[i],d=unit(add(line[(i+1)%n],line[(i+n-1)%n],-1)),up=slope(...p),s=unit(cross(up,d));for(let j=0;j<R;j++){const a=2*PI*j/R,m=add(up.map(v=>v*sin(a)),s,cos(a));points.push(add(add(p,s,cos(a)*w*core*1.5),up,sin(a)*w*core));normals.push(m);if(i<n){const q=i*R+j,r=i*R+(j+1)%R;faces.push(q,r,q+R,r,r+R,q+R)}}}
   return [...out,facing({points,normals,faces,row:BRAID})]
  },
  // A ball of hair with a lock wound around it, one shape in the sprite as well.
  bun:(at,r,{up=away(at),row=KNOT}={})=>{
   const s=unit(cross(up,[0,0,1])),f=cross(up,s),out=[egg(at,up,[r*.8,r*.86,r*.86],f,row)],ring=(from,to,h0,h1,w)=>t.wisp(Array.from({length:9},(_,i)=>{const k=i/8,a=(from+(to-from)*k)*rad,h=h0+(h1-h0)*k,q=Math.sqrt(max(0,1-h*h))*r*.88;return add(add(add(at,s,cos(a)*q),f,sin(a)*q),up,h*r*.82)}),[.25,w,w,.2],{c:at,thick:r*.3,row})
   out.push(ring(-20,170,-.5,-.05,r*.42),ring(150,350,-.5,-.05,r*.42),ring(40,250,-.05,.45,r*.42),ring(220,430,0,.5,r*.42),ring(60,300,.55,.95,r*.36));return out
  },
  // Ribbons.
  tie:(at,axis,r,long=.5)=>egg(at,axis,[long,r,r],abs(axis[1])>.8?[0,0,1]:[0,1,0],TIE),
  bow:(at,face,size=1.6)=>{const s=unit(cross([0,1,0],face));return [...[1,-1].flatMap(k=>[egg(add(add(at,s,k*size*.75),[0,1,0],size*.2),add(s,[0,.35*k,0]),[size*.85,size*.62,size*.4],face,TIE),egg(add(add(at,s,k*size*.4),[0,1,0],-size*.75),add([0,-1,0],s,k*.45),[size*.7,size*.32,size*.25],face,TIE)]),egg(at,[0,1,0],[size*.38,size*.34,size*.5],face,TIE)]},
  // The dark layer close to the head. edge(turn): how far down it reaches.
  cap:(thick,edge,row=DEEP)=>{
   const points=[],normals=[],faces=[],I=16,J=48,hold=[],lines=Array.from({length:J+1},()=>({points:[]}))
   for(let i=0;i<=I;i++)for(let j=0;j<=J;j++){const a=360*j/J-180,last=i===I,r=min(1,i/(I-1))*edge(a),p=last?bare.on(a,r,-.3):cling(on(a,r,thick,row===DEEP?.6:.95),.5);hold.push([lines[j],i]);lines[j].points.push(p);points.push(p);normals.push(slope(...p));if(i<I&&j<J){const q=i*(J+1)+j;faces.push(q,q+1,q+J+1,q+1,q+J+2,q+J+1)}}
   return facing({points,normals,faces,row,hold})
  },
 }
 return t
}
// ---- All pieces in one mesh, with a group for each material. sway: how the hair moves, see sway.js.
//  flex   how freely loose locks fall: 0 keeps its shape, as with wax, 1 hangs like a rope. Tails always hang freely.
//  rate   how quickly it follows a move. Heavy hair is slower.
//  arms   false: raised arms do not push it aside. Tails beside the head would be thrown up by them.
export function hairMesh(pieces,{flex=0,rate=13,arms=true}={}){
 const list=pieces.flat(3),points=[],normals=[],faces=[],g=new T.BufferGeometry(),strands=[],known=new Map,hold=[],u=[],lockOf=[],ids=new Map,locks=[]
 // A lock is fixed to the head as far as it lies on it, down to its widest ring. A tail is only fixed where it is tied.
 const number=s=>{
  if(!known.has(s)){
   const last=s.points.length-1,free=s.points.map(([,y],i)=>s.tail?ease(0,3,i):flex*(1-ease(4.5,8.5,y)));let pin=0;while(pin<last&&free[pin+1]<.03)pin++
   known.set(s,pin>=last?-1:strands.push({points:s.points,flex:free,pin,rate:s.rate??rate,room:s.room,arms})-1)
  }
  return known.get(s)
 }
 // The rims of tails and buns belong to them, not to the locks.
 for(const p of list)if(p.lock&&p.row>DEEP)p.lock.shape=true
 for(let row=0;row<HAIR_ROWS;row++){
  const from=faces.length
  for(const p of list)if(p.row===row){const base=points.length/3,id=row>DEEP||p.lock&&p.lock.shape?-2:p.lock?ids.get(p.lock)??ids.set(p.lock,ids.size).get(p.lock):-1;if(id>=0&&p.rings)locks.push({id,base,rings:p.rings});p.points.forEach((v,i)=>{points.push(...v);const [s,k]=p.hold?.[i]??[];hold.push(s?number(s):-1);u.push(k??0);lockOf.push(id)});for(const v of p.normals)normals.push(...v);for(const f of p.faces)faces.push(base+f)}
  if(faces.length>from)g.addGroup(from,faces.length-from,row)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setIndex(faces);g.userData.sway={strands,hold,u};g.userData.locks={rest:points,index:faces,lockOf,locks};return g
}
