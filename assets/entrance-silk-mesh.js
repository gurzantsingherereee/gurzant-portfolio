// Self-contained, textured cloth mesh. The printed mark shares the same UVs
// as the fabric; it bends with the sheet instead of sliding over a clip-path.
const pi=Math.PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function silkPoint(u,v,p,aspect=1){
 p=clamp(p);
 const pull=Math.sin(pi*p), t=1-u;
 const diagonal=.42*(.5-v)+.09*Math.sin(pi*v*1.35)-.025;
 const left=p*1.24+pull*diagonal;
 const right=1.005+p*.38;
 const phase=2*pi*(u*5.5+v*.64+pull*(.7*v+.4*t));
 const fine=2*pi*(u*9.5+v*1.65);
 const x=left+(right-left)*u+pull*.019*Math.sin(phase)*(.5+.5*t);
 const y=v-pull*.32*t*t*(.12+.88*v)+pull*.028*Math.sin(phase+.6)*Math.sin(pi*v)*t;
 // Smooth cloth ridges bunch near the drifting edge and blend into a broad drape.
 const z=(.010+.038*pull)*Math.sin(phase)+(.005+.011*pull)*Math.sin(fine+.8)
   +pull*.075*Math.sin(pi*u)*Math.sin(pi*v*.9);
 return [x*aspect,y,z];
}

function mountWebGLSilk(fabric,win,root){
 if(!root.createElement||!fabric.appendChild||win.matchMedia('(forced-colors: active)').matches||
    win.matchMedia('(prefers-reduced-motion: reduce)').matches)return null;
 let canvas,gl,program,vertexBuffer,indexBuffer,logoTexture,alive=true,progress=0;
 const restore=()=>{if(!alive)return;alive=false;canvas?.remove();fabric.classList.remove('is-silk-mesh');
  if(gl){if(program)gl.deleteProgram(program);if(vertexBuffer)gl.deleteBuffer(vertexBuffer);
   if(indexBuffer)gl.deleteBuffer(indexBuffer);if(logoTexture)gl.deleteTexture(logoTexture)}};
 try{
  canvas=root.createElement('canvas');canvas.className='entrance-silk-canvas';canvas.setAttribute('aria-hidden','true');
  gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:true,depth:true,preserveDrawingBuffer:false});
  if(!gl)return null;
  const shader=(type,source)=>{let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const msg=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(msg)}return s};
  const vs=shader(gl.VERTEX_SHADER,`
   attribute vec3 aPos;attribute vec3 aNormal;attribute vec2 aUV;
   uniform float aspect;varying vec3 normal;varying vec2 uv;varying vec3 pos;
   void main(){normal=aNormal;uv=aUV;pos=aPos;
    gl_Position=vec4(aPos.x/aspect*2.0-1.0,1.0-aPos.y*2.0,-aPos.z*2.0,1.0);}
  `);
  const fs=shader(gl.FRAGMENT_SHADER,`
   precision mediump float;
   varying vec3 normal;varying vec2 uv;varying vec3 pos;
   uniform sampler2D logo;uniform vec2 logoScale;
   void main(){
    vec3 N=normalize(normal);vec3 L=normalize(vec3(-.47,-.41,.78));
    vec3 H=normalize(L+vec3(0.,0.,1.));
    float diffuse=max(0.,dot(N,L));
    float glint=pow(max(0.,dot(N,H)),26.0);
    float sheen=pow(max(0.,1.0-abs(N.z)),2.0)*.13;
    float weave=.012*sin(uv.x*920.)*sin(uv.y*710.);
    float gloss=.68+.37*diffuse+.24*glint+sheen+weave;
    vec3 textile=vec3(.87,.805,.697)*gloss;
    textile+=vec3(.031,.023,.014)*glint;
    vec2 q=(uv-.5)*logoScale+.5;
    vec4 ink=vec4(0.);
    if(q.x>=0.&&q.x<=1.&&q.y>=0.&&q.y<=1.) ink=texture2D(logo,q);
    vec3 printed=mix(textile,ink.rgb*(.70+.37*diffuse)+vec3(.09)*glint,ink.a);
    gl_FragColor=vec4(printed,1.);
   }`);
  program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const logoCanvas=root.createElement('canvas');logoCanvas.width=386;logoCanvas.height=368;
  const cx=logoCanvas.getContext('2d');if(!cx)throw Error('logo canvas unavailable');
  cx.scale(2,2);
  // Exact portfolio identity paths, printed onto the surface.
  cx.fillStyle='#151515';cx.fill(new win.Path2D('M 59 12 H 132 L 170 50 H 133 L 121 38 H 70 L 38 70 V 113 L 70 145 H 116 L 90 172 H 59 L 12 125 V 58 Z'));
  cx.fillStyle='#FF5B26';cx.fill(new win.Path2D('M 102 73 H 181 V 130 L 139 172 H 102 L 154 120 V 100 H 102 Z'));
  logoTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,logoTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,logoCanvas);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const nx=64,ny=44,verts=new Float32Array((nx+1)*(ny+1)*8),indices=new Uint16Array(nx*ny*6);
  let q=0;
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=y*(nx+1)+x,b=a+1,c=a+nx+1,d=c+1;indices.set([a,b,c,b,d,c],q);q+=6}
  vertexBuffer=gl.createBuffer();indexBuffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
  for(const [name,size,offset] of [['aPos',3,0],['aNormal',3,12],['aUV',2,24]]){
   const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,32,offset);
  }
  const aspectLoc=gl.getUniformLocation(program,'aspect'),scaleLoc=gl.getUniformLocation(program,'logoScale');
  gl.uniform1i(gl.getUniformLocation(program,'logo'),0);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  function render(p){
   if(!alive)return false;
   if(gl.isContextLost()){restore();return false}
   progress=p;
   const width=Math.max(1,win.innerWidth),height=Math.max(1,win.innerHeight),ratio=width/height;
   const dpr=Math.min(1.5,win.devicePixelRatio||1,1600/Math.max(width,height));
   const cw=Math.max(1,Math.round(width*dpr)),ch=Math.max(1,Math.round(height*dpr));
   if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;gl.viewport(0,0,cw,ch)}
   const mark=width<=780?clamp(width*.24,88,116):clamp(width*.12,88,152);
   gl.uniform1f(aspectLoc,ratio);gl.uniform2f(scaleLoc,width/mark,height/(mark*184/193));
   let i=0;
   for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
    const u=x/nx,v=y/ny,a=silkPoint(u,v,p,ratio),b=silkPoint(u+.001,v,p,ratio),c=silkPoint(u,v+.001,p,ratio);
    const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
    const n=[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx],len=Math.hypot(...n)||1;
    verts.set([a[0],a[1],a[2],n[0]/len,n[1]/len,n[2]/len,u,v],i);i+=8;
   }
   gl.bufferData(gl.ARRAY_BUFFER,verts,gl.DYNAMIC_DRAW);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);return true;
  }
  canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();restore()},{once:true});
  fabric.appendChild(canvas);fabric.classList.add('is-silk-mesh');
  const resize=()=>render(progress);win.addEventListener('resize',resize,{passive:true});
  if(!render(0)){win.removeEventListener('resize',resize);return null}
  return {render,dispose(){win.removeEventListener('resize',resize);restore()}};
 }catch{restore();return null}
}

/* Canvas2D geometry fallback for browsers without usable WebGL (including mobile).
   Draw the same actual deformed surface, and map the logo's UV triangles onto it. */
function mountCanvasSilk(fabric,win,root){
 if(!root.createElement||!fabric.appendChild||win.matchMedia('(forced-colors: active)').matches||
    win.matchMedia('(prefers-reduced-motion: reduce)').matches)return null;
 let canvas,alive=true;
 try{
  canvas=root.createElement('canvas');canvas.className='entrance-silk-canvas';canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');if(!ctx)return null;
  const logo=root.createElement('canvas');logo.width=386;logo.height=368;
  const lc=logo.getContext('2d');lc.scale(2,2);
  lc.fillStyle='#151515';lc.fill(new win.Path2D('M 59 12 H 132 L 170 50 H 133 L 121 38 H 70 L 38 70 V 113 L 70 145 H 116 L 90 172 H 59 L 12 125 V 58 Z'));
  lc.fillStyle='#FF5B26';lc.fill(new win.Path2D('M 102 73 H 181 V 130 L 139 172 H 102 L 154 120 V 100 H 102 Z'));
  const nx=48,ny=24;let progress=0;
  function render(p){
   if(!alive)return false;progress=p;
   const w=Math.max(1,win.innerWidth),h=Math.max(1,win.innerHeight),ar=w/h,dpr=Math.min(1.3,win.devicePixelRatio||1,1500/Math.max(w,h));
   const cw=Math.max(1,Math.round(w*dpr)),ch=Math.max(1,Math.round(h*dpr));
   if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cw,ch);ctx.setTransform(dpr,0,0,dpr,0,0);
   const points=[];
   for(let iy=0;iy<=ny;iy++){const row=[];for(let ix=0;ix<=nx;ix++){const u=ix/nx,v=iy/ny,a=silkPoint(u,v,p,ar),b=silkPoint(u+.001,v,p,ar),c=silkPoint(u,v+.001,p,ar);
    const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
    const n=[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx],len=Math.hypot(...n)||1;
    const [x,y,z]=n.map(k=>k/len),diff=Math.max(0,-.47*x-.41*y+.78*z),spec=Math.pow(Math.max(0,-.245*x-.214*y+.945*z),23);
    const gloss=.65+.4*diff+.25*spec+.07*(1-Math.abs(z));
    row.push({x:a[0]*h,y:a[1]*h,u,v,gloss});
   }points.push(row)}
   const shade=g=>`rgb(${Math.min(255,Math.round(225*g))},${Math.min(255,Math.round(208*g))},${Math.min(255,Math.round(181*g))})`;
   function poly(a,b,c,d){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath()}
   // Continuous strips shaded across their actual surface normals.
   for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const a=points[y][x],b=points[y][x+1],c=points[y+1][x+1],d=points[y+1][x],l=(a.gloss+d.gloss)/2,r=(b.gloss+c.gloss)/2;
    const grad=ctx.createLinearGradient((a.x+d.x)/2,(a.y+d.y)/2,(b.x+c.x)/2+.001,(b.y+c.y)/2);
    grad.addColorStop(0,shade(l));grad.addColorStop(1,shade(r));poly(a,b,c,d);ctx.fillStyle=grad;ctx.fill();
    // Same-colored subpixel seams prevent hairline cracks across tessellation.
    ctx.strokeStyle=grad;ctx.lineWidth=.65;ctx.stroke();
   }
   const mark=w<=780?clamp(w*.24,88,116):clamp(w*.12,88,152),mh=mark*184/193,lu=.5-mark/(2*w),lv=.5-mh/(2*h),ru=1-lu,rv=1-lv;
   function triangle(a,b,c){
    const src=t=>[(t.u-lu)/(ru-lu)*logo.width,(t.v-lv)/(rv-lv)*logo.height];
    const [x0,y0]=src(a),[x1,y1]=src(b),[x2,y2]=src(c),det=x0*(y1-y2)+x1*(y2-y0)+x2*(y0-y1);
    if(Math.abs(det)<1e-6)return;
    const solve=(d0,d1,d2)=>[(d0*(y1-y2)+d1*(y2-y0)+d2*(y0-y1))/det,(d0*(x2-x1)+d1*(x0-x2)+d2*(x1-x0))/det,(d0*(x1*y2-x2*y1)+d1*(x2*y0-x0*y2)+d2*(x0*y1-x1*y0))/det];
    const [aa,cc,ee]=solve(a.x,b.x,c.x),[bb,dd,ff]=solve(a.y,b.y,c.y);
    ctx.save();ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();ctx.clip();
    ctx.transform(aa,bb,cc,dd,ee,ff);ctx.globalAlpha=.97;ctx.drawImage(logo,0,0);ctx.restore();
   }
   for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const a=points[y][x],b=points[y][x+1],c=points[y+1][x+1],d=points[y+1][x];
    if(b.u<lu||a.u>ru||d.v<lv||a.v>rv)continue;
    triangle(a,b,d);triangle(b,c,d);
   }
   return true;
  }
  fabric.appendChild(canvas);fabric.classList.add('is-silk-mesh');const resize=()=>render(progress);win.addEventListener('resize',resize,{passive:true});render(0);
  return {render,dispose(){alive=false;win.removeEventListener('resize',resize);canvas.remove();fabric.classList.remove('is-silk-mesh')}};
 }catch{canvas?.remove();fabric.classList.remove('is-silk-mesh');return null}
}
export function mountSilkMesh(fabric,win,root){return mountWebGLSilk(fabric,win,root)||mountCanvasSilk(fabric,win,root)}
