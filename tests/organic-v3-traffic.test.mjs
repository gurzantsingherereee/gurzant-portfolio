import fs from 'node:fs';import test from 'node:test';import assert from 'node:assert/strict';
import {buildOrganicLaneNetwork,createOrganicTraffic,vehicleOverlap,vehicleSpec,sampleLane} from '../assets/drone/planning/organic-lane-network.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
const load=n=>JSON.parse(fs.readFileSync(new URL('../assets/drone/planning/'+n+'.json',import.meta.url)));
const graph=load('organic-city-graph'),busData=load('organic-bus-bay-data'),lots=load('organic-architecture-data').lots;
const terrain=createOrganicTerrainProfile(graph),isPaved=p=>{const w=terrain.waterAt(p.x,p.z);return!w||p.y>=w.level+.42};
const net=buildOrganicLaneNetwork(graph,{isPaved,busBays:busData.busBays});
test('V3 exact directed graph and real wet-edge exclusion',()=>{
 assert.equal(net.audit.sourceRoads,292);assert.equal(net.audit.gradeSeparated,6);assert.equal(net.audit.laneCount,802);assert.equal(net.audit.spawnable,800);assert.equal(net.audit.rejected.length,0);
 for(const a of [...net.lanes,...net.turns])for(let d=0;d<=a.path.length;d+=.6)assert.ok(net.paved(sampleLane(a.path,d),0),a.id+' not dry/bridge');
 for(const t of net.turns)assert.equal(net.laneMap.get(t.fromLane).to,net.laneMap.get(t.toLane).from);
});
test('actual mounted bay envelopes clear parcels, full swept validation, each direct service',()=>{
 assert.equal(net.bays.length,3);
 for(const b of busData.busBays){assert.ok(lots.every(l=>!(l.bounds.minX<b.bounds.maxX&&l.bounds.maxX>b.bounds.minX&&l.bounds.minZ<b.bounds.maxZ&&l.bounds.maxZ>b.bounds.minZ)),b.id+' intersects plot');
 const bay=net.bays.find(x=>x.id===b.id),sim=createOrganicTraffic(net,{maxVehicles:1,types:['bus']}),v=sim.vehicles[0],lane=net.laneMap.get(bay.lane),d=Math.max(0,bay.start-3);
 Object.assign(v,{active:true,arc:lane.id,dist:d,speed:0,pose:{...sampleLane(lane.path,d),visible:true}});let entered=false,dwell=false,exit=false;
 for(let i=0;i<800;i++){sim.update(b.stop,.1,i/10);assert.ok(isPaved(v.pose));if(v.bay?.phase==='inside')entered=true;if(v.wait>0)dwell=true;if(entered&&dwell&&!v.bay&&v.lastBayLane===bay.lane){exit=true;break}}
 assert.ok(entered&&dwell&&exit,b.id+' failed service');}
});
test('36-slot fleet bubble drives dry geometry without overlap; Reset releases all',()=>{
 const sim=createOrganicTraffic(net,{maxVehicles:36,seed:56}),seen=new Set();
 for(let i=0;i<2400;i++){const center=busData.busBays[Math.floor(i/800)].stop;sim.update(center,.1,i/10);const active=sim.vehicles.filter(v=>v.active);assert.ok(active.length<=36);
 for(const v of active){seen.add(v.arc);assert.ok(isPaved(v.pose));if(v.bay?.phase!=='inside')assert.ok(net.paved(v.pose,0));}
 for(let j=0;j<active.length;j++)for(let k=j+1;k<active.length;k++)assert.equal(vehicleOverlap(active[j].pose,active[k].pose,vehicleSpec(active[j].type),vehicleSpec(active[k].type)),false);}
 assert.ok(seen.size>100);sim.reset();assert.equal(sim.reservationCount(),0);assert.ok(sim.vehicles.every(v=>!v.active&&!v.pose.visible));
});
