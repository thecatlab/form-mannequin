// Hairstyles for any mannequin, made of big flat locks. A lock is about four pixels wide and ends in a point; the eyes stay
// free. See hair.js for how places are written: [turn, reach]. Positive turns are his left, the right side of a front view.
import {ease} from './sculpt'
// A value that changes around the head: [[turn, value], ...] for one side, the same on both.
const around=list=>t=>{const a=Math.abs(t);for(let i=1;i<list.length;i++)if(a<=list[i][0]){const [p,u]=list[i-1],[q,v]=list[i];return u+(v-u)*ease(p,q,a)}return list.at(-1)[1]}
const both=f=>[1,-1].flatMap(f)
// Where the dark layer ends: short around the ears, or down to the nape.
const NAPE=around([[0,.4],[45,.46],[62,.56],[76,.92],[92,1.05],[125,1.4],[180,1.5]]),EARS=around([[0,.4],[45,.46],[62,.56],[76,.9],[88,1],[120,1.25],[180,1.38]])
// Two layers of locks around the sides and the back, the upper ones shorter and over the gaps of the lower ones.
// hem(turn): where the lower layer ends. flick: how far off the head the tips end. twist: how far they lean to one side.
function back(t,hem,{w=2.3,lift=.8,flick=.3,twist=0,from=[180,.12],start=78,upper=.72,top=true}={}){
 const low=[start,start+27,start+56,180,-start-56,-start-27,-start],high=[start+12,start+42,start+76,-start-76,-start-42,-start-12]
 const fall=(a,e,l,wide)=>t.lock([[a*.25+from[0]*.75*Math.sign(a||1),from[1]],[a,Math.min(.6,e*.5)],[a+twist,e]],wide,{lift:l,tip:Math.min(flick,.5)})
 return [...low.map(a=>fall(a,hem(a),lift,w)),...(top?high.map(a=>fall(a,hem(a)*upper,lift+.35,w*1.02)):[])]
}
// One strand on each side, in front of the ear, that closes in on the face. end: how far down.
const FRAME=(t,end,{turn=84,w=1.5,lift=.7,tip=.1,sides=[1,-1]}={})=>sides.map(s=>t.lock([[s*26,.16],[s*(turn-14),.52],[s*turn,.92],[s*(turn+1),end]],w,{lift,tip,n:24}))
// Long locks that fall over the shoulders and down the chest. low: where they end. wave: how far they swing out and in.
const CHEST=(t,{low=-15,wave=0,w=2.5}={})=>both(s=>[[7.5,0,1.15,1.6],[8.7,-1.6,1,.6]].map(([x,z,k,up],i)=>{const n=10,top=5+up;return t.wisp(Array.from({length:n+1},(_,j)=>{const v=j/n,y=top+(low*(i?.86:1)-top)*v,out=Math.sin(v*Math.PI*3+(i?1.6:0))*wave*v**.4;return [s*(x+1.1*Math.sin(v*Math.PI)-1*v*v+out),y,z+1.2+4.4*ease(.12,.62,v)-.6*v]}),[w*.45,w*.85,w*1.05,w*.95,.15],{c:[s*5,-4,-2],n:28,thick:1.2,form:.5})}))
// The fringe most girls and boys of the studio share: parted on his right, swept over to his left, down to the brows.
const SWEEP=(t,{low=.76,end=1.55}={})=>[t.crown([-80,.1],3.3,1.15),FRAME(t,end),
 t.lock([[-30,.16],[-46,.42],[-68,.72],[-84,1.02]],1.9,{lift:.8}),
 t.lock([[-30,.2],[14,.32],[60,.52],[84,.96],[88,1.25]],1.9,{lift:.8}),
 t.lock([[-31,.22],[10,.4],[52,low+.08]],2.2,{lift:.9,tip:.2}),
 t.lock([[-31,.24],[-4,.44],[26,low+.03]],2.1,{lift:1,tip:.25}),
 t.lock([[-31,.25],[-20,.44],[0,low-.05]],1.8,{lift:1.1,tip:.3}),
 t.lock([[-32,.08],[30,.12],[90,.5],[102,.98]],2.6,{lift:1.25})]
// Middle parting, both sides curving out and down beside the face.
const CURTAIN=(t,{end=1.2}={})=>[FRAME(t,end,{turn:85,w:1.7}),...both(s=>[
 t.lock([[s*4,.12],[s*34,.38],[s*66,.66],[s*85,1.05]],2.1,{lift:.9}),
 t.lock([[s*3,.24],[s*20,.46],[s*48,.72]],1.8,{lift:1}),
 t.lock([[s*6,.05],[s*60,.24],[s*90,.6],[s*98,1.05]],2.6,{lift:1.3})])]
// Straight across, on the brows.
const BLUNT=(t,{low=.72,end=1.5}={})=>[FRAME(t,end,{turn:83}),...[-50,-25,0,25,50].map((a,i)=>t.lock([[a*.5,.1],[a*.9,.4],[a,low+(i%4?0:.04)]],2.25,{lift:.75+(i%2)*.2,end:1.3,tip:.2}))]
// Everything combed up and back from the hairline to where it is tied.
const PULLED=(t,to,{turns=[-100,-74,-50,-26,0,26,50,74,100],w=2,back:rear=true}={})=>[...turns.map(a=>t.lock([[a,EARS(a)*.98],[a+(to[0]-a)*.08,EARS(a)*.55],to],w,{start:.75,root:.3,lift:.75,tip:.8,end:.5})),...(rear?[-125,-152,180,152,125].map(a=>t.lock([[a,EARS(a)],[a,EARS(a)*.6],to],w*1.1,{start:.75,root:.3,lift:.75,tip:.8,end:.5})):[])]
// Places on a line combed straight back over the head. side: degrees away from the middle. steps: 0 is the front, 90 the top, 180 the back.
const comb=(side,steps)=>steps.map(s=>{const b=side*Math.PI/180,p=s*Math.PI/180,x=Math.sin(b),y=Math.cos(b)*Math.sin(p),z=Math.cos(b)*Math.cos(p);return [Math.atan2(x,z)*180/Math.PI,y>=0?1-Math.asin(y)*2/Math.PI:1-y*1.05]})
// A tail leaves the head at the ribbon, turns over by its own weight and drops straight down. out: the way it leaves, far: how far, down: how long.
const drop=([x,y,z],[a,,c],far,down)=>[[0,0],[.62,.2],[1,-1.6],[1.04,-.38*down],[1,-.7*down],[.95,-down]].map(([o,h])=>[x+a*o*far,y+h,z+c*o*far])
// Pulls the hair of one side to a place on that side, for buns and tails.
const TOSIDE=(t,s,[turn,reach])=>[...(s>0?[t.lock([[180,.1],[180,.7],[180,1.36]],2.2,{lift:.55,start:.9,end:.8})]:[]),...[60,84,108,132,154,174].map(a=>t.lock([[s*a,EARS(a)],[s*(a*.55+turn*.45),(EARS(a)+reach)/2],[s*turn,reach]],2,{start:.8,root:.3,lift:.75,tip:.7,end:.5})),t.lock([[s*177,1.34],[s*160,1.02],[s*(150+turn)/2,(.9+reach)/2],[s*turn,reach]],2.5,{start:.95,root:.35,lift:.7,tip:.7,end:.5}),...[[177,.8],[176,.42],[150,.1]].map(([a,r])=>t.lock([[s*a,r],[s*(a+turn)/2,(r+reach)/2],[s*turn,reach]],2,{start:.9,root:.4,lift:.8,tip:.75,end:.5}))]
// Two layers of long locks that sway from side to side on the way down.
const WAVES=t=>[[[92,112,134,157,180,-157,-134,-112,-92],3.5,1.2,2.6,.5],[[102,124,146,169,-169,-146,-124,-102],2.6,1.6,2.5,.3]].flatMap(([turns,end,lift,w,from])=>turns.map((a,i)=>{const s=a>0?1:-1;return t.lock([[a*.5+s*60,from*.4],[a,.62],[a-s*8,1.15],[a+s*9,1.65],[a-s*7,end-.45],[a+s*3,end]],w,{lift,tip:lift+.5,n:26,start:.7})}))
const SHORT=around([[60,1.4],[90,1.62],[130,1.85],[180,1.95]])
// sway: how loose the hair is. Without it, as with wax or a short cut, it keeps its shape. See hairMesh.
export const HAIRSTYLES=[
 {id:'crop',name:'Crop',volume:{side:1,back:.8},about:'Short on the sides, textured on top and combed forward',make:t=>[t.cap(.3,EARS),t.crown([180,.05]),back(t,around([[60,.8],[90,.86],[180,1.15]]),{w:2.2,lift:.5,flick:.1,upper:.7}),
  ...[-60,-36,-12,12,36,60].map((a,i)=>t.lock([[a*.6,.1],[a*.9,.36],[a+(i%2?7:-5),.64+(i%2)*.07]],1.9,{lift:.8+(i%2)*.3,tip:.6}))]},
 {id:'undercut',name:'Undercut',volume:{top:1.8,front:.9,side:.35,back:.5},about:'Shaved sides, the top combed up and back',make:t=>[t.cap(.22,EARS),
  ...[-42,42,-28,28,-14,14,0].map((b,i)=>t.lock(comb(b,[39+Math.abs(b)*.16,60,95,132,164-Math.abs(b)*.3]),2,{start:.8,root:.25,lift:1.1+(i>1)*.2+(i>3)*.25,tip:-.1,thick:1.1}))]},
 {id:'slick',name:'Swept back',sway:{flex:.25,rate:20},volume:{front:.8,side:1.3},about:'Combed back over the ears in long locks',make:t=>[t.cap(.35,NAPE),t.fill(a=>EARS(a)*1.12,.6),
  ...[-58,58,-44,44,-30,30,-15,15,0].map((b,i)=>{const a=Math.abs(b);return t.lock(comb(b,[a>50?60:40+a*.18,85,120,160,a>50?205:200]),2,{start:.8,root:.15,lift:.85+(i>1)*.2+(i>5)*.25,tip:.5,thick:.95})}),
  ...[-150,150,180].map(a=>t.lock([[a,.7],[a,1.1],[a*.98,1.66]],2.3,{start:.9,lift:.7,tip:.5}))]},
 {id:'parted',name:'Side part',sway:{flex:.3,rate:18},volume:{side:1.2,back:1.6},about:'A neat parting with the fringe laid over',make:t=>[t.crown([175,.07],2.7,.95),t.crown([-70,.1],2.3,.9),t.cap(.4,EARS),t.fill(a=>EARS(a)*.8),back(t,around([[60,1],[90,1.15],[180,1.5]]),{w:2.1,lift:.6,from:[150,.2]}),
  t.lock([[-34,.4],[-6,.36],[36,.48],[68,.7],[88,1.08]],2,{start:.7,lift:.8}),t.lock([[-34,.3],[0,.24],[50,.34],[84,.66],[92,1]],2.1,{lift:.95}),t.lock([[-34,.18],[20,.1],[90,.4],[102,.95]],2.2,{lift:1.1}),t.lock([[-34,.42],[-14,.5],[22,.7]],1.4,{lift:.5}),
  t.lock([[-36,.38],[-54,.48],[-74,.7],[-82,1.1]],1.7,{lift:.7}),t.lock([[-36,.24],[-66,.38],[-92,.72],[-96,1.12]],2,{lift:.85})]},
 {id:'mop',name:'Mop',sway:{flex:.5,rate:16},about:'Soft layers with a pointed fringe to the brows',make:t=>[t.crown([180,.05]),t.cap(.4,NAPE),back(t,around([[60,1.2],[90,1.35],[180,1.7]]),{w:2.4,lift:.9,flick:.5}),
  ...[[-66,-84,1.05,1.9,.9],[64,82,1.05,1.9,.9],[-34,-42,.82,2.1,1.05],[32,40,.8,2.1,1.05],[-12,-18,.8,2,1.25],[12,8,.76,2.1,1.4]].map(([a,b,e,w,l])=>t.lock([[a*.4,.08],[a,.36],[b,Math.abs(a)>50?e:e-.05]],w,{lift:l}))]},
 {id:'fringe',name:'Long fringe',sway:{flex:.45,rate:16},about:'One big sweep down beside the eye',make:t=>[t.cap(.4,EARS),t.crown([170,.06]),back(t,around([[60,1.25],[90,1.35],[180,1.55]]),{w:2.2,lift:.7}),
  t.lock([[30,.1],[-40,.14],[-92,.5],[-102,1.2]],2.5,{lift:1}),t.lock([[30,.32],[4,.44],[-30,.62],[-52,.74]],2,{lift:1.15}),t.lock([[30,.2],[-6,.3],[-46,.5],[-78,.84],[-88,1.42]],2.4,{lift:1.5,thick:1.1}),
  t.lock([[32,.26],[50,.42],[72,.62],[84,1.08]],1.9,{lift:.8}),t.lock([[32,.12],[70,.3],[98,.68],[102,1.1]],2.2,{lift:.95})]},
 {id:'spiky',name:'Spiky',volume:{top:1,side:.5,back:.9},about:'Short sides, sharp points swept over to one side',make:t=>[t.cap(.3,EARS),t.fill(a=>EARS(a)*.8,.5),
  ...[[-150,.95],[180,1],[150,.95],[120,.85],[-120,.85]].map(([a,r])=>t.lock([[a,.3],[a,r*.7],[a-6,r+.12]],2,{lift:.7,tip:.7})),
  ...[[62,.12,.5],[104,.1,.55],[-160,.1,.6],[160,.1,.6]].map(([a,r,e])=>t.lock([[a,r],[a+10,(r+e)/2],[a+14,e]],2.2,{lift:1,tip:1.6})),
  t.lock([[44,.4],[66,.62],[86,.96]],1.6,{lift:.7,tip:.3}),
  ...[[[50,.3],[10,.38],[-30,.66]],[[48,.38],[22,.5],[-4,.76]],[[52,.44],[38,.56],[24,.7]],[[50,.22],[-20,.3],[-60,.78]],[[60,.12],[-50,.22],[-84,.72]]].map((p,i)=>t.lock(p,1.9,{lift:.9+(i===0||i>2)*.35,tip:i>2?1.5:.5})),
  ...[[-62,.34,3.6,[-1,.25,.35]],[-92,.4,4,[-1,.15,0]],[-122,.42,3.8,[-1,.1,-.4]],[-80,.16,4,[-1.2,.1,.1]],[-140,.2,3.8,[-1,.1,-.6]],[-30,.2,3.2,[-1.1,0,.5]],[100,.14,3.4,[-1.2,-.1,-.1]],[180,.34,3.6,[-.7,.1,-.8]],[70,.3,2.6,[-.4,.2,.2]]].map(([a,r,l,lean])=>t.spike(a,r,l*1.55,2.7,lean))]},
 {id:'short',name:'Short bob',sway:{flex:.65,rate:14},about:'Chin length, close to the cheeks and the nape',make:t=>[t.crown([-150,.06]),t.cap(.45,NAPE),t.fill(a=>EARS(a)*.8),back(t,SHORT,{w:2.4,lift:1,flick:.4,upper:.76}),SWEEP(t)]},
 {id:'down',name:'Hair down',sway:{flex:1,rate:9},about:'Wavy, over the shoulders',make:t=>[t.crown([-150,.06]),t.cap(.45,around([[0,.4],[45,.46],[62,.56],[78,1],[92,1.6],[180,2]])),t.fill(EARS),...WAVES(t),CHEST(t,{wave:1.3}),SWEEP(t,{end:1.9})]},
 {id:'straight',name:'Long straight',sway:{flex:1,rate:9},about:'Middle parting, straight down the back',make:t=>[t.crown([180,.04]),t.cap(.45,around([[0,.36],[30,.42],[62,.56],[78,1],[92,1.8],[180,2.3]])),back(t,around([[60,3.3],[90,3.5],[180,3.7]]),{w:2.6,lift:1,flick:.8,upper:.62,start:84}),CHEST(t,{low:-16}),CURTAIN(t,{end:2.2})]},
 {id:'pony',tied:true,name:'Ponytail',sway:{flex:.5,rate:8},about:'Tied at the back with a ribbon',make:t=>{const to=[180,.84];return [t.cap(.35,EARS),t.fill(EARS),t.crown([-150,.08]),PULLED(t,to,{turns:[-112,-98,-78,78,98,112]}),...[-120,-60,60,120,180].map(a=>t.lock([[a,.08],[a+(180*Math.sign(a)-a)*.5,.3],to],2.1,{start:.8,lift:.8,tip:.8,end:.5})),SWEEP(t,{low:.64}),t.tail(drop(t.on(180,.84,1.2),[0,0,-1],2.7,19),[1.6,3,5,4.6,3.2,.3]),t.tie(t.on(180,.82,2.2),[0,.2,-1],2.7,1.1)]}},
 {id:'bun',tied:true,name:'Bun',sway:{flex:.4,rate:15},about:'A round bun at the back, with a ribbon on top',make:t=>[t.cap(.35,EARS),t.fill(EARS),t.crown([-150,.08]),PULLED(t,[180,.8],{turns:[-112,-98,-78,78,98,112]}),...[-120,-60,60,120,180].map(a=>t.lock([[a,.08],[a+(180*Math.sign(a)-a)*.5,.36],[180,.8]],2.1,{start:.8,lift:.8,tip:.8,end:.5})),SWEEP(t,{low:.64}),t.tie(t.on(180,.8,1),[0,.4,-1],3.3,.8),t.bun(t.on(180,.865,3.1),4.4),t.bow(t.on(180,.61,2.4),[0,.5,-1],2.1)]},
 {id:'buns',tied:true,name:'Double bun',sway:{flex:.4,rate:15},about:'Two buns, one on each side',make:t=>[t.cap(.35,EARS),t.fill(EARS),t.crown([-150,.08]),...both(s=>[TOSIDE(t,s,[97,.54]),t.tie(t.on(s*97,.54,.9),[s,.65,-.1],3,.8),t.bun(t.on(s*97,.52,2.6),3.7)]),SWEEP(t,{low:.64})]},
 {id:'tails',tied:true,name:'Twin tails',sway:{flex:.5,rate:8,arms:false},about:'Two tails high on the sides, tied with ribbons',make:t=>[t.cap(.35,EARS),t.fill(EARS),t.crown([-150,.08]),...both(s=>[TOSIDE(t,s,[96,.52]),t.tail(drop(t.on(s*96,.52,.9),[s,0,.12],3.6,20),[1.3,2,3.7,3.4,2.3,.3]),t.tie(t.on(s*96,.51,1.6),[s,.3,0],2.5,1.1)]),SWEEP(t,{low:.64})]},
 {id:'plaits',tied:true,name:'Plaits',sway:{flex:.5,rate:8},about:'Two plaits over the shoulders, with ribbons',make:t=>[t.cap(.4,NAPE),t.crown([180,.05],2),...both(s=>[...[88,112,138,162].map(a=>t.lock([[s*8,.1+a/900],[s*a,.6],[s*(a*.55+44),1.42]],2.2,{lift:.75,tip:.5,end:.6})),t.lock([[s*176,.35],[s*170,.85],[s*138,1.5]],2.5,{lift:.7,tip:.5,start:.9})]),BLUNT(t,{end:1.6}),
  ...both(s=>[t.hang([[s*7.6,3.8,-1],[s*8.8,-.5,1.6],[s*9,-6,4],[s*8.4,-12.5,4.6],[s*8.2,-17,4.6]],20,[t.plait([[s*7.6,3.8,-1],[s*8.8,-.5,1.6],[s*9,-6,4],[s*8.4,-12.5,4.6]],3,{count:7,face:[s*.45,0,1]}),t.tie([s*8.4,-12.8,4.6],[0,1,0],1.6,.8),t.wisp([[s*8.4,-13.2,4.6],[s*8.5,-15,4.8],[s*8.2,-17,4.6]],[1,2,.1],{c:[s*8.4,-14.5,1]})])])]},
 {id:'crown',name:'Crown braid',sway:{flex:.35,rate:16},about:'A braid all around the head and a straight fringe',make:t=>[t.cap(.4,EARS),t.crown([180,.05]),back(t,around([[60,1],[90,1.15],[180,1.45]]),{w:2.2,lift:.6}),BLUNT(t),
  t.wreath(a=>[.44+.08*ease(0,180,Math.abs(a>180?a-360:a)),1.3],3.6)]},
]
export const HAIR_START='',hairstyle=id=>HAIRSTYLES.find(h=>h.id===id)
// Colors that differ clearly in five shades.
export const HAIR_COLORS=[['Black','#33303d'],['Brown','#6b4130'],['Chestnut','#96502f'],['Ginger','#d0692c'],['Blond','#e0b04c'],['Silver','#b9c0cc'],['Red','#a8323c'],['Pink','#dd7f9e'],['Blue','#3f6fb0'],['Green','#4d8a5a']],HAIR_COLOR='#6b4130',TIE_COLOR='#d8505a'
