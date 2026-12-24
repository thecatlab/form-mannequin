// One small palette for the whole character. Every color in it is a shade of a ramp, never a mix, so the steps stay as far apart as the
// ramps make them. Shades that are nearly the same become one, and then the least useful ones join their nearest neighbor, for as long
// as little is lost by it. So every character has its own number of colors: more for many different hues, fewer when hair, shoes and
// skin are alike. The picked colors of skin, hair, top and bottom always stay.
import {rgb} from './shade'
const CACHE=new Map
// OKLab: distances in it are about as large as they look. A step in a ramp is 10 to 18, except near white.
function okLab(rgb){
 const [r,g,b]=rgb.map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4),l=Math.cbrt(.4122*r+.5363*g+.0515*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),s=Math.cbrt(.0883*r+.2817*g+.63*b)
 return [21.05*l+79.36*m-.41*s,197.8*l-242.86*m+45.06*s,2.59*l+78.28*m-80.87*s]
}
const apart=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
// For choosing what may stand in for what, a wrong hue counts double: a lighter purple may become purple, not gray.
const unlike=(a,b)=>Math.hypot(a[0]-b[0],2*(a[1]-b[1]),2*(a[2]-b[2]))
// Closer than this, two colors count as one.
const GAP=5
// Counts to aim for. Below LOW nothing more is given up. Up to HIGH a loss of EASY is accepted, and above it more and more, so few characters get there.
const LOW=16,HIGH=24,EASY=3.2,allowed=n=>n<=LOW?0:n<=HIGH?EASY:EASY*(1+(n-HIGH)*.35)
// How much a color matters: by what it is on, and by its place in the ramp, from the darkest shade to the lightest.
const WEIGHT={Skin:1,Hair:1,Top:1,Bottom:1,Part:1,Underwear:.8,Shoe:.45,Trim:.3,Belt:.2,Sole:.3,Ribbon:.3},PLACE=[1,1.2,1.7,.9,.5]
const placeWeight=p=>{const at=p*4,low=Math.min(3,Math.floor(at));return PLACE[low]+(PLACE[low+1]-PLACE[low])*(at-low)}
// ramps: [{name, colors}], colors as hex from dark to light.   most: the largest number of colors.   alike: how much alike two colors must
// be to become one, 0 to 100. 50 is the measure of GAP and EASY, and at 0 only the limit of most joins any. Returns the colors, and of: from every shade to its color.
export function characterPalette(ramps,most,alike=50){
 const key=JSON.stringify([ramps,most,alike]);if(CACHE.has(key))return CACHE.get(key)
 const reach=alike<=50?alike/50:1+(alike-50)/80 // How far the limits above reach.
 const all=new Map;for(const {name,colors} of ramps)colors.forEach((hex,i)=>{const main=WEIGHT[name]===1&&i*2===colors.length-1,w=(WEIGHT[name]??.3)*placeWeight(colors.length>1?i/(colors.length-1):.5),old=all.get(hex);if(old){old.w+=w;old.main||=main}else all.set(hex,{hex,w,main,lab:okLab(rgb(hex)),from:[hex]})})
 const list=[...all.values()].sort((a,b)=>a.hex<b.hex?-1:1)
 // What it costs when one color takes the place of another: how far the worst shade behind it moves, from where it was at first.
 const labs=new Map([...all].map(([hex,e])=>[hex,e.lab])),far=(goes,stays)=>Math.max(...goes.from.map(hex=>unlike(labs.get(hex),stays.lab)))
 for(;;){
  // Two that look nearly the same are of no use: the lesser one goes, to whatever is closest in hue too, which need not be the other one.
  let twin=null;for(const a of list)for(const b of list)if(a!==b&&!a.main&&(b.main||a.w<=b.w)){const d=apart(a.lab,b.lab);if(d<GAP*reach&&(!twin||d<twin.d))twin={d,a}}
  let best=null;for(const goes of twin?[twin.a]:list)for(const stays of list){if(goes===stays||goes.main||goes.w*(twin?.6:1)>stays.w&&!stays.main)continue;const d=far(goes,stays),cost=d*goes.w;if(!best||cost<best.cost)best={cost,goes,stays}}
  if(!best||!twin&&list.length<=most&&best.cost>allowed(list.length)*reach)break
  const {goes,stays}=best;stays.from.push(...goes.from);stays.w+=goes.w;list.splice(list.indexOf(goes),1)
 }
 const of=new Map;for(const e of list)for(const hex of e.from)of.set(hex,e.hex)
 if(CACHE.size>200)CACHE.clear();const out={colors:list.sort((a,b)=>a.lab[0]-b.lab[0]).map(e=>e.hex),of};CACHE.set(key,out);return out
}
// The shade of a ramp that a line takes: the dark one closest to how dark the line was meant to be, and darker where it would vanish
// beside what is next to it. ink: the line color as [r, g, b]. beside: the colors around it, as hex.
const light=new Map,lightOf=hex=>{if(!light.has(hex))light.set(hex,okLab(rgb(hex))[0]);return light.get(hex)}
export function lineShade(ink,ramp,{of},beside){
 const dark=ramp.slice(0,Math.max(1,ramp.length>>1)),own=okLab(ink)[0];let k=0;dark.forEach((hex,j)=>{if(Math.abs(lightOf(hex)-own)<Math.abs(lightOf(dark[k])-own))k=j})
 while(k>0&&beside.some(hex=>lightOf(of.get(dark[k]))>lightOf(hex)-GAP))k--
 return of.get(dark[k])
}
// The same for a line of a chosen strength. k: its place in the ramp. beside: the colors of its own part around it. Where they are as dark
// as the line, it takes one shade more.
export const strongLine=(ramp,k,of,beside)=>k>0&&beside.some(hex=>lightOf(hex)<lightOf(of(ramp[k]))+GAP)?of(ramp[k-1]):of(ramp[k])
