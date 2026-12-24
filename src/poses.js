// The approved standing poses. Each is one frame as described in motion.js. The weight sits on one leg or the body turns, the
// shoulders tilt against the hips, both feet stay flat on the ground, and no arm does the same as the other, so the figure looks
// alive while standing still. Today is the plain pose, with both sides the same.
const hip={to:[6.9,2.5,1.1],elbow:[1,.1,-.55],wrist:[0,0,24]}
const POSES=[
 {id:'today',name:'Today',about:'Straight, both sides the same.',
  frame:{}},
 {id:'easy',name:'Easy',about:'Weight on one leg, the other foot rests a step out. Hips and shoulders tilt against each other.',
  frame:{hip:[2,-.3,0],pelvis:[0,0,7],torso:[-2,-8,-11],head:[1,12,5],FL:{x:-1.4,yaw:-6},FR:{x:1,z:2.4,yaw:14},L:{a:[-10,-2,14]},R:{a:[10,4,20]}}},
 {id:'hand',name:'One hand on hip',about:'One hand on the hip, the other hangs loose, the hip pushed out.',
  frame:{hip:[2.4,-.8,0],pelvis:[0,0,8],torso:[-3,8,-13],head:[-2,-14,7],FL:{x:-1.2,yaw:-4},FR:{x:1.4,z:1.6,yaw:16},L:hip,R:{a:[8,6,14]}}},
 {id:'belt',name:'Hands on hips',about:'Leans back on one leg with both hands on the hips, like a farmer looking over the field.',
  frame:{hip:[1.8,-.4,.8],pelvis:[-3,0,6],torso:[-8,-8,-10],head:[6,12,4],FL:{x:-.8,yaw:0},FR:{x:1.6,z:1.6,yaw:20},L:hip,R:{to:[6.9,2.2,1.6],elbow:[1,.1,-.4],wrist:[0,0,24]}}},
 {id:'cheer',name:'Cheerful',about:'Hands behind the back, elbows out, one foot set back, head to the side.',
  frame:{hip:[1.4,-.1,0],pelvis:[0,0,5],torso:[2,6,-9],head:[-3,-6,14],FL:{x:-2,yaw:-10},FR:{x:-1.2,z:-3,yaw:10},L:{to:[2.6,4.2,-4.2],elbow:[1,-.1,.1]},R:{to:[2.2,5,-5],elbow:[1,-.1,.1]}}},
]
// The pose as a loop that breathes: the chest fills and sinks, and the hips give a little with it.
const BREATH=[[530,0],[200,.5],[590,1],[230,.5]]
const breathe=f=>BREATH.map(([ms,k])=>{
 const [w,h,d]=f.chest??[1,1,1],[x,y,z]=f.hip??[0,0,0],out={...f,ms,chest:[w*(1+.04*k),h*(1+.075*k),d*(1+.11*k)],hip:[x,y-.35*(1-k),z]}
 for(const side of ['L','R'])if(!f[side]?.to){const [swing=0,open=0,elbow=0]=f[side]?.a??[];out[side]={...f[side],a:[swing,open+k,elbow]}}
 return out
})
export const STANDS=POSES.map(({id,name,about,frame})=>({id,name,type:'stand',about,frames:breathe(frame)}))
