import test from 'node:test';
import assert from 'node:assert/strict';
import {clothEdge,wheelPixels,eligibleEntrance,mountEntrance} from '../assets/entrance-cloth.js';

function target(extra={}){
 const listeners=new Map();
 return {addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(fn)},
 removeEventListener(type,fn){listeners.get(type)?.delete(fn)},
 emit(type,fields={}){const e={type,cancelable:true,prevented:false,preventDefault(){this.prevented=true},stopImmediatePropagation(){},...fields};for(const fn of listeners.get(type)||[])fn(e);return e},...extra};
}
function fixture({reduced=false,hash='',referrer='',navigation='navigate',stored=false,width=1440,height=900}={}){
 let now=0,seq=0,timers=new Map(),focused='',storage=stored?'1':null;
 const style=()=>({setProperty(k,v){this[k]=v}});
 const skip=target(),fabric=target({style:style()});
 const overlay=target({hidden:true,style:style(),focus(){focused='entrance'},querySelector(s){return s==='.entrance-fabric'?fabric:skip}});
 const covered=[{inert:false},{inert:true}],classes=new Set();
 const html={classList:{add(v){classes.add(v)},remove(v){classes.delete(v)},contains:v=>classes.has(v)}};
 const main={hasAttribute:()=>false,focus(){focused='main'}};
 const root={referrer,documentElement:html,querySelectorAll:()=>covered,getElementById:id=>id==='entrance-cloth'?overlay:main};
 const motion=target({matches:reduced});
 const add=(fn,ms)=>{const id=++seq;timers.set(id,{fn,time:now+Math.max(ms,1)});return id};
 const win=target({performance:{now:()=>now,getEntriesByType:()=>[{type:navigation}]},location:{origin:'https://portfolio.test',hash,search:''},sessionStorage:{getItem:()=>storage,setItem(k,v){storage=v}},
 innerWidth:width,innerHeight:height,scrollY:0,scrollTo(x,y){this.scrollY=y},matchMedia:()=>motion,
 requestAnimationFrame:fn=>add(fn,16),cancelAnimationFrame:id=>timers.delete(id),setTimeout:add,clearTimeout:id=>timers.delete(id)});
 const advance=ms=>{const end=now+ms;let guard=0;while(true){const next=[...timers].sort((a,b)=>a[1].time-b[1].time)[0];if(!next||next[1].time>end)break;if(++guard>10000)throw Error('timer loop');now=next[1].time;timers.delete(next[0]);next[1].fn()}now=end};
 const mount=()=>mountEntrance(root,win);
 const api=mount();
 return {win,root,overlay,skip,fabric,covered,classes,advance,api,mount,get focus(){return focused}};
}
test('cloth edge is bounded and advancing, release is a fully empty edge',()=>{
 assert.equal(clothEdge(0),'polygon(0 0,100% 0,100% 100%,0 100%)');
 assert.equal(clothEdge(1),'polygon(100% 0,100% 0,100% 100%,100% 100%)');
 let old=null;
 for(let p=1;p<100;p++){
  const pairs=[...clothEdge(p/100).matchAll(/([\d.]+)% ([\d.]+)%/g)].map(m=>[+m[1],+m[2]]);
  assert(pairs.every(a=>a.every(v=>v>=0&&v<=100)));
  if(old)assert(pairs.every((a,i)=>a[0]>=old[i][0]-.001));
  old=pairs;
 }
 assert.equal(wheelPixels(3,1,900),48);assert.equal(wheelPixels(1,2,900),900);
});
test('wheel progressively opens while page stays at top; momentum eaten then next gesture free',()=>{
 const f=fixture();assert.equal(f.overlay.hidden,false);assert.equal(f.covered[0].inert,true);assert(f.classes.has('entrance-locked'));
 let e=f.win.emit('wheel',{deltaY:100,deltaMode:0});assert(e.prevented);f.advance(160);assert(f.api.progress>.1&&f.api.progress<.9);
 f.win.emit('wheel',{deltaY:500,deltaMode:0});f.advance(120);
 for(let i=0;i<5;i++){assert(f.win.emit('wheel',{deltaY:50,deltaMode:0}).prevented);f.advance(50)}
 assert(f.api.active);assert.equal(f.win.scrollY,0);f.advance(400);
 assert.equal(f.api.active,false);assert.equal(f.overlay.hidden,true);assert(!f.classes.has('entrance-locked'));
 assert.deepEqual(f.covered.map(x=>x.inert),[false,true]);assert(!f.win.emit('wheel',{deltaY:100,deltaMode:0}).prevented);
 assert.equal(f.mount(),null,'same session does not replay');
});
test('touch on narrow mobile reveals smoothly then releases; keyboard stays locked until release',()=>{
 const f=fixture({width:320,height:667});
 f.overlay.emit('touchstart',{changedTouches:[{identifier:1,clientY:540}]});
 assert(f.overlay.emit('touchmove',{changedTouches:[{identifier:1,clientY:360}]}).prevented);
 f.advance(160);assert(f.api.progress>.1&&f.api.progress<1);
 f.overlay.emit('touchend',{changedTouches:[{identifier:1,clientY:340}]});f.advance(600);
 assert(!f.api.active&&f.win.scrollY===0);
 const k=fixture();assert(k.win.emit('keydown',{key:' ',repeat:false}).prevented);k.advance(800);assert(k.api.active,'held Space cannot scroll');
 assert(k.win.emit('keyup',{key:' '}).prevented);k.advance(300);assert(!k.api.active);assert.equal(k.focus,'main');
});
test('skip, reduced motion, deep links, same-origin navigation and preloader handoff',()=>{
 for(const opts of [{stored:true},{hash:'#fly-mode'},{referrer:'https://portfolio.test/work/'},{navigation:'back_forward'}])assert.equal(fixture(opts).api,null);
 assert.equal(eligibleEntrance({scroll:10}),false);
 const f=fixture({reduced:true});f.win.emit('wheel',{deltaY:10,deltaMode:0});assert.equal(f.api.progress,1);f.advance(250);assert(!f.api.active);
 const p=fixture();p.classes.add('gs-intro');p.win.emit('wheel',{deltaY:100,deltaMode:0});p.advance(200);assert.equal(p.api.progress,0);
 p.classes.add('gs-intro-done');p.skip.emit('click');p.advance(400);assert(p.api.active&&p.api.progress===0,'existing fade still owns the screen');
 p.classes.delete('gs-intro');p.classes.delete('gs-intro-done');p.skip.emit('click');p.advance(800);assert(!p.api.active);assert.equal(p.focus,'main');
});

import {silkPoint} from '../assets/entrance-silk-mesh.js';
test('silk mesh covers initial viewport, opens diagonally, clears screen, and stays finite',()=>{
 for(const ar of [.462,1.6,2.08]){
  for(const v of [0,.25,.5,.75,1]){assert.equal(silkPoint(0,v,0,ar)[0],0);assert(silkPoint(1,v,0,ar)[0]>=ar);assert(silkPoint(0,v,1,ar)[0]>ar)}
  assert(silkPoint(0,0,.5,ar)[0]>silkPoint(0,1,.5,ar)[0]+ar*.25);
  assert(silkPoint(0,1,.5,ar)[1]<.8);
  for(let p=0;p<=1;p+=.05)for(let v=0;v<=1;v+=.1)for(let u=0;u<=1;u+=.1)assert(silkPoint(u,v,p,ar).every(Number.isFinite));
 }
});

test('satin gathers upward and keeps a continuous finite sheet without horizontal folds in its projection',()=>{
 for(const ar of [.38,.462,1.6,2.08])for(let p=0;p<=1;p+=.05){
  for(let v=0;v<=1;v+=.1){let prev=-Infinity;for(let u=0;u<=1.001;u+=.02){const q=silkPoint(u,v,p,ar);assert(q[0]>prev);prev=q[0];}}
  if(p>0&&p<1)assert(silkPoint(1,1,p,ar)[1]<1);
 }
});
