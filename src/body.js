// The sculpted mannequin: sixteen parts on joints, under one skin that bends with them. Each joint has an empty socket
// named after its part, for hair and clothes to come.
import * as T from 'three'
import {ease,sculpt} from './sculpt'
import {FIGURES} from './figures'
import {cutPiece,placeOf,tuckAt} from './clothes'
import {reach as stretchTo} from './motion'
const SIDES=[['R ',-1],['L ',1]],rad=Math.PI/180,NONE={width:1,depth:1}
// How much a height on the trunk follows the waist, counted from the bottom of the upper body.
const FROM=-3,LOW=.4,HIGH=3.6,TO=8.6
// Heads tall to start with, and how much of the full height is used. The rest is room for the hair.
const HEADS=4,BUILD=.97
// How far the ball of the foot lies in front of the ankle.
const BALL=3.4
const reach=y=>ease(FROM,LOW,y)*(1-ease(HIGH,TO,y))
export function mannequin(kind){
 const spec=FIGURES[kind],{parts:shapes,joints:J}=sculpt(spec),root=new T.Group(),parts={},pivots={},sockets={},skins=[]
 const material=new T.MeshNormalMaterial()
 function joint(name,parent,[x,y,z]){
  const j=new T.Group(),skin=new T.Group(),socket=new T.Group();j.position.set(x,y,z);parent.add(j);j.add(skin,socket)
  skin.name=name;socket.name=name+' socket';parts[name]=skin;pivots[name]=j;sockets[name]=socket
  const {points,index}=shapes[name],g=new T.BufferGeometry(),n=points.length,position=new Float32Array(n*3),normal=new Float32Array(n*3)
  points.forEach(({holds},i)=>{const own=holds.find(h=>h.bone===name)??holds[0];position.set(own.p,i*3);normal.set(own.n,i*3)})
  g.setAttribute('position',new T.BufferAttribute(position,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));g.setIndex(index)
  const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;skin.add(mesh);skins.push({name,mesh,points,soft:points.flatMap((p,i)=>p.holds.length>1||p.holds[0].bone!==name?[i]:[])})
  return j
 }
 const hip=joint('Pelvis',root,J.Pelvis),torso=joint('Torso',hip,J.Torso),neck=joint('Neck',torso,J.Neck);joint('Head',neck,J.Head)
 for(const [side,s] of SIDES){
  const at=name=>[J[name][0]*s,J[name][1],J[name][2]]
  const arm=joint(side+'upper arm',torso,at('upper arm')),fore=joint(side+'forearm',arm,at('forearm'));joint(side+'hand',fore,at('hand'))
  const thigh=joint(side+'thigh',hip,at('thigh')),shin=joint(side+'shin',thigh,at('shin'));joint(side+'foot',shin,at('foot'))
 }
 const rest=Object.fromEntries(Object.entries(pivots).map(([name,j])=>[name,j.position.clone()]))
 const HEAD=J.top,BELOW=J.Pelvis[1]+J.Torso[1]+J.Neck[1]+J.Head[1],natural=(HEAD+BELOW)/HEAD
 // Where each part ends, measured from its own joint: [top, bottom].
 const ENDS={Head:[J.top,0],Neck:[J.Head[1],0],Torso:[J.Neck[1],0],Pelvis:[J.Torso[1],0],'upper arm':[0,J.forearm[1]],forearm:[0,J.hand[1]],hand:[0,-4.6],thigh:[0,J.shin[1]],shin:[0,J.foot[1]],foot:[0,-(J.Pelvis[1]+J.shin[1]+J.foot[1])]}
 let waist=NONE,chest=0,covered=false,was=false
 // Moves a point of the upper body with the chest size: most in the middle of each side, fading out all round, so arms,
 // waist and back stay as they are. The direction of the surface turns along with it.
 const {at:[bx,by,bz],wide:[wx,wy,wz],push}=spec.bust
 function swell(q,m){
  let x=0,y=0,z=0,gx=0,gy=0,gz=0
  const front=ease(-.4,1.6,q.z),slope=q.z>-.4&&q.z<1.6?(ease(-.4,1.6,q.z+.01)-ease(-.4,1.6,q.z-.01))/.02:0
  let sum=0,side=0
  for(const s of [1,-1]){const a=(q.x-s*bx)/wx,b=(q.y-by)/wy,c=(q.z-bz)/wz,w=Math.exp(-(a*a+b*b+c*c));sum+=w;side+=w*s;gx-=2*a/wx*w;gy-=2*b/wy*w;gz-=2*c/wz*w}
  const w=sum*front*chest;gx*=front*chest;gy*=front*chest;gz=gz*front*chest+sum*slope*chest
  x=push[0]*side*front*chest;y=push[1]*w;z=push[2]*w;q.x+=x;q.y+=y;q.z+=z
  const along=(m.y*push[1]+m.z*push[2])/Math.max(.3,1+gy*push[1]+gz*push[2]);m.x-=gx*along;m.y-=gy*along;m.z-=gz*along
 }
 // Every foot that carries weight lies flat on the ground, seen from any side: standing, both of them, and in the walk each one
 // from the step it lands on until its heel lifts. The leg bends to reach the ground there. In the air the feet move freely.
 function plant(i){
  const high=-ENDS.foot[1]*parts['R foot'].scale.y+.18,turned=new T.Quaternion(),spot=new T.Vector3(),knee=new T.Vector3(0,0,1)
  for(const [side,s] of SIDES){
   const k=i?(i-1+(s===1?4:0))%8:8,push=[0,0,0,0,16][k]??(i?null:0);if(push===null)continue
   const thigh=pivots[side+'thigh'],shin=pivots[side+'shin'],foot=pivots[side+'foot']
   if(i){
    // Pushing off, the heel is up and the ball of the foot stays down.
    spot.copy(foot.position).applyQuaternion(shin.quaternion).add(shin.position).applyQuaternion(thigh.quaternion).add(thigh.position)
    spot.y=high*Math.cos(push*rad)+BALL*Math.sin(push*rad)-hip.position.y;stretchTo(thigh,shin,foot,spot,knee,true)
   }
   turned.setFromEuler(new T.Euler(push*rad,i?0:s*26*rad,0,'YXZ'));foot.quaternion.copy(hip.quaternion.clone().multiply(thigh.quaternion).multiply(shin.quaternion).invert().multiply(turned))
  }
 }
 function pose(i,settings,{height=1,weight=1,waist:w=NONE,chest:c=1,covered:o=false}){
  waist=w;covered=o;chest=c-1
  const held={},headBuild=BUILD*natural/api.heads,bodyBuild=BUILD*(HEAD+BELOW)*(1-1/api.heads)/BELOW
  for(const name in parts){
   const {width,length,depth,visible,bend,size=1,keep='joint'}=settings[name],kind=name.replace(/^[RL] /,''),isHead=kind==='Head',end=/hand|foot/.test(kind),core=/Torso|Pelvis|thigh/.test(kind)
   const tallScale=1+(height-1)*(isHead?.2:end?.45:1),wideScale=1+(weight-1)*(isHead||end?.2:core?1:.65)
   const build=isHead?headBuild:bodyBuild,plain=tallScale*build,tall=plain*length*size,[top,bottom]=ENDS[kind]
   pivots[name].rotation.set(bend*rad,0,0);parts[name].visible=sockets[name].visible=visible;sockets[name].visible=true
   parts[name].scale.set(width*size*wideScale*build,tall,depth*size*wideScale*build);sockets[name].scale.copy(parts[name].scale)
   held[name]={joint:0,top,bottom,middle:(top+bottom)/2}[keep]*(plain-tall)
  }
  for(const name in pivots){const parent=pivots[name].parent,own=Object.keys(pivots).find(k=>pivots[k]===parent);pivots[name].position.copy(rest[name]);if(own)pivots[name].position.multiply(parts[own].scale)}
  const legs=held['R thigh']+held['R shin']+held['R foot']
  hip.position.y=-legs-J.shin[1]*parts['R thigh'].scale.y-J.foot[1]*parts['R shin'].scale.y-ENDS.foot[1]*parts['R foot'].scale.y+[0,-1,-1,0,0,-1,-1,0,0][i]
  for(const name in parts){const {x=0,y=0,z=0}=settings[name],at=pivots[name].position;at.x+=name.startsWith('R ')?-x:x;at.y+=y+held[name];at.z+=z}
  // The hips move without the legs, so the feet stay where they are.
  const {x=0,y=0,z=0}=settings.Pelvis
  for(const [side] of SIDES){const at=pivots[side+'thigh'].position;at.x-=x;at.y-=y+held.Pelvis;at.z-=z}
  stride(pivots,i)
  if(!i)for(const [side,s] of SIDES)for(const [part,axis,turn] of STAND)pivots[side+part].rotation[axis]+=(axis==='x'?1:s)*turn*rad
  plant(i)
 }
 // Every point near a joint is held by the bones around it. Works out where they carry it, after the joints have moved.
 const pull=new T.Matrix4(),back=new T.Matrix4(),turn=new T.Matrix3(),pairs=new Map,out=new T.Vector3(),facing=new T.Vector3(),q=new T.Vector3(),m=new T.Vector3()
 let waisted=false
 function settle(){
  root.updateMatrixWorld(true);const slim=waist.width!==1||waist.depth!==1||chest!==0
  for(const skin of skins){
   const {name,mesh,points,soft,tuck}=skin
   if(!mesh.visible)continue
   const g=mesh.geometry,position=g.attributes.position,normal=g.attributes.normal,trunk=name==='Torso'||name==='Pelvis'
   pairs.clear();back.copy(parts[name].matrixWorld).invert()
   const pair=bone=>{let p=pairs.get(bone);if(!p){pull.multiplyMatrices(back,parts[bone].matrixWorld);p={move:pull.clone(),turn:turn.getNormalMatrix(pull).clone()};pairs.set(bone,p)}return p}
   const each=i=>{
    out.set(0,0,0);facing.set(0,0,0)
    for(const {bone,v,p,n} of covered&&points[i].over||points[i].holds){
     q.fromArray(p);m.fromArray(n);if(tuck?.[i])q.addScaledVector(m,-tuck[i])
     if(chest&&bone==='Torso')swell(q,m)
     if(slim&&(bone==='Torso'||bone==='Pelvis')){
      const lift=bone==='Pelvis'?J.Torso[1]:0,y=p[1]-lift,r=reach(y),d=(reach(y+.05)-reach(y-.05))/.1,a=1+(waist.width-1)*r,b=1+(waist.depth-1)*r
      q.x*=a;q.z*=b;m.set(m.x/a,m.y-m.x*p[0]*(waist.width-1)*d/a-m.z*p[2]*(waist.depth-1)*d/b,m.z/b)
     }
     const {move,turn}=pair(bone);out.addScaledVector(q.applyMatrix4(move),v);facing.addScaledVector(m.applyMatrix3(turn),v)
    }
    facing.normalize();position.setXYZ(i,out.x,out.y,out.z);normal.setXYZ(i,facing.x,facing.y,facing.z)
   }
   if(skin.fresh||trunk&&(slim||waisted||covered!==was))for(let i=0;i<points.length;i++)each(i);else for(const i of soft)each(i)
   skin.fresh=false;position.needsUpdate=normal.needsUpdate=true
  }
  waisted=slim;was=covered
 }
 // ---- Clothes. origins: every joint at rest, measured from the ground.
 const base=-(J.shin[1]+J.foot[1]+ENDS.foot[1]),origins={Pelvis:[0,base,0]};for(const name in pivots)if(!origins[name]){const up=Object.keys(pivots).find(k=>pivots[k]===pivots[name].parent),{x,y,z}=rest[name];origins[name]=[x,y,z].map((v,i)=>v+origins[up][i])}
 // Puts a garment on every part it belongs to, left and right. material(slot, part) gives its color. Returns its meshes.
 function dress(garment,material){
  const meshes=[]
  for(const piece of garment.pieces)for(const name of parts[piece.part]?[piece.part]:SIDES.map(([side])=>side+piece.part)){
   const {points,index}=cutPiece(shapes[name],name,piece,garment,origins),g=new T.BufferGeometry(),n=points.length;if(!index.length)continue
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3));g.setIndex(index)
   const mesh=new T.Mesh(g,material(piece.slot,name));mesh.frustumCulled=false;mesh.name=piece.slot;parts[name].add(mesh);meshes.push(mesh)
   skins.push({name,mesh,points,soft:[...points.keys()]})
  }
  return meshes
 }
 // Draws the skin in below the garments that are worn, so it never shows through them.
 let worn=''
 function tuck(garments,key){
  if(key===worn)return
  worn=key
  for(const s of skins.slice(0,Object.keys(parts).length)){s.tuck=garments.length?s.points.map(({holds})=>{const at=placeOf(holds,origins);return garments.reduce((m,g)=>Math.max(m,tuckAt(g,s.name.replace(/^[RL] /,''),at,s.name,origins)),0)}):null;s.fresh=true}
 }
 // The feet at rest, to check how they stand on the ground.
 const feet=Object.fromEntries(SIDES.map(([side])=>[side+'foot',parts[side+'foot'].children[0].geometry.attributes.position.clone()]))
 const api={kind,top:J.top,root,feet,dress,tuck,parts,pivots,sockets,pose,settle,heads:HEADS,natural:HEADS,tall:1} // tall: squash and stretch, set by motion.js.
 return api
}
// Turns the arms and legs into one of the eight walk frames, or into standing for 0.
function stride(pivots,i){
for(const s of [-1,1]){
  let side=s<0?'R ':'L ',k=i?(i-1+(s===1?4:0))%8:8
  const swing=[24,15,3,-12,-21,-5,22,29,0][k],knee=[6,7,6,17,18,46,51,37,0][k]+(i===7?(s<0?14:8):0)
  const rotate=(part,x,z=0)=>{const j=pivots[side+part];j.rotation.x+=x*rad;j.rotation.z+=s*z*rad}
  rotate('thigh',-swing,1);rotate('shin',knee);rotate('foot',swing-knee-(s===1?[18,13,21,9,0,0,0,0,0][k]:[0,0,0,0,2,0,9,15,0][k])+[0,0,0,7,16,25,14,0,0][k])
  rotate('upper arm',[23,16,7,-19,-28,-20,-4,17,5][k],9)
  rotate('forearm',[-10,-10,-9,-14,-22,-20,-16,-10,-9][k],-5)
 }
}
// Standing at ease: arms a little away from the body, feet apart and turned out.
const STAND=[['upper arm','z',14],['upper arm','x',1],['forearm','z',1],['forearm','x',-6],['thigh','z',8.2],['foot','z',-8.7],['thigh','y',9],['foot','y',17]]
