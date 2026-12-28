import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildOrganicLaneNetwork, createOrganicTraffic, createJunctionSignals, vehicleOverlap, vehicleSpec} from '../assets/drone/planning/organic-lane-network.js';
const graph=JSON.parse(fs.readFileSync(new URL('../assets/drone/planning/organic-city-graph.json',import.meta.url)));
const network=buildOrganicLaneNetwork(graph);
// Fixture poles derive their physical road/side/endpoint identifiers directly
// from the checked-in graph, independent of any external planning files.
function fixture(aliases){
 const heads=[];
 for(const alias of aliases){
  const p=graph.nodes[alias],j=network.nodes.find(n=>Math.hypot(n.x-p.x,n.z-p.z)<.25&&Math.abs(n.y-p.y)<.2);
  const keys=new Set();
  for(const id of j.incoming){const l=network.laneMap.get(id);if(!l.spawnable||!l.next.length)continue;const k=l.roadId+':'+l.direction;if(keys.has(k))continue;keys.add(k);
   heads.push({kind:'signal',id:'test-'+alias+'-'+k,junction:(l.direction===1?l.road.b:l.road.a),road:l.roadId,side:l.direction,y:j.y+.1});}
 }
 return heads;
}
test('complete physical approaches synchronize; incomplete heads remain dark, clearance interlocked',()=>{
 const heads=fixture(['plazaNW']),reservations=new Map(),signals=createJunctionSignals(network,reservations);
 assert.equal(signals.configure(heads.slice(1)).heads,0);
 assert.ok(heads.slice(1).every(h=>signals.signalState(h)===null));
 assert.equal(signals.configure(heads).heads,heads.length);
 let c=signals.snapshot()[0];assert.equal(c.phase,'green');
 const g=heads.find(h=>signals.signalState(h)==='green'),red=heads.filter(h=>h!==g);assert.ok(red.every(h=>signals.signalState(h)==='red'));
 const incoming=network.lanes.find(l=>l.roadId===g.road&&l.direction===g.side&&l.to===c.id);
 const other=network.lanes.find(l=>l.roadId===red[0].road&&l.direction===red[0].side&&l.to===c.id);
 assert.equal(signals.allow({junction:c.id},incoming),true);assert.equal(signals.allow({junction:c.id},other),false);
 reservations.set(c.id,1);
 signals.update(7);assert.equal(signals.signalState(g),'yellow');assert.equal(signals.allow({junction:c.id},incoming),false);
 signals.update(2);signals.update(30);assert.ok(heads.every(h=>signals.signalState(h)==='red'),'reservation must hold all-red');
 reservations.clear();signals.update(.1);assert.ok(red.some(h=>signals.signalState(h)==='green'));
 assert.equal(signals.allow({junction:c.id},incoming),false);
});
test('moving fleet enters controlled true junction only on matching green, no OBB overlaps',()=>{
 const heads=fixture(['plazaNW','plazaNE']),partial=fixture(['plazaSW']).slice(0,1);
 const sim=createOrganicTraffic(network,{maxVehicles:30,seed:17}),coverage=sim.configureSignals([...heads,...partial]);
 assert.equal(coverage.heads,heads.length);assert.equal(coverage.unpowered,partial.length);
 const colors=new Set();let entered=0;
 for(let i=0;i<4500;i++){const before=new Map(sim.vehicles.filter(v=>v.active).map(v=>[v.id,v.arc]));sim.update({x:0,y:5,z:0},1/30,i/30);const active=sim.vehicles.filter(v=>v.active);
 for(const v of active){const t=network.turnMap.get(v.arc);if(t&&before.get(v.id)!==v.arc){const c=sim.signalSnapshot().find(c=>c.id===t.junction);if(c){entered++;const l=network.laneMap.get(t.fromLane);assert.equal(c.phase,'green');assert.equal(c.approaches[c.index],l.roadId+':'+l.direction);}}}
 for(let a=0;a<active.length;a++)for(let b=a+1;b<active.length;b++)assert.equal(vehicleOverlap(active[a].pose,active[b].pose,vehicleSpec(active[a].type),vehicleSpec(active[b].type)),false);
 for(const p of heads)colors.add(sim.signalState(p));}
 assert.ok(entered>0);assert.deepEqual([...colors].sort(),['green','red','yellow'].sort());assert.ok(partial.every(h=>sim.signalState(h)===null));sim.reset();assert.equal(sim.reservationCount(),0);
});
