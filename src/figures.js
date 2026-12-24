// The two mannequins. One unit is one sprite pixel; every bone hangs down from its own joint, front is +z.
// Measured from the two reference sprites: soft rounded limbs, small hands, planted feet.
// Smooth artist's mannequins, without anatomical detail. Everything is drawn for the left side and mirrored.
import {carve,egg,floor,limb,tube} from './sculpt'
// A fine line on bare skin. Clothes cover it.
const line=volume=>({...carve(volume),line:true})
function figure(f){
 const {head,neck,hip,arm,leg,foot}=f,T=f.torso,top=head.top
 const joints={Pelvis:[0,leg.thigh+leg.shin+foot.high,0],Torso:[0,f.rise,0],Neck:[0,T,-.35],Head:[0,f.throat,.2],'upper arm':[f.shoulder,T-2.75,-.25],forearm:[0,-arm.upper,0],hand:[0,-arm.fore,0],thigh:[hip,0,0],shin:[0,-leg.thigh,0],foot:[0,-leg.shin,0],top}
 // Soft and rounded like a toy: a few full forms, each narrowing gently where the next one joins it.
 const A=arm.rows[1][1]/2.25,L=leg.rows[1][1]/3.45,U=arm.upper,F=arm.fore,H=leg.thigh,C=leg.shin
 const volumes={
  Head:[ // A plain head: full cheeks and small ears. The face itself stays empty.
   egg([0,top-7.35,-.6],[head.wide,7.35,7.4],1),
   egg([0,6.4,.75],[head.wide-.1,5.6,6.6],2.4),
   egg([0,4.5,1.35],[head.cheek+.35,4.2,5.5],2.6),
   egg([2.6,3.7,2.5],[3.1,2.7,3.4],2.4),
   egg([0,head.chin+1.7,3.2],[head.jaw+.4,1.7,2.7],2.6),
   egg([head.wide-.25,5.6,-.5],[.85,1.6,1.25],.5,[-8,-16,-6]),carve(egg([head.wide+.6,5.7,-.15],[.5,.85,.62],.35)),
  ],
  Neck:[limb([0,-1.6,-.2],[0,3.6,0],neck+.1,neck-.05,1.3)],
  Torso:[
   tube(f.trunk,1,2.15),
   limb([0,T-2.85,-.25],[f.shoulder-1.2,T-2.8,-.25],f.yoke,f.yoke-.3,2), // across the shoulders
   limb([.3,T+.2,-.7],[f.shoulder-1,T-1.7,-.45],1.4,.95,1.8),          // neck to shoulder
   egg([0,2.6,.75],[4.2*f.trunk[4][1]/5.5,3.9,3.1*f.belly],2.6), // a soft round belly
   ...f.front,
   ...f.lines,
   line(egg([0,3,f.navel+.12],[.55,.62,.72],.35)),                        // belly button
  ],
  Pelvis:[egg([0,-.5,-f.seat[2]],f.seat,2.2)],
  'upper arm':[
   tube(arm.rows,1),
   egg([.35*A,-1.2,0],[2.05*A,2.5,2.35*A],.9),                         // round shoulder
   egg([0,-U-.15,-1.05*A],[.85*A,.95,.85*A],.9),                       // elbow
   egg([.1,-U-2.1,0],[1.98*A,2.5,1.98*A],1),                           // full forearm
  ],
  forearm:[],
  hand:(q=>[ // A mitten with a thumb.
   limb([0,.2,0],[0,-1.1*q,0],arm.rows.at(-1)[1]*.95,1.05*q,.6),
   egg([0,-2.05*q,-.05],[1.22*q,1.85*q,1.6*q],.8,[0,0,6]),
   limb([-.25*q,-1*q,1.05*q],[-.45*q,-2.35*q,1.75*q],.66*q,.56*q,.45),
  ])(arm.hand),
  thigh:[
   tube(leg.rows,1),
   egg([.1,-H*.42,.1],[3.25*L,4.1,3.35*L],1.4),                        // full thigh
   egg([0,-H+.1,1.35*L],[1.45*L,1.45,1.3*L],1),                        // knee
   egg([0,-H-3.1,-.55*L],[2.4*L,3.1,2.35*L],1.1),                      // round calf
  ],
  shin:[],
  foot:((g,q)=>[ // A rounded foot, fuller on the side of the big toe.
   limb([0,.2,-.1],[0,g+1.5,-.1],leg.rows.at(-1)[1],1.5*q,1),
   egg([0,g+1.35,-.75],[1.62*q,1.55,1.75],.9),
   limb([-.05,g+1.5,.8],[.02,g+1.15,3.1],1.5*q,1.3*q,1.2),egg([.05,g+1.05,2.9],[2.05*q,1.25,2],.9,[0,-10,0]),
   egg([-.75*q,g+1,3.9],[1.1*q,1.05,1.1],1),
   floor(g+.02,.4),
  ])(-foot.high,foot.size),
 }
 return {joints,volumes,relax:8,even:4,crisp:[[0,3,f.navel,1.5],...f.crisp],foot:foot.size/1.1,bust:f.bust,spread:{arm:38,leg:7},inseam:1,blend:{arm:2.4,leg:2.6},soft:{arm:2.6,leg:3},seams:{waist:-1.2,leg:-2.4,neck:.74,jaw:.36,wrist:-.1,ankle:.55}}
}
export const FIGURES={
 male:figure({
  belly:.92,navel:3.75,
  // The lower edge of the chest, the line down its middle, and the two lines from the sides of the belly to the shorts.
  lines:[line(limb([.4,7.1,4.2],[2.9,7,3.72],.52,.52,.8)),line(limb([2.9,7,3.72],[4.6,7.7,2.75],.52,.42,.8)),line(limb([0,10.4,4],[0,7.3,4.25],.36,.42,.9)),line(limb([4.75,1.3,2.5],[2.7,-1.5,3.85],.4,.4,1))],
  crisp:[[2.4,7.3,3.4,2.6],[0,9,3.6,2],[3.5,0,3,2.4]],
  // Chest size: where it sits, how far it reaches to every side, and how much 100% more adds.
  bust:{at:[2.6,9.1,2.6],wide:[2.9,2.5,2.6],push:[.9,0,1.3]},
  rise:3.9,torso:14.1,throat:2.4,shoulder:6,yoke:2.3,back:2.95,collar:1.85,seat:[4.3,3.3,2.2],hip:3.15,neck:2.15,
  head:{top:16.5,wide:7.2,cheek:5.45,jaw:2.5,chin:.05},
  trunk:[[12.9,3.2,2.3,-.35],[11.5,5.2,2.95,-.25],[9.5,5.9,3.55,-.1],[7,5.85,3.7,0],[4,5.5,3.5,.05],[1.5,5.35,3.4,.1],[-.5,5.6,3.5,0],[-2.4,6.2,3.85,-.05],[-3.4,6.3,3.85,-.05]],
  arm:{upper:6.2,fore:5.2,hand:1.4,rows:[[-.2,2.2,2.35],[-2.2,2.25,2.35],[-4.2,2.08,2.15],[-6.2,2.02,2.05],[-7.8,2.15,2.15],[-9.6,1.98,1.95],[-11.7,1.7,1.74]]},
  leg:{thigh:8.7,shin:8.7,knee:2.5,rows:[[-.4,3.25,3.4,.1],[-3,3.45,3.55,.15],[-6,3,3.08,.25],[-8.7,2.62,2.7,.15],[-11.4,2.75,2.85,-.25],[-14.5,2.3,2.38,-.2],[-17.1,1.95,2.02,-.1]]},
  foot:{high:3.05,size:1.24},
  front:[egg([2.35,9.2,2.15],[2.85,2.4,1.75],1,[-4,14,4])],
 }),
 female:figure({
  belly:.82,navel:3.25,lines:[],crisp:[],
  bust:{at:[2,8.1,2.4],wide:[2.2,2.15,2.4],push:[.25,-.1,1.25]},
  rise:3.9,torso:13.9,throat:2.6,shoulder:5.8,yoke:2.05,back:2.7,collar:1.7,seat:[4.6,3.4,2.4],hip:3.25,neck:1.85,
  head:{top:16.4,wide:7.1,cheek:5.25,jaw:1.95,chin:.15},
  trunk:[[12.7,2.9,2.1,-.35],[11.3,4.8,2.7,-.25],[9.3,5.35,3.25,-.1],[7,5.15,3.35,0],[4,4.65,3.1,.05],[1.7,4.6,3.05,.1],[-.5,5.35,3.4,0],[-2.4,6.5,3.9,-.05],[-3.4,6.6,3.95,-.05]],
  arm:{upper:6.1,fore:5.4,hand:1.3,rows:[[-.2,2,2.1],[-2.2,2.08,2.15],[-4.2,1.95,2],[-6.1,1.88,1.92],[-7.7,2,2],[-9.6,1.82,1.8],[-11.7,1.56,1.6]]},
  leg:{thigh:8.8,shin:8.7,knee:2.35,rows:[[-.4,3.45,3.55,.1],[-3,3.55,3.65,.15],[-6,3.05,3.1,.25],[-8.8,2.5,2.58,.15],[-11.5,2.62,2.74,-.25],[-14.6,2.15,2.23,-.2],[-17.2,1.8,1.88,-.1]]},
  foot:{high:2.95,size:1.17},
  // One soft shape across the front.
  front:[egg([0,8,1.9],[4.3,2.5,1.95],2.2,[-10,0,0])],
 }),
}
