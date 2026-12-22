import * as T from 'three'
const rad=Math.PI/180
export function rig(){
 const root=new T.Group(),parts={},pivots={}
 const muscleProfiles=[]
 let lastMuscle=50
 root.scale.y=.976
 function joint(name,parent,x,y,z=0){
   const j=new T.Group(),skin=new T.Group()
   j.position.set(x,y,z);parent.add(j);j.add(skin);skin.name=name
   parts[name]=skin;pivots[name]=j
   const socket=new T.Group();socket.name=name+' socket';j.add(socket)
   return j
 }
 const sphere=new T.SphereGeometry(1,48,32), mat=new T.MeshNormalMaterial()
 function ball(j,x,y,z,w,h,d){
   const m=new T.Mesh(sphere,mat);m.scale.set(w,h,d);m.position.set(x,y,z);j.children[0].add(m);return m
 }
 // Closed horizontal sections from bottom to top, smoothed along the profile.
 function form(j,rows,muscle){
   let v=[],ix=[],n=64
   for(let i=0;i<=(rows.length-1)*4;i++){
    const k=Math.min(rows.length-2,i>>2),t=i/4-k
    const [y,w,d,z]=[0,1,2,3].map(c=>{
      const [a,b,e,f]=[-1,0,1,2].map(u=>rows[Math.min(rows.length-1,Math.max(0,k+u))][c]||0)
      return b+.5*t*(e-a+t*(2*a-5*b+4*e-f+t*(3*b-a-3*e+f)))
    })
    for(let q=0;q<n;q++){
     let a=q*Math.PI*2/n,r=i*n+q,s=i*n+(q+1)%n
     v.push(Math.sin(a)*w,y,z+Math.cos(a)*d)
     if(i)ix.push(r-n,s-n,r,r,s-n,s)
    }
   }
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals()
   j.children[0].add(new T.Mesh(g,mat))
   if(muscle)muscleProfiles.push({geometry:g,base:v,profile:muscle})

 }
 const hip=joint('Pelvis',root,0,16),body=joint('Torso',hip,0,3),neck=joint('Neck',body,0,11),head=joint('Head',neck,0,.6)
 form(hip,[[-2,0,0],[-1.4,3,2],[-.2,4.7,3.1,-.38],[1.6,4.8,3.2,-.25],[3.7,3.8,2.7],[4.3,0,0]])
 form(body,[[-1,0,0],[0,3.8,2.65],[2.4,3.55,2.5],[5,4.36,2.95],[7.7,5.1,3.27,.2],[9.4,5.18,2.7],[10.25,3.9,2.25],[11,1.9,1.8],[11.4,0,0]],[7.4,3.2,.19])
 ball(neck,0,.4,0,1.85,2.65,1.86)
 form(head,[[0,0,0,3],[.6,2.5,2.8,2.46],[2.3,4.92,4.9,1.32],[5,6.51,6.29,.54],[8.9,7.05,7.01],[12,6.72,6.56,-.23],[14.8,5.06,5.1,-.38],[16.4,2.64,2.76,-.4],[16.9,0,0,-.4]])
 ball(head,0,5.4,6.59,.61,.78,.65)
 for(const s of [-1,1]){
  let side=s<0?'R ':'L '
  ball(head,s*6.5,5.65,0,1.03,1.63,1.03)
  const arm=joint(side+'upper arm',body,s*5.35,8.34),fore=joint(side+'forearm',arm,0,-6.6),hand=joint(side+'hand',fore,0,-5.9)
  form(arm,[[-7.9,0,0],[-7,1.24,1.36],[-5.7,1.4,1.5],[-2.9,1.68,1.78],[-.25,1.95,2],[1.26,1.51,1.65],[1.96,0,0]],[-2.6,3.5,.33])
  form(fore,[[-6.46,0,0],[-5.9,1.05,1.08],[-4.3,1.21,1.26],[-1.66,1.56,1.63],[0,1.36,1.43],[1.25,0,0]],[-1.85,3,.24])
  ball(hand,0,-1.31,.08,1.21,2.04,1.53);ball(hand,-s*.78,-1,1,.64,1.08,.7).rotation.x=-.35
  const leg=joint(side+'thigh',hip,s*2.48,0),shin=joint(side+'shin',leg,0,-7.1),foot=joint(side+'foot',shin,0,-6.9)
  form(leg,[[-8.73,0,0],[-7.45,1.65,1.79,.17],[-6.3,1.8,1.88],[-3,2.25,2.37],[-.3,2.36,2.54],[1.8,1.62,1.88],[2.32,0,0]],[-2.8,4,.26])
  form(shin,[[-7.55,0,0],[-6.84,1.22,1.37],[-5.1,1.35,1.49,-.19],[-2.58,1.76,1.93,-.28],[-.31,1.63,1.72],[1.17,0,0]],[-2.5,3.2,.27])
  form(foot,[[-2,0,0,1.2],[-1.93,1.51,2.87,1.33],[-1.45,1.86,3.26,1.48],[-.64,1.8,3.13,1.4],[.07,1.45,1.99,.42],[.77,1.06,1.18],[1.14,0,0]])
 }
 function updateMuscles(muscle){
  if(muscle===lastMuscle)return
  lastMuscle=muscle
  const intensity=(muscle-50)/50
  for(const {geometry,base,profile:[center,radius,strength]} of muscleProfiles){
   const positions=geometry.attributes.position
   for(let index=0;index<positions.count;index++){
    const offset=index*3
    // Keep the shape around the joints intact and change fullness near the muscle belly.
    const falloff=Math.max(0,1-Math.abs(base[offset+1]-center)/radius)
    const scale=1+intensity*strength*falloff**2*(3-2*falloff)
    positions.setXYZ(index,base[offset]*scale,base[offset+1],base[offset+2]*scale)
   }
   positions.needsUpdate=true
   geometry.computeVertexNormals()
   geometry.computeBoundingSphere()
  }
 }
 function pose(i,settings,{height,weight,muscle}){
  updateMuscles(muscle)
  for(let name in parts){
   const {width,length,depth,visible,bend}=settings[name]
   const j=pivots[name];j.rotation.set(bend*rad,0,0);parts[name].visible=visible
   const isHead=name==='Head'
   const isExtremity=/hand|foot/.test(name)
   const isCoreOrThigh=/Torso|Pelvis|thigh/.test(name)
   const heightInfluence=isHead ? .2 : isExtremity ? .45 : 1
   const weightInfluence=isHead||isExtremity ? .2 : isCoreOrThigh ? 1 : .65
   const heightScale=1+(height-1)*heightInfluence
   const weightScale=1+(weight-1)*weightInfluence
   parts[name].scale.set(width*weightScale,length*heightScale*(name==='Head'?1.024:1),depth*weightScale)
   for(let child of j.children.slice(2)){
    child.userData.base??=child.position.clone()
    child.position.copy(child.userData.base).multiply(parts[name].scale)
   }
  }
  hip.position.y=7.1*parts['R thigh'].scale.y+6.9*parts['R shin'].scale.y+2*parts['R foot'].scale.y+([0,-1,-1,0,0,-1,-1,0,0][i])
  for(const s of [-1,1]){
   let side=s<0?'R ':'L ',k=i?(i-1+(s===1?4:0))%8:8
   const swing=[24,15,3,-12,-21,-5,22,29,0][k],knee=[6,7,6,17,18,46,51,37,0][k]+(i===7?(s<0?14:8):0)
   const rotate=(part,x,z=0)=>{const j=pivots[side+part];j.rotation.x+=x*rad;j.rotation.z+=s*z*rad}
   rotate('thigh',-swing,1);rotate('shin',knee);rotate('foot',swing-knee-(s===1?[18,13,21,9,0,0,0,0,0][k]:[0,0,0,0,2,0,9,15,0][k])+[0,0,0,7,16,25,14,0,0][k])
   rotate('upper arm',[23,16,7,-19,-28,-20,-4,17,5][k],9)
   rotate('forearm',[-10,-10,-9,-14,-22,-20,-16,-10,-9][k],-5)
  }
 }
 return {root,parts,pivots,pose}
}
