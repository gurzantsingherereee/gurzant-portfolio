import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {DISTRICTS,CONTACT,LAUNCH} from '../assets/drone/flight.js';
import {roadRoutes,districtStreetRoutes,downtownHighway,nearestPathPoint,samplePath,closestRoad,localStreetFloor} from '../assets/drone/traffic-paths.js';
import {walkSurface} from '../assets/drone/pedestrian.js';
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
test('Bridge deck and two flyover ramps have continuous rendered grade, walkable floor and level-aware road snap',()=>{
 for(const r of locals.filter(s=>s.graded)){
  const g=gradedRoadRibbon(r.path,r.width,0,.006,.3);
  for(let i=0;i<r.path.points.length;i++)assert(Math.abs(g.attributes.position.getY(i*2)-r.path.points[i].y-.006)<1e-5);
  g.dispose();
  for(let d=1;d<r.path.length;d+=.25){const p=samplePath(r.path,d),floor=localStreetFloor(p.x,p.z,p.y+.025),walk=walkSurface(p.x,p.z,{priorY:p.y+.025});assert(floor&&Math.abs(floor.y-p.y)<.48,r.id);assert(walk&&Math.abs(walk.y-p.y)<.50,r.id);assert(closestRoad({...p,y:p.y+.1}).distance<4.2,r.id)}
 }
 assert.equal(walkSurface(147,-92,{priorY:.42}).kind,'road');
 assert.equal(walkSurface(147,-80,{priorY:.42}),null,'water remains impassable outside the deck');
});
