import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from 'three';
import {createRegionalStationArchitecture,stationVisualInfo} from '../assets/drone/regional-station-architecture.js';
import {createSylvanStationMaterials,mapSylvanMasonryUV} from '../assets/drone/sylvan-station-materials.js';
const s={id:'rail-sylvan-east-approach',name:'Sylvan east bank rail station',index:1,x:0,z:0,dx:1,dz:0,platformY:0},base={serviceId:'west-ridge-sylvan-east-bank',stations:[{id:'a',name:'West Ridge highway interchange rail station',index:0},s,{id:'c',name:'Sylvan west bank rail station',index:2}],travel:338,period:704};
test('Sylvan heritage detailing stays inside existing shelter envelope with same merged draw count',()=>{
 const a=createRegionalStationArchitecture(s,base),b=createRegionalStationArchitecture(s,{...base,multiStop:true}),bounds=new T.Box3().setFromObject(b.root);assert.equal(a.root.children.length,b.root.children.length);assert.equal(b.root.children.length,3);assert.equal(b.info.theme,'sylvan');assert.equal(a.info.theme,'mountain');assert.equal(b.info.serviceGap,'5m 52s');assert(bounds.min.x>=-12.001&&bounds.max.x<=12.001&&bounds.min.z>=-1.776&&bounds.max.z<=1.776&&bounds.max.y<=3.24);assert(bounds.min.y>=-.001);const triangles=o=>o.geometries.reduce((n,g)=>n+g.attributes.position.count/3,0);assert(triangles(b)-triangles(a)<3500);console.log('station visual +triangles',triangles(b)-triangles(a),'draws',b.root.children.length,'bounds',bounds);
 for(const q of [a,b]){q.geometries.forEach(g=>g.dispose());q.materials.forEach(m=>m.dispose())}
});
test('only actual three-stop Sylvan route gets heritage styling',()=>{
 assert.equal(stationVisualInfo(s,{...base,serviceId:'cedar-east-through',multiStop:true}).theme,'mountain');assert.equal(stationVisualInfo({...s,id:'rail-cedar-junction'},base).theme,'cedar');
});
test('original PBR tiles deterministic, compact and masonry remap leaves physical buffers exact',()=>{
 const a=createSylvanStationMaterials(),b=createSylvanStationMaterials();assert.equal(a.textures.length,4);assert.equal(a.textures.reduce((n,t)=>n+t.image.data.byteLength,0),262144);for(let i=0;i<4;i++){const t=a.textures[i];assert.equal(t.image.width,128);assert.equal(t.image.height,128);assert.deepEqual(t.image.data,b.textures[i].image.data);assert.equal(t.colorSpace,i%2===0?T.SRGBColorSpace:T.NoColorSpace)}
 const g=new T.BoxGeometry(4,1,.5);const pos=g.attributes.position.array.slice(),norm=g.attributes.normal.array.slice(),index=g.index.array.slice(),uv=g.attributes.uv.array.slice();mapSylvanMasonryUV(g,1,0);assert.deepEqual(g.attributes.position.array,pos);assert.deepEqual(g.attributes.normal.array,norm);assert.deepEqual(g.index.array,index);assert.notDeepEqual(g.attributes.uv.array,uv);g.dispose();for(const q of [a,b]){q.textures.forEach(t=>t.dispose());q.materials.forEach(m=>m.dispose())}
});
import {createMountainRail} from '../assets/drone/mountain-rail.js';
import {makeMultiStopSchedule} from '../assets/drone/multi-stop-rail.js';
import {regionalDisembarkPoint} from '../assets/drone/rail-travel.js';
import {createHash} from 'node:crypto';
// Same concrete three-station construction twice, toggling ONLY the scoped
// heritage condition. Exact physical geometry, floor and obstacle equality,
// including actual train identities/ticket and alight behavior.
test('visual refinement changes no surveyed rail/platform/approach geometry, colliders or journeys',()=>{
 const rows=Array.from({length:101},(_,d)=>({x:d,y:3,z:0,dx:1,dz:0,d})),
 stations=[14,50,86].map((x,index)=>({x,y:3.91,z:0,dx:1,dz:0,d:x,platformY:3.91,name:'Test station '+index,id:'rail-test-'+index,index,arrival:{x,y:3.935,z:0,rideMode:'walk',walking:true,yaw:0},access:{x,z:10,y:3.91}})),
 approaches=stations.map(s=>{const a={x:s.x,z:10,y:3.91,dx:0,dz:-1,d:0},b={x:s.x,z:0,y:3.91,dx:0,dz:-1,d:10},p={...a,x:a.x-1},q={...a,x:a.x+1},u={...b,x:b.x-1},v={...b,x:b.x+1};return {points:[a,b],start:a,end:b,length:10,kind:'regional rail approach',triangles:[[p,u,q],[q,u,v]]}}),
 common={rows,stations,approaches,platformRanges:[[0,28],[36,64],[72,100]],length:100,serviceLength:72,travel:27,period:90,multiStop:makeMultiStopSchedule(stations,[10,10],90)},opts={profile:{heightAt:()=>0},plan:common},
 old=createMountainRail(new T.Scene(),{...opts,plan:{...common,serviceId:'unpolished-test'}}),next=createMountainRail(new T.Scene(),{...opts,plan:{...common,serviceId:'west-ridge-sylvan-east-bank'}});
 const fingerprint=line=>{const hash=createHash('sha256');let meshes=0;line.root.traverse(o=>{if(!o.isMesh||o.name.startsWith('Regional shelter')||o.name==='Readable double-sided station route boards')return;meshes++;hash.update(o.name);for(const v of [o.geometry.attributes.position,o.geometry.attributes.normal,o.geometry.index,o.instanceMatrix])if(v)hash.update(Buffer.from(v.array.buffer,v.array.byteOffset,v.array.byteLength));hash.update(JSON.stringify([o.position.toArray(),o.quaternion.toArray(),o.scale.toArray()]))});return {digest:hash.digest('hex'),meshes}};
 const before=fingerprint(old),after=fingerprint(next);assert.deepEqual(after,before);
 let floorChecks=0,obstacleChecks=0,tickets=0;for(let t=0;t<90;t+=11){old.update(t);next.update(t);for(const s of stations)for(const dz of [-1.5,0,1.5,3,7,9]){for(const dx of [-3,0,3]){const x=s.x+dx,z=dz,opts={priorY:s.platformY+.025};assert.deepEqual(next.walkSurface(x,z,opts),old.walkSurface(x,z,opts));assert.deepEqual(next.nearObstacles(x,z,3),old.nearObstacles(x,z,3));floorChecks++;obstacleChecks++}}
 for(const a of stations)for(const b of stations)if(a!==b){const j=old.planJourney(old.stationNear(a.arrival),b.id,t),k=next.planJourney(next.stationNear(a.arrival),b.id,t);assert(j&&k);j.serviceId=k.serviceId;assert.deepEqual(j,k);const u=old.journeyPose(j,j.arriveAt),v=next.journeyPose(k,k.arriveAt);u.train.trainId=v.train.trainId;assert.deepEqual(u,v);assert.deepEqual(regionalDisembarkPoint(j,u,{floorAt:(x,z,o)=>old.walkSurface(x,z,o)}),regionalDisembarkPoint(k,v,{floorAt:(x,z,o)=>next.walkSurface(x,z,o)}));tickets++}}
 console.log('physical mesh parity',before,'floor/collider checks',floorChecks,obstacleChecks,'same timetable/actual alight cases',tickets);old.dispose();next.dispose();
});
