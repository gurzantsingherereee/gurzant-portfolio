import test from 'node:test';import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {viewportRect,lockFlightViewport} from '../assets/drone/mobile-viewport.js';
import {protectFlightCamera} from '../assets/drone/camera-safety.js';
import {RenderBudget,QUALITY_SETTINGS} from '../assets/drone/graphics-quality.js';
const box=(a,b,c,d,e,f)=>({minX:a,maxX:b,minY:c,maxY:d,minZ:e,maxZ:f});
const inside=(p,b,pad=.35)=>p[0]>b.minX-pad&&p[0]<b.maxX+pad&&p[1]>b.minY-pad&&p[1]<b.maxY+pad&&p[2]>b.minZ-pad&&p[2]<b.maxZ+pad;
test('iPhone landscape/portrait toolbar geometry, notebook DPR and exact page unlock',()=>{
 const win=new Window(),doc=win.document;doc.head.innerHTML='<meta name="viewport" content="width=device-width, initial-scale=1">';doc.body.style.overflow='auto';doc.body.style.position='relative';
 Object.defineProperty(win,'scrollX',{value:14,configurable:true});Object.defineProperty(win,'scrollY',{value:218,configurable:true});
 const vv={width:759.75,height:349.25,offsetLeft:51.5,offsetTop:4};Object.defineProperty(win,'visualViewport',{value:vv,configurable:true});
 let restored=null;win.scrollTo=(x,y)=>restored=[x,y];const overlay=doc.createElement('div');doc.body.append(overlay);
 const mount=lockFlightViewport(overlay,win,doc);assert.deepEqual(viewportRect(win,doc),{width:759,height:349,left:51.5,top:4});
 assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'759px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'51.5px');assert.equal(doc.body.style.position,'fixed');assert.equal(doc.body.style.top,'-218px');assert(doc.head.querySelector('meta').content.includes('viewport-fit=cover'));
 Object.assign(vv,{width:393,height:724,offsetLeft:0,offsetTop:19});assert.deepEqual(mount.sync(),{width:393,height:724,left:0,top:19});assert.equal(overlay.style.getPropertyValue('--flight-vp-height'),'724px');
 mount.restore();assert.equal(doc.head.querySelector('meta').content,'width=device-width, initial-scale=1');assert.equal(doc.body.style.position,'relative');assert.equal(doc.body.style.overflow,'auto');assert.deepEqual(restored,[14,218]);win.happyDOM.cancelAsync();
});
test('sustained mobile lag still lowers physical pixel budget in Low tier, recovers slowly',()=>{
 const b=new RenderBudget({mobile:true});b.reset('low');const before=b.pixelRatio(852,393,3,'low');assert(before<=.86&&before>=.70);assert(b.frameInterval()>32&&b.frameInterval()<34);
 assert.equal(b.observe(15),false);assert.equal(b.observe(15),true);const after=b.pixelRatio(852,393,3,'low');assert(after<before);for(let i=0;i<20;i++)b.observe(12);assert(b.pixelRatio(852,393,3,'low')>=.50);assert.equal(b.observe(8,'high'),false);for(let i=0;i<20;i++)b.observe(30);assert(b.pixelRatio(852,393,3,'low')>after);b.reset('low',true);assert(!b.observeFrame(1.2,true));assert(!b.observeFrame(1.1,true));assert(b.observeFrame(1.05,true));assert(b.scale<1);assert(!b.observeFrame(2,false));assert.equal(QUALITY_SETTINGS.medium.post,false);assert.equal(new RenderBudget().frameInterval(),1000/60);
});
test('camera never remains inside drone after wall forces close follow, first-person hides self',()=>{
 const s={x:0,y:3,z:0,yaw:0},wall=box(-8,8,0,5,.8,8);
 const p=protectFlightCamera({state:s,wanted:[0,4.7,5.9],target:[0,3.22,-5.5],boxes:[wall],floorAt:()=>0,mode:'drone'});
 assert(!inside(p.position,wall),JSON.stringify(p));assert(p.shortened);assert(p.hideOwn||Math.hypot(p.position[0],p.position[1]-3.15,p.position[2])>=2.05);
 const fp=protectFlightCamera({state:s,wanted:[0,3.34,-.52],target:[0,3,-18],boxes:[],floorAt:()=>0,mode:'drone',firstPerson:true});assert(fp.hideOwn);assert(fp.position[2]<0);
});
test('steep ground, roof and sudden view change do not cut into collision or ground',()=>{
 const s={x:0,y:2.7,z:0,yaw:0},floor=(x,z)=>z>2?4.0:0;
 const p=protectFlightCamera({state:s,wanted:[0,3,5],target:[0,3,-5],floorAt:floor,boxes:[],previous:[0,2.8,-6],smooth:.6});
 assert(p.position[1]>=floor(p.position[0],p.position[2])+.35);
 const roof=box(-3,3,0,13,-3,3),trapped=protectFlightCamera({state:s,wanted:[0,3,5],target:[0,3,-5],boxes:[roof],floorAt:()=>0});assert(!inside(trapped.position,roof),JSON.stringify(trapped));
});
