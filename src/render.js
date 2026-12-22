import * as T from 'three'
export function viewport(root,parts){
 const renderer=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true})
 const scene=new T.Scene(),quad=new T.Scene(),cam=new T.OrthographicCamera(-32,32,32,-32,1,161),sun=cam.clone()
 scene.add(root)
 // Store the part index in the normal buffer's unused alpha channel.
 Object.values(parts).forEach((part,index)=>{
   const normals=new T.MeshNormalMaterial({opacity:index/255})
   normals.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('gl_FragColor.a = 1.0;', 'gl_FragColor.a = opacity;')
   }
   part.traverse(object=>{if(object.isMesh)object.material=normals})
 })
 const buffer=size=>new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size),minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const view=buffer(768),light=buffer(1024)
 sun.left=sun.bottom=-42;sun.top=sun.right=42
 const u={norm:view.texture,dep:view.depthTexture,shadow:light.depthTexture,project:new T.Matrix4(),dir:new T.Vector3(),palette:[],ao:1,shadowOn:1,zoom:1}
 const uniforms=Object.fromEntries(Object.entries(u).map(([k,value])=>[k,{value}]))
 const material=new T.ShaderMaterial({uniforms,vertexShader:`
 varying vec2 v;
 void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 v;
 uniform sampler2D norm,dep,shadow;
 uniform mat4 project;
 uniform vec3 dir,palette[${Object.keys(parts).length*5}];
 uniform float zoom,ao,shadowOn;
 void main(){
  float depth=texture2D(dep,v).x;
  if(depth>=1.) discard;
  vec4 sampleNormal=texture2D(norm,v);
  vec3 n=normalize(sampleNormal.xyz*2.-1.);
  int part=int(round(sampleNormal.a*255.));
  vec3 position=vec3((v-.5)*64./zoom,-1.-depth*160.);
  vec3 p=(project*vec4(position+n*.15,1.)).xyz*.5+.5;
  float blocked=0.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    blocked+=step(texture2D(shadow,p.xy+vec2(float(x),float(y))/1024.).r+.00085,p.z)/9.;
  }
  float occ=0.;
  for(int i=0;i<32;i++){
    float a=float(i)*2.39996;
    vec2 o=vec2(cos(a),sin(a))*(.22+float(i)*.112);
    vec3 delta=vec3(o,(depth-texture2D(dep,v+o*zoom/64.).r)*160.);
    occ+=max(0.,dot(n,normalize(delta))-.08)*(1.-smoothstep(1.,7.,length(delta)));
  }
  float d=dot(n,dir);
  blocked*=smoothstep(-.05,.23,d);
  float bounce=.30+.21*d+.035*n.z;
  float value=mix(.43+.57*max(d,0.)+.43*min(d,0.),bounce,shadowOn*blocked)-ao*occ*.044;
  int band=value<.12?0:value<.335?1:value<.61?2:value<.87?3:4;
  gl_FragColor=vec4(palette[part*5+band],1.);
 }`})
 quad.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
 function draw({pitch,azimuth,elevation,colors,ao,cast,zoom},target,pixel){
   function aim(c,el,az,y){
    c.position.setFromSphericalCoords(81,(90-el)*Math.PI/180,az*Math.PI/180)
    c.position.y+=y;c.lookAt(0,y,0);c.updateMatrixWorld();c.updateProjectionMatrix()
   }
   cam.zoom=zoom;uniforms.zoom.value=zoom
   aim(cam,pitch,0,27);aim(sun,elevation,azimuth,23)
   u.project.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse).multiply(cam.matrixWorld)
   u.dir.copy(sun.position).sub(new T.Vector3(0,23,0)).transformDirection(cam.matrixWorldInverse)
   uniforms.palette.value=colors.map(hex=>new T.Color().setHex(parseInt(hex.slice(1),16),T.LinearSRGBColorSpace))
   uniforms.shadowOn.value=+cast;uniforms.ao.value=+ao
   renderer.setRenderTarget(light);renderer.render(scene,sun)
   renderer.setRenderTarget(view);renderer.render(scene,cam)
   renderer.setRenderTarget(null)
   for(let canvas of [target,pixel]){
    renderer.setSize(canvas.width,canvas.height,false)
    renderer.render(quad,cam)
    const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(renderer.domElement,0,0)
   }
 }
 return draw
}
