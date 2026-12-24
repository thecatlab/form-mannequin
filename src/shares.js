// Picks the light limits between the shades, so that shadows and highlights cover the part of the figure that is set for them,
// whatever the light. The midtones get the rest. At the start that is 66, 30 and 4 percent.
import {shadePlaces} from './shade'
const DEEP=.13 // The part of the shadows that is the deepest one.
const BINS=4096,LOW=-.3,HIGH=2.2,bin=v=>Math.min(BINS-1,Math.max(0,Math.floor((v-LOW)/(HIGH-LOW)*BINS)))
export const shadeNames=count=>shadePlaces(count).map((place,i,all)=>{
 if(place===.5)return 'Midtone'
 if(place===1)return 'Highlight'
 if(!i)return 'Shadow'
 const side=all.filter(p=>p>all[0]&&p<1&&p!==.5&&p<.5===place<.5),word=place<.5?'Light shadow':'Lighter shade'
 return side.length>1?word+' '+(place<.5?side.length-side.indexOf(place):side.indexOf(place)+1):word
})
// The share of every shade from dark to light, adding up to 1. The darkest shadow has its own share once there are
// two or more shadows, as that is where deep occlusion goes. The picked color keeps the largest part of the midtones.
export function shadeShares(count,shadow,highlight){
 const places=shadePlaces(count),shadows=places.filter(p=>p<.5).length,lighter=places.filter(p=>p>.5&&p<1).length,lit=places.at(-1)===1
 const deep=shadows>1?shadow*DEEP:shadow,mid=Math.max(0,100-shadow-(lit?highlight:0))
 const list=places.map((p,i)=>!i?deep:p<.5?(shadow-deep)/(shadows-1):p===.5?mid*3/(3+lighter):p<1?mid/(3+lighter):highlight),sum=list.reduce((a,b)=>a+b)
 return list.map(v=>v/sum)
}
// free and cast: the light at many points of the picture, outside and inside cast shadows. Returns the limits.
// A cast shadow is always darker than the midtone, whatever its light, so from that limit on it counts as below.
export function shareCuts({free,cast},shares){
 const sums=values=>{const count=new Float64Array(BINS+1);for(const v of values)count[bin(v)+1]++;for(let i=1;i<=BINS;i++)count[i]+=count[i-1];return count}
 const open=sums(free),dark=sums(cast),total=free.length+cast.length||1,held=shadePlaces(shares.length).indexOf(.5),cuts=[];let want=0,last=0
 for(const share of shares.slice(0,-1)){
  const lit=cuts.length>=held-1,below=i=>{const k=Math.max(0,Math.min(BINS,i));return (open[k]+(lit?cast.length:dark[k]))/total}
  want+=share;let best=last+1,score=1e9
  // A flat face has one light value. Cutting through it would leave specks, so a limit between two faces wins
  // even if its share is a little off.
  for(let i=last+1;i<BINS;i++){const s=Math.abs(below(i)-want)+.8*(below(i+3)-below(i-3));if(s<score-1e-9){score=s;best=i}}
  cuts.push(LOW+best/BINS*(HIGH-LOW));last=best
 }
 return cuts
}
