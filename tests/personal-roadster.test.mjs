import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {makePersonalBike,posePersonalRider,PERSONAL_BIKE_DIMENSIONS as D} from '../assets/drone/ronin-inspired-bike.js';
import {makePerson} from '../assets/drone/npc-characters.js';
for(const lite of [true,false])test('original detailed roadster exact engineering-scale rolling gear '+(lite?'Low':'High'),()=>{
 const bike=makePersonalBike(lite),w=bike.userData.wheels;
 assert.equal(w.length,2);assert.equal(w[0].position.z,-D.wheelbase/2);assert.equal(w[1].position.z,D.wheelbase/2);
 assert.equal(w[0].position.y,D.frontRadius);assert.equal(w[1].position.y,D.rearRadius);
 assert.equal(w[0].userData.width,D.frontWidth);assert.equal(w[1].userData.width,D.rearWidth);
 const bounds=new T.Box3().setFromObject(bike);assert.ok(Math.abs(bounds.min.y)<.002,'both tyres grounded');
 const length=bounds.max.z-bounds.min.z;assert.ok(Math.abs(length-D.length)<.075,'proportions based on manufacturer length');
 let triangles=0,draw=0;bike.traverse(o=>{if(o.isMesh){triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;draw++;assert(o.geometry.attributes.normal);assert(o.geometry.attributes.uv);}});
 assert.ok(triangles<(lite?26000:42000),'bounded render geometry');assert.ok(draw<=40,'fixed material batches');
 const before=new T.Box3().setFromObject(w[0]);w[0].rotation.x=Math.PI*2;const after=new T.Box3().setFromObject(w[0]);assert.ok(before.min.distanceTo(after.min)<.0001);
 const rider=makePerson('player');bike.add(rider);const errors=posePersonalRider(rider,bike);assert.equal(errors.length,4);for(const {error} of errors)assert(error<.012,'actual hands/feet reach grips and pegs');
 assert(!bike.name.includes('TVS Ronin official'));console.log({lite,triangles,draw,length,width:bounds.max.x-bounds.min.x,height:bounds.max.y,contactErrors:errors.map(x=>x.error)});
});
