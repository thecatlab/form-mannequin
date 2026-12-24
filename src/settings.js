// Every setting of the picture. First what is always there, then the steps in the order they run. Each step can be switched off,
// and with all of them off the sprite is the plain picture: the middle point of every pixel, in hard shades, without lines.
// A number is: key, label, what it says when pointed at, start, lowest, highest, step, unit.
import {MOST_SHADES} from './shade'
import {BORDERS,LEVELS,levelOf} from './borders'
export const BASE={
 View:[['pitch','Camera height','0 looks from the side, 90 from above',25,0,90,1,'°'],['angle','Turn','0 is the front, 180 the back',45,0,359,1,'°'],['zoom','Size','How large the character is in the picture',1,.25,3,.05,'']],
 Sun:[['elevation','Sun height','',60,0,90,1,'°'],['azimuth','Sun direction','0 shines from the camera, minus is from the left',-45,-180,180,5,'°']],
 Shades:[['shades','Shades per color','How many steps every color has from dark to light',5,2,MOST_SHADES,1,''],['contrast','Contrast','The gap between the shades. 150% is the standard of your color ramps',150,50,250,5,'%'],['purple','Purple in shadows','0 keeps shadows in the hue of their color, 100 turns them as far as your color ramps do',0,0,100,5,'%'],
  ['shadow','Shadow area','The part of the figure that is in shadow, whatever the sun does',30,0,80,1,'%'],['highlight','Highlight area','The part of the figure that has the lightest shade',4,0,40,1,'%']],
}
export const STEPS=[
 {key:'cast',group:'Light',name:'Cast shadows',about:'Head, arms and clothes throw a shadow on what is behind them',more:[['shadowLevel','Brightness','How light it is inside a shadow',30,0,100,5,'%'],['shadowSoft','Softness','How wide the edge of a shadow is',1,0,10,.5,'']]},
 {key:'corners',group:'Light',name:'Corner shadows',about:'Darkens folds and places where two parts meet',more:[['cornerStrength','Strength','',100,10,400,10,'%'],['cornerReach','Reach','How far it spreads from the corner',1,.2,4,.1,'']]},
 {key:'smooth',group:'Light',name:'Smooth 3D light',about:'Every pixel takes the mean light of its whole area, so shades run evenly. Off, the light has hard steps',more:[['grade','Gradation','How soon a pixel takes the next shade, lighter or darker. More shows more of each color ramp',35,0,100,5,'%']]},
 {key:'warmSkin',group:'Light',name:'Clean skin shadows',about:'Keeps shadows on skin and brown in their own hue. Off, they turn a little green when Purple is low',more:[]},
 {key:'full',group:'Shape',name:'Full shapes',about:'Fills a pixel by how much of it the body covers, so arms and legs keep an even width. Off, only the middle point counts',more:[['fillFrom','Filled from','The part of a pixel that has to be covered',22,5,90,1,'%']]},
 {key:'clean',group:'Shape',name:'Clean pixels',about:'Removes lone pixels, and lets the largest color in each pixel win',more:[['cluster','Smallest patch','Smaller patches join the color around them',2,1,8,1,' px']]},
 {key:'even',group:'Shape',name:'Clean lines',about:'Evens out stair steps, along the figure and between colors',more:[['evenness','Strength','',50,10,100,5,'%']]},
 {key:'hairLines',group:'Lines',name:'Hair lines',about:'Draws locks, buns, tails and braids, and a rim over the face',more:[['locks','Locks','How many lines there are between locks. Few keeps only those where one lock lies far over another',60,0,100,5,'%'],['clearTop','Clear top','How far from the top of the head the lines between locks begin',40,0,90,5,'°']]},
 {key:'partLines',group:'Lines',name:'Lines between parts',about:'Tells parts apart: arm over body, hair over shirt, shirt over pants',more:[['lineStep','From a depth of','How far in front one part has to be to get a line',1.8,.4,6,.2,' px']]},
 {key:'outline',group:'Lines',name:'Outline',about:'A line along the edge of the figure, in the color of each part. It leaves the lines between parts as they are',more:[['lineDark','Darkness','For the lines between parts too',50,20,80,5,'%'],['lineColors','Colors per part','1 is a plain line. More make it lighter in light and darker in shadow',3,1,5,1,'']]},
 {key:'small',group:'Colors',name:'Small palette',about:'Joins colors that are nearly alike. Every character has its own number, usually 16 to 24',more:[['alike','Similarity','How much alike two colors must be to become one. Less keeps more colors, more joins more',50,0,100,5,'%'],['most','Never more than','',32,16,32,1,'']]},
]
const NUMBERS=[...Object.values(BASE).flat(),...STEPS.flatMap(s=>s.more),...BORDERS.map(([key])=>[levelOf(key),'','',0,0,LEVELS,1])]
export const RANGE=Object.fromEntries(NUMBERS.map(([key,,,,low,high,by])=>[key,[low,high,by]]))
// The start: every number at its standard, every step off, the outline inside, and a line at every border once Lines between parts is on.
export const START={...Object.fromEntries(NUMBERS.map(([key,,,first])=>[key,first])),...Object.fromEntries(STEPS.map(s=>[s.key,false])),around:false,seams:true,...Object.fromEntries(BORDERS.map(([key])=>[key,true]))}
export const allSteps=on=>Object.fromEntries(STEPS.map(s=>[s.key,on]))
// Fills in what is missing or out of range. A number that goes in whole steps is rounded.
export const whole=(old,first=START)=>Object.fromEntries(Object.entries(START).map(([key,start])=>{const v=old?.[key],r=RANGE[key];return [key,r?typeof v==='number'&&v>=r[0]&&v<=r[1]?r[2]%1?v:Math.round(v):first[key]??start:typeof v==='boolean'?v:first[key]??start]}))
// Settings from before 2026-12-24, when there were about a hundred. What still exists is taken over. The rest was not on a switch then.
export function fromOld(v){
 const both=(on,list)=>typeof v[on]==='boolean'?v[on]:list
 return whole({...v,cornerStrength:v.aoStrength*100,cornerReach:v.aoReach,shadowLevel:v.shadowLevel*100,contrast:v.gapLight*100,shadow:v.shareShadow,highlight:v.shareHighlight,corners:both('ao',true),full:v.fill!=='center',outline:both('shadows_enabled',true),partLines:both('shadows_enabled',true)},{...START,...allSteps(true)})
}
