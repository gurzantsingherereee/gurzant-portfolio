import assert from 'node:assert/strict';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import * as T from 'three';
import {ORGANIC_CITY,organicWidthAt} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {buildOrganicLaneNetwork} from '../assets/drone/planning/organic-lane-network.js';
import {createOrganicRoads} from '../assets/drone/planning/organic-roads.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {groundShape,resolveGroundRideSurface,makeGroundColliderIndex} from '../assets/drone/manual-traffic.js';
import {createRapierCollisionAdapter} from '../assets/drone/rapier-collision.js';
import {STREET_RACE_CARS,buildStreetRaceCourse,createStreetRace,crossesStreetRaceGate,streetRaceTestInput} from '../assets/drone/street-race.js';
import {LIMITS} from '../assets/drone/flight.js';
import b from '../assets/drone/planning/organic-bus-bay-data.json' with {type:'json'};
const p=createOrganicTerrainProfile(ORGANIC_CITY),cache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url)))),n=buildOrganicLaneNetwork(ORGANIC_CITY,{widthAt:organicWidthAt,busBays:b.busBays,isPaved:q=>!p.waterAt(q.x,q.z)||q.y>=p.waterAt(q.x,q.z).level+.42,cacheValidation:p.cfg,cache}),course=buildStreetRaceCourse(n);
assert(n.cacheHit);assert.equal(course.roadIds.length,12);assert(course.length>1700&&course.length<1900);assert(course.tracks.every(t=>t.seam<.09));assert(course.gates.length>=18);
const lapCount=process.argv.includes('--two-laps')?2:1;
const g=course.gates[0],point=(d,l=0,y=.1)=>({x:g.x+g.dx*d+g.dz*l,z:g.z+g.dz*d-g.dx*l,y:g.y+y});
assert(crossesStreetRaceGate(point(-1),point(1),g));assert(!crossesStreetRaceGate(point(1),point(-1),g));assert(!crossesStreetRaceGate(point(-1,g.halfWidth+2),point(1,g.halfWidth+2),g));assert(!crossesStreetRaceGate(point(-1,0,4),point(1,0,4),g));
const mats=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow'].map(k=>[k,new T.MeshStandardMaterial()])),scene=new T.Scene(),roads=createOrganicRoads(scene,ORGANIC_CITY,mats,[],{lite:true,busBays:b.busBays,terrain:p}),sampler=createRoadSurfaceSampler(scene),index=makeGroundColliderIndex();index.sync(roads.colliders);
const physics=await createRapierCollisionAdapter(),surfaceAt=(x,z,y)=>resolveGroundRideSurface(x,z,y,{surface:sampler,terrain:p,bounds:LIMITS}),nearbyStatic=(s,r)=>[...index.nearby(s,r)];
const blocked=createStreetRace(course,{laps:1,surfaceAt,nearbyStatic,physics,trafficAt:()=>[{id:'existing-car',kind:'vehicle',shape:groundShape('car'),pose:{...course.grid[0],visible:true}}]});assert.equal(blocked.restart(),false);assert.equal(blocked.snapshot().phase,'idle');assert.match(blocked.snapshot().failure,/occupied/);
let impacts=0,maxMove=0,minSupport=Infinity,offroad=0,stalled=0;const race=createStreetRace(course,{laps:lapCount,surfaceAt,nearbyStatic,physics,onImpact:()=>impacts++});assert(race.restart(),race.snapshot().failure);const external=race.externalTraffic(),obstacles=race.walkObstacles(),moving=race.traffic();assert.equal(external.length,3);assert.equal(obstacles.length,3);assert.equal(moving.length,3);
assert.strictEqual(race.externalTraffic(),external);assert.strictEqual(race.groundObstacles(),external);assert(external.every(o=>o.visible&&o.footprint===groundShape('car')));
for(const [i,b] of obstacles.entries()){const p=external[i];assert(p.y===b.minY&&b.maxY-b.minY>=1.54);assert(p.x>b.minX&&p.x<b.maxX&&p.z>b.minZ&&p.z<b.maxZ);}
const start=race.snapshot();for(let i=0;i<20;i++)race.tick(.1,{forward:1,turn:0});assert.equal(race.snapshot().phase,'countdown');assert.deepEqual(race.snapshot().cars.map(c=>[c.state.x,c.state.z]),start.cars.map(c=>[c.state.x,c.state.z]));
// A slower player follows all three autonomous racers across a complete lap.
// No positions or progress are ever overwritten by the harness.
let prev=race.snapshot(),hint=course.start-18,last=0;for(let frame=0;frame<9000&&race.snapshot().phase!=='finished';frame++){const cmd=streetRaceTestInput(course,race.player,0,hint,.70);hint=cmd.along;const now=race.tick(.1,cmd.input);
 for(const c of now.cars){const old=prev.cars.find(x=>x.id===c.id);const delta=Math.hypot(c.state.x-old.state.x,c.state.z-old.state.z);maxMove=Math.max(maxMove,delta);assert(delta<1.7,'physical speed bound / teleport');assert(Number.isFinite(c.state.y));if(c.state.groundKind!=='road')offroad++;const surface=surfaceAt(c.state.x,c.state.z,c.state.y-.1);assert(surface&&Math.abs(surface.y-(c.state.y-.1))<.25,'wheel plane unsupported');minSupport=Math.min(minSupport,surface.y);}
 if(Math.floor(now.elapsed/30)>last){last=Math.floor(now.elapsed/30);console.log('progress',now.elapsed.toFixed(1),now.ranking.map(c=>[c.id,c.lap,c.checkpoint,c.progress.toFixed(1)]),now.cars.map(c=>[c.id,c.state.groundSpeed?.toFixed(1),c.state.groundKind]));}
 prev={...now,cars:now.cars.map(c=>({...c,state:{...c.state}}))};
}
const end=race.snapshot();console.log(JSON.stringify({course:{metres:course.length,tracks:course.tracks.map(t=>({length:t.length,seam:t.seam,points:t.points.length})),gates:course.gates.length},phase:end.phase,elapsed:end.elapsed,result:end.ranking,finishOrder:end.finishOrder,maxMove,offroad,impacts,rapier:physics.stats},null,2));assert.equal(end.phase,'finished');assert(end.cars.every(c=>c.finishTime!==null),'all four racers must complete actual circuit');assert(end.ranking.every(c=>c.lap===lapCount));assert.equal(offroad,0,'race leaves actual paved surface');assert.equal(impacts,0,'AI should not abruptly park on the finish line');
 // Player can collide at normal bounded velocity; neither car is a ghost.
 // Run a separate explicit rear-end contact test, not the clean circuit.
 const contactEvents=[],attack=createStreetRace(course,{laps:1,surfaceAt,nearbyStatic,physics,onImpact:e=>contactEvents.push(e)});assert(attack.restart());let attackHint=course.start-18;
 for(let i=0;i<600&&!contactEvents.length;i++){const c=streetRaceTestInput(course,attack.player,0,attackHint,1);attackHint=c.along;attack.tick(.1,c.input);}
 assert(contactEvents.length>0,'intentional full-throttle contact never tested');const e=contactEvents.find(x=>x.other?.id==='street-race-rival-2');assert(e,'same-lane rival must be a physical car');const impactState=attack.snapshot();assert(impactState.cars.find(x=>x.id===e.car).state.rideDamage?.total>0);assert(impactState.cars.find(x=>x.id===e.other.id).state.rideDamage?.total>0);console.log('Intentional same-lane contact: both cars damaged; normal finish remains clear.');
assert(race.restart());assert.equal(race.snapshot().phase,'countdown');assert.equal(race.snapshot().elapsed,0);assert(race.snapshot().cars.every(c=>c.laps===0&&c.finishTime===null&&!c.state.rideDamage));// Restart preserves previous own car's damage but resets the fictional event.
const ownDamage={front:.62,rear:0,left:0,right:0,total:.4};
assert(race.restart({playerDamage:ownDamage}));assert.deepEqual(race.player.rideDamage,ownDamage);assert.notStrictEqual(race.player.rideDamage,ownDamage);assert(!race.snapshot().cars.slice(1).some(c=>c.state.rideDamage));
assert(race.restart());assert.deepEqual(race.player.rideDamage,ownDamage);race.cancel();assert.equal(race.snapshot().phase,'cancelled');assert.equal(race.traffic().length,0);assert.equal(race.externalTraffic().length,0);assert.equal(race.walkObstacles().length,0);assert(external.every(o=>!o.visible));assert(moving.every(o=>!o.pose.visible));
// Computer racers obey an independently supplied signal. Artifical gate
// placed across an actual starting lane; red forbids forward passage until
// the host changes signal. Ordinary player input stays under player control.
let red=true,yields=0,refused=0;const lightGate=course.gates[0];const light=(p,prev,c)=>{
 const a=(prev.x-lightGate.x)*lightGate.dx+(prev.z-lightGate.z)*lightGate.dz,b=(p.x-lightGate.x)*lightGate.dx+(p.z-lightGate.z)*lightGate.dz;
 if(red&&a<0&&b>=0){refused++;return false}return true;
};
const signalRace=createStreetRace(course,{laps:1,countdown:0,surfaceAt,nearbyStatic,physics,signalAllows:light,onRule:e=>{if(e.reason==='yield')yields++}});
assert(signalRace.restart());assert.equal(signalRace.snapshot().phase,'racing');
for(let i=0;i<140;i++)signalRace.step(.05,{forward:0,turn:0});
assert(refused>0);const held=signalRace.snapshot().cars.slice(1);assert(held.every(c=>c.nextGate===0&&c.state.groundSpeed<.5),'AI must hold behind red');
red=false;for(let i=0;i<160;i++)signalRace.step(.05,{forward:0});
const released=signalRace.snapshot().cars.slice(1);assert(released.some(c=>c.nextGate===1),'green must release AI legally');
signalRace.cancel();console.log('External traffic live arrays, cancellation, own vehicle damage preservation and red/green AI rule pass',refused,yields);
physics.dispose();roads.dispose();Object.values(mats).forEach(m=>m.dispose());
