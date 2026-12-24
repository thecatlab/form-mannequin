// Eight 3D eyes with brows for the mannequin's head. Each one is built from a few solid pieces that follow the curve of the face.
// The model shows them. The sprite draws its own, pixel by pixel, in the same place: see eye-pixels.js.
// down: how many pixels the bottom row of that drawing sits below the middle of the head. inks: the colors of its drawing.
import * as T from 'three'
import {indexedNormals} from './render'
export const EYE_COLORS=7 // Palette rows kept for the eyes. The last one is the brows, which take the color of the hair.
const BROW='brow'
// Five shades from dark to light. They stay close together, so light and shadow shape an eye without changing its color.
const INK=['#1f1520','#2a1c29','#2f202d','#3a2937','#4a3646'],WHITE=['#b9c0d6','#d5dbea','#ffffff','#ffffff','#ffffff'],SHINE=Array(5).fill('#ffffff')
// ---- The pieces. u runs outward from the middle of the eye, y up, both from its center. h is the height above the face.
const TAU=Math.PI*2
const oval=(rx,ry,{u=0,y=0,turn=0,square=2,n=40}={})=>Array.from({length:n},(_,i)=>{
 const a=i/n*TAU,c=Math.cos(a),s=Math.sin(a),p=Math.sign(c)*Math.abs(c)**(2/square)*rx,q=Math.sign(s)*Math.abs(s)**(2/square)*ry,t=turn*Math.PI/180
 return [u+p*Math.cos(t)-q*Math.sin(t),y+p*Math.sin(t)+q*Math.cos(t)]
})
// Points along straight sides, so a polygon follows the face too.
const poly=(corners,n=6)=>corners.flatMap((a,i)=>{const b=corners[(i+1)%corners.length];return Array.from({length:n},(_,k)=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])})
const box=(u0,u1,y0,y1)=>poly([[u0,y0],[u1,y0],[u1,y1],[u0,y1]])
// A filled shape: a flat plate at height h with a dome on top. color 'skin' is the skin of the head.
const plate=(color,points,h,dome=0,more={})=>({color,points,h,dome,...more})
// A stroke along a path of [u, y, half width].
const stroke=(color,path,h,dome=.25)=>({color,path,h,dome})
// ---- The designs. x: how far each eye sits from the middle of the face. From the front, the pixels of the sprite begin and
// end at whole units, so the sides of a piece sit on whole units too: that keeps both eyes alike.
export const EYES=[
 {id:'bead',down:2,inks:{k:'#2a1c29',W:'#ffffff'},name:'Bead',about:'Small glossy beads, like a plush toy',x:2,y:7.6,colors:{ink:INK,shine:SHINE},parts:[
  plate('ink',oval(1.05,2.2,{square:3}),.1,.7),plate('shine',oval(.6,.62,{y:1.3}),.7,.12,{screen:-.45}),
  stroke(BROW,[[-1.1,3.6,0.34],[0.2,4.0,0.52],[1.5,3.1,0.29]],.25,.35)]},
 {id:'cartoon',down:3,inks:{k:'#2a1c29',w:'#ffffff'},name:'Cartoon',about:'Big round eyeballs that pop out',x:3,y:8.0,colors:{ink:INK,white:WHITE},parts:[
  plate('white',oval(2.05,2.76,{square:2.3}),.1,.7),plate('ink',oval(1.02,1.66,{y:.3,square:3}),.75,.2),
  stroke(BROW,[[-1.4,4.2,0.34],[0.2,4.5,0.52],[1.9,3.7,0.29]],.25,.35)]},
 {id:'anime',down:3,inks:{k:'#2a1c29',w:'#ffffff',W:'#ffffff',i:'#1f5a96',I:'#5cc6ee'},name:'Anime',about:'Tall and bright, with a thick lash',x:3,y:8.0,colors:{ink:INK,white:WHITE,deep:['#143a63','#1a4a7c','#1f5a96','#1f5a96','#2a6aa8'],glow:['#2f8fc0','#41a9d8','#5cc6ee','#5cc6ee','#7fd8f7'],shine:SHINE},parts:[
  plate('white',oval(2.02,2.7,{square:3}),.1,.15),plate('deep',oval(1.52,2.76,{u:-.5,square:3.2}),.25,.1),plate('glow',oval(1.45,1.12,{u:-.5,y:-1.55,square:3}),.36,.06),
  stroke('ink',[[-1.95,3.15,.5],[-.6,3.45,.6],[.9,3.4,.6],[1.9,2.8,.58],[2.5,1.9,.35]],.4),plate('shine',oval(.6,1.1,{y:1.85,square:3}),.42,.05,{screen:-1,u:-.5}),
  stroke(BROW,[[-1.3,5.4,0.34],[0.3,5.8,0.52],[2,5.0,0.29]],.25,.35)]},
 {id:'sleepy',down:3,inks:{k:'#2a1c29',w:'#ffffff',i:'#6d4ba8'},name:'Sleepy',about:'Heavy lids over round eyeballs',x:3,y:7.0,colors:{ink:INK,white:WHITE,iris:['#4c3277','#5b3e8e','#6d4ba8','#6d4ba8','#7d5cb8']},parts:[
  plate('white',oval(2.02,1.95,{square:2.6}),.1,.45),plate('iris',oval(1.05,1.85,{y:.1,square:3}),.5,.12),
  plate('skin',[...Array.from({length:25},(_,i)=>{const a=i/24*Math.PI;return [2.2*Math.cos(a),1.1+1.9*Math.sin(a)]}),...Array.from({length:12},(_,i)=>[-2.2+4.4*(i+1)/13,1.1])],.3,.2),
  stroke('ink',[[-2,1.2,.52],[0,1.3,.55],[1.8,1.15,.55],[2.6,.5,.38]],.7,.2),stroke(BROW,[[-1.6,4.3,.38],[0,4.45,.53],[1.7,4.1,.34]],.25,.35)]},
 {id:'cat',down:3,inks:{k:'#2a1c29',I:'#f3c33b',i:'#c98a22'},name:'Cat',about:'Slanted, with slit pupils',x:3,y:7.3,colors:{ink:INK,iris:['#c98a22','#dfa62c','#f3c33b','#f3c33b','#f9d766']},parts:[
  plate('iris',poly([[-2,-.9],[-1.1,-2.05],[1,-2.05],[2.05,-.9],[2.05,1.9],[-2,.9]],5),.1,.25),plate('ink',oval(.55,2.05,{u:-.5,square:4}),.33,.06),
  stroke('ink',[[-2.05,1.1,.5],[-.7,1.5,.58],[1,2,.62],[2.1,2.7,.55],[2.5,3.7,.4]],.4),
  stroke(BROW,[[-1.7,3.2,.3],[.1,4.1,.52],[1.9,5.1,.38]],.25,.35)]},
 {id:'hero',down:3,inks:{k:'#2a1c29',w:'#ffffff',i:'#97291e',I:'#d8452f'},name:'Hero',about:'Bold brows and a fierce look',x:3,y:7.1,colors:{ink:INK,white:WHITE,iris:['#7d2119','#97291e','#b93526','#b93526','#cb4a38']},parts:[
  plate('white',poly([[-2,-1.85],[1.7,-1.85],[2.02,2],[-2,.9]]),.1,.12),plate('iris',poly([[-2.02,-1.85],[.02,-1.85],[.02,1.6],[-2.02,.9]]),.22,.08),
  stroke('ink',[[-2.05,1.2,.45],[0,1.75,.5],[2.1,2.5,.4]],.42,.2),stroke(BROW,[[-1.9,2.5,.62],[0,3.3,.75],[2.2,4.3,.5]],.35,.4)]},
 {id:'block',down:3,inks:{k:'#2a1c29',w:'#ffffff',i:'#2a57ad'},name:'Block',about:'Square 16-bit blocks',x:2.5,y:7.1,colors:{ink:INK,white:WHITE,iris:['#1c3a78','#22468f','#2a57ad','#2a57ad','#3768c0']},parts:[
  plate('white',box(.4,1.52,-1.85,1.6),.25),plate('iris',box(-1.52,.5,-1.85,1.6),.3),plate('ink',box(-1.52,1.52,1.55,2.75),.5),
  stroke(BROW,[[-1.5,4.3,0.38],[0.1,4.4,0.53],[1.6,4.2,0.34]],.25,.35)]},
 {id:'lantern',down:3,inks:{k:'#1b1424',I:'#8ff5d2'},name:'Lantern',about:'Dark hollows with a glowing dot',x:3,y:8.0,colors:{ink:['#140f1c','#17111f','#1b1424','#1b1424','#211a2c'],glow:Array(5).fill('#8ff5d2')},parts:[
  plate('ink',oval(2.05,2.76,{square:2.3}),.08,.1),plate('glow',oval(1.02,1.1,{y:-.4,square:3}),.22,.1),
  stroke(BROW,[[-1.3,4.3,0.34],[0.2,4.7,0.52],[1.8,3.9,0.29]],.25,.35)]},
],EYES_START='' // None until one is chosen.
// ---- The face: how far forward the head reaches at every point, on a grid.
const LEVEL=.42,STEP=.2,WIDE=8,LOW=0,HIGH=17,COLS=Math.round(WIDE*2/STEP)+1,ROWS=Math.round((HIGH-LOW)/STEP)+1
function faceMap(head){
 const at=head.geometry.attributes.position,index=head.geometry.index.array,map=new Float32Array(COLS*ROWS).fill(-9)
 for(let i=0;i<index.length;i+=3){
  const [a,b,c]=[0,1,2].map(k=>{const j=index[i+k];return [(at.getX(j)+WIDE)/STEP,(at.getY(j)-LOW)/STEP,at.getZ(j)]}),area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<1e-9)continue
  const xs=[a[0],b[0],c[0]],ys=[a[1],b[1],c[1]]
  for(let y=Math.max(0,Math.ceil(Math.min(...ys)));y<=Math.min(ROWS-1,Math.max(...ys));y++)for(let x=Math.max(0,Math.ceil(Math.min(...xs)));x<=Math.min(COLS-1,Math.max(...xs));x++){
   const u=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/area,v=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/area;if(u<-1e-6||v<-1e-6||u+v>1+1e-6)continue
   const z=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]);if(z>map[y*COLS+x])map[y*COLS+x]=z
  }
 }
 const deep=(x,y)=>{const p=Math.min(COLS-1.001,Math.max(0,(x+WIDE)/STEP)),q=Math.min(ROWS-1.001,Math.max(0,(y-LOW)/STEP)),i=p|0,j=q|0,s=p-i,t=q-j,g=(a,b)=>map[b*COLS+a];return (g(i,j)*(1-s)+g(i+1,j)*s)*(1-t)+(g(i,j+1)*(1-s)+g(i+1,j+1)*s)*t}
 // Height goes straight forward, so a piece keeps its width from the front. The face curves back toward the sides, and the
 // camera looks down, which would lift the outer corners and make every eye look angry: LEVEL lowers them again.
 return (x,y,h,middle)=>{const z=deep(x,y),low=y+(z-deep(middle,y))*LEVEL;return [x,low,deep(x,low)+h]}
}
// Rings from the middle of a plate to its rim, then down into the head.
function plateMesh({points,h,dome},place){
 const RINGS=7,n=points.length,c=points.reduce((a,p)=>[a[0]+p[0]/n,a[1]+p[1]/n],[0,0]),out=[place(...c,h+dome)],faces=[]
 for(let r=1;r<=RINGS+1;r++){const k=Math.min(1,r/RINGS),up=r>RINGS?-.6:h+dome*Math.sqrt(1-k*k);for(const p of points)out.push(place(c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k,up))}
 for(let i=0;i<n;i++){const j=(i+1)%n;faces.push(0,1+i,1+j);for(let r=0;r<RINGS;r++){const a=1+r*n+i,b=1+r*n+j;faces.push(a,a+n,b,b,a+n,b+n)}}
 return {out,faces}
}
// A rounded bar along a smooth curve through the path.
function strokeMesh({path,h,dome},place){
 const curve=new T.CatmullRomCurve3(path.map(([u,y,w])=>new T.Vector3(u,y,w))),N=20,ACROSS=8,out=[],faces=[]
 for(let i=0;i<=N;i++){
  const p=curve.getPoint(i/N),t=curve.getTangent(i/N),l=Math.hypot(t.x,t.y)||1,nx=-t.y/l,ny=t.x/l
  for(let k=0;k<=ACROSS;k++){const s=k===0?-1:k===ACROSS?1:(k-1)/(ACROSS-2)*2-1,up=k===0||k===ACROSS?-.6:h+dome*Math.sqrt(Math.max(0,1-s*s));out.push(place(p.x+nx*s*p.z,p.y+ny*s*p.z,up))}
 }
 for(let i=0;i<N;i++)for(let k=0;k<ACROSS;k++){const a=i*(ACROSS+1)+k,b=a+ACROSS+1;faces.push(a,b,a+1,a+1,b,b+1)}
 for(const i of [0,N])for(let k=1;k<ACROSS;k++){const a=i*(ACROSS+1);faces.push(a,a+k,a+k+1)}
 return {out,faces}
}
// Builds both eyes of a design. firstRow: palette row of its first color. skinRow: the one of the head.
export function buildEyes(design,head,firstRow,skinRow){
 const face=head.userData.face??=faceMap(head),group=new T.Group(),keys=Object.keys(design.colors)
 for(const side of [1,-1])for(const part of design.parts){
  // A shine sits toward the light, so it is not mirrored.
  const place=(u,y,h)=>face(side*(design.x+u+(part.u??0))+(part.screen??0),design.y+y,h,side*design.x),{out,faces}=(part.path?strokeMesh:plateMesh)(part,place),g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(out.flat(),3));g.setIndex(faces);g.computeVertexNormals()
  const row=part.color==='skin'?skinRow:part.color===BROW?firstRow+EYE_COLORS-1:firstRow+keys.indexOf(part.color),mesh=new T.Mesh(g,indexedNormals(row,{side:T.DoubleSide}));mesh.frustumCulled=false;mesh.layers.set(1);mesh.userData.brow=part.color===BROW;group.add(mesh)
 }
 return group
}
// The shades of every palette row that belongs to the eyes. spread turns five shades into as many as are in use.
// brow: the ones of the brows.
export const eyeShades=(design,brow,spread)=>Array.from({length:EYE_COLORS},(_,i)=>i===EYE_COLORS-1?brow:spread(Object.values(design?.colors??{})[i]??Array(5).fill('#909090'))).flat()
