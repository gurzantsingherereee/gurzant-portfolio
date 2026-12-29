import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {DISTRICTS,CONTACT,LAUNCH} from '../assets/drone/flight.js';
import {roadRoutes,districtStreetRoutes,downtownHighway,nearestPathPoint,samplePath,closestRoad,localStreetFloor} from '../assets/drone/traffic-paths.js';
import {walkSurface,resolvePedestrianFloor} from '../assets/drone/pedestrian.js';
import {activeTransport} from './active-transport-fixture.mjs';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {organicSample} from '../assets/drone/planning/organic-roads.js';
import {sampleLane} from '../assets/drone/planning/organic-lane-network.js';
import {gradedRoadRibbon} from '../assets/drone/road-ribbon.js';
import {OLD_BAZAAR_COLLIDERS} from '../assets/drone/bazaar/layout.js';
import {AVENUE,AVENUE_HOUSES,avenueBounds} from '../assets/drone/avenue/layout.js';
const locals=districtStreetRoutes(),routes=[...roadRoutes().map(r=>({...r,id:r.a.id+'-'+r.b.id})),...locals,{id:'authored-highway',path:downtownHighway}];
const endpoints=r=>[r.path.points[0],r.path.points.at(-1)];
function joined(a,b){return [...endpoints(a).map(p=>[p,nearestPathPoint(p,b.path)]),...endpoints(b).map(p=>[p,nearestPathPoint(p,a.path)])].some(([p,h])=>h.distance<.08&&Math.abs(p.y-h.y)<.12)}
test('Every interdistrict road, new street, river crossing and flyover is attached to one routable geometric component',()=>{
 const reached=new Set([0]),todo=[0];while(todo.length){const i=todo.pop();for(let j=0;j<routes.length;j++)if(!reached.has(j)&&joined(routes[i],routes[j])){reached.add(j);todo.push(j)}}
 assert.equal(reached.size,routes.length,routes.filter((_,i)=>!reached.has(i)).map(r=>r.id).join(', '));
 const orphan=[];for(const a of routes)for(const p of endpoints(a))if(!routes.some(b=>a!==b&&nearestPathPoint(p,b.path).distance<.12&&Math.abs(p.y-nearestPathPoint(p,b.path).y)<.12))orphan.push([a.id,p]);
 assert.deepEqual(orphan,[],'No street centerline has a hanging or isolated endpoint');
 for(const pad of [LAUNCH,...DISTRICTS,CONTACT])assert(routes.some(r=>nearestPathPoint(pad,r.path).distance<4.5),pad.id);
});
test('Rerouted and connector street centers avoid original building colliders; Palm Avenue remains exact',()=>{
 const tech=JSON.parse(fs.readFileSync(new URL('../assets/drone/downtown/layout.json',import.meta.url))).colliders.map(([x,z,w,d])=>({minX:113+x-w/2,maxX:113+x+w/2,minZ:-90+z-d/2,maxZ:-90+z+d/2}));
 const food=OLD_BAZAAR_COLLIDERS.filter(b=>b.minY<2).map(b=>({...b,minZ:b.minZ-145,maxZ:b.maxZ-145})),ave=AVENUE_HOUSES.map(h=>avenueBounds(h.x,h.z,8.8,8.1,6));
 for(const r of [...roadRoutes().filter(r=>r.rerouted).map(r=>({...r,id:r.a.id+'-'+r.b.id})),...locals])for(let d=0;d<=r.path.length;d+=.5){const p=samplePath(r.path,d);for(const b of [...tech,...food,...ave])assert(!(p.x>b.minX&&p.x<b.maxX&&p.z>b.minZ&&p.z<b.maxZ),r.id)}
 const palm=roadRoutes().find(r=>r.a.id==='tech'&&r.b.id==='studio');assert.equal(palm.start.x,AVENUE.start.x);assert.equal(palm.start.z,AVENUE.start.z);
});
test('Active bridges, redesigned downtown ramps and ring decks have actual merged pavement, walkable grade and level-aware lane snap',()=>{
 const {network,terrain,surface,geometry,dispose}=activeTransport({mesh:true});try{
  const graded=ORGANIC_CITY.roads.filter(r=>r.grade&&!r.authored);assert(graded.some(r=>r.id==='organic-downtown-west-ramp'));assert(graded.some(r=>r.id==='existing-downtown-flyover-east-ramp'));assert(graded.some(r=>r.id==='existing-downtown-river-bridge'));
  let meshProbes=0,walkProbes=0,wet=0;
  for(const r of graded){
   assert(geometry.stats.roadSegments.some(s=>s.id===r.id),'active graded road unrendered '+r.id);
   for(let d=.15;d<r.path.length-.15;d+=.65){const p=organicSample(r,d);for(const f of [-.32,0,.32]){
    const x=p.x+p.dz*p.width*f,z=p.z-p.dx*p.width*f,layer=surface.sampleLayers(x,z,false).find(q=>Math.abs(q.y-p.y)<.15);
    assert(layer,'no rendered same-grade road triangle '+r.id+' '+d+' / '+f);meshProbes++;
   }}
  }
  for(const l of network.lanes.filter(l=>l.road.grade))for(let d=.45;d<l.path.length-.4;d+=.65){
   const p=sampleLane(l.path,d),r=surface.sampleKind(p.x,p.z,p.y,false),walk=resolvePedestrianFloor(p.x,p.z,{priorY:p.y+.025},{terrain,roadSurface:surface}),snap=closestRoad({...p,y:p.y+.1,levelAware:true});
   assert(r&&Math.abs(r.y-p.y)<.20,'active rendered lane floor '+l.id);
   assert(walk&&Math.abs(walk.y-p.y)<.50,'active grade walking '+l.id);
   assert(snap&&snap.distance<.1&&Math.abs(snap.y-p.y)<.15,'active grade snap '+l.id);walkProbes++;
   if(terrain.waterAt(p.x,p.z,.04)){wet++;assert(r.y>=terrain.waterAt(p.x,p.z,.04).level+.19);}
  }
  assert(meshProbes>9500&&walkProbes>8000&&wet>300);
  const openWater={x:147,z:-80};assert(terrain.waterAt(openWater.x,openWater.z));assert.equal(walkSurface(openWater.x,openWater.z,{priorY:.42}),null,'water outside rendered deck remains impassable');
  console.log('Active graded render probes',meshProbes,'walk and drive probes',walkProbes,'wet deck probes',wet);
 }finally{dispose()}
});
