// The shades of every color, by the Munsell method of the color-ramp skill: even steps of Value (lightness), less Chroma
// (strength) away from the picked color, and a small turn of Hue. The folder munsell holds the skill's own files, unchanged.
// Lists run from dark to light, with the picked color in the middle.
import {buildMunsellRamp,readMunsell,fitMunsell,rgbToHsv,hexToRgb,hueDelta,mix} from './munsell/studio-color.cjs'
import {shadePlaces} from './shade.js'
const KEYS=['dark','light','mid','soft','highlight'],CACHE=new Map,smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
const turn=(from,to)=>hueDelta(from*3.6,to*3.6)/3.6,round=h=>(h%100+100)%100
const keep=(key,make)=>{if(!CACHE.has(key)){if(CACHE.size>4000)CACHE.clear();CACHE.set(key,make())}return CACHE.get(key)}
// Bright yellow shades toward amber, which is no purple, so cool leaves that alone. The same weight as in the skill.
const yellowness=({h,s,v})=>(1-smooth(10,27,Math.abs(hueDelta(50,h))))*smooth(.52,.78,v)*smooth(.28,.65,s)
// Even with the same Munsell Hue a very dark red looks like wine on a screen. Below 0, cool turns shadows of warm colors the other way, so they stay red or brown.
const warmHue=h=>h<=25||h>=90
// With reds, only red turns back, as far as it is red. Skin and brown keep their own Hue.
const redness=h=>h>=90?1:1-smooth(9,13,h)
// The setting Purple in shadows, 0 to 100, as cool: 100 is the turn of the skill.
export const coolOf=purple=>-.35+1.35*purple/100
// The five shades of the skill. gap: the contrast between them, 1.5 is its 150 percent. cool: how far shadows turn toward purple-blue, 1 as in the skill.
function five(hex,{cool=1,gap=1.5,reds=false}){
 const gaps={highlight:gap,soft:gap,light:gap,dark:gap},hsv=rgbToHsv(hexToRgb(hex)),base={hex,hvc:readMunsell(hex)},h=base.hvc[0],build=edits=>buildMunsellRamp(hsv,base,gaps,5,edits,false).points,plain=build({}),turned=cool>=0?cool:reds?cool*redness(h):warmHue(h)?cool:0,shadow=mix(turned,1,yellowness(hsv))
 if(shadow===1)return KEYS.map(k=>plain[k])
 const hue=k=>({h:round(h+turn(h,plain[k].target[0])*shadow)}),points=build({dark:hue('dark'),light:hue('light')});return KEYS.map(k=>points[k])
}
export function munsellShades(hex,count,{cool=1,gap=1.5,reds=false}={}){
 hex=hex.toUpperCase()
 return keep([hex,count,cool,gap,reds].join(),()=>{
  const all=five(hex,{cool,gap,reds})
  return shadePlaces(count).map(place=>{
   const at=place*4,low=Math.min(3,Math.floor(at)),t=at-low;if(t<1e-6)return all[low].hex;if(t>1-1e-6)return all[low+1].hex
   const [h1,v1,c1]=all[low].target,[h2,v2,c2]=all[low+1].target;return fitMunsell([round(h1+turn(h1,h2)*t),mix(v1,v2,t),mix(c1,c2,t)]).hex
  })})
}
// The same color with less Value: dark percent below. Chroma falls and Hue turns as in the shadows of a ramp, where the lighter shadow lies about 35 % below and the deepest about 70 %.
export function munsellDarker(hex,dark,cool=1,reds=false){
 hex=hex.toUpperCase()
 return keep(['darker',hex,dark,cool,reds].join(),()=>{
  const [h,v,c]=readMunsell(hex),[deep,light]=five(hex,{cool,reds}),k=dark/35,at=(a,b,d)=>k<=1?mix(a,b,k):mix(b,d,Math.min(1,k-1))
  const share=p=>c>.01?p.target[2]/c:1,drift=p=>turn(h,p.target[0])
  return fitMunsell([round(h+at(0,drift(light),drift(deep))),Math.max(.25,v*(1-dark/100)),c*at(1,share(light),share(deep))]).hex
 })
}
