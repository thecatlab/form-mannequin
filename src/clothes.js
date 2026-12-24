// Fitted clothes, cut from the skin of the mannequin itself. Every point of the cloth is a point of the body moved out by a
// fraction of a pixel, held by the same bones, so clothes bend with every joint and follow every body size.
// All places are written on the body at rest, for its left side: x from the middle outward, y up from the ground, z to the front.
// A garment: loose(x,y,z) says how far it stands off the skin, the same for all its pieces, so no crack opens at a joint.
// A piece: part of the body, slot (which color), keep(x,y,z,own): above zero there is cloth; own is x from the joint.
// under: where the skin below is hidden, if that is more than keep. more: extra thickness, for borders.
const {min,max,abs,sin,exp,hypot}=Math
const ease=(a,b,v)=>{const t=min(1,max(0,(v-a)/(b-a)));return t*t*(3-2*t)},bump=(v,at,wide)=>exp(-(((v-at)/wide)**2))
const TRIM=.95,RIB=.1,DOWN=[0,-1,0],UP=[0,1,0]
// The neckline is a ring around the neck, lower in front than at the back.
const NECK=(x,y,z)=>min(39.6-y,max(37.05-.28*z-y,hypot(x*.93,z+.3)-3.45)),SLEEVE=31.5,HEM=21.7
const body=part=>[{part,slot:'top',keep:(x,y,z)=>NECK(x,y,z)-TRIM,under:NECK},{part,slot:'trim',keep:(x,y,z)=>min(NECK(x,y,z),TRIM-NECK(x,y,z)),more:RIB,hem:UP}]
const TSHIRT={
 // It hangs a little free below the waist and gathers just above it.
 loose:(x,y,z)=>.17+.15*(1-ease(24.8,27.5,y))+(x<5?.11*sin(y*1.5+abs(x)*.9+(z>0?0:1.6))*bump(y,26.6,1.3):.08*sin(y*1.7+z)*bump(y,33,1.1)),
 pieces:[...body('Torso'),...body('Neck'),{part:'Pelvis',slot:'top',keep:(x,y)=>y-HEM,hem:DOWN},
  {part:'upper arm',slot:'top',keep:(x,y)=>y-SLEEVE-TRIM,under:(x,y)=>y-SLEEVE},{part:'upper arm',slot:'trim',keep:(x,y)=>min(y-SLEEVE,SLEEVE+TRIM-y),more:RIB,hem:DOWN}]}
const BELT=[23.35,24.65],waist=[
 ...['Pelvis','Torso'].map(part=>({part,slot:'bottom',keep:(x,y)=>BELT[0]-y,under:(x,y)=>BELT[1]-y})),
 ...['Pelvis','Torso'].map(part=>({part,slot:'belt',keep:(x,y)=>min(y-BELT[0],BELT[1]-y),more:.05,hem:UP}))]
const CUFF=4.1,SHORT=14.3
const PANTS={
 loose:(x,y,z)=>.14+.2*(1-ease(4,8,y))+.09*sin(y*1.9+(z>0?0:1.4))*bump(y,11.6,1.6)+.1*sin(y*2.4+x)*bump(y,5.6,1),
 pieces:[...waist,{part:'thigh',slot:'bottom',keep:()=>1},{part:'shin',slot:'bottom',keep:(x,y)=>y-CUFF,hem:DOWN}]}
const SHORTS={
 loose:(x,y,z)=>.14+.2*(1-ease(14,20,y))+.07*sin(y*1.6+x)*bump(y,16.4,1.4),
 pieces:[...waist,{part:'thigh',slot:'bottom',keep:(x,y)=>y-SHORT,hem:DOWN}]}
// Low shoes: a pale sole around the edge, and a pale patch of laces on the instep.
const SOLE=1,lace=(x,y,z,own)=>min(1.1-abs(own),z-1.1,3.2-z,y-1.6)
const SHOES={
 loose:()=>.24,ground:0,
 pieces:[{part:'foot',slot:'shoe',keep:(x,y,z,own)=>min(y-SOLE,-lace(x,y,z,own)),under:()=>1},{part:'foot',slot:'sole',keep:(x,y)=>SOLE-y,more:.14},
  {part:'foot',slot:'sole',keep:lace,more:.06},{part:'shin',slot:'shoe',keep:(x,y)=>4.3-y,hem:UP}]}
export const SLOTS=['top','trim','bottom','belt','shoe','sole']
export const WARDROBE={
 top:{title:'Top',none:'None',items:[{id:'tshirt',name:'T-shirt',make:TSHIRT}],colors:{top:'#cf5f4a',trim:'#a23f3a'}},
 bottom:{title:'Bottom',none:'None',items:[{id:'pants',name:'Pants',make:PANTS},{id:'shorts',name:'Shorts',make:SHORTS}],colors:{bottom:'#4a6594',belt:'#3a4c70'}},
 shoes:{title:'Shoes',none:'None',items:[{id:'shoes',name:'Shoes',make:SHOES}],colors:{shoe:'#8a5a3c',sole:'#eadfc9'}},
}
// ---- Cuts a piece out of one body part. points and index: the skin of that part. origins: where every joint is at rest.
// Returns the points and faces of the cloth.
const mixed=(a,b,t)=>[...a.map(h=>({...h,v:h.v*(1-t)})),...b.map(h=>({...h,v:h.v*t}))]
// Where a point is on the body at rest, on its left side.
export const placeOf=(holds,origins)=>{const h=holds[0],o=origins[h.bone];return h.p.map((v,i)=>v+o[i])}
const askAt=(ask,[x,y,z],bone,origins)=>{const s=bone.startsWith('R ')?-1:1,own=/^[RL] /.test(bone);return ask(own?x*s:abs(x),y,z,(x-origins[bone][0])*s)}
export function cutPiece({points,index},bone,{keep,more=0,hem=null},{loose,ground=null},origins){
 const value=points.map(p=>askAt(keep,placeOf(p.holds,origins),bone,origins)),out=[],faces=[],known=new Map,edge=[]
 const put=(key,holds)=>{if(!known.has(key)){known.set(key,out.length);out.push(holds)}return known.get(key)}
 const skin=i=>points[i].over||points[i].holds,whole=i=>put(i,skin(i))
 const cut=(i,j)=>{if(i>j)[i,j]=[j,i];return put(i+'/'+j,mixed(skin(i),skin(j),value[i]/(value[i]-value[j])))}
 for(let f=0;f<index.length;f+=3){
  const t=[index[f],index[f+1],index[f+2]],on=t.map(i=>value[i]>=0),n=on.filter(Boolean).length
  if(!n)continue
  if(n===3){faces.push(...t.map(whole));continue}
  const k=on.findIndex(v=>v===(n===1)),[a,b,c]=[t[k],t[(k+1)%3],t[(k+2)%3]],ab=cut(a,b),ac=cut(a,c)
  if(n===1){faces.push(whole(a),ab,ac);edge.push([ab,ac])}else{faces.push(ab,whole(b),whole(c),ab,whole(c),ac);edge.push([ac,ab])}
 }
 // Moves a point out along the skin. All bones that hold it use the same distance, taken from its place on the body.
 // The creases tilt the direction too, or the light would miss them.
 const E=.05,lifted=(holds,by)=>{
  const at=placeOf(holds,origins),far=p=>askAt(loose,p,bone,origins),v=far(at),t=by??v+more
  const slope=by===undefined?[0,1,2].map(k=>(far(at.map((c,i)=>i===k?c+E:c))-v)/E):[0,0,0]
  return holds.map(h=>{
   const p=h.p.map((c,i)=>c+h.n[i]*t),along=slope.reduce((s,g,i)=>s+g*h.n[i],0),n=h.n.map((c,i)=>c-(slope[i]-c*along)),l=hypot(...n)||1
   if(ground!==null)p[1]=max(p[1],ground-origins[h.bone][1])
   return {...h,p,n:n.map(c=>c/l)}
  })
 }
 const cloth=out.map(h=>({holds:lifted(h)}))
 // A border folds back to the skin, so the edge has a thickness.
 if(hem||more){const under=new Map,inner=i=>{if(!under.has(i)){under.set(i,[cloth.length,cloth.length+1]);cloth.push({holds:cloth[i].holds.map(h=>({...h,n:hem||h.n}))},{holds:lifted(out[i],-.12).map(h=>({...h,n:hem||h.n}))})}return under.get(i)};for(const [i,j] of edge){const [a,b]=inner(i),[c,d]=inner(j);faces.push(a,b,c,c,b,d)}}
 return {points:cloth,index:faces}
}
// How far the skin goes in below a garment, so that it never comes through: 0 at the border, then quickly the full depth.
const TUCK=.35
export const tuckAt=({pieces},part,at,bone,origins)=>{let most=0;for(const p of pieces)if(p.part===part)most=max(most,askAt(p.under||p.keep,at,bone,origins));return TUCK*ease(.15,.7,most)}
