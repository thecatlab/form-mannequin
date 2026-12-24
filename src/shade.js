// How many shades a color has, and where each sits between the darkest (0) and the lightest (1), with the picked color at .5.
// Every level keeps the shades of the one before and adds one: midtone and shadow, then highlight, deepest shadow, lighter shade,
// and from there a shade in between. A single shadow covers a lot, so it is the softer of the two.
const ORDER=[.5,.25,1,0,.75,.375,.625,.125,.875],mix=(a,b,t)=>a+(b-a)*t
export const MOST_SHADES=9
export const shadePlaces=count=>ORDER.slice(0,count).sort((a,b)=>a-b)
export const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),hexOf=c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase()
const linear=c=>(c/=255)<=.04045?c/12.92:((c+.055)/1.055)**2.4,screen=c=>255*(c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055)
// five colors from dark to light become count. Shades in between are mixed in linear light.
export const spreadShades=(five,count)=>shadePlaces(count).map(place=>{
 const at=place*4,low=Math.min(3,Math.floor(at)),part=at-low;if(part<1e-6)return five[low];if(part>1-1e-6)return five[low+1]
 const a=rgb(five[low]),b=rgb(five[low+1]);return hexOf(a.map((v,i)=>screen(mix(linear(v),linear(b[i]),part))))
})
