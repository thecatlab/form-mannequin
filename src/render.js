// Draws the scene. Every picture starts with the shadows seen from the sun, then the depth, direction and material of every point.
// From those come two things: the shaded 3D picture, and the light reading that sprite.js makes the sprite from.
import * as T from 'three'
import {MOST_SHADES,shadePlaces} from './shade'
// The material's row goes in the unused alpha channel of the normals.
export function indexedNormals(index,options){
 const normals=new T.MeshNormalMaterial({opacity:index/255,...options})
 normals.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('gl_FragColor.a = 1.0;','gl_FragColor.a = opacity;')}
 return normals
}
// Points read per sprite pixel, in each direction, and the size of the 3D picture.
export const POINTS=6,READ=64*POINTS,LARGE=768
const AMBIENT=.43,SUN=.57,FORM=.21 // Base light, sunlight, and how much of the form still shows inside a shadow.
// Materials from row quiet on are small pieces on top of a part, such as eyes. They take light, but leave no contact shading,
// which would smudge the pixels around them. Their meshes are on layer 1, which the sun does not see.
export function viewport(rows,quiet=rows){
 const renderer=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true});renderer.setSize(LARGE,LARGE,false)
 const scene=new T.Scene(),quad=new T.Scene(),flat=new T.OrthographicCamera(-32,32,32,-32,1,161),sun=flat.clone(),near={minFilter:T.NearestFilter,magFilter:T.NearestFilter}
 const buffer=size=>new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size),...near}),view=buffer(LARGE),shadows=buffer(1024),reading=new T.WebGLRenderTarget(READ,READ,{...near,type:T.FloatType,depthBuffer:false}),raw=new Float32Array(READ*READ*4)
 flat.layers.enable(1);sun.left=sun.bottom=-42;sun.top=sun.right=42
 // One row per material, its shades across from dark to light.
 const palette=new T.DataTexture(new Uint8Array(rows*MOST_SHADES*4).fill(255),MOST_SHADES,rows)
 const u={norm:view.texture,dep:view.depthTexture,shadow:shadows.depthTexture,palette,project:new T.Matrix4(),dir:new T.Vector3(),cuts:Array(MOST_SHADES-1).fill(9),shades:5,held:1,reads:0,smoothed:0,zoom:1,casts:1,level:.3,soft:1,ao:1,reach:1}
 const uniforms=Object.fromEntries(Object.entries(u).map(([k,value])=>[k,{value}]))
 const screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
 varying vec2 v;
 uniform sampler2D norm,dep,shadow,palette;
 uniform mat4 project;
 uniform vec3 dir;
 uniform float zoom,casts,level,soft,ao,reach,cuts[${MOST_SHADES-1}];
 uniform int shades,held,reads,smoothed;
 // The place of a light value among the shades, 0 for the darkest. sprite.js works it out in the same way.
 float among(float value){
  float p=.5-(cuts[0]-value)/.25;
  for(int i=0;i<shades-1;i++)if(value>=cuts[i])p=float(i)+.5+(value-cuts[i])/(i<shades-2?max(.0001,cuts[i+1]-cuts[i]):.25);
  return clamp(p,0.,float(shades-1));
 }
 void main(){
  float depth=texture2D(dep,v).x;
  if(depth>=1.){if(reads==0)discard;gl_FragColor=vec4(0.,0.,-1.,0.);return;}
  vec4 sampled=texture2D(norm,v);
  vec3 n=normalize(sampled.xyz*2.-1.),position=vec3((v-.5)*64./zoom,-1.-depth*160.),p=(project*vec4(position+n*.15,1.)).xyz*.5+.5;
  int part=int(round(sampled.a*255.));
  // Smooth light looks at a wider piece of the shadow, which gives it a soft edge.
  float blocked=0.;
  if(smoothed>0){for(int x=-4;x<=4;x++)for(int y=-4;y<=4;y++)blocked+=step(texture2D(shadow,p.xy+vec2(float(x),float(y))*1.4*soft/1024.).r+.0022,p.z)/81.;}
  else for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)blocked+=step(texture2D(shadow,p.xy+vec2(float(x),float(y))*soft/1024.).r+.00085,p.z)/9.;
  float corner=0.;
  if(ao>0.)for(int i=0;i<32;i++){
   float a=float(i)*2.39996;
   vec2 o=vec2(cos(a),sin(a))*(.22+float(i)*.112)*reach,q=v+o*zoom/64.;
   if(texture2D(norm,q).a*255.>${quiet}.-.5)continue;
   vec3 delta=vec3(o,-1.-texture2D(dep,q).r*160.-position.z);
   corner+=max(0.,dot(n,normalize(delta))-.08)*(1.-smoothstep(1.,7.,length(delta)/reach));
  }
  float d=dot(n,dir);
  blocked*=casts*smoothstep(-.05,.23,d);
  float value=mix(${AMBIENT}+${SUN}*max(d,0.)+${AMBIENT}*min(d,0.),level+${FORM}*d+.035*n.z,blocked)-corner*.044*ao;
  // The light, how much of it a shadow takes, material and direction in one number, and the depth in sprite pixels.
  if(reads>0){gl_FragColor=vec4(value,blocked,floor(sampled.a*255.+.5)*65536.+floor(sampled.x*255.+.5)*256.+floor(sampled.y*255.+.5),-position.z*zoom);return;}
  // A cast shadow never gets lighter than the last shade below the midtone, or bright spots would tear holes in it. held is the midtone.
  if(held>0)value=mix(value,min(value,cuts[held-1]-.001),smoothed>0?smoothstep(.4,1.,blocked):step(.5,blocked));
  float at=among(value);
  if(smoothed==0){gl_FragColor=vec4(texelFetch(palette,ivec2(int(at+.5),part),0).rgb,1.);return;}
  int low=min(int(at),shades-2);
  vec3 a=pow(texelFetch(palette,ivec2(low,part),0).rgb,vec3(2.2)),b=pow(texelFetch(palette,ivec2(low+1,part),0).rgb,vec3(2.2));
  gl_FragColor=vec4(pow(mix(a,b,at-float(low)),vec3(1./2.2)),1.);
 }`}))
 screen.frustumCulled=false;quad.add(screen)
 function aim(c,el,az,y){c.position.setFromSphericalCoords(81,(90-el)*Math.PI/180,az*Math.PI/180);c.position.y+=y;c.lookAt(0,y,0);c.updateMatrixWorld();c.updateProjectionMatrix()}
 const aimCamera=({pitch,zoom})=>{flat.zoom=zoom;aim(flat,pitch,0,27)}
 // Renders the depth and directions of the scene as it stands, seen with these settings.
 function look(v){
  const set=(k,value)=>uniforms[k].value=value
  aimCamera(v);aim(sun,v.elevation,v.azimuth,23)
  u.project.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse).multiply(flat.matrixWorld)
  u.dir.copy(sun.position).sub(new T.Vector3(0,23,0)).transformDirection(flat.matrixWorldInverse)
  set('zoom',v.zoom);set('casts',+v.cast);set('level',v.shadowLevel/100);set('soft',v.shadowSoft);set('ao',v.corners?v.cornerStrength/100:0);set('reach',v.cornerReach);set('smoothed',+v.smooth);set('shades',v.shades);set('held',shadePlaces(v.shades).indexOf(.5))
  renderer.setRenderTarget(shadows);renderer.render(scene,sun);renderer.setRenderTarget(view);renderer.render(scene,flat);renderer.setRenderTarget(null)
 }
 // The light reading of the last look, four numbers for each point, from the bottom row up. The same array every time.
 function read(){
  uniforms.reads.value=1;renderer.setRenderTarget(reading);renderer.render(quad,flat);renderer.readRenderTargetPixels(reading,0,0,READ,READ,raw);renderer.setRenderTarget(null);uniforms.reads.value=0;return raw
 }
 // The last look as a picture. ramps: the colors of every material, dark to light, as [r, g, b]. cuts: the light limits between them.
 function picture(canvas,ramps,cuts){
  ramps.forEach((ramp,row)=>ramp.forEach((c,i)=>palette.image.data.set(c,(row*MOST_SHADES+i)*4)));palette.needsUpdate=true
  cuts.forEach((v,i)=>uniforms.cuts.value[i]=v);renderer.render(quad,flat)
  const x=canvas.getContext('2d');x.clearRect(0,0,LARGE,LARGE);x.drawImage(renderer.domElement,0,0)
 }
 return {scene,aimCamera,look,read,picture,camera:()=>flat}
}
