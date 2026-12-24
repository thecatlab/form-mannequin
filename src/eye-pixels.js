// The eyes of the sprite. A 3D eye is only a few pixels wide here, so sampling it gives a new accident in every frame.
// Instead the 3D head says where the eyes are and which way they look, and they are drawn there pixel by pixel:
// one drawing for the front, one for three quarters and one for the side, always on whole pixels.
import {Vector3} from 'three'
// Every drawing is a face looking at us or to our right; for the other way it is mirrored. A bar parts the two eyes, so a
// tilted head can carry one of them higher. b brow, k ink, w white, W shine, i dark and I light iris, s eyelid.
// The bottom row sits on the eye line. The front is eight or ten pixels wide around the middle of the head.
const DRAWN={
 bead:{front:['.bb.|.bb.','b...|...b','.Wk.|.Wk.','.kk.|.kk.','.kk.|.kk.'],turned:['.bb.|.bb','b...|...','.Wk.|.Wk','.kk.|.kk','.kk.|.kk'],side:['bb','..','Wk','kk','kk']},
 cartoon:{front:['.bb.|.bb.','b...|...b','.ww.|.ww.','wkk.|.kkw','wkk.|.kkw','wkk.|.kkw'],turned:['.bb.|.bb','b...|...','.ww.|.ww','wkk.|.wk','wkk.|.wk','wkk.|.wk'],side:['bb','..','ww','wk','wk','wk']},
 anime:{front:['..bb.|.bb..','.b...|...b.','.kkk.|.kkk.','kwWi.|.iWwk','.wii.|.iiw.','.wII.|.IIw.'],turned:['..bb.|.bb','.b...|...','.kkk.|.kk','kwWi.|.Wi','.wii.|.ii','.wII.|.II'],side:['bb','..','kk','Wi','ii','II']},
 sleepy:{front:['bbb.|.bbb','....|....','sss.|.sss','kkk.|.kkk','wii.|.iiw'],turned:['bbb.|.bb','....|...','sss.|.ss','kkk.|.kk','wii.|.ii'],side:['bb','..','ss','kk','ii']},
 cat:{front:['bb..|..bb','..b.|.b..','k...|...k','kkk.|.kkk','IkI.|.IkI','iki.|.iki'],turned:['bb..|..b','..b.|.b.','k...|...','kkk.|.kk','IkI.|.kI','iki.|.ki'],side:['.b','b.','..','kk','Ik','ik']},
 hero:{front:['bb..|..bb','bbb.|.bbb','.kk.|.kk.','wii.|.iiw','wiI.|.Iiw'],turned:['bb..|..b','bbb.|.bb','.kk.|.kk','wii.|.ii','wiI.|.iI'],side:['.b','bb','kk','wi','wI']},
 block:{front:['bbb.|.bbb','....|....','kkk.|.kkk','wii.|.iiw','wii.|.iiw'],turned:['bbb.|.bb','....|...','kkk.|.kk','wii.|.ii','wii.|.ii'],side:['bb','..','kk','wi','wi']},
 lantern:{front:['.kk.|.kk.','kkk.|.kkk','kIk.|.kIk','kIk.|.kIk','.kk.|.kk.'],turned:['.kk.|.kk','kkk.|.kk','kIk.|.Ik','kIk.|.Ik','.kk.|.kk'],side:['kk','kk','kI','kI','kk']},
}
const SIZE=64,rad=Math.PI/180,p=new Vector3,q=new Vector3
// How far the face has moved to the side at a turn, in pixels. A little less than the real head, so the far eye keeps its place.
const TURNS=[[0,0],[14,1],[28,2],[45,3],[90,3]]
const moved=yaw=>{for(let i=1;i<TURNS.length;i++){const [a,x]=TURNS[i-1],[b,y]=TURNS[i];if(yaw<=b)return x+(y-x)*(yaw-a)/(b-a)}return 3}
const FRONT=22,SIDE=68,GONE=112,MIDDLE=7,DEEP=.8,PHASE=.65,NOD=5
// PHASE: the outline of the head moves to the next row at this part of a pixel. The eyes move at the same moment, so they
// never bob against the head. NOD: how far the eyes sink when the head looks straight down
// Where the head is and how it is turned. socket: the one of the head.
export function headView(socket,camera){
 const y=MIDDLE
 socket.updateWorldMatrix(true,false);const m=socket.matrixWorld,e=m.elements,at=(a,b,c,out)=>out.set(a,b,c).applyMatrix4(m).project(camera)
 const px=v=>[(v.x+1)*SIZE/2,(1-v.y)*SIZE/2],[u,v0]=px(at(0,y,0,p)),[u1,v1]=px(at(0,y+4,0,q)),[,v]=px(at(0,y,DEEP,q)),wide=px(at(1,y,0,q))[0]-u,deep=px(at(0,y,1,p))[0]-u
 const tip=-e[9]/Math.hypot(e[8],e[9],e[10])*NOD,scale=Math.hypot(wide,deep)
 return {u,v:v+tip*scale,yaw:Math.atan2(e[8],e[10])/rad,roll:Math.atan2(u1-u,v0-v1),scale}
}
// Draws the eyes into the colors of a finished sprite, data, four numbers per pixel. free(i) tells whether a pixel shows the bare face. Returns the pixels it drew.
export function drawEyes(data,id,view,colors,free,{down=2,brows=true,only=''}={}){
 const art=DRAWN[id],drawn=[],turn=Math.abs(view.yaw),flip=view.yaw<0?-1:1;if(!art||turn>GONE)return drawn
 const k=Math.max(1,Math.round(view.scale*.8)),kind=only||(turn<FRONT?'front':turn<SIDE?'turned':'side'),rows=art[kind]
 const middle=Math.round(view.u),base=Math.floor(view.v-PHASE)+Math.round(down*view.scale),spread=Math.round((view.scale/k-1)*3)*k
 // Column of the first pixel of each half, seen from the middle of the head, for a face looking to our right.
 const halves=rows[0].split('|').length,shift=Math.round(moved(turn)*view.scale)
 for(let h=0;h<halves;h++){
  const part=rows.map(r=>r.split('|')[h]),width=part[0].length,near=h===0;let from=kind==='side'?Math.round(5*view.scale)-width*k:shift+(near?-width*k-spread:spread)
  const lift=kind==='side'?0:Math.round((near?-3.5:3.5)*view.scale*flip*Math.sin(view.roll));let out
  const lay=()=>{out=[];part.forEach((row,r)=>[...row].forEach((c,n)=>{
   if(c==='.'||c==='b'&&!brows)return
   for(let b=0;b<k;b++)for(let a=0;a<k;a++){
    const col=from+n*k+a,x=flip>0?middle+col:middle-1-col,y=base-(part.length-1-r)*k-b+lift
    if(x>=0&&y>=0&&x<SIZE&&y<SIZE)out.push([y*SIZE+x,c])
   }
  }))}
  // From the side, an eye that a lock of hair cuts in half moves one pixel toward the nose.
  const whole=()=>out.filter(([i,c])=>c!=='b'&&free(i)).length
  lay();if(kind==='side'){const was=whole();from+=k;lay();if(whole()<=was){from-=k;lay()}}
  // An eye that is mostly covered would leave a crumb.
  const eye=out.filter(([,c])=>c!=='b'),open=out.filter(([i])=>free(i)),seen=open.filter(([,c])=>c!=='b').length
  // Under a fringe a brow shows whole or not at all.
  const brow=out.length-eye.length,bare=open.length-seen>=brow*.75
  for(const [i,c] of open)if(c==='b'?bare:seen>=Math.min(3,eye.length)&&seen>=eye.length*.3){data.set([...colors[c],255],i*4);drawn.push(i)}
 }
 return drawn
}
