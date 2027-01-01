// Self-contained, textured cloth mesh. The printed mark shares the same UVs
// as the fabric; it bends with the sheet instead of sliding over a clip-path.
const pi=Math.PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
// A single lightweight parametric sheet: its fibers gather towards the
// upper-right pull point. Broad uneven folds become tighter only as tension
// increases. The original printed mark uses exactly the same UV coordinates.
export function silkPoint(u,v,p,aspect=1){
 p=clamp(p);
 const t=1-u, pull=Math.sin(pi*p), gather=p*p*(3-2*p);
 const drift=.54*(.55-v)+.055*Math.sin(pi*v*1.4);
 const left=1.24*p+pull*drift;
 const right=1.008+.46*p;
 const warp=u*3.1+v*.82+.20*Math.sin(pi*v*1.65+.7)+.11*Math.sin(pi*u*3.2-v*1.9);
 const phase=2*pi*(warp+pull*(1.0*u+.42*v));
 const crease=2*pi*(u*7.2+v*1.35+.18*Math.sin(pi*u*2.7+v*2.2));
 const pleat=(Math.sin(phase)+.25*Math.sin(phase*2+.8))*(.55+.45*Math.sin(pi*(v*.68+.12)));
 const bunch=Math.pow(Math.max(0,u),1.65);
 const x=left+(right-left)*u+pull*.016*(right-left)*Math.sin(phase+.2)*(.35+.65*t);
 // Lower edge is carried upward, with a curved trailing hem and smaller
 // ripples instead of a straight vertical wipe.
 const y=v*(1-.28*gather-.17*pull*bunch)-p*.31*bunch
   -pull*.26*t*t*(.15+.85*v)
   +pull*.036*Math.sin(phase+.55)*Math.sin(pi*v)*(.3+.7*t);
 const z=(.015+.032*pull)*pleat+(.0025+.008*pull)*Math.sin(crease+.6)
   +(.018+.057*pull)*Math.sin(pi*u*.9)*Math.sin(pi*v*.83)
   +pull*.025*Math.cos(pi*(v-.33))*t;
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
    float glint=pow(max(0.,dot(N,H)),15.0);
    float satin=pow(max(0.,dot(N,H)),43.0);
    float sheen=pow(max(0.,1.0-abs(N.z)),1.7)*.10;
    float weave=.006*sin(uv.x*920.)*sin(uv.y*710.);
    float gloss=.59+.40*diffuse+.20*glint+.13*satin+sheen+weave;
    vec3 textile=vec3(.94,.893,.805)*gloss;
    textile+=vec3(.035,.030,.025)*satin;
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
  const nx=56,ny=30,ink=lc.getImageData(0,0,logo.width,logo.height).data;let progress=0,frame=null;
  function render(p){
   if(!alive)return false;progress=p;
   const w=Math.max(1,win.innerWidth),h=Math.max(1,win.innerHeight),ar=w/h,dpr=Math.min(1.05,win.devicePixelRatio||1,980/Math.max(w,h));
   const cw=Math.max(1,Math.round(w*dpr)),ch=Math.max(1,Math.round(h*dpr));
   if(canvas.width!==cw||canvas.height!==ch||!frame){canvas.width=cw;canvas.height=ch;frame=ctx.createImageData(cw,ch)}
   const data=frame.data;data.fill(0);
   const points=[];
   for(let iy=0;iy<=ny;iy++){const row=[];for(let ix=0;ix<=nx;ix++){
    const u=ix/nx,v=iy/ny,a=silkPoint(u,v,p,ar),b=silkPoint(u+.001,v,p,ar),c=silkPoint(u,v+.001,p,ar);
    const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
    const n=[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx],len=Math.hypot(...n)||1;
    const [x,y,z]=n.map(k=>k/len),diff=Math.max(0,-.47*x-.41*y+.78*z),half=Math.max(0,-.245*x-.214*y+.945*z),spec=Math.pow(half,15),satin=Math.pow(half,43);
    const gloss=.59+.40*diff+.20*spec+.13*satin+.10*Math.pow(1-Math.abs(z),1.7);
    row.push({x:a[0]/ar*cw,y:a[1]*ch,u,v,gloss});
   }points.push(row)}
   const mark=w<=780?clamp(w*.24,88,116):clamp(w*.12,88,152),mh=mark*184/193,lu=.5-mark/(2*w),lv=.5-mh/(2*h),ru=1-lu,rv=1-lv;
   const iw=logo.width,ih=logo.height;
   // Rasterize interpolated vertex shading and UVs. No polygon strokes or
   // per-cell gradients, so the surface and printed logo stay seamless.
   function tri(a,b,c){
    const minx=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)-.5)),maxx=Math.min(cw-1,Math.floor(Math.max(a.x,b.x,c.x)-.5));
    const miny=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)-.5)),maxy=Math.min(ch-1,Math.floor(Math.max(a.y,b.y,c.y)-.5));
    if(maxx<minx||maxy<miny)return;
    const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<1e-8)return;
    const da=(b.y-c.y)/den,db=(c.y-a.y)/den,ay=(c.x-b.x)/den,by=(a.x-c.x)/den;
    const hasInk=Math.max(a.u,b.u,c.u)>=lu&&Math.min(a.u,b.u,c.u)<=ru&&Math.max(a.v,b.v,c.v)>=lv&&Math.min(a.v,b.v,c.v)<=rv;
    const dgA=a.gloss-c.gloss,dgB=b.gloss-c.gloss,duA=a.u-c.u,duB=b.u-c.u,dvA=a.v-c.v,dvB=b.v-c.v;
    for(let y=miny;y<=maxy;y++){
     let A=da*(minx+.5-c.x)+ay*(y+.5-c.y),B=db*(minx+.5-c.x)+by*(y+.5-c.y);
     let off=(y*cw+minx)*4;
     for(let x=minx;x<=maxx;x++,A+=da,B+=db,off+=4){
      if(A<-.00001||B<-.00001||A+B>1.00001)continue;
      const grain=(((x*17+y*31)^(x*7+y*11))&7)*.0015-.005;
      const g=c.gloss+A*dgA+B*dgB+grain;let rr=240*g,gg=228*g,bb=205*g;
      if(hasInk){
       const u=c.u+A*duA+B*duB,v=c.v+A*dvA+B*dvB;
       if(u>=lu&&u<ru&&v>=lv&&v<rv){
        const ix=Math.min(iw-1,Math.floor((u-lu)/(ru-lu)*iw)),iy=Math.min(ih-1,Math.floor((v-lv)/(rv-lv)*ih)),io=(iy*iw+ix)*4;
        const alpha=ink[io+3]/255,shade=.76+.24*g;
        rr=rr*(1-alpha)+ink[io]*shade*alpha;gg=gg*(1-alpha)+ink[io+1]*shade*alpha;bb=bb*(1-alpha)+ink[io+2]*shade*alpha;
       }
      }
      data[off]=rr;data[off+1]=gg;data[off+2]=bb;data[off+3]=255;
     }
    }
   }
   for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=points[y][x],b=points[y][x+1],c=points[y+1][x+1],d=points[y+1][x];tri(a,b,d);tri(b,c,d)}
   ctx.putImageData(frame,0,0);return true;
  }
  fabric.appendChild(canvas);fabric.classList.add('is-silk-mesh');const resize=()=>render(progress);win.addEventListener('resize',resize,{passive:true});render(0);
  return {render,dispose(){alive=false;win.removeEventListener('resize',resize);canvas.remove();fabric.classList.remove('is-silk-mesh')}};
 }catch{canvas?.remove();fabric.classList.remove('is-silk-mesh');return null}
}
export function mountSilkMesh(fabric,win,root){return mountWebGLSilk(fabric,win,root)||mountCanvasSilk(fabric,win,root)}
