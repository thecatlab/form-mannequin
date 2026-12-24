// What Character Studio starts with, and what its parts are.
// The mannequins stand this much lower in the picture, to leave room for hair.
export const LOWER=-1.31
export const SKIN_START={on:true,tone:20,top:true}
// The parts in the order of their joints.
export const PART_NAMES=['Pelvis','Torso','Neck','Head',...['R ','L '].flatMap(s=>['upper arm','forearm','hand','thigh','shin','foot'].map(n=>s+n))]
// Without skin color, the parts share nine colors.
const COLOR_GROUPS=[
 ['Head and neck','#c37373',['Head','Neck']],
 ['Upper body, waist and hips','#467db7',['Torso','Pelvis']],
 ['Left arm','#327d79',['L upper arm','L forearm']],
 ['Right arm','#487e4a',['R upper arm','R forearm']],
 ['Left leg','#af5646',['L thigh','L shin']],
 ['Right leg','#6e5eaa',['R thigh','R shin']],
 ['Left foot','#c98a3c',['L foot']],
 ['Right foot','#a8527f',['R foot']],
 ['Hands','#c7a63d',['L hand','R hand']],
]
export const groupedPartColors=Object.fromEntries(COLOR_GROUPS.flatMap(([,color,parts])=>parts.map(part=>[part,color])))
// Skin colors from white to black. The colors between two of them are mixed, so every step from 0 to 100 has its own.
export const SKINS=['#ffffff','#fbe3d3','#f2cba9','#e0a97e','#c4865a','#9c6240','#744430','#4d2c22','#2a1814','#000000']
// A plain fitted top and shorts, so a mannequin in skin color is never without clothes.
export const UNDERWEAR={Torso:'#dde2e6',Pelvis:'#7f8c9b'}
export function skinColor(tone){
 const at=Math.min(1,Math.max(0,tone/100))*(SKINS.length-1),i=Math.min(SKINS.length-2,Math.floor(at)),[a,b]=[SKINS[i],SKINS[i+1]].map(h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)))
 return '#'+a.map((v,k)=>Math.round(v+(b[k]-v)*(at-i)).toString(16).padStart(2,'0')).join('')
}
