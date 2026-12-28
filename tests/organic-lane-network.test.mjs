import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildOrganicLaneNetwork,createOrganicTraffic,pathFrom,sampleLane,vehicleOverlap,vehicleSpec,LANE_WIDTH} from '../assets/drone/planning/organic-lane-network.js';
const pt=(x,z,y=0)=>({x,y,z});
const road=(id,points,width=7,kind='local')=>({id,path:pathFrom(points),width,kind});
test('left-hand lanes face opposite directions with 3.15m center separation',()=>{
  const n=buildOrganicLaneNetwork({roads:[road('north',[pt(0,40),pt(0,-40)])]});
  const f=n.lanes.find(l=>l.direction===1),r=n.lanes.find(l=>l.direction===-1),a=sampleLane(f.path,f.path.length/2),b=sampleLane(r.path,r.path.length/2);
  assert.ok(a.x<0&&b.x>0);
  assert.equal(f.width,LANE_WIDTH);
  assert.ok(Math.abs(b.x-a.x-3.15)<.001);
  assert.ok(a.dz<-.99&&b.dz>.99);
  assert.equal(vehicleOverlap({...a,visible:true},{...b,visible:true},vehicleSpec('bus'),vehicleSpec('bus')),false);
});
test('true same-grade crossing connects, elevated crossing cannot turn',()=>{
 const ground=road('ground',[pt(0,-40),pt(0,40)]),cross=road('cross',[pt(-40,0),pt(40,0)]),over=road('over',[pt(-40,0,7),pt(40,0,7)],14.2,'expressway');
 const n=buildOrganicLaneNetwork({roads:[ground,cross,over]});
 assert.ok(n.nodes.some(x=>Math.abs(x.x)<.01&&Math.abs(x.z)<.01&&x.y===0));
 assert.ok(n.turns.some(t=>n.laneMap.get(t.fromLane).roadId!==n.laneMap.get(t.toLane).roadId));
 assert.ok(n.turns.every(t=>n.laneMap.get(t.fromLane).roadId!=='over'&&n.laneMap.get(t.toLane).roadId!=='over'));
 assert.equal(n.lanes.filter(l=>l.roadId==='over').length,4);
 const high=n.lanes.filter(l=>l.roadId==='over'&&l.direction===1).map(l=>l.meta[0].offset).sort((a,b)=>a-b);
 assert.deepEqual(high.map(x=>Math.round(x*1000)),[1925,5075]);
});
test('actual approved prototype: connectivity, paved turns, no overlap and bounded bubble',()=>{
 let file=process.env.AIR_PLAN||new URL('../assets/drone/planning/organic-city-graph.json',import.meta.url);
 assert.ok(fs.existsSync(file),'Set AIR_PLAN to actual citywide JSON');
 const plan=JSON.parse(fs.readFileSync(file)),n=buildOrganicLaneNetwork(plan);
 assert.equal(n.audit.gradeSeparated,6);assert.equal(n.audit.rejected.length,0);assert.ok(n.audit.spawnable/n.audit.laneCount>.98);
 for(const t of n.turns){const a=n.laneMap.get(t.fromLane),b=n.laneMap.get(t.toLane);assert.equal(a.to,b.from);for(let i=0;i<=10;i++)assert.ok(n.paved(sampleLane(t.path,t.path.length*i/10),0),'turn leaves road '+t.id);}
 const sim=createOrganicTraffic(n,{maxVehicles:30,seed:531}),seen=new Set();
 for(let i=0;i<2400;i++){
  const center=i<1200?pt(0,0,7):pt(90,100,7);const slots=sim.update(center,1/15,i/15),active=slots.filter(v=>v.active);
  assert.ok(active.length<=30);
  for(const v of active){assert.ok(Math.hypot(center.x-v.pose.x,center.z-v.pose.z)<=206);seen.add(v.arc);assert.ok(n.paved(v.pose,0),'off-road pose '+v.arc);if(v.pose.velocity>0){const arc=n.allArcs.get(v.arc);const p=sampleLane(arc.path,v.dist);assert.ok(Math.cos(v.pose.yaw-p.yaw)>.99);}}
  for(let a=0;a<active.length;a++)for(let b=a+1;b<active.length;b++)assert.equal(vehicleOverlap(active[a].pose,active[b].pose,vehicleSpec(active[a].type),vehicleSpec(active[b].type)),false);
 }
 assert.ok(seen.size>100);assert.ok(sim.vehicles.every(v=>v.odometer>2));sim.reset();assert.equal(sim.reservationCount(),0);assert.ok(sim.vehicles.every(v=>!v.active&&!v.pose.visible));
});
test('three actual paved bus laybys: full body validation, arrival/dwell and collision-free re-entry',()=>{
 const file=process.env.AIR_PLAN||new URL('../assets/drone/planning/organic-city-graph.json',import.meta.url),bayFile=process.env.AIR_BAYS||new URL('../assets/drone/planning/organic-bus-bay-data.json',import.meta.url);
 const raw=JSON.parse(fs.readFileSync(bayFile)).busBays,plan=JSON.parse(fs.readFileSync(file)),n=buildOrganicLaneNetwork(plan,{busBays:raw});
 assert.equal(n.bays.length,raw.length);assert.ok(n.bays.length>=3);
 const sim=createOrganicTraffic(n,{maxVehicles:18,types:['bus','sedan','compact'],seed:56}),visits=new Set();let dwell=0;
 for(let i=0;i<5000;i++){const center=raw[Math.floor(i/1700)%raw.length].stop;sim.update(center,.1,i/10);const active=sim.vehicles.filter(v=>v.active);for(const v of active)if(v.bay?.phase==='inside'){visits.add(v.bay.bay.id);if(v.wait>0)dwell++;}for(let j=0;j<active.length;j++)for(let k=j+1;k<active.length;k++)assert.equal(vehicleOverlap(active[j].pose,active[k].pose,vehicleSpec(active[j].type),vehicleSpec(active[k].type)),false);}
 assert.ok(visits.size>=1);assert.ok(dwell>=100);
 // Dense V3 may naturally serve only a subset during one seeded bubble run.
 // Exercise every validated physical bay independently from its actual approach.
 for(const bay of n.bays){const one=createOrganicTraffic(n,{maxVehicles:1,types:['bus']}),v=one.vehicles[0],lane=n.laneMap.get(bay.lane),d=Math.max(0,bay.start-3);
 Object.assign(v,{active:true,arc:lane.id,dist:d,speed:0,pose:{...sampleLane(lane.path,d),visible:true}});let entered=false,wait=false,exited=false;
 for(let i=0;i<800;i++){one.update(raw.find(b=>b.id===bay.id).stop,.1,i/10);if(v.bay?.phase==='inside')entered=true;if(v.wait>0)wait=true;if(entered&&wait&&!v.bay&&v.lastBayLane===bay.lane){exited=true;break}}
 assert.ok(entered&&wait&&exited,bay.id+' did not arrive, dwell, and depart');
 }
 assert.equal(buildOrganicLaneNetwork(plan,{busBays:raw.map(x=>({...x,paved:false}))}).bays.length,0);
});
