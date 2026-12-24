// Puts one animation frame on a mannequin that already stands at ease. Works on top of its pose(), so the body stays as it is.
// A frame holds, all optional, with turns in degrees and distances in sprite pixels:
//  ms       how long it stays on screen
//  s, hs    squash and stretch of the whole body and of the head: above 1 is taller and thinner
//  hip      [x, y, z] moves the hips. The feet stay on the ground and the knees bend.
//  pelvis, torso, neck, head   [forward, turn to his left, lean to his right]
//  chest    [width, height, depth] of the upper body, 1 is normal. The shoulders, neck and head ride along.
//  L, R     arms: {a:[swing forward, out, elbow]} from hanging, or {to:[out, up, forward], elbow:[..]} to put the wrist somewhere,
//           measured from the bottom of the upper body. wrist:[x,y,z] turns the hand.
//  FL, FR   feet: {x: out, y: up, z: forward, heel: up on the toes, toe: up on the heel, yaw: out}
//  fx       little drops: [x, y, z, size] from the ground between the feet
import {Euler,Matrix4,Quaternion,Vector3} from 'three'
const rad=Math.PI/180,V=(x,y,z)=>new Vector3(x,y,z),DOWN=V(0,-1,0),SIDES=[['R',-1],['L',1]],BALL=3.4,HEEL=-1.6,RUBBER=1.22
const put=(j,q)=>j.quaternion.set(q.x,q.y,q.z,q.w)
// Bends two bones so that the far end reaches a target. bend: where the knee or the elbow points. Returns the turn of the far bone.
export function reach(first,second,end,target,bend,leg){
 const from=V().copy(first.position),line=target.clone().sub(from),far=line.length();let a=second.position.length(),b=end.position.length()
 // Rubber limbs: a target a little too far away stretches them.
 if(far>(a+b)*.995){const k=Math.min(RUBBER,far/(a+b)/.995);second.position.multiplyScalar(k);end.position.multiplyScalar(k);a*=k;b*=k}
 const d=Math.min(far,(a+b)*.998),way=line.normalize(),out=bend.clone().addScaledVector(way,-bend.dot(way)).normalize(),c=Math.min(1,Math.max(-1,(a*a+d*d-b*b)/(2*a*d)))
 const middle=way.clone().multiplyScalar(c*a).addScaledVector(out,Math.sqrt(1-c*c)*a),tip=way.clone().multiplyScalar(d),one=middle.clone().normalize(),two=tip.sub(middle).normalize(),q1=new Quaternion,q2=new Quaternion
 if(leg){const x=V().crossVectors(one.clone().negate(),out).normalize(),set=(q,down)=>{const y=down.clone().negate();q.setFromRotationMatrix(new Matrix4().makeBasis(x,y,V().crossVectors(x,y)))};set(q1,one);set(q2,two)}
 else{q1.setFromUnitVectors(DOWN,one);q2.setFromUnitVectors(one,two).multiply(q1)}
 put(first,q1);put(second,q1.clone().invert().multiply(q2));return q2
}
export function applyFrame(man,f){
 const P=man.pivots,{hip=[0,0,0]}=f,feet={}
 // Where the ankles stand at ease, seen from the ground below the hips.
 for(const [k,s] of SIDES){
  const q=new Quaternion().setFromEuler(new Euler(0,s*9*rad,s*9.2*rad)),leg=P[k+' shin'].position.length()+P[k+' foot'].position.length(),at=V(0,-leg,0).applyQuaternion(q).add(P[k+' thigh'].position).add(P.Pelvis.position)
  const {x=0,y=0,z=0,heel=0,toe=0,yaw=0}=f['F'+k]??{},turn=new Quaternion().setFromEuler(new Euler((heel-toe)*rad,s*(20+yaw)*rad,0,'YXZ')),level=new Quaternion().setFromEuler(new Euler(0,s*(20+yaw)*rad,0)),sole=V(0,-at.y,heel?BALL:toe?HEEL:0)
  // Tipping goes around the ball of the foot or around the heel, whichever stays down.
  at.add(sole.clone().applyQuaternion(level)).sub(sole.applyQuaternion(turn)).add(V(s*x,y,z));feet[k]={at,turn}
 }
 const spin=(name,[x=0,y=0,z=0]=[])=>{const r=P[name].rotation;r.set(r.x+x*rad,r.y+y*rad,r.z+z*rad)}
 P.Pelvis.position.add(P.Pelvis.position.clone().set(...hip));spin('Pelvis',f.pelvis);spin('Torso',f.torso);spin('Neck',f.neck);spin('Head',f.head)
 if(f.chest){const [w,h,d]=f.chest;man.parts.Torso.scale.multiply(V(w,h,d));for(const name of ['Neck','R upper arm','L upper arm'])P[name].position.multiply(V(w,h,d))}
 const hs=f.hs??1,w=1/Math.sqrt(hs);P.Head.scale.set(w,hs,w)
 const back=P.Pelvis.quaternion.clone().invert(),into=v=>V(v.x,v.y,v.z).sub(P.Pelvis.position).applyQuaternion(back)
 for(const [k,s] of SIDES){
  const {at,turn}=feet[k],knee=V(s*.32,0,1).applyQuaternion(new Quaternion(back.x,back.y,back.z,back.w)),q=reach(P[k+' thigh'],P[k+' shin'],P[k+' foot'],into(at),knee,true)
  put(P[k+' foot'],new Quaternion(back.x,back.y,back.z,back.w).invert().multiply(q).invert().multiply(turn))
  const arm=f[k]??{},up=P[k+' upper arm'],fore=P[k+' forearm']
  if(arm.to){const [x,y,z]=arm.to,[ex,ey,ez]=arm.elbow??[.6,-.3,-1];reach(up,fore,P[k+' hand'],V(s*x,y,z),V(s*ex,ey,ez))}
  else{const [swing=0,out=0,elbow=0]=arm.a??[];up.rotation.x-=swing*rad;up.rotation.z+=s*out*rad;fore.rotation.x-=elbow*rad}
  const [x=0,y=0,z=0]=arm.wrist??[];P[k+' hand'].rotation.set(x*rad,s*y*rad,s*z*rad)
 }
 const s=f.s??1,wide=1/Math.sqrt(s);man.tall=s;man.root.scale.x=man.root.scale.z=wide
}
export function clearFrame(man){man.tall=1;man.root.scale.x=man.root.scale.z=1;man.pivots.Head.scale.set(1,1,1)}
// The same frame with left and right swapped.
export function mirror(f){
 const flip=v=>v&&[v[0]??0,-(v[1]??0),-(v[2]??0)],out={...f,L:f.R,R:f.L,FL:f.FR,FR:f.FL,hip:f.hip&&[-f.hip[0],f.hip[1],f.hip[2]]}
 for(const k of ['pelvis','torso','neck','head'])out[k]=flip(f[k])
 if(f.fx)out.fx=f.fx.map(([x,...rest])=>[-x,...rest])
 return out
}
// Draws the drops of a frame straight into the pixels at x0, y0. Behind the body they stay hidden. body: the sprite to look at.
export function drawDrops(x,body,f,{angle,pitch,zoom=1,lift=0,stretch=1},x0=0,y0=0){
 for(const {u,v,near,size} of dropPlaces(f,{angle,pitch,zoom,lift,stretch})){
  const px=Math.round(u),py=Math.round(v),dot=(a,b,c)=>{if(a<0||a>63||b<0||b>63||near<0&&body.getContext('2d').getImageData(a,b,1,1).data[3])return;x.fillStyle=c;x.fillRect(x0+a,y0+b,1,1)}
  if(size>1){dot(px,py-1,'#eafaff');dot(px,py,'#8fd6f5');dot(px+1,py,'#4f9fd6');dot(px,py+1,'#4f9fd6')}else{dot(px,py,'#c8eefc');dot(px,py+1,'#4f9fd6')}
 }
}
export const dropPlaces=(f,{angle,pitch,zoom=1,lift=0,stretch=1})=>(f.fx??[]).map(([x,y,z,size])=>{const t=angle*rad,near=z*Math.cos(t)-x*Math.sin(t);return {size,near,u:32+(x*Math.cos(t)+z*Math.sin(t))*zoom,v:32-((y*stretch-28.3+lift)*Math.cos(pitch*rad)-near*Math.sin(pitch*rad))*zoom}})
