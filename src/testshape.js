// Plain solids that stand in for the mannequin, to check light, camera and shader settings.
import * as T from 'three'
import {indexedNormals} from './render'
const CENTER=27 // Height the camera aims at.
export function testShape(row){
 const root=new T.Group(),material=indexedNormals(row),ball=r=>new T.SphereGeometry(r,96,64),cube=s=>new T.BoxGeometry(s,s,s)
 const half={ball:14,cylinder:14,cube:12,stack:18},kinds={ball:[[ball(14),0]],cylinder:[[new T.CylinderGeometry(10,10,28,96),0]],cube:[[cube(24),0]],stack:[[cube(20),-8],[ball(8),10]]}
 root.rotation.order='YXZ';root.visible=false
 for(const kind in kinds){
  const group=kinds[kind]=kinds[kind].reduce((g,[shape,y])=>{const mesh=new T.Mesh(shape,material);mesh.position.y=y;return g.add(mesh)},new T.Group());root.add(group)
 }
 // turn is in radians. Position is measured on screen: side, up and toward the viewer.
 function pose(kind,{size,width,length,depth,bend,x,y,z,keep},turn,stretch){
  root.visible=!!kind;if(!kind)return
  for(const name in kinds)kinds[name].visible=name===kind
  const tall=size*length*stretch,held={joint:0,middle:0,top:1,bottom:-1}[keep]*half[kind]*(stretch-tall)
  root.position.set(x,CENTER+y+held,z);root.rotation.set(bend*Math.PI/180,turn,0);root.scale.set(width*size,tall,depth*size)
 }
 return {root,pose}
}
