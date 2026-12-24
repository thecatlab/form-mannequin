// Idle animations for a farming game: a few strong poses, each held for a moment. See motion.js for what a frame holds.
// Feet closer together than the mannequin stands. The hips go up by .2 with it, so the legs stay straight.
const close={FL:{x:-1.6,yaw:-8},FR:{x:-1.6,yaw:-8}}
const both=(...a)=>({L:{a},R:{a}}),hips={to:[6.9,2.5,1.1],elbow:[1,.1,-.55],wrist:[0,0,24]},fists={L:hips,R:hips}
// Leaning on his left leg with folded arms. The right leg rests, a little in front.
const lean={FL:{x:-1.6,yaw:-8},FR:{x:-.9,z:1.8,yaw:6},pelvis:[0,0,8]},folded=(up=0)=>({L:{to:[1.4,6.2+up,5],elbow:[1,-.5,.55],wrist:[0,0,-16]},R:{to:[.9,7.9+up,6.1],elbow:[1,-.5,.55],wrist:[0,0,-16]}})
export const IDLES=[
 // The default idle: only breathing, so it can play for hours. The feet never move, and the arms hang loose at the sides.
 {id:'calm',name:'Calm breath',type:'breath',about:'Stands upright, arms loose at the sides. Only the chest and shoulders rise and sink.',frames:[
  {ms:530,hip:[0,.2,0],...close,...both(1,-10.5,7)},
  {ms:200,hip:[0,.2,0],chest:[1.02,1.035,1.05],...close,...both(1,-10,7)},
  {ms:590,hip:[0,.2,0],chest:[1.04,1.075,1.11],...close,...both(1,-9.5,7)},
  {ms:230,hip:[0,.2,0],chest:[1.02,1.035,1.05],...close,...both(1,-10,7)},
 ]},
 {id:'deep',name:'Deep breath',type:'breath',about:'Fills up with air, holds it for a moment, then lets it all out and sinks into the knees.',frames:[
  {ms:370,s:.99,hip:[0,-.7,0],torso:[4],head:[6],...both(7,-10.5,7)},
  {ms:160,hip:[0,-.3,0],chest:[1.02,1.03,1.05],torso:[1],head:[5],...both(4,-10,7)},
  {ms:160,chest:[1.05,1.07,1.13],torso:[-2],head:[0],...both(1,-9,7)},
  {ms:530,chest:[1.07,1.1,1.18],torso:[-4],head:[-5],...both(-1,-8,8)},
  {ms:160,hip:[0,-.5,0],chest:[1.03,1.04,1.06],torso:[-1],head:[-2],...both(2,-9,9)},
  {ms:320,s:.975,hs:.98,hip:[0,-1.5,0],torso:[6],head:[8],...both(9,-10,9)},
 ]},
 {id:'ready',name:'Ready to go',type:'loop',about:'Hands on the hips, chest out, and an impatient foot that taps twice.',frames:[
  {ms:200,s:1.01,hip:[-1,0,0],torso:[-6,4,0],head:[-4,5,-3],...fists,FL:{toe:34,yaw:10}},
  {ms:120,s:.96,hip:[-1,-.9,0],torso:[-2,3,0],head:[5,4,-2],...fists,FL:{yaw:10}},
  {ms:170,s:1,hip:[-1,0,0],torso:[-6,4,0],head:[-3,5,-4],...fists,FL:{toe:34,yaw:10}},
  {ms:150,s:.95,hip:[-1,-1.1,0],torso:[-1,3,0],head:[6,4,-2],...fists,FL:{yaw:10}},
  {ms:200,s:.98,hip:[-.3,-.6,0],torso:[-3,-2,0],head:[1,-8,2],...fists,FL:{yaw:10}},
  {ms:320,s:1.02,hs:1,hip:[0,0,0],torso:[-10,-3,0],head:[-6,-12,4],...fists,FL:{yaw:10}},
  {ms:150,s:.97,hip:[-.6,-1,0],torso:[-3,0,0],head:[3,-2,0],...fists,FL:{yaw:10}},
 ]},
 {id:'stretch',name:'Big stretch',type:'extra',about:'Winds up low, shoots up onto the toes, wobbles at the top, then drops with a bounce.',frames:[
  {ms:130,s:.96,hip:[0,-1.2,0],torso:[6],head:[8],...both(-10,8,10)},
  {ms:250,s:.89,hs:.95,hip:[0,-3.8,-1],torso:[20],head:[12],...both(-46,16,10)},
  {ms:80,s:1.02,hs:.94,hip:[0,0,0],torso:[-2],head:[6],L:{to:[8.5,14,8]},R:{to:[8.5,14,8]}},
  {ms:150,s:1.02,hs:.98,hip:[0,.7,0],torso:[-12],head:[-14],FL:{heel:20},FR:{heel:20},L:{to:[9.5,23,-.5]},R:{to:[9.5,23,-.5]}},
  {ms:200,s:1,hs:.98,hip:[-1.2,.6,0],torso:[-11,0,13],head:[-12,0,8],FL:{heel:26},FR:{heel:14},L:{to:[9,23.5,-.5]},R:{to:[10.5,21.5,-.5]}},
  {ms:200,s:1.01,hs:.98,hip:[1.2,.6,0],torso:[-11,0,-13],head:[-12,0,-8],FL:{heel:14},FR:{heel:26},L:{to:[10.5,21.5,-.5]},R:{to:[9,23.5,-.5]}},
  {ms:160,s:.88,hs:.93,hip:[0,-3.8,0],torso:[10],head:[12],L:{to:[15,9,1]},R:{to:[15,9,1]}},
  {ms:120,s:1.02,hs:1.02,hip:[0,0,0],torso:[-4],head:[-5],...both(0,30,6)},
  {ms:150,s:.97,hip:[0,-.9,0],torso:[2],head:[3],...both(0,12,10)},
 ]},
 {id:'wipe',name:'Wipe and flick',type:'extra',about:'Catches its breath, sweeps the sweat off its brow and flicks it away.',frames:[
  {ms:250,s:.94,hs:.97,hip:[0,-2.4,-1],torso:[22],head:[10],...both(24,2,6)},
  {ms:170,s:.99,hip:[0,-1.3,-.6],torso:[14],head:[4],...both(16,5,8)},
  {ms:200,s:.93,hs:.97,hip:[0,-2.6,-1],torso:[23],head:[11],...both(25,2,6)},
  {ms:170,s:1,hip:[.5,-.6,0],torso:[4,12,0],head:[12,-4,6],L:{a:[-10,8,10]},R:{to:[-2.6,20.5,9.6],elbow:[1,.2,.2]}},
  {ms:90,s:1.02,hip:[.2,-.2,0],torso:[0,-2,0],head:[2,8,-5],L:{a:[-6,10,12]},R:{to:[6.5,21,8.6],elbow:[1,.1,-.2]},fx:[[-14,45,10,1]]},
  {ms:110,s:1.03,hs:1.01,hip:[-1.6,-.6,0],torso:[-2,-20,6],head:[-3,-8,4],FL:{heel:18},L:{a:[16,18,20]},R:{to:[17,13,2]},fx:[[-23,42,11,2],[-20,46,10,1],[-24,36,10,1]]},
  {ms:150,s:.96,hip:[-1.6,-1.6,0],torso:[6,-24,6],head:[4,-10,6],FL:{heel:22},L:{a:[22,14,22]},R:{to:[15,5,-3]},fx:[[-26,34,10,2],[-24,42,11,2],[-27,27,8,1]]},
  {ms:280,s:1.02,hs:1.01,hip:[0,0,0],torso:[-8],head:[-8],...both(-8,20,16)},
  {ms:150,s:.97,hip:[0,-1,0],torso:[2],head:[3],...both(0,9,10)},
 ]},
 {id:'wait',name:'Waiting',type:'extra',about:'Shifts onto one leg, folds his arms and tilts his head, as if waiting or thinking something over.',frames:[
  {ms:180,s:.985,hip:[-.7,-.4,0],torso:[0,0,2],head:[2],...close,...both(6,-6,12)},
  {ms:120,s:.965,hip:[1.2,-1.4,0],torso:[2,0,-5],head:[4,0,-4],...lean,L:{to:[7.5,6,5]},R:{to:[7.5,7.5,5.5]}},
  {ms:120,s:1.01,hip:[2.7,-.5,0],torso:[-3,0,-11],head:[-3,0,2],...lean,L:{to:[4.6,7.4,7.2],elbow:[1,-.3,-.1]},R:{to:[4.6,9.6,7.8],elbow:[1,-.3,-.1]}},
  {ms:160,s:.975,hip:[2.9,-1.1,0],torso:[1,0,-11],neck:[0,0,5],head:[4,0,9],...lean,...folded(-.4)},
  {ms:700,hip:[2.8,-.6,0],torso:[0,0,-11],neck:[0,0,8],head:[0,6,16],...lean,...folded()},
  {ms:220,hip:[2.8,-.6,0],chest:[1.02,1.03,1.04],torso:[0,0,-11],neck:[0,0,8],head:[-1,6,16],...lean,...folded(.3)},
  {ms:560,hip:[2.8,-.6,0],chest:[1.03,1.06,1.08],torso:[0,0,-11],neck:[0,0,9],head:[-3,6,18],...lean,...folded(.6)},
  {ms:180,hip:[2.8,-.7,0],chest:[1.02,1.03,1.04],torso:[0,0,-11],neck:[0,0,2],head:[3,-6,4],...lean,...folded(.2)},
  {ms:720,hip:[2.8,-.6,0],torso:[0,-3,-11],neck:[0,0,-3],head:[-3,-18,-8],...lean,...folded()},
  {ms:180,hip:[2.8,-.8,0],torso:[0,0,-11],neck:[0,0,4],head:[5,-2,7],...lean,...folded(-.2)},
  {ms:560,hip:[2.8,-.6,0],torso:[0,0,-11],neck:[0,0,8],head:[0,6,16],...lean,...folded()},
  {ms:130,s:.97,hip:[1.1,-1.2,0],torso:[3,0,-4],head:[4,0,3],...lean,L:{to:[7.2,4.5,5]},R:{to:[7.2,5.5,5]}},
  {ms:180,s:1.005,hip:[0,.1,0],head:[-1],...close,...both(-3,-7,6)},
 ]},
]
