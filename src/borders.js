// The places where two parts of the character meet. Lines between parts can be switched off for each of them, and each can have a
// strength of its own: 0 is the color that Darkness gives, 1 to 3 are shades of the part's own ramp, from light to dark.
export const BORDERS=[
 ['hairFace','Hair and face','The edge of the hair over the face'],
 ['tiedHair','Tied hair','Tails, buns, braids and ribbons over the rest of the hair'],
 ['hairBody','Hair and body','Hair that hangs over the shirt, arms and pants'],
 ['headNeck','Head and neck','The chin over a bare neck'],
 ['shirtNeck','Shirt and neck','The collar, below the neck or the chin'],
 ['shirtArms','Shirt and arms','The ends of the sleeves'],
 ['waist','Shirt and pants','The waist'],
 ['pantsLegs','Pants and legs','The ends of the pants, over bare legs, feet or shoes'],
 ['shoes','Shoes and legs','The upper edge of the shoes'],
 ['arms','Arms and body','An arm in front of the body or behind it'],
 ['legs','Leg and leg','One leg in front of the other'],
]
export const levelOf=key=>key+'Level',LEVELS=3
const GARMENT={Hair:'hair','Hair below':'hair',Ribbon:'hair',Top:'shirt',Trim:'shirt',Bottom:'pants',Belt:'pants',Shoe:'shoe',Sole:'shoe'}
// a and b: two parts that touch, each {name, limb, torso}. name is the material, limb the piece of the body, and torso says whether it is
// the upper body, where plain underwear is a shirt and not pants.
export function borderOf(a,b){
 const worn=p=>p.name==='Underwear'?p.torso?'shirt':'pants':GARMENT[p.name]??'skin',is=(p,q,x,y)=>p===x&&q===y||p===y&&q===x,s=worn(a),t=worn(b),arm=p=>/arm$/.test(p.limb),leg=p=>/leg$/.test(p.limb)
 if(s==='hair'&&t==='hair')return 'tiedHair'
 if(s==='hair'||t==='hair')return (s==='hair'?b:a).limb==='Head'?'hairFace':'hairBody'
 if(a.limb!==b.limb&&(arm(a)||arm(b)))return 'arms'
 if(a.limb!==b.limb&&leg(a)&&leg(b))return 'legs'
 if(is(s,t,'shoe','skin'))return 'shoes'
 if(is(s,t,'shirt','skin'))return arm(a)||arm(b)?'shirtArms':leg(a)||leg(b)?'waist':'shirtNeck'
 if(s!==t)return is(s,t,'pants','skin')&&!leg(a)&&!leg(b)?'waist':is(s,t,'shirt','pants')?'waist':'pantsLegs'
 return leg(a)||leg(b)?'legs':'headNeck'
}
// The shade of a ramp for a strength of 1 to 3, as a place in the ramp. middle: where its picked color is. A ramp with fewer dark shades
// has fewer strengths.
export const levelsIn=middle=>Math.max(1,Math.min(LEVELS,middle))
export function levelShade(level,middle){
 const n=levelsIn(middle),k=Math.min(level,n);return Math.max(0,n===1?middle-1:Math.round((n-k)*(middle-1)/(n-1)))
}
