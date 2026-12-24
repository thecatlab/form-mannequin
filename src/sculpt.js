// Turns a description of soft volumes into one continuous skin.
// A volume knows how far any point is from its surface. Neighbors blend into each other, the way flesh runs from one
// muscle into the next, and the skin is the surface where that distance is zero.
const {hypot,min,max,abs,sqrt}=Math
export const clamp=(v,a=0,b=1)=>min(b,max(a,v)),ease=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)} // a may be above b
// Joins two volumes with a soft transition about k wide.
const join=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25}
// ---- Volumes. Every one is [distance function, blend, kind, middle, reach].
// An egg: middle, radii, and a turn around x, y and z in degrees.
export function egg([cx,cy,cz],[rx,ry,rz],k=1,[tx=0,ty=0,tz=0]=[]){
 const rad=Math.PI/180,[a,b,c]=[tx*rad,ty*rad,tz*rad],[sa,ca,sb,cb,sc,cc]=[Math.sin(a),Math.cos(a),Math.sin(b),Math.cos(b),Math.sin(c),Math.cos(c)]
 // Rows of the inverse turn, for z then y then x.
 const m=[cb*cc,cb*sc,-sb,sa*sb*cc-ca*sc,sa*sb*sc+ca*cc,sa*cb,ca*sb*cc+sa*sc,ca*sb*sc-sa*cc,ca*cb],plain=!tx&&!ty&&!tz
 return {k,at:[cx,cy,cz],reach:max(rx,ry,rz),d(x,y,z){
  x-=cx;y-=cy;z-=cz
  if(!plain){const u=m[0]*x+m[1]*y+m[2]*z,v=m[3]*x+m[4]*y+m[5]*z;z=m[6]*x+m[7]*y+m[8]*z;x=u;y=v}
  const p=x/rx,q=y/ry,r=z/rz,k0=sqrt(p*p+q*q+r*r);if(k0<1e-6)return -min(rx,ry,rz)
  const a=p/rx,b=q/ry,c=r/rz;return k0*(k0-1)/sqrt(a*a+b*b+c*c)
 }}
}
// A limb: a tube between two points with its own thickness at each end. flat below 1 squeezes it from front to back.
export function limb(a,b,ra,rb,k=1,flat=1){
 const [ax,ay]=a,az=a[2]/flat,bx=b[0]-ax,by=b[1]-ay,bz=b[2]/flat-az,l2=bx*bx+by*by+bz*bz
 return {k,at:a.map((v,i)=>(v+b[i])/2),reach:hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/2+max(ra,rb),d(x,y,z){
  x-=ax;y-=ay;z=z/flat-az;const t=clamp((x*bx+y*by+z*bz)/l2);return (hypot(x-bx*t,y-by*t,z-bz*t)-(ra+(rb-ra)*t))*min(1,flat)
 }}
}
// A long form drawn as cross sections from top to bottom: [height, half width, half depth, shift forward, shift sideways].
// The widths flow smoothly from one section to the next. box above 2 makes the sections squarer.
export function tube(rows,k=1,box=2){
 const top=rows[0][0],end=rows.at(-1)[0],N=160,last=rows.length-1;let table=new Float32Array((N+1)*4)
 for(let i=0;i<=N;i++){
  const y=top+(end-top)*i/N;let n=0;while(n<last-1&&y<rows[n+1][0])n++
  const t=clamp((y-rows[n][0])/(rows[n+1][0]-rows[n][0]));for(let c=1;c<5;c++)table[i*4+c-1]=(rows[n][c]||0)*(1-t)+(rows[n+1][c]||0)*t
 }
 // Rounds off the corners between the sections.
 for(let pass=0,w=Math.round(.75/((top-end)/N));pass<3;pass++){
  const next=table.slice();for(let i=0;i<=N;i++){const r=min(w,i,N-i);for(let c=0;c<4;c++){let sum=0;for(let q=-r;q<=r;q++)sum+=table[(i+q)*4+c];next[i*4+c]=sum/(2*r+1)}}
  table=next
 }
 const wide=max(...rows.map(r=>max(r[1],r[2])+abs(r[3]||0)))
 return {k,at:[0,(top+end)/2,0],reach:hypot((top-end)/2,wide),d(x,y,z){
  const f=clamp((y-top)/(end-top))*N,i=min(N-1,f|0),t=f-i,g=c=>table[i*4+c]+(table[i*4+4+c]-table[i*4+c])*t,rx=g(0),rz=g(1),out=max(y-top,end-y,0)
  x-=g(3);z-=g(2);const p=abs(x/rx),q=abs(z/rz),u=out/min(rx,rz),r=hypot(box===2?hypot(p,q):(p**box+q**box)**(1/box),u) // The ends are round.
  return r<1e-3?-min(rx,rz):hypot(x,z,out)*(1-1/r)*.96
 }}
}
// The same volume taken away: a socket, a groove or a hollow.
export const carve=volume=>({...volume,cut:true})
// Everything below a height is cut off flat, for soles.
export const floor=(y,k=.4)=>({k,at:[0,y,0],reach:0,always:true,cut:true,d:(_,py)=>py-y})
// ---- The skeleton. Each bone is sculpted hanging straight down from its own joint, then turned into the pose below.
const turned=(m,[x,y,z],t)=>{ // m is 9 turn numbers and 3 for the place; t adds a turn around z in degrees.
 const o=[m[0]*x+m[1]*y+m[2]*z+m[9],m[3]*x+m[4]*y+m[5]*z+m[10],m[6]*x+m[7]*y+m[8]*z+m[11]],a=t*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 return [m[0]*c+m[1]*s,m[1]*c-m[0]*s,m[2],m[3]*c+m[4]*s,m[4]*c-m[3]*s,m[5],m[6]*c+m[7]*s,m[7]*c-m[6]*s,m[8],...o]
}
const inside=(m,x,y,z)=>{x-=m[9];y-=m[10];z-=m[11];return [m[0]*x+m[3]*y+m[6]*z,m[1]*x+m[4]*y+m[7]*z,m[2]*x+m[5]*y+m[8]*z]}
const CHAINS={trunk:['Pelvis','Torso','Neck','Head'],arm:['upper arm','forearm','hand'],leg:['thigh','shin','foot']}
// spec.joints: where each joint sits on the bone before it. spec.volumes: the shape of each bone, for the left side.
// spec.spread: how far the arms and legs are held out while sculpting, so they stay clear of the body.
export function sculpt(spec,cell=.36){
 const {joints,volumes,spread,seams}=spec,bones={}
 const place=(name,parent,t=0)=>bones[name]=turned(parent?bones[parent]:[1,0,0,0,1,0,0,0,1,0,0,0],joints[name],t)
 place('Pelvis');place('Torso','Pelvis');place('Neck','Torso');place('Head','Neck')
 place('upper arm','Torso',spread.arm);place('forearm','upper arm');place('hand','forearm');place('thigh','Pelvis',spread.leg);place('shin','thigh');place('foot','shin',-spread.leg)
 // Distances to the trunk, the arm and the leg, each a list of volumes in body coordinates.
 // A volume beside the middle line meets its own mirror image there, so the two blend instead of leaving a crease.
 const twin=v=>{const near=v.at[0]-v.reach;return v.at[0]>.01&&near<v.k?[v,{...v,at:[-v.at[0],v.at[1],v.at[2]],d:(x,y,z)=>v.d(-x,y,z)}]:[v]}
 const group=chain=>CHAINS[chain].flatMap(name=>(chain==='trunk'?(volumes[name]||[]).flatMap(twin):volumes[name]||[]).map(v=>{
  const m=bones[name],[x,y,z]=v.at;return {...v,m,name,flat:m[0]===1&&m[4]===1,wx:m[0]*x+m[1]*y+m[2]*z+m[9],wy:m[3]*x+m[4]*y+m[5]*z+m[10],wz:m[6]*x+m[7]*y+m[8]*z+m[11]}
 }))
 const lists={trunk:group('trunk'),arm:group('arm'),leg:group('leg')},skull=lists.trunk.filter(v=>v.name==='Head')
 let covered=false // Leaves out the fine lines on the skin.
 function measure(list,x,y,z){
  let d=1e3,far=1e3
  for(const v of list){
   if(covered&&v.line)continue
   // Too far away to matter here, but it still tells how far the nearest volume is.
   if(!v.always){const gap=hypot(x-v.wx,y-v.wy,z-v.wz)-v.reach;if(gap>4.6){if(!v.cut)far=min(far,gap);continue}}
   const m=v.m,px=x-m[9],py=y-m[10],pz=z-m[11],e=v.flat?v.d(px,py,pz):v.d(m[0]*px+m[3]*py+m[6]*pz,m[1]*px+m[4]*py+m[7]*pz,m[2]*px+m[5]*py+m[8]*pz)
   d=v.cut?-join(-d,e,v.k):join(d,e,v.k)
  }
  return d<1e3?d:far
 }
 const shoulderX=bones['upper arm'][9],shoulderY=bones['upper arm'][10],hipX=bones.thigh[9],hipY=bones.thigh[10]
 const reach={t:0,a:0,l:0}
 function body(x,y,z){
  x=abs(x)
  const t=reach.t=measure(lists.trunk,x,y,z),a=reach.a=measure(lists.arm,x,y,z);let l=reach.l=measure(lists.leg,x,y,z)
  // Between the legs, each one also meets the other, so no crease runs down the middle.
  // spec.inseam raises the place where the two meet: the inside of the thighs steps back a little below it.
  if(x<4&&y<hipY+4){const up=spec.inseam;l=join(l,measure(lists.leg,-x,y,z),.3+2.3*ease(hipY-8+2.2*up,hipY-1,y))+.5*up*ease(hipY-2.2,hipY-4.2,y)*ease(hipY-9.5,hipY-6,y)*ease(2.6,.4,x)}
  // The arm melts into the trunk at the shoulder only, and the leg only at the hip.
  const ka=.25+spec.blend.arm*(1-ease(3,7.5,hypot(x-shoulderX,y-shoulderY,z))),kl=.25+spec.blend.leg*(1-ease(5,11,hypot(x-hipX,y-hipY,z)))
  return join(join(t,a,ka),l,kl)
 }
 // ---- One point per grid cell that the surface passes through, joined into faces (surface nets).
 const hand=bones.hand,top=bones.Head[10]+joints.top+1.5,wide=max(hand[9]+7,9.5),deep=9.8,low=-.6
 const nx=Math.ceil(wide/cell)+1,ny=Math.ceil((top-low)/cell)+1,nz=Math.ceil(2*deep/cell)+1,W=nx+1 // One column lies behind the middle.
 const X=i=>(i-1)*cell,Y=j=>low+j*cell,Z=k=>-deep+k*cell,field=new Float32Array(W*ny*nz).fill(9),at=(i,j,k)=>i+W*(j+ny*k)
 const B=5 // Skip whole blocks that are far from the surface.
 for(let k=0;k<nz;k+=B)for(let j=0;j<ny;j+=B)for(let i=1;i<W;i+=B){
  const h=(B-1)/2*cell,mid=body(X(i)+h,Y(j)+h,Z(k)+h);if(abs(mid)>h*3.4+.9){if(mid<0)for(let c=k;c<min(nz,k+B);c++)for(let b=j;b<min(ny,j+B);b++)for(let a=i;a<min(W,i+B);a++)field[at(a,b,c)]=-9;continue}
  for(let c=k;c<min(nz,k+B);c++)for(let b=j;b<min(ny,j+B);b++)for(let a=i;a<min(W,i+B);a++)field[at(a,b,c)]=body(X(a),Y(b),Z(c))
 }
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)field[at(0,j,k)]=field[at(2,j,k)]
 const index=new Int32Array(W*ny*nz).fill(-1),points=[],faces=[]
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<W-1;i++){
  let n=0,x=0,y=0,z=0
  for(let e=0;e<12;e++){
   const axis=e>>2,b=e&1,c=e>>1&1,p=[0,0,0],q=[0,0,0];p[(axis+1)%3]=q[(axis+1)%3]=b;p[(axis+2)%3]=q[(axis+2)%3]=c;q[axis]=1
   const u=field[at(i+p[0],j+p[1],k+p[2])],v=field[at(i+q[0],j+q[1],k+q[2])];if(u<0===v<0)continue
   const t=u/(u-v);n++;x+=p[0]+(q[0]-p[0])*t;y+=p[1]+(q[1]-p[1])*t;z+=p[2]+(q[2]-p[2])*t
  }
  if(n){index[at(i,j,k)]=points.length/3;points.push(X(i)+x/n*cell,Y(j)+y/n*cell,Z(k)+z/n*cell)}
 }
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<W-1;i++){
  const u=field[at(i,j,k)]
  const face=(v,a,b,c,d)=>{if(u<0===v<0)return;const q=[a,b,c,d];if(v<0)q.reverse();if(q.every(n=>n>=0))faces.push(q[0],q[1],q[2],q[0],q[2],q[3])}
  face(field[at(i+1,j,k)],index[at(i,j-1,k-1)],index[at(i,j,k-1)],index[at(i,j,k)],index[at(i,j-1,k)])
  face(field[at(i,j+1,k)],index[at(i-1,j,k-1)],index[at(i-1,j,k)],index[at(i,j,k)],index[at(i,j,k-1)])
  face(field[at(i,j,k+1)],index[at(i-1,j-1,k)],index[at(i,j-1,k)],index[at(i,j,k)],index[at(i-1,j,k)])
 }
 // Points in the cell behind the middle belong on the middle line.
 const E=.14,slope=(x,y,z)=>{const g=[body(x+E,y,z)-body(x-E,y,z),body(x,y+E,z)-body(x,y-E,z),body(x,y,z+E)-body(x,y,z-E)],n=hypot(...g)||1;return g.map(v=>v/n)}
 for(let i=0;i<points.length;i+=3){
  let [x,y,z]=points.slice(i,i+3);const middle=x<0
  for(let s=0;s<2;s++){const d=body(x,y,z),g=slope(x,y,z);x-=g[0]*d*.9;y-=g[1]*d*.9;z-=g[2]*d*.9}
  points[i]=middle?0:max(0,x);points[i+1]=y;points[i+2]=z
 }
 // ---- Relax the skin: every point moves toward its neighbors and most of the way back, which irons out creases and
 // ridges where volumes meet without making the body thinner. Fingers, toes, ears and the face keep their detail.
 const unit=v=>{const n=hypot(...v)||1;return v.map(c=>c/n)},count=points.length/3,near=Array.from({length:count},()=>new Set)
 for(let i=0;i<faces.length;i+=3)for(let c=0;c<3;c++){const a=faces[i+c],b=faces[i+(c+1)%3];near[a].add(b);near[b].add(a)}
 const loose=new Float32Array(count),middle=new Uint8Array(count),links=near.map(s=>[...s])
 for(let i=0;i<count;i++){
  const [x,y,z]=points.slice(i*3,i*3+3);middle[i]=x===0
  body(x,y,z);const P=inside(bones.hand,x,y,z)[1],O=inside(bones.foot,x,y,z)[1],H=inside(bones.Head,x,y,z)
  loose[i]=reach.a<min(reach.t,reach.l)?ease(-1,.9,P):reach.l<reach.t?.12+.88*ease(-.4,1.4,O):1-.65*ease(1.2,3,H[1])-.35*ease(.75,.9,abs(x)/7.45)*ease(1.2,3,H[1])
 }
 // Small lines on the upper body keep their edge too: [x, y, z, how far around].
 for(let i=0;i<count;i++){const [x,y,z]=inside(bones.Torso,...points.slice(i*3,i*3+3));for(const [a,b,c,r] of spec.crisp)loose[i]*=.3+.7*ease(r*.6,r,hypot(x-a,y-b,z-c))}
 for(let pass=0;pass<spec.relax*2;pass++){
  const step=pass%2?-.52:.5,next=points.slice()
  for(let i=0;i<count;i++){
   const w=loose[i]*step,l=links[i];if(!w||!l.length)continue;let x=0,y=0,z=0,n=0
   // On the middle line, neighbors beside it count twice: once for each half.
   for(const q of l){const c=middle[i]&&!middle[q]?2:1;x+=points[q*3]*c;y+=points[q*3+1]*c;z+=points[q*3+2]*c;n+=c}
   if(!middle[i])next[i*3]=max(0,points[i*3]+(x/n-points[i*3])*w);next[i*3+1]+=(y/n-points[i*3+1])*w;next[i*3+2]+=(z/n-points[i*3+2])*w
  }
  for(let i=0;i<next.length;i++)points[i]=next[i]
 }
 // The light follows the true slope of the form, averaged over a point and its neighbors so no crease flickers.
 const normals=new Array(points.length)
 for(let i=0;i<count;i++){const n=slope(points[i*3],points[i*3+1],points[i*3+2]);if(middle[i])n[0]=0;const m=unit(n);for(let k=0;k<3;k++)normals[i*3+k]=m[k]}
 for(let pass=0;pass<spec.even;pass++){const next=normals.slice();for(let i=0;i<count;i++){const m=normals.slice(i*3,i*3+3);for(const q of links[i]){const c=(middle[i]&&!middle[q]?2:1)*loose[i]*.6;for(let k=0;k<3;k++)m[k]+=normals[q*3+k]*c}if(middle[i])m[0]=0;const n=unit(m);for(let k=0;k<3;k++)next[i*3+k]=n[k]}for(let i=0;i<next.length;i++)normals[i]=next[i]}
 // ---- What every point belongs to. A field is above zero on one side of a seam and below zero on the other.
 const HOLD={waist:2.6,neck:1.1,head:1.3,elbow:1.5,wrist:.8,knee:1.7,ankle:1}
 function belong(x,y,z){
  body(x,y,z);const arm=clamp(.5+(reach.t-reach.a)/spec.soft.arm),leg=clamp(.5+(reach.t-reach.l)/spec.soft.leg)
  const T=inside(bones.Torso,x,y,z)[1],N=inside(bones.Neck,x,y,z),H=inside(bones.Head,x,y,z),F=inside(bones.forearm,x,y,z)[1],P=inside(bones.hand,x,y,z)[1],S=inside(bones.shin,x,y,z)[1],O=inside(bones.foot,x,y,z)[1]
  // The color of the leg starts below the hips, like the hem of short trousers.
  return {arm,leg,below:min((leg-.35)*4,seams.leg-inside(bones.thigh,x,y,z)[1]),T,N:N[1]+N[2]*seams.neck,H:H[1]-H[2]*seams.jaw,skull:measure(skull,x,y,z),F,P,S,O}
 }
 // Cut every face that a seam crosses, so the colors meet along a clean line.
 let verts=[],tris=[]
 for(let i=0;i<points.length;i+=3){const p=points.slice(i,i+3);verts.push({p,b:belong(...p),n:normals.slice(i,i+3)})}
 for(let i=0;i<faces.length;i+=3)tris.push([faces[i],faces[i+1],faces[i+2]])
 const inArm=b=>b.arm>.5,inLeg=b=>b.below>0&&b.arm<=.5
 const SEAMS=[[b=>b.arm-.5,()=>true],[b=>b.below,b=>b.arm<=.5],[b=>b.T-seams.waist,b=>!inArm(b)&&!inLeg(b)],[b=>b.N,b=>!inArm(b)&&!inLeg(b)&&b.T>4],[b=>b.H,b=>!inArm(b)&&!inLeg(b)&&b.T>4],[b=>b.F,inArm],[b=>b.P-seams.wrist,inArm],[b=>b.S,inLeg],[b=>b.O-seams.ankle,inLeg]]
 for(const [value,where] of SEAMS){
  const cut=new Map,out=[]
  const between=(a,b)=>{
   const key=a<b?a+','+b:b+','+a;if(cut.has(key))return cut.get(key)
   const u=value(verts[a].b),v=value(verts[b].b),t=clamp(u/(u-v),.02,.98),p=verts[a].p.map((c,i)=>c+(verts[b].p[i]-c)*t);verts.push({p,b:belong(...p),n:unit(verts[a].n.map((c,i)=>c+(verts[b].n[i]-c)*t))});cut.set(key,verts.length-1);return verts.length-1
  }
  // A face beside a cut face shares its new point, so it is cut as well. Otherwise the skin could open there.
  const signs=tris.map(t=>t.map(i=>value(verts[i].b)>=0)),chosen=tris.map((t,i)=>new Set(signs[i]).size===2&&t.some(i=>where(verts[i].b))),split=new Set,name=(a,b)=>a<b?a+','+b:b+','+a
  const crossed=i=>[0,1,2].filter(k=>signs[i][k]!==signs[i][(k+1)%3]).map(k=>name(tris[i][k],tris[i][(k+1)%3]))
  const open=[];tris.forEach((_,i)=>{if(new Set(signs[i]).size===2)chosen[i]?crossed(i).forEach(e=>split.add(e)):open.push(i)})
  for(let more=true;more;){more=false;for(const i of open)if(!chosen[i]&&crossed(i).some(e=>split.has(e))){chosen[i]=more=true;crossed(i).forEach(e=>split.add(e))}}
  for(const [at,t] of tris.entries()){
   const s=signs[at],n=s.filter(Boolean).length
   if(!chosen[at]){out.push(t);continue}
   const lone=s.findIndex(v=>v===(n===1)),[a,b,c]=[t[lone],t[(lone+1)%3],t[(lone+2)%3]],ab=between(a,b),ac=between(a,c)
   out.push([a,ab,ac],[ab,b,c],[ab,c,ac])
  }
  tris=out
 }
 const label=b=>inArm(b)?b.P<seams.wrist?'hand':b.F<0?'forearm':'upper arm':inLeg(b)?b.O<seams.ankle?'foot':b.S<0?'shin':'thigh':b.T>4&&b.H>=0?'Head':b.T>4&&b.N>=0?'Neck':b.T>=seams.waist?'Torso':'Pelvis'
 // How much every bone holds on to a point.
 function hold(b){
  const w={},soft=(v,h)=>ease(-h,h,v)
  const arm=b.arm,leg=b.leg*(1-arm),trunk=1-arm-leg
  if(arm){const h=1-soft(b.P,HOLD.wrist),f=(1-soft(b.F,HOLD.elbow))*(1-h);w.hand=arm*h;w.forearm=arm*f;w['upper arm']=arm*(1-h-f)}
  if(leg){const o=1-soft(b.O,HOLD.ankle),s=(1-soft(b.S,HOLD.knee))*(1-o);w.foot=leg*o;w.shin=leg*s;w.thigh=leg*(1-o-s)}
  // The skull is solid: jaw, chin and cheeks go with the head alone. Only the skin that has left it stretches, down to the neck.
  if(trunk){const t=soft(b.T,HOLD.waist),h=b.T>4?1-(1-soft(b.H,HOLD.head))*ease(.2,1.1,b.skull):0,n=b.T>4?soft(b.N,HOLD.neck)*(1-h):0;w.Pelvis=trunk*(1-t);w.Head=trunk*t*h;w.Neck=trunk*t*n;w.Torso=trunk*t*(1-h-n)}
  return Object.entries(w).filter(([,v])=>v>.004)
 }
 // ---- One mesh per part, for both sides. Points on a seam are shared by value, so no gap shows.
 const parts={},side=(name,s)=>/^[A-Z]/.test(name)?name:(s<0?'R ':'L ')+name
 const ready=verts.map(v=>{
  const [x,y,z]=v.p,out={n:v.n,w:hold(v.b)},[a,b,c]=inside(bones.Torso,x,y,z)
  // Around a fine line, the point also knows its place without it, for wearing clothes.
  const near=max(0,...spec.crisp.map(([u,v,w,r])=>1-ease(r*.85,r*1.3,hypot(a-u,b-v,c-w))))
  if(near>.004){covered=true;const deep=-body(x,y,z)*near,n=slope(x,y,z);if(x<1e-4)n[0]=0;const m=unit(n);out.over={p:v.p.map((q,i)=>x<1e-4&&!i?0:q+m[i]*deep),n:unit(v.n.map((q,i)=>q+(m[i]-q)*near))}}
  covered=false;return out
 })
 // Close to the middle both legs hold a point, so the two halves of the body never come apart there.
 const MIDDLE=1.3,across=(h,p,n,s)=>{
  const other=ease(MIDDLE,-MIDDLE,p[0]);if(!/thigh|shin|foot/.test(h.bone)||other<.004)return [h]
  // The point as the other leg sees it: the mirror image of where this leg would see its mirror image.
  const m=bones[h.bone.slice(2)],q=inside(m,-p[0],p[1],p[2]),r=[-m[0]*n[0]+m[3]*n[1]+m[6]*n[2],-m[1]*n[0]+m[4]*n[1]+m[7]*n[2],-m[2]*n[0]+m[5]*n[1]+m[8]*n[2]]
  return [{...h,v:h.v*(1-other)},{bone:(s<0?'L ':'R ')+h.bone.slice(2),v:h.v*other,p:[-q[0]*s,q[1],q[2]],n:[-r[0]*s,r[1],r[2]]}]
 }
 for(const s of [1,-1])for(const t of tris){
  const mid=t.map(i=>label(verts[i].b)),name=side(mid[0]===mid[1]||mid[0]===mid[2]?mid[0]:mid[1]===mid[2]?mid[1]:label(belong(...[0,1,2].map(c=>(verts[t[0]].p[c]+verts[t[1]].p[c]+verts[t[2]].p[c])/3))),s)
  const seamless=t.map((i,k)=>mid[k]===mid[0]).every(Boolean)?name:side(label(belong(...[0,1,2].map(c=>(verts[t[0]].p[c]+verts[t[1]].p[c]+verts[t[2]].p[c])/3))),s)
  const part=parts[seamless]??={known:new Map,points:[],index:[]}
  const id=t.map(i=>{
   const key=i*2+(s<0);if(!part.known.has(key)){
    const {n,w,over}=ready[i],total=w.reduce((sum,[,v])=>sum+v,0)
    part.known.set(key,part.points.length)
    const held=(p,n)=>w.map(([bone,v])=>{const m=bones[bone],q=inside(m,...p),r=[m[0]*n[0]+m[3]*n[1]+m[6]*n[2],m[1]*n[0]+m[4]*n[1]+m[7]*n[2],m[2]*n[0]+m[5]*n[1]+m[8]*n[2]];return {bone:side(bone,s),v:v/total,p:[q[0]*s,q[1],q[2]],n:[r[0]*s,r[1],r[2]]}}).flatMap(h=>across(h,p,n,s)),{p}=verts[i]
    part.points.push({p:[p[0]*s,p[1],p[2]],n:[n[0]*s,n[1],n[2]],holds:held(p,n),over:over&&held(over.p,over.n)})
   }
   return part.known.get(key)
  })
  part.index.push(...(s>0?id:[id[0],id[2],id[1]]))
 }
 for(const name in parts)delete parts[name].known
 return {parts,joints}
}
