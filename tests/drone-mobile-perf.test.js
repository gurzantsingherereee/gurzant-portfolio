import test from 'node:test';import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {viewportRect,lockFlightViewport} from '../assets/drone/mobile-viewport.js';
import {protectFlightCamera} from '../assets/drone/camera-safety.js';
import {RenderBudget,QUALITY_SETTINGS,FramePacer,QualityGovernor} from '../assets/drone/graphics-quality.js';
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

const refreshRates=[60,90,120,144,165];
test('deadline carry yields exactly 30/60 scheduled renders on ideal 60/90/120/144/165Hz callbacks without false Auto downgrade',()=>{
 for(const target of [30,60])for(const hz of refreshRates){
  const mobile=target===30,pacer=new FramePacer(),governor=new QualityGovernor({mobile}),budget=new RenderBudget({mobile}),interval=budget.frameInterval(),draws=[];
  for(let i=0;i<hz*20;i++){
   const now=i*1000/hz;
   if(!pacer.accept(now,interval))continue;
   if(draws.length){
    const delta=(now-draws.at(-1))/1000;
    assert(delta>0&&delta<=(Math.ceil(hz/target)+1e-6)/hz, `${target} @ ${hz}Hz unexpected gap ${delta}`);
    const state=governor.sample(delta,true);
    if(state)budget.observe(state.fps,governor.mode);
   }
   draws.push(now);
  }
  assert.equal(draws.length,target*20,`${target} @ ${hz}Hz`);
  assert.equal(governor.fps,target,`${target} @ ${hz}Hz observed cadence`);
  assert.equal(governor.tier,mobile?'low':'high','ideal callbacks must not cause Auto downgrade');
  assert.equal(budget.scale,1,'ideal callbacks must not reduce framebuffer scale');
 }
});
test('missed slots and multi-second suspension never create a draw backlog',()=>{
 const p=new FramePacer(),interval=1000/60;
 assert(p.accept(0,interval));assert(!p.accept(0,interval));assert(!p.accept(8,interval));assert(p.accept(17,interval));
 // A missed entire slot rebases at the current callback; the clock cannot
 // emit a second draw immediately even if ten thousand deadlines were missed.
 assert(p.accept(107,interval));assert(!p.accept(107.1,interval));assert(!p.accept(115,interval));assert(p.accept(124,interval));
 assert(p.accept(200000,interval));assert(!p.accept(200000,interval));assert(!p.accept(200006,interval));assert(p.accept(200017,interval));
 // A hidden/visible reset allows one fresh draw, not accumulated deadlines.
 p.reset();assert(p.accept(500000,interval));assert(!p.accept(500001,interval));assert(p.accept(500017,interval));
 // Backwards/replaced clock and invalid input are handled without corrupting pacing.
 assert(p.accept(10,interval));assert(!p.accept(10,interval));assert(!p.accept(NaN,interval));assert(!p.accept(25,0));assert(p.accept(27,interval));
});
test('target changes rebase from last draw; graphics tier changes keep the same cadence',()=>{
 const p=new FramePacer(),desktop=new RenderBudget(),mobile=new RenderBudget({mobile:true});
 assert(p.accept(100,desktop.frameInterval()));
 assert(!p.accept(106,mobile.frameInterval()));assert(!p.accept(125,mobile.frameInterval()));assert(p.accept(134,mobile.frameInterval()));
 mobile.reset('medium',true);
 assert(!p.accept(140,mobile.frameInterval()));assert(!p.accept(160,mobile.frameInterval()));assert(p.accept(167,mobile.frameInterval()));
 // Switching to the faster target must not render two back-to-back frames.
 assert(!p.accept(172,desktop.frameInterval()));assert(p.accept(184,desktop.frameInterval()));assert(!p.accept(185,desktop.frameInterval()));
 desktop.reset('low',true);assert(!p.accept(191,desktop.frameInterval()));assert(p.accept(201,desktop.frameInterval()));
});

test('spatial broad phase preserves order, streamed appends, in-place edits, multilevel/oversized bounds and projected footprints',async()=>{
 const {SceneColliderList,createColliderQuery}=await import('../assets/drone/spatial-colliders.js');
 const source=new SceneColliderList(),q=createColliderQuery({cell:2});
 const far=box(100,104,0,5,60,65),wide=box(-500,500,-5,0,-500,500),edge=box(-4,.4,0,3,0,2),roof=box(-3,1,10,12,-.2,2),newWall=box(-3,1,0,3,-.2,2);
 source.push(far,wide,edge,roof);q.sync(source);
 assert.deepEqual(q.near(0,0,0),[wide,edge,roof]);
 source.push(newWall);q.sync(source);assert.deepEqual(q.near(0,0,0),[wide,edge,roof,newWall]);
 source.splice(2,1,far);q.sync(source);assert.deepEqual(q.near(0,0,0),[wide,roof,newWall]);
 source.splice(3,1);source.push(edge);q.sync(source);assert.deepEqual(q.near(0,0,0),[wide,newWall,edge]);
 assert.deepEqual(q.rect(-500,-500,500,500),[far,wide,far,newWall,edge]);
 const projected=createColliderQuery({projectBatch:bs=>bs.map(b=>({...b,minX:b.minX+500,maxX:b.maxX+500}))});
 projected.sync([edge]);assert.deepEqual(projected.near(0,0,1),[]);assert.equal(projected.near(500,0,1).length,1);
 source.reverse();q.sync(source);assert.deepEqual(q.near(0,0,0),[edge,newWall,wide]);
});


test('mobile Auto trials Medium only after sustained full-scale active cadence across refresh rates',()=>{
 for(const hz of refreshRates){
  const g=new QualityGovernor({mobile:true}),b=new RenderBudget({mobile:true}),p=new FramePacer(),changes=[];let previous=null,draws=0;
  b.reset('low');const interval=b.frameInterval();
  for(let i=0;i<hz*38;i++){
   const now=i*1000/hz;if(!p.accept(now,interval))continue;draws++;
   if(previous!==null){const result=g.sample((now-previous)/1000,true,{scale:b.scale});if(result?.changed){changes.push({tier:result.tier,time:now/1000});b.reset(result.tier)}else if(result)b.observe(result.fps,g.mode);}
   previous=now;
  }
  assert.equal(draws,30*38);assert.equal(changes.length,1,JSON.stringify(changes));
  assert.equal(changes[0].tier,'medium');assert(changes[0].time>=14&&changes[0].time<17,JSON.stringify(changes));
  assert.equal(g.tier,'medium');assert(!g.trial,'stable trial must settle');assert.equal(b.scale,1);assert.equal(b.frameInterval(),1000/30);
 }
});
const advanceQuality=(g,seconds,dt=1/30,active=true,scale=1)=>{const changes=[];for(let i=0;i<Math.ceil(seconds/dt);i++){const r=g.sample(dt,active,{scale});if(r?.changed)changes.push(r.tier)}return changes;};
test('mobile trial requires full scale and consecutive active windows; paused and low-resolution time cannot qualify',()=>{
 const g=new QualityGovernor({mobile:true});
 advanceQuality(g,40,1/30,true,.95);assert.equal(g.tier,'low');
 advanceQuality(g,10);assert.equal(g.tier,'low');
 advanceQuality(g,60,1/30,false);assert.equal(g.tier,'low');assert.equal(g.goodWindows,0);
 advanceQuality(g,10);assert.equal(g.tier,'low');
 assert.deepEqual(advanceQuality(g,6),['medium']);assert(g.trial);
});
test('bad Medium probe retreats quickly and cannot oscillate during active retry cooldown or suspension',()=>{
 const g=new QualityGovernor({mobile:true});advanceQuality(g,16);assert(g.trial);
 assert.deepEqual(advanceQuality(g,4.2,1/19),['low']);assert.equal(g.tier,'low');assert(!g.trial);
 const cooldown=g.cooldown;assert(cooldown>57&&cooldown<=60);
 advanceQuality(g,120,1/30,false);assert.equal(g.cooldown,cooldown);
 assert.deepEqual(advanceQuality(g,60),[]);assert.equal(g.tier,'low');
 assert.deepEqual(advanceQuality(g,16),['medium']);assert(g.trial);
 // Repeated overload (>160ms including sub-2 FPS frames) must not leave
 // Medium forever waiting on an ordinary 2-second valid-sample window.
 assert.deepEqual(advanceQuality(g,3,1),['low']);assert(g.cooldown>59);
});
test('marginal trial cannot stay unvalidated indefinitely; stable Medium later degrades, manual choices never auto-change',()=>{
 const marginal=new QualityGovernor({mobile:true});advanceQuality(marginal,16);assert(marginal.trial);
 assert.deepEqual(advanceQuality(marginal,12,1/28),['low']);
 const stable=new QualityGovernor({mobile:true});advanceQuality(stable,26);assert.equal(stable.tier,'medium');assert(!stable.trial);
 assert.deepEqual(advanceQuality(stable,5,1/23),['low']);
 for(const tier of ['low','medium','high']){const g=new QualityGovernor({mobile:true});g.choose(tier);assert.deepEqual(advanceQuality(g,35),[]);assert.deepEqual(advanceQuality(g,6,1),[]);assert.equal(g.tier,tier);}
});

test('ground camera follows an elevated surface without being lifted from an underpass',async()=>{
 const {cameraRoadFloor}=await import('../assets/drone/camera-safety.js');
 const layers=[{y:5.2,kind:'road'},{y:.1,kind:'road'}];
 assert.equal(cameraRoadFloor(0,layers,.2),.1);assert.equal(cameraRoadFloor(0,layers,5.3),5.2);
 const s={x:0,y:5.3,z:0,yaw:0},floor=()=>cameraRoadFloor(0,layers,s.y);
 const p=protectFlightCamera({state:s,wanted:[0,5.3,6],target:[0,6.1,-6],mode:'car',floorAt:floor,previous:[0,.8,6],smooth:.15});
 assert(p.position[1]>=5.68,JSON.stringify(p));
});
test('short follow camera rejects stale smoothed aim facing very near blocker',()=>{
 const s={x:0,y:.1,z:0,yaw:0},wall=box(-.9,-.5,0,5,4,8);
 const p=protectFlightCamera({state:s,wanted:[0,2.85,6.8],target:[0,1.1,-7],boxes:[wall],mode:'car',floorAt:()=>0,previousTarget:[-12,2.85,6.8],smooth:.05});
 assert(p.target[0]>-1,JSON.stringify(p));
});

test('drone camera is raised only above a road deck below the actual craft, never through an overhead bridge',async()=>{
 const {cameraRoadFloor}=await import('../assets/drone/camera-safety.js');
 const layers=[{y:6.5,kind:'road'},{y:.1,kind:'road'}],deck=box(-6,6,5.9,6.5,-9,9);
 assert.equal(cameraRoadFloor(0,layers,6.8,-.12),6.5);
 assert.equal(cameraRoadFloor(0,layers,6.4,-.12),.1);
 const s={x:0,y:7.1,z:0,yaw:0},floor=()=>cameraRoadFloor(0,layers,s.y,-.12);
 const p=protectFlightCamera({state:s,wanted:[0,7.8,6],target:[0,7.4,-6],boxes:[deck],mode:'drone',floorAt:floor,previous:[0,.8,6],previousTarget:[0,6.1,5],smooth:.1});
 assert(p.position[1]>=6.98,JSON.stringify(p));assert(p.position[1]>deck.maxY+.4);
 const under={x:0,y:2.1,z:0,yaw:0};
 const q=protectFlightCamera({state:under,wanted:[0,3.0,6],target:[0,2.4,-6],boxes:[deck],mode:'drone',floorAt:()=>cameraRoadFloor(0,layers,under.y,-.12),previous:[0,9,6],smooth:.12});
 assert(q.position[1]<deck.minY-.4&&q.position[1]>.58,JSON.stringify(q));
 const wall=box(-.9,-.5,0,8,4,8),r=protectFlightCamera({state:{x:0,y:2,z:0,yaw:0},wanted:[0,3,6],target:[0,2.5,-7],boxes:[wall],mode:'drone',floorAt:()=>0,previousTarget:[-12,3,6],smooth:.05});
 assert(r.target[0]>-1,'drone smoothed look target cannot keep aiming into a nearby slab');
});

test('emergency follow camera remains finite and level while first-person upward look stays explicit',()=>{
 const s={x:0,y:.1,z:0,yaw:0},wall=box(-.9,-.5,0,5,4,8);
 const p=protectFlightCamera({state:s,wanted:[0,2.85,6.8],target:[0,1.1,-7],boxes:[wall],mode:'walk',floorAt:()=>0,previousTarget:[-12,36,6.8],smooth:.05});
 const rise=p.target[1]-p.position[1],run=Math.hypot(p.target[0]-p.position[0],p.target[2]-p.position[2]);assert(p.position.every(Number.isFinite)&&p.target.every(Number.isFinite));assert(rise<=Math.max(.45,run*.90),'no implicit sky orientation');
 const q=protectFlightCamera({state:s,wanted:[0,1.74,-.28],target:[0,20,-.28],mode:'walk',firstPerson:true,floorAt:()=>0});assert(q.target[1]>10,'deliberate first-person upward view retained');
 const invalid=protectFlightCamera({state:s,wanted:[NaN,Infinity,0],target:[NaN,1,1],mode:'walk',previous:[Infinity,0,0],floorAt:()=>0});assert(invalid.position.every(Number.isFinite)&&invalid.target.every(Number.isFinite));
});

test('mobile smooth-first Auto stays in Low; explicit Medium and High are available',()=>{
 const g=new QualityGovernor({mobile:true,preferSmoothMobile:true});assert.deepEqual(advanceQuality(g,180),[]);assert.equal(g.tier,'low');
 assert.equal(g.choose('medium'),'medium');assert.equal(g.choose('high'),'high');assert.equal(g.choose('auto'),'low');
 const b=new RenderBudget({mobile:true,preferSmoothMobile:true});b.reset('low');const before=b.pixelRatio(390,844,3,'low');
 assert(before<.76&&390*844*before*before<=185001);
 for(let i=0;i<12;i++)b.observeFrame(.2,true);assert(b.pixelRatio(390,844,3,'low')<before);
 assert(b.pixelRatio(390,844,3,'low')>=.38);
});
