// Progressive first-visit cloth; independent of normal gallery, preloader and AIR.
import {mountSilkMesh} from './entrance-silk-mesh.js';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export function clothEdge(progress,segments=24){
 const p=clamp(progress);
 if(p===0)return 'polygon(0 0,100% 0,100% 100%,0 100%)';
 if(p===1)return 'polygon(100% 0,100% 0,100% 100%,100% 100%)';
 const tension=Math.sin(Math.PI*p);
 const x=y=>clamp(p+tension*(.27*(.5-y)+.043*Math.sin(y*Math.PI*4+.7)+.022*Math.cos(y*Math.PI*7)),0,1)*100;
 const pts=[x(0).toFixed(2)+'% 0%','100% 0%','100% 100%',x(1).toFixed(2)+'% 100%'];
 for(let i=segments-1;i>0;i--){const y=i/segments;pts.push(x(y).toFixed(2)+'% '+(y*100).toFixed(2)+'%')}
 return 'polygon('+pts.join(',')+')';
}
export const wheelPixels=(delta,mode,viewport)=>delta*(mode===1?16:mode===2?viewport:1);
export function eligibleEntrance({seen=false,hash='',search='',scroll=0,navigation='',sameOriginReferrer=false}={}){
 return !seen&&!hash&&!search&&scroll<=1&&navigation!=='back_forward'&&!sameOriginReferrer;
}
export function mountEntrance(root=document,win=window){
 const overlay=root.getElementById('entrance-cloth');
 if(!overlay)return null;
 const fabric=overlay.querySelector('.entrance-fabric'),skip=overlay.querySelector('.entrance-skip'),html=root.documentElement;
 const key='gurzant-entrance-cloth-v1';
 let seen=false,sameOriginReferrer=false;
 try{seen=win.sessionStorage.getItem(key)==='1'}catch{}
 try{sameOriginReferrer=!!root.referrer&&new URL(root.referrer).origin===win.location.origin}catch{}
 const navigation=win.performance?.getEntriesByType?.('navigation')?.[0]?.type;
 if(!eligibleEntrance({seen,hash:win.location.hash,search:win.location.search,scroll:win.scrollY,navigation,sameOriginReferrer}))return null;
 try{win.sessionStorage.setItem(key,'1')}catch{}
 const reduced=win.matchMedia('(prefers-reduced-motion: reduce)');
 const covered=[...root.querySelectorAll('body > .skip,body > .site-head,body > main,body > .site-foot,body > .lightbox')].map(node=>({node,inert:node.inert}));
 covered.forEach(({node})=>{node.inert=true});
 overlay.hidden=false;html.classList.add('entrance-locked');
 win.scrollTo(0,0);
 overlay.tabIndex=-1;
 overlay.focus({preventScroll:true});
 let active=true,progress=0,target=0,raf=0,timer=0,touch=null,keyHeld=false,focusAfter=false,finishIntent=false,lastInput=-Infinity;
 const listeners=[];
 const mesh=mountSilkMesh(fabric,win,root);
 function on(target,type,fn,options){
  if(target.addEventListener){target.addEventListener(type,fn,options);listeners.push(()=>target.removeEventListener(type,fn,options))}
  else if(type==='change'&&target.addListener){target.addListener(fn);listeners.push(()=>target.removeListener(fn))}
 }
 function draw(p){
  fabric.style.clipPath=clothEdge(p);
  if(mesh)mesh.render(p);
  fabric.style.setProperty('--fabric-sheen',(50+p*42)+'%');
  fabric.style.setProperty('--mark-x',(p*64)+'vw');
  fabric.style.setProperty('--mark-y',(-Math.sin(p*Math.PI)*9)+'vh');
  fabric.style.setProperty('--mark-angle',(-p*9)+'deg');
  overlay.style.setProperty('--entrance-control-opacity',String(clamp(1-p*2.5)));
 }
 function unlock({keepPosition=false,focus=true}={}){
  if(!active)return;
  active=false;
  if(raf)win.cancelAnimationFrame(raf);
  if(timer)win.clearTimeout(timer);
  listeners.splice(0).forEach(off=>off());
  mesh?.dispose();
  html.classList.remove('entrance-locked');
  overlay.hidden=true;
  covered.forEach(({node,inert})=>{node.inert=inert});
  if(!keepPosition)win.scrollTo(0,0);
  if(focus&&focusAfter){
   const main=root.getElementById('main');
   if(main){if(!main.hasAttribute('tabindex'))main.tabIndex=-1;main.focus({preventScroll:true})}
  }
 }
 function maybeUnlock(){
  if(!active||!finishIntent||progress<.999||touch||keyHeld)return;
  if(timer)win.clearTimeout(timer);
  const wait=Math.max(0,180-(win.performance.now()-lastInput));
  timer=win.setTimeout(()=>{timer=0;if(!touch&&!keyHeld&&win.performance.now()-lastInput>=178)unlock();else maybeUnlock()},wait);
 }
 function frame(){
  raf=0;if(!active)return;
  progress=reduced.matches?target:progress+(target-progress)*.32;
  if(Math.abs(progress-target)<.001)progress=target;
  draw(progress);
  if(progress!==target)raf=win.requestAnimationFrame(frame);
  else maybeUnlock();
 }
 function seek(value){
  target=clamp(value);
  if(target>=1){finishIntent=true;target=1}
  if(reduced.matches){progress=target;draw(progress);maybeUnlock();return}
  if(!raf)raf=win.requestAnimationFrame(frame);
 }
 function reveal({keyboard=false}={}){
  if(!active)return;
  focusAfter=focusAfter||keyboard;
  lastInput=win.performance.now();seek(1);
 }
 const preloading=()=>html.classList.contains('gs-intro');
 function brake(event){if(event.cancelable)event.preventDefault();event.stopImmediatePropagation()}
 function wheel(event){
  if(!active)return;
  brake(event);lastInput=win.performance.now();
  if(preloading())return;
  if(finishIntent){maybeUnlock();return}
  if(reduced.matches){reveal();return}
  const delta=wheelPixels(event.deltaY,event.deltaMode,win.innerHeight);
  if(!delta)return;
  seek(target+delta/Math.min(420,Math.max(250,win.innerHeight*.46)));
 }
 function startTouch(event){
  if(!active||touch||!event.changedTouches.length)return;
  const t=event.changedTouches[0];
  touch={id:t.identifier,y:t.clientY,start:target,moved:false,travel:0};
 }
 function moveTouch(event){
  if(!active||!touch)return;
  brake(event);lastInput=win.performance.now();
  if(preloading())return;
  const t=[...event.changedTouches].find(x=>x.identifier===touch.id);
  if(!t||finishIntent)return;
  const dy=touch.y-t.clientY;
  touch.moved=touch.moved||Math.abs(dy)>8;touch.travel=dy;
  if(reduced.matches&&dy>8)reveal();
  else seek(touch.start+dy/Math.min(270,Math.max(180,win.innerHeight*.32)));
 }
 function endTouch(event){
  if(!active||!touch)return;
  const t=[...event.changedTouches].find(x=>x.identifier===touch.id);
  if(!t&&event.type!=='touchcancel')return;
  const gesture=touch;touch=null;lastInput=win.performance.now();
  if(gesture.moved){brake(event);if(!finishIntent&&!preloading()&&gesture.travel>48)reveal()}
  maybeUnlock();
 }
 function down(event){
  if(!active||![' ','Spacebar','ArrowDown','PageDown','End','Escape'].includes(event.key))return;
  if(event.altKey||event.ctrlKey||event.metaKey)return;
  brake(event);lastInput=win.performance.now();keyHeld=true;
  if(event.key==='Escape'||!preloading())reveal({keyboard:true});
 }
 function up(event){
  if(!active||![' ','Spacebar','ArrowDown','PageDown','End','Escape'].includes(event.key))return;
  brake(event);keyHeld=false;lastInput=win.performance.now();maybeUnlock();
 }
 function keepTop(){if(active&&win.scrollY>1)win.scrollTo(0,0)}
 // Capture before the page or game can consume the revealing gesture. Continue
 // consuming trackpad momentum after the edge clears, then unlock on a quiet gap.
 on(win,'wheel',wheel,{passive:false,capture:true});
 on(overlay,'touchstart',startTouch,{passive:true});
 on(overlay,'touchmove',moveTouch,{passive:false});
 on(overlay,'touchend',endTouch,{passive:false});
 on(overlay,'touchcancel',endTouch,{passive:false});
 on(win,'keydown',down,true);on(win,'keyup',up,true);
 on(win,'scroll',keepTop,{passive:true});
 on(win,'blur',()=>{keyHeld=false;touch=null;maybeUnlock()});
 on(win,'hashchange',()=>unlock({keepPosition:true,focus:false}));
 on(win,'pagehide',()=>unlock({keepPosition:true,focus:false}));
 on(skip,'click',()=>{if(!preloading())reveal({keyboard:true})});
 on(reduced,'change',()=>{if(reduced.matches&&target>0)reveal()});
 draw(0);
 return {get progress(){return progress},get active(){return active},reveal,unlock};
}
if(typeof document!=='undefined'&&typeof window!=='undefined')mountEntrance(document,window);
