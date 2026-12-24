// The character: body, standing pose or animation, skin, eyes, hair and clothes. stand() puts all of it into the scene, and ramps() and
// about say what colors and materials it has. Nothing here knows about pixels.
import {findSeams,seamsNow} from './seams'
import {DoubleSide,Mesh,Vector3} from 'three'
import {mannequin} from './body'
import {indexedNormals,viewport} from './render'
import {LOWER,PART_NAMES as names,SKIN_START,UNDERWEAR,groupedPartColors,skinColor} from './defaults'
import {applyFrame,clearFrame} from './motion'
import {IDLES} from './idles'
import {STANDS} from './poses'
import {testShape} from './testshape'
import {EYES,EYES_START,EYE_COLORS,buildEyes,eyeShades} from './eyes'
import {BRAID,DEEP as DARK,HAIR_ROWS,KNOT,LOCKS,VOLUME,hairMesh,tools} from './hair'
import {SLOTS,WARDROBE} from './clothes'
import {SWINGS,SWING_START,bend,moment,swing} from './sway'
import {HAIR_COLOR,HAIR_START,TIE_COLOR,hairstyle} from './hairstyles'
import {rgb,hexOf,spreadShades} from './shade'
import {munsellDarker,munsellShades} from './munsell-shades'
// Every material has a row: one per body part, one for the cube, ball and cylinder, one for each of a few locks of hair, so neighbors
// can be told apart, one for the dark layer below them and one for ribbons, buns and braids, five for each cloth, and the eyes.
const HAIR=names.length+1,HEAD=names.indexOf('Head'),DEEP=HAIR+DARK,RIBBON=DEEP+1,CLOTH=HAIR+HAIR_ROWS,EYE_ROWS=CLOTH+SLOTS.length*5
export const view=viewport(EYE_ROWS+EYE_COLORS,EYE_ROWS)
const {scene}=view,shape=testShape(names.length);scene.add(shape.root)
const HAIR_MATERIALS=Array.from({length:HAIR_ROWS},(_,i)=>indexedNormals(HAIR+i)),GRAY='#909090' // The color of the plain objects.
export const state={subject:'',figure:'male',pose:0},FIGURES=['male','female']
// ---- The body. Every mannequin keeps sizes of its own.
const plain={size:1,length:1,width:1,depth:1,x:0,y:0,z:0,bend:0,visible:true,keep:'joint'},bodies={}
export let man,config
let waist,bust,bare=false // bare: only the body, standing, for measuring the light.
const PARTS=[['Head','Head'],['Neck','Neck'],['Upper body','Torso'],['Chest','chest'],['Waist','waist'],['Hips','Pelvis'],['Upper arm','upper arm'],['Forearm','forearm'],['Hand','hand'],['Upper leg','thigh'],['Lower leg','shin'],['Foot','foot']]
const MEASURES=[['size','Size'],['length','Height'],['width','Width'],['depth','Depth']]
// Left and right change together. The waist is the lower part of the upper body and has no height of its own.
export const BODY={'Whole body':[['heads','Heads tall',3.5,1.5,8,.1]],...Object.fromEntries(PARTS.map(([title,part])=>[title,part==='chest'?[['chest.size','Size',1,.4,1.6,.05]]:part==='waist'?MEASURES.filter(([m])=>m!=='length').map(([m,label])=>['waist.'+m,label,1,.5,2,.02]):MEASURES.map(([m,label])=>[part+'.'+m,label,1,.4,3,.02])]))}
export const BODY_FIELDS=Object.values(BODY).flat()
const sides=part=>names.filter(name=>name.replace(/^[RL] /,'')===part)
export const bodyValue=key=>{const [part,measure]=key.split('.');return key==='heads'?man.heads:part==='waist'?waist[measure]:part==='chest'?bust[measure]:config[sides(part)[0]][measure]}
export const setBody=(key,v)=>{const [part,measure]=key.split('.');if(key==='heads')man.heads=v;else if(part==='waist')waist[measure]=v;else if(part==='chest')bust[measure]=v;else for(const name of sides(part))config[name][measure]=v}
export const bodySizes=()=>Object.fromEntries(BODY_FIELDS.map(([key])=>[key,bodyValue(key)])),firstSizes=()=>bodies[state.figure].first
// sizes: what was saved for this body.
export function figure(kind,sizes){
 const b=bodies[kind]??=(()=>{
  const man=mannequin(kind),pose=man.pose;man.pose=(...a)=>{pose(...a);const f=!bare&&playing();f?applyFrame(man,f):clearFrame(man)}
  man.heads=+man.natural.toFixed(2);scene.add(man.root);names.forEach((name,i)=>man.parts[name].children[0].material=indexedNormals(i))
  return {man,config:Object.fromEntries(names.map(name=>[name,{...plain}])),waist:{size:1,width:1,depth:1},bust:{size:1}}
 })()
 for(const k in bodies)bodies[k].man.root.visible=false
 ;({man,config,waist,bust}=b);state.figure=kind
 // 3.48 and 3.49 heads were the starting sizes before the head became smaller. Saved, they mean nothing was changed.
 if(!b.first){b.first=bodySizes();for(const [key,,,low,high] of BODY_FIELDS){const v=sizes?.[key];if(key==='heads'&&(v===3.48||v===3.49))continue;if(typeof v==='number'&&v>=low&&v<=high)setBody(key,v)}}
}
// ---- Standing poses and animations. A standing pose only breathes. An extra plays after one round of the calm breath.
export const CLIPS=[...STANDS,...IDLES],play={id:null,at:0,paused:false,since:0},CALM=IDLES.find(a=>a.type==='breath'),clip=(id=play.id)=>CLIPS.find(a=>a.id===id)
export const steps=a=>[...a.type==='extra'?CALM.frames:[],...a.frames],lead=a=>a.type==='extra'?CALM.frames.length:0
// The frame on screen now, or null for the plain pose or a walk frame.
export const playing=()=>play.id&&!state.subject?steps(clip())[play.at]:null
export function start(id,frame=0,paused=false){play.id=clip(id)?id:null;if(play.id)play.last=play.id;play.at=play.id?lead(clip())+Math.min(clip().frames.length-1,Math.max(0,frame)):0;play.paused=paused;play.since=performance.now()}
export const ownFrame=()=>Math.max(0,play.at-lead(clip()))
// ---- Skin. With skin color the whole body has one tone, from 0, white, to 100, black, and a plain top and shorts. She always wears
// the top, he can take it off. Without it, the parts have colors of their own.
export const skin={...SKIN_START}
const dressed=()=>skin.on&&(skin.top||state.figure!=='male')
export const partColor=name=>name==='Torso'&&clothes.top&&skin.on?skinColor(skin.tone):name==='Pelvis'&&clothes.bottom?clothes.colors.bottom:skin.on?(name==='Torso'&&!dressed()?null:UNDERWEAR[name])??skinColor(skin.tone):groupedPartColors[name]
// ---- Eyes: solid pieces on the head in the 3D picture, the id of a design or '' for none. The sprite has drawings of its own.
export const eyes={design:EYES_START,brows:true},eyeDesign=()=>EYES.find(e=>e.id===eyes.design)
export function wearEyes(on=true){
 const b=bodies[state.figure],id=on&&!bare?eyes.design:'';b.eyes??={}
 if(id&&!b.eyes[id])man.sockets.Head.add(b.eyes[id]=buildEyes(eyeDesign(),man.parts.Head.children[0],EYE_ROWS,HEAD))
 for(const k in b.eyes){b.eyes[k].visible=k===id;for(const m of b.eyes[k].children)m.visible=!m.userData.brow||eyes.brows}
}
// ---- Clothes, one piece for each place.
export const clothes={top:'',bottom:'',shoes:'',colors:Object.assign({},...Object.values(WARDROBE).map(w=>w.colors))},PLACES=Object.keys(WARDROBE)
const clothRow=(slot,part)=>CLOTH+SLOTS.indexOf(slot)*5+(/arm|hand/.test(part)?part[0]==='R'?1:2:/thigh|shin|foot/.test(part)?part[0]==='R'?3:4:0),fabrics={},WORN={top:'top',trim:'top',bottom:'bottom',belt:'bottom',shoe:'shoes',sole:'shoes'}
const garment=place=>bare?null:WARDROBE[place].items.find(i=>i.id===clothes[place])
function wearClothes(){
 const b=bodies[state.figure];b.clothes??={}
 for(const place of PLACES){const g=garment(place);if(g&&!b.clothes[g.id])b.clothes[g.id]=man.dress(g.make,(slot,part)=>fabrics[clothRow(slot,part)]??=indexedNormals(clothRow(slot,part),{side:DoubleSide}))}
 for(const id in b.clothes)for(const m of b.clothes[id])m.visible=!state.subject&&PLACES.some(p=>garment(p)?.id===id)
 const now=PLACES.map(garment).filter(Boolean);man.tuck(now.map(g=>g.make),now.map(g=>g.id).join())
}
// ---- Hair: one solid on the head, built when it is first worn. It follows the size of the head.
export const hair={style:HAIR_START,color:HAIR_COLOR,tie:TIE_COLOR,swing:SWING_START}
function wearHair(){
 const b=bodies[state.figure],id=bare?'':hair.style;b.hair??={}
 if(id&&!b.hair[id]){const s=hairstyle(id),m=new Mesh(hairMesh(s.make(tools(state.figure,s.volume)),s.sway),HAIR_MATERIALS);m.frustumCulled=false;m.layers.set(1);man.sockets.Head.add(b.hair[id]=m)}
 for(const k in b.hair)b.hair[k].visible=k===id
}
// It swings with the animation or the walk. All frames of a loop are worked out together and kept until the body changes.
const WALK_MS=100
function swayHair(body){
 const m=bodies[state.figure].hair?.[hair.style];if(!m?.visible)return
 const g=m.geometry,{strands}=g.userData.sway,walks=!playing()&&state.pose>0,clipName=playing()?play.id:walks?'walk':'',name=clipName&&clipName+' '+hair.swing;let shape=null
 if(name&&strands.length){
  const key=JSON.stringify([config,body,man.heads]),d=g.userData;if(d.key!==key){d.key=key;d.loops={}}
  d.loops[name]??=(()=>{
   const {id,at}=play,take=pose=>{man.pose(pose,config,body);return moment(man)},frames=walks?[1,2,3,4,5,6,7,8].map(i=>({ms:WALK_MS,body:take(i)})):steps(clip()).map((f,i)=>{play.at=i;return {ms:f.ms,body:take(0)}})
   play.id=null;const rest=take(0);play.id=id;play.at=at;return swing({strands},state.figure,rest,frames,hair.swing)
  })()
  shape=d.loops[name][walks?state.pose-1:play.at]
 }
 if(shape===m.userData.shape)return
 bend(g,shape);Object.assign(m.userData,{shape,high:null,pressed:'1,1'})
}
// A stretch or a jump may lift tall hair out of the picture. There, what rises above the skull is pressed flatter, as a fast
// move up would do anyway. The hair on the skull itself stays, so no scalp shows.
const tip=new Vector3(),COVER=.7
function pressHair(values){
 const m=bodies[state.figure].hair?.[hair.style];if(!m?.visible)return
 const at=m.geometry.attributes.position,d=m.userData
 d.high??=[...Array(at.count).keys()].filter(i=>at.getY(i)>man.top+COVER).map(i=>[i,at.getY(i)]).sort((a,b)=>b[1]-a[1])
 view.aimCamera(values);m.updateWorldMatrix(true,false)
 // First only what stands above the hair on the crown, such as a bun, then the crown itself.
 const some=d.high.filter((h,k)=>k%6===0),low=man.top+COVER,shell=low+VOLUME.top,place=(y,[a,b])=>{const v=y>shell?shell+(y-shell)*a:y;return low+(v-low)*b}
 const highest=p=>{let v=-9;for(const [i,y] of some)v=Math.max(v,tip.set(at.getX(i),place(y,p),at.getZ(i)).applyMatrix4(m.matrixWorld).project(view.camera()).y);return (1-v)*32}
 const press=[1,1];for(const k of [0,1])while(press[k]>.1&&highest(press)<.9)press[k]-=.1
 if(press.join()===(d.pressed??'1,1'))return
 d.pressed=press.join();for(const [i,y] of d.high)at.setY(i,place(y,press));at.needsUpdate=true
}
// ---- Puts everything into the scene, turned to the view. The eyes stay off, as the sprite is made without them.
// measure: only the body in its plain pose. What the light limits come from never changes with hair, clothes or movement.
// The head moves in whole sprite pixels, counted from where it is when the character just stands. Between two of them every pixel of
// hair and face would change with the smallest move.
const spot=new Vector3(),still=new Vector3(),rests=new Map // rests: the place of the head on a body that just stands.
function holdHead({zoom,...values},key){
 const head=man.pivots.Head,camera=view.camera(),rest=rests.get(key);if(!rest)return
 view.aimCamera({zoom,...values});man.root.updateMatrixWorld(true);still.copy(rest).applyAxisAngle(man.root.up,man.root.rotation.y).add(man.root.position).applyMatrix4(camera.matrixWorldInverse)
 spot.setFromMatrixPosition(head.matrixWorld).applyMatrix4(camera.matrixWorldInverse);for(const k of ['x','y'])spot[k]=still[k]+Math.round((spot[k]-still[k])*zoom)/zoom
 head.position.copy(head.parent.worldToLocal(spot.applyMatrix4(camera.matrixWorld)))
}
function keepRest(key){man.root.updateMatrixWorld(true);rests.delete(key);if(rests.size>299)rests.delete(rests.keys().next().value);rests.set(key,man.root.worldToLocal(new Vector3().setFromMatrixPosition(man.pivots.Head.matrixWorld)))}
// The seams between the locks of the hair, where they are now. Null without hair, or if none can be found.
export function hairSeams({zoom}){
 const m=bodies[state.figure].hair?.[hair.style];if(!m?.visible)return null
 const d=m.geometry.userData;if(d.seams===undefined)try{d.seams=findSeams(d.locks)}catch{d.seams=[]}
 return d.seams.length?seamsNow(d.seams,m.geometry.attributes.position.array,m.matrixWorld.clone().premultiply(view.camera().matrixWorldInverse).elements,zoom):null
}
export function stand(values,measure=false){
 const turn=values.angle*Math.PI/180;man.root.visible=!state.subject;shape.pose(state.subject,{...plain,keep:'middle'},turn,1);if(state.subject)return
 const key=bodyKey();bare=measure;const body={waist:{width:waist.size*waist.width,depth:waist.size*waist.depth},chest:bust.size,covered:dressed()}
 wearEyes(false);wearHair();wearClothes();swayHair(body);man.pose(measure||playing()?0:state.pose,config,body);bare=false
 man.root.position.y=LOWER;man.root.rotation.y=turn;man.root.scale.y=man.tall;if(measure)keepRest(key);else if(values.hairLines&&values.seams&&hair.style)holdHead(values,key);man.settle();pressHair(values)
}
export const bodyKey=()=>state.subject||JSON.stringify([state.figure,waist,bust,dressed(),man.heads,config])
// ---- Colors. The shades of every material from dark to light, one list per row. color: how shades are made, for munsellShades.
export const shadesOf=(hex,{shades,contrast,warmSkin},cool)=>munsellShades(hex,shades,{cool,gap:contrast/100,reds:warmSkin})
export function ramps(v,cool){
 const make=hex=>shadesOf(hex,v,cool),main=make(hair.color),low=make(munsellDarker(hair.color,25,cool,v.warmSkin)) // The dark layer is one shade darker than the locks on it.
 return [...names.map(n=>make(partColor(n))),make(GRAY),...Array(LOCKS).fill(main),low,make(hair.tie),main,main,...SLOTS.flatMap(slot=>Array(5).fill(make(clothes.colors[slot]))),...eyeRamps(v,cool)]
}
// The brows match the hair, the lids are the skin in shade. They are nearly flat, as brows this small would turn gray in the light.
const browColor=(v,cool)=>hair.style?shadesOf(hair.color,v,cool)[v.shades>3?1:0]:'#5a3a2c'
function eyeRamps(v,cool){
 const brow=browColor(v,cool),own=shadesOf(brow,{...v,shades:5},cool),mid=rgb(own[2]),flat=t=>hexOf(mid.map((c,k)=>c+(rgb(own[t<0?0:3])[k]-c)*Math.abs(t))),list=eyeShades(eyeDesign(),spreadShades([-.6,-.35,0,.15,.3].map(flat),v.shades),five=>spreadShades(five,v.shades))
 return Array.from({length:EYE_COLORS},(_,i)=>list.slice(i*v.shades,(i+1)*v.shades))
}
export const eyeInks=(v,cool)=>({b:rgb(browColor(v,cool)),s:rgb(shadesOf(partColor('Head'),v,cool)[1]),...Object.fromEntries(Object.entries(eyeDesign().inks).map(([k,c])=>[k,rgb(c)]))})
// ---- What each row is, for sprite.js. Parts that make one limb count together.
const isBraid=row=>row===HAIR+BRAID,isShape=row=>row===HAIR+KNOT||isBraid(row),isHair=row=>row>=HAIR&&row<=DEEP||isShape(row)
const LIMBS=[...names,'',...Array(HAIR_ROWS).fill('Hair'),...SLOTS.flatMap(()=>['Torso','R hand','L hand','R foot','L foot']),...Array(EYE_COLORS).fill('Head')].map(name=>/arm|hand/.test(name)?name[0]+' arm':/thigh|shin|foot/.test(name)?name[0]+' leg':name==='Head'||name==='Hair'?name:name?'body':'object'),limb=row=>LIMBS[row]??'object'
const title=s=>s[0].toUpperCase()+s.slice(1),nameOf=row=>row===DEEP?'Hair below':row===RIBBON?'Ribbon':isHair(row)?'Hair':row>=CLOTH?title(SLOTS[(row-CLOTH)/5|0]):!skin.on||state.subject?'Part':partColor(names[row])===UNDERWEAR[names[row]]?'Underwear':'Skin'
export const about=()=>({HAIR,HEAD,DEEP,RIBBON,CLOTH,KNOT:HAIR+KNOT,isHair,isShape,isBraid,limb,name:nameOf,torso:row=>names[row]==='Torso',isCloth:row=>row>=CLOTH&&row<EYE_ROWS-10,hair:!!hair.style&&!state.subject,
 // Locks of hair count as one color, and so do the bare parts of one limb. Every piece of cloth is its own.
 groups:row=>isHair(row)&&!isShape(row)?'hair':row<names.length?limb(row):row,
 worn:state.subject?[names.length]:[...names.keys(),...hair.style?[HAIR,DEEP,RIBBON]:[],...SLOTS.flatMap((slot,k)=>clothes[WORN[slot]]&&!(slot==='belt'&&clothes.top)?[CLOTH+k*5]:[])], // A shirt always covers the belt.
 inkRow:({name,row})=>name==='Sole'?CLOTH+SLOTS.indexOf('shoe')*5:row}) // Soles are light, but the line on the ground is dark.
// The borders this character can have, see borders.js. A plain top and shorts count as shirt and pants.
export function bordersWorn(){
 if(state.subject)return []
 const style=hairstyle(hair.style),plain=skin.on,shirt=!!clothes.top||nameOf(names.indexOf('Torso'))==='Underwear',pants=!!clothes.bottom||plain
 return [...style?['hairFace',...style.tied||style.id==='crown'?['tiedHair']:[],'hairBody']:[],'headNeck',...shirt?['shirtNeck','shirtArms']:[],...shirt||pants?['waist']:[],...pants?['pantsLegs']:[],...clothes.shoes&&clothes.bottom!=='pants'?['shoes']:[],'arms','legs']
}
// ---- Saving and loading. Anything unknown falls back to the start.
const HEX=/^#[0-9a-f]{6}$/i
export const readLook=()=>({brows:eyes.brows,hair:{...hair},clothes:{...clothes,colors:{...clothes.colors}}})
export const fullLook=({brows,hair:h,clothes:c}={})=>({brows:brows!==false,hair:{style:hairstyle(h?.style)?h.style:HAIR_START,color:HEX.test(h?.color)?h.color:HAIR_COLOR,tie:HEX.test(h?.tie)?h.tie:TIE_COLOR,swing:Object.hasOwn(SWINGS,h?.swing)?h.swing:SWING_START},
 clothes:{...Object.fromEntries(PLACES.map(p=>[p,WARDROBE[p].items.some(i=>i.id===c?.[p])?c[p]:''])),colors:Object.fromEntries(Object.entries(Object.assign({},...PLACES.map(p=>WARDROBE[p].colors))).map(([k,v])=>[k,HEX.test(c?.colors?.[k])?c.colors[k]:v]))}})
export function wearLook(old){const look=fullLook(old);eyes.brows=look.brows;Object.assign(hair,look.hair);Object.assign(clothes,look.clothes)}
export const pickEyes=id=>{eyes.design=id===''||EYES.some(e=>e.id===id)?id:EYES_START}
export function wearSkin(look){skin.on=look?look.on===true:SKIN_START.on;skin.top=look?.top!==false;skin.tone=look?.tone>=0&&look.tone<=100?look.tone:SKIN_START.tone}
export const isPose=v=>Number.isInteger(v)&&v>=0&&v<=8
