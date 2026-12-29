/**
 * Original scroll-scrubbed editorial cloth. The texture is the already present
 * WAVEX campaign image; no third-party reference material, video, WebGL, or
 * library is loaded. The grid, native scrolling and links remain in normal flow.
 */
const clamp = v => Math.min(1,Math.max(0,v));
const ease = v => {v=clamp(v);return v*v*(3-2*v)};
const mix = (a,b,t) => a+(b-a)*t;
const TAU = 2*Math.PI;

// Pull starts along the top-left edge, progresses across the lower free edge,
// and compresses fabric toward the upper right. The shared vertices keep all
// the UV triangles attached; the wave amplitude scales with remaining cloth.
export function clothPoint(u,v,progress) {
 const p=clamp(progress), tension=Math.sin(Math.PI*p);
 const pull=ease(p*1.12-.38*(v-.5)*tension);
 const left=(1.12+.085*v)*pull+.047*tension*Math.sin(Math.PI*v);
 const right=1+.24*ease(p);
 const span=right-left;
 const phase=TAU*(3.15*u+1.05*v+.10*p);
 const wave=tension*Math.sin(Math.PI*u);
 const x=left+u*span+span*.031*wave*Math.sin(phase);
 const y=v-tension*(1-u)**1.14*(.23*v+.065*Math.sin(Math.PI*v))*(.42+.58*pull)
  +.028*wave*Math.cos(phase)*Math.sin(Math.PI*v);
 return [x,y];
}
export function curtainProgress(top,viewport,header=82) {
 const start=viewport*.98,end=Math.max(header+25,viewport*.12);
 return clamp((start-top)/Math.max(140,start-end));
}

// Local image of the actual portfolio case, reused as a fabric print. Crop
// conservatively to this panel's aspect and preserve its product composition.
function preparePrint(ctx,img,w,h) {
 ctx.fillStyle='#161a19';ctx.fillRect(0,0,w,h);
 const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight);
 const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
 ctx.drawImage(img,(w-iw)*.68,(h-ih)*.5,iw,ih);
 // A restrained tonal treatment like cloth rather than an emissive screen.
 ctx.fillStyle='rgba(16,14,11,.065)';ctx.fillRect(0,0,w,h);
}
function lightPrint(ctx,base,w,h,p) {
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);ctx.drawImage(base,0,0);
 const tension=Math.sin(Math.PI*p);
 if(tension<.015)return;
 ctx.save();ctx.scale(w,h);
 // Continuous lines of highlights and shadows follow diagonal cloth folds.
 const a=3.15,b=1.05,sum=a+b,den=a*a+b*b;
 const grad=ctx.createLinearGradient(0,0,sum*a/den,sum*b/den);
 for(let i=0;i<=64;i++){
  const f=i/64,light=Math.cos(TAU*(sum*f+.10*p));
  const alpha=Math.abs(light)*tension*(light>0?.13:.37);
  grad.addColorStop(f,light>0?'rgba(255,240,217,'+alpha+')':'rgba(10,7,5,'+alpha+')');
 }
 ctx.fillStyle=grad;ctx.fillRect(0,0,1,1);
 const edge=ctx.createLinearGradient(0,0,.30,0);
 edge.addColorStop(0,`rgba(16,10,5,${.28*tension})`);
 edge.addColorStop(.14,`rgba(255,237,203,${.09*tension})`);
 edge.addColorStop(.46,`rgba(10,8,6,${.16*tension})`);
 edge.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=edge;ctx.fillRect(0,0,1,1);ctx.restore();
}
function triangle(ctx,texture,s,d) {
 const [s0,s1,s2]=s,[d0,d1,d2]=d;
 const sx1=s1[0]-s0[0],sy1=s1[1]-s0[1],sx2=s2[0]-s0[0],sy2=s2[1]-s0[1];
 const dx1=d1[0]-d0[0],dy1=d1[1]-d0[1],dx2=d2[0]-d0[0],dy2=d2[1]-d0[1];
 const det=sx1*sy2-sx2*sy1;
 const a=(dx1*sy2-dx2*sy1)/det,b=(dy1*sy2-dy2*sy1)/det;
 const c=(dx2*sx1-dx1*sx2)/det,f=(dy2*sx1-dy1*sx2)/det;
 const e=d0[0]-a*s0[0]-c*s0[1],g=d0[1]-b*s0[0]-f*s0[1];
 if(Math.abs(a*f-b*c)<.001)return;
 const mx=(d0[0]+d1[0]+d2[0])/3,my=(d0[1]+d1[1]+d2[1])/3;
 ctx.save();ctx.beginPath();
 // Subpixel overlaps remove raster cracks between neighbouring UV triangles.
 for(let i=0;i<3;i++){
  const [x,y]=d[i],dist=Math.hypot(x-mx,y-my)||1;
  const xx=x+1.1*(x-mx)/dist,yy=y+1.1*(y-my)/dist;
  if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);
 }
 ctx.closePath();ctx.clip();ctx.transform(a,b,c,f,e,g);
 ctx.drawImage(texture,0,0);ctx.restore();
}
function perimeter(ctx,mesh,cols,rows) {
 const stride=cols+1;ctx.beginPath();ctx.moveTo(...mesh[0]);
 for(let x=1;x<=cols;x++)ctx.lineTo(...mesh[x]);
 for(let y=1;y<=rows;y++)ctx.lineTo(...mesh[y*stride+cols]);
 for(let x=cols-1;x>=0;x--)ctx.lineTo(...mesh[rows*stride+x]);
 for(let y=rows-1;y>=0;y--)ctx.lineTo(...mesh[y*stride]);
 ctx.closePath();
}
export function drawCloth(ctx,texture,w,h,p,cols,rows) {
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
 if(p<=.005){ctx.drawImage(texture,0,0);return}
 const mesh=[],stride=cols+1;
 for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
  const [u,v]=clothPoint(x/cols,y/rows,p);mesh.push([u*w,v*h]);
 }
 // Controlled soft cast shadow on the actual project cards behind the fold.
 const tension=Math.sin(Math.PI*p);
 ctx.save();perimeter(ctx,mesh,cols,rows);
 ctx.shadowColor=`rgba(20,12,6,${.26*tension})`;
 ctx.shadowBlur=18*tension;ctx.shadowOffsetX=-6*tension;ctx.shadowOffsetY=7*tension;
 ctx.fillStyle='rgba(24,18,12,.16)';ctx.fill();ctx.restore();
 // Each cell is two affine textured triangles, no independent DOM strips.
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const i=y*stride+x,j=i+stride;
  const a=x*w/cols,b=y*h/rows,c=(x+1)*w/cols,d=(y+1)*h/rows;
  triangle(ctx,texture,[[a,b],[c,b],[c,d]],[mesh[i],mesh[i+1],mesh[j+1]]);
  triangle(ctx,texture,[[a,b],[c,d],[a,d]],[mesh[i],mesh[j+1],mesh[j]]);
 }
}

export function mountWorkCurtain(document,win) {
 const grid=document.querySelector('#selected .project-grid'),stage=grid?.querySelector('.project-stage');
 const source=grid?.querySelector('.stage-mutantishere img');
 if(!grid||!stage||!source)return null;
 const reduced=win.matchMedia('(prefers-reduced-motion: reduce)');
 const forced=win.matchMedia('(forced-colors: active)');
 if(!win.HTMLCanvasElement||reduced.matches||forced.matches)return null;
 const canvas=document.createElement('canvas'),base=document.createElement('canvas'),texture=document.createElement('canvas');
 const skip=document.createElement('button');
 let ctx,baseCtx,textureCtx;
 try{ctx=canvas.getContext('2d');baseCtx=base.getContext('2d');textureCtx=texture.getContext('2d')}catch{return null}
 if(!ctx||!baseCtx||!textureCtx)return null;
 let ready=false,attempted=false,near=!win.IntersectionObserver,scheduled=false,bypass=!!win.location.hash&&win.location.hash!=='#top'&&win.location.hash!=='#main';
 let bypassEntered=false,failed=false,w=0,h=0,cols=18,rows=12,last=-1,frameCount=0;
 canvas.className='work-curtain';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;
 skip.className='work-curtain-skip';skip.type='button';skip.textContent='Skip reveal';skip.hidden=true;
 grid.classList.add('work-curtain-ready');grid.append(canvas,skip);
 const hide=()=>{canvas.hidden=true;skip.hidden=true;last=-1};
 const skipNow=()=>{bypass=true;bypassEntered=grid.getBoundingClientRect().top<=win.innerHeight*1.04;hide()};
 const schedule=()=>{if(scheduled||!near)return;scheduled=true;win.requestAnimationFrame(update)};
 function initImage(){
  if(attempted)return;attempted=true;
  // The printed artwork already belongs to this page; decode just once near the grid.
  // A missing asset simply leaves the ordinary project grid.
  const img=new win.Image();img.decoding='async';img.src=source.currentSrc||source.src;
  const loaded=()=>{if(!img.naturalWidth){failed=true;return}ready=img;schedule()};
  if(img.decode)img.decode().then(loaded,()=>{if(img.complete)loaded();else{failed=true;hide()}});
  else{img.addEventListener('load',loaded,{once:true});img.addEventListener('error',()=>{failed=true;hide()},{once:true})}
 }
 function renderSize(rect){
  const hh=stage.getBoundingClientRect().height,ww=rect.width;
  if(hh<40||ww<40)return false;
  const small=ww<700,scale=Math.min(1.15,win.devicePixelRatio||1,(small?500:1200)/ww,650/hh);
  const width=Math.max(1,Math.round(ww*scale)),height=Math.max(1,Math.round(hh*scale));
  if(width===w&&height===h)return true;
  w=width;h=height;cols=small?11:24;rows=small?10:13;
  canvas.width=base.width=texture.width=w;canvas.height=base.height=texture.height=h;
  canvas.style.height=hh+'px';preparePrint(baseCtx,ready,w,h);last=-1;
  return true;
 }
 function update(){
  scheduled=false;
  if(failed||reduced.matches||forced.matches||!near||document.hidden){hide();return}
  const rect=grid.getBoundingClientRect(),vh=win.innerHeight,header=document.querySelector('.site-head')?.getBoundingClientRect().height||82;
  if(rect.top>vh*1.04){if(bypassEntered){bypass=false;bypassEntered=false}hide();if(rect.top<vh*1.7)initImage();return}
  if(bypass){bypassEntered=true;hide();return}
  if(rect.bottom<0){hide();return}
  initImage();if(!ready||!renderSize(rect)){hide();return}
  const p=curtainProgress(rect.top,vh,header);
  if(p>=.995||rect.top>=vh){hide();return}
  if(Math.abs(last-p)<.003&&!canvas.hidden)return;
  try{
   // A natural pull clears the viewport at cloth progress .78.
   // Stretch that visible portion across the scroll interval so the skip
   // control disappears with the last cloth edge, not afterwards.
   const pull=p*.78;
   lightPrint(textureCtx,base,w,h,pull);drawCloth(ctx,texture,w,h,pull,cols,rows);
   last=p;frameCount++;canvas.hidden=false;skip.hidden=false;
   canvas.dataset.progress=p.toFixed(4);
  }catch{failed=true;hide()}
 }
 // Real homepage controls always have priority over decorative animation.
 skip.addEventListener('click',()=>{skipNow();grid.querySelector('a')?.focus({preventScroll:true})});
 grid.addEventListener('focusin',e=>{if(e.target!==skip)skipNow()});
 grid.addEventListener('pointerdown',e=>{if(e.target!==skip&&!canvas.hidden)skipNow()},{passive:true});
 document.addEventListener('click',e=>{const link=e.target.closest?.('a[href^="#"]');if(link&&link.hash&&link.hash!=='#top')skipNow()},{capture:true,passive:true});
 win.addEventListener('hashchange',()=>{if(win.location.hash&&win.location.hash!=='#top'&&win.location.hash!=='#main')skipNow();schedule()});
 win.addEventListener('scroll',schedule,{passive:true});
 win.addEventListener('resize',()=>{last=-1;schedule()},{passive:true});
 win.addEventListener('pageshow',schedule);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();else schedule()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!canvas.hidden)skipNow()});
 for(const preference of [reduced,forced])preference.addEventListener?.('change',()=>{if(preference.matches)hide();else schedule()});
 if(win.IntersectionObserver)new win.IntersectionObserver(entries=>{
  near=entries.some(e=>e.isIntersecting);
  if(near)schedule()
  else hide();
 },{rootMargin:'100% 0px',threshold:0}).observe(grid);
 schedule();
 return {canvas,skip,frames:()=>frameCount};
}
if(typeof document!=='undefined'&&typeof window!=='undefined')mountWorkCurtain(document,window);
