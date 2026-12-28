import test from 'node:test';import assert from 'node:assert/strict';
import {ORGANIC_CITY,organicWidthAt} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {buildOrganicLaneNetwork,organicLaneFingerprint,serializeOrganicLaneNetwork,createOrganicTraffic,pathFrom} from '../assets/drone/planning/organic-lane-network.js';
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
const cache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))).toString());
import busData from '../assets/drone/planning/organic-bus-bay-data.json' with {type:'json'};
const terrain=createOrganicTerrainProfile(ORGANIC_CITY),opts={widthAt:organicWidthAt,busBays:busData.busBays,cacheValidation:terrain.cfg,isPaved:p=>{const w=terrain.waterAt(p.x,p.z);return !w||p.y>=w.level+.42}};
test('locked cache equals complete validated build exactly, including paths, cumulative distances, topology, and deterministic fleet',()=>{
 const full=buildOrganicLaneNetwork(ORGANIC_CITY,opts),cached=buildOrganicLaneNetwork(ORGANIC_CITY,{...opts,cache});
 assert.equal(cached.cacheHit,true);assert.equal(full.cacheHit,false);assert.deepEqual(cached.audit,full.audit);
 for(const k of ['nodes','segments','lanes','turns','bays'])assert.deepEqual(cached[k],full[k],k);
 for(const l of cached.lanes)assert.equal(cached.laneMap.get(l.id),l);
 for(const t of cached.turns)assert.equal(cached.turnMap.get(t.id),t);
 const a=createOrganicTraffic(full,{maxVehicles:20,seed:23}),b=createOrganicTraffic(cached,{maxVehicles:20,seed:23});
 for(let i=0;i<400;i++){const p={x:20,y:5,z:-30};a.update(p,.1,i/10);b.update(p,.1,i/10);assert.deepEqual(a.vehicles,b.vehicles)}
});
test('cache invalidates exact graph, bus/terrain config or width/water behavior changes and falls back on damaged payload',()=>{
 const p=(x,z)=>({x,y:0,z}),graph={roads:[{id:'a',path:pathFrom([p(-20,0),p(20,0)]),width:7,kind:'local'}]};
 const config={cacheValidation:{dry:true}},net=buildOrganicLaneNetwork(graph,config),tiny=serializeOrganicLaneNetwork(net,organicLaneFingerprint(graph,config));
 assert.equal(buildOrganicLaneNetwork(graph,{...config,cache:tiny}).cacheHit,true);
 assert.equal(buildOrganicLaneNetwork({...graph,roads:[{...graph.roads[0],width:7.5}]},{...config,cache:tiny}).cacheHit,false);
 assert.equal(buildOrganicLaneNetwork(graph,{...config,cache:tiny,cacheValidation:{dry:false}}).cacheHit,false);
 assert.equal(buildOrganicLaneNetwork(graph,{...config,cache:tiny,widthAt:()=>6}).cacheHit,false);
 assert.equal(buildOrganicLaneNetwork(graph,{...config,cache:tiny,isPaved:()=>true}).cacheHit,false);
 assert.equal(buildOrganicLaneNetwork(graph,{...config,cache:{...tiny,payload:tiny.payload.slice(0,-4)}}).cacheHit,false);
 assert.equal(buildOrganicLaneNetwork(graph,{...config,cache:{...tiny,audit:{...tiny.audit,laneCount:1}}}).cacheHit,false);
});

test('level-aware closest route includes legal turn connectors, not a different road deck',()=>{
 const n=buildOrganicLaneNetwork(ORGANIC_CITY,{...opts,cache});
 const t=n.turns.find(t=>{const p=t.path.points[Math.floor(t.path.points.length/2)];const hit=n.closestLane(p,{levelAware:true,maxDistance:.06,priorY:p.y});return hit?.lane?.kind==='turn';});
 assert.ok(t,'actual junction middle has legal roadway support beyond trimmed lane endpoints');
 const p=t.path.points[Math.floor(t.path.points.length/2)],hit=n.closestLane(p,{levelAware:true,maxDistance:.06,priorY:p.y});
 assert.ok(hit&&Number.isFinite(hit.yaw));assert.ok(Math.abs(hit.y-p.y)<.65);
 assert.equal(n.closestLane(p,{levelAware:true,maxDistance:.06,priorY:p.y+15}),null,'no far-deck teleport');
});
