// CPU proof over the actual generated road top triangles and actual streamed
// Old Bazaar/Downtown authored asphalt. No browser/GPU performance claims.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {ORGANIC_CITY,organicWidthAt} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {createOrganicRoads} from '../assets/drone/planning/organic-roads.js';
import {createOrganicBusBays} from '../assets/drone/organic-bus-bays.js';
import {buildOrganicLaneNetwork,createOrganicTraffic,sampleLane,vehicleOverlap,vehicleSpec} from '../assets/drone/planning/organic-lane-network.js';
import {createRoadSurfaceSampler,fitVehicleGrounding,wheelContactGeometry} from '../assets/drone/vehicle-grounding.js';
import busData from '../assets/drone/planning/organic-bus-bay-data.json' with {type:'json'};
import {DISTRICTS} from '../assets/drone/flight.js';
installGLTFTestTransport();
const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(t){return{width:String(t).length*12}}};
globalThis.document={createElement(){return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const graphArg=process.argv.find(a=>a.startsWith('--graph='))?.slice(8),graph=graphArg?JSON.parse(fs.readFileSync(graphArg)):ORGANIC_CITY;
const terrain=createOrganicTerrainProfile(graph),safe=p=>{const w=terrain.waterAt(p.x,p.z);return!w||p.y>=w.level+.42},opts={widthAt:organicWidthAt,busBays:busData.busBays,isPaved:safe,cacheValidation:terrain.cfg};
const cache=graphArg?null:JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const net=buildOrganicLaneNetwork(graph,{...opts,cache});if(!graphArg)assert.equal(net.cacheHit,true);
assert.equal(net.bays.length,3);assert.equal(net.audit.spawnable,800);assert.equal(net.audit.gradeSeparated,6);
const M=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow'].map(k=>[k,new T.MeshStandardMaterial()])),scene=new T.Scene();
const roads=createOrganicRoads(scene,graph,M,[],{lite:true,busBays:busData.busBays,terrain});
const bays=createOrganicBusBays(scene,busData.busBays,{asphalt:M.asphalt,paving:M.concrete});
const surface=createRoadSurfaceSampler(scene),beforeCount=surface.count;
const server=await createServer({root:process.cwd(),configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
let bazaar,downtown;
try{
 const {createOldBazaar}=await server.ssrLoadModule('/assets/drone/old-bazaar.js');
 const {createDowntown}=await server.ssrLoadModule('/assets/drone/downtown.js');
 bazaar=createOldBazaar(scene,new Map(),true,DISTRICTS.find(d=>d.id==='food'));
 downtown=createDowntown(scene,new Map(),true,DISTRICTS.find(d=>d.id==='tech'),new T.MeshBasicMaterial());
 await Promise.all([bazaar.ready,downtown.ready]);
 // Only actual exact authored asphalt node; test does not accept graph-only fallback.
 let downtownTagged=0;downtown.root.traverse(o=>{if(o.isMesh&&o.material.name==='weathered asphalt'){downtownTagged++;assert.equal(o.userData.trafficRoadSurface,true,'Downtown road mesh must be tagged for runtime grounding')}});
 assert.ok(downtownTagged>0);surface.addRoot(bazaar.root);surface.addRoot(downtown.root);
 assert.ok(surface.count>beforeCount);const indexedCount=surface.count;surface.addRoot(bazaar.root);surface.addRoot(downtown.root);assert.equal(surface.count,indexedCount,'idempotent streamed road index');
 // Prove the previous 24 missing bus wheel positions are physically supported by
 // the actual 117m Old Bazaar plane, not a synthetic terrain/road profile.
 for(const z of [-95.23,-94.48,-93.73,-92.98,-91.48,-90.41,-89.38,-88.75])for(const x of [-2.42,-.73,.73,2.42])assert.ok(Math.abs(surface.sample(x,z,.058)-.004)<.001,'actual Bazaar tie missing');
 const stats={},failures=[];
 for(const arc of [...net.lanes,...net.turns,...net.bays.map(b=>({...b,kind:'bay',types:['bus']}))]){
  const authored=arc.road?.authored||arc.fromLane&&net.laneMap.get(arc.fromLane)?.road?.authored||arc.toLane&&net.laneMap.get(arc.toLane)?.road?.authored;
  for(const [type,variant] of [['compact',null],['sedan',null],['suv',null],['bus',null],['sedan','SportCoupe'],['bus','Tempo']]){if(!arc.types.includes(type))continue;
   for(const loaded of variant?[true]:[true,false]){const id=(variant||type)+(loaded?'-GLB':'-fallback'),s=stats[id]??={poses:0,contact:0,unsupported:0,bad:0,maxError:0},w=wheelContactGeometry(type,loaded,variant);
    for(let d=0;d<=arc.path.length;d+=.75){const p=sampleLane(arc.path,d),fit=fitVehicleGrounding(p,type,loaded,surface,arc.path,d,null,variant);let max=0,miss=false;
     for(const x of [-w.x,w.x])for(const z of [-w.front,w.rear]){const euler=new T.Euler(fit.pitch,p.yaw,fit.roll,'YXZ'),q=new T.Quaternion().setFromEuler(euler),axle=new T.Vector3(1,0,0).applyQuaternion(q),center=new T.Vector3(x,w.bottom+w.radius,z).applyQuaternion(q).add(new T.Vector3(p.x,fit.y,p.z)),up=new T.Vector3(0,1,0).addScaledVector(axle,-axle.y).normalize(),contact=center.addScaledVector(up,-w.radius),y=surface.sample(contact.x,contact.z,contact.y);if(y===null){miss=true;continue;}max=Math.max(max,Math.abs(contact.y-y));}
     s.poses++;if(fit.contact)s.contact++;if(miss)s.unsupported++;if(max>.10)s.bad++;s.maxError=Math.max(s.maxError,max);
     if((miss||max>.10)&&failures.length<30)failures.push({arc:arc.id,d:+d.toFixed(2),type:id,authored:!!authored,miss,error:+max.toFixed(3),x:p.x,z:p.z});
    }
   }
  }
 }
 console.log(JSON.stringify({triangles:surface.count,network:net.audit,stats,failures},null,2));
 // Explicit safety proof: no cross-grade snap, three actual bay dwell and re-entry tests,
 // bounded moving fleet zero OBB overlap & wet/off-path poses.
 const sim=createOrganicTraffic(net,{maxVehicles:36,types:['bus','sedan','compact','suv','sedan','compact'],seed:56});let overlap=0,wet=0,visited=new Set(),dwell=0;
 for(let i=0;i<7000;i++){const center=busData.busBays[Math.floor(i/(7000/3))%3].stop;sim.update(center,.1,i/10);const active=sim.vehicles.filter(v=>v.active);
  for(const v of active){if(!safe(v.pose)||v.bay?.phase!=='inside'&&!net.paved(v.pose,0))wet++;if(v.bay?.phase==='inside'){visited.add(v.bay.bay.id);if(v.wait>0)dwell++;}}
  for(let j=0;j<active.length;j++)for(let k=j+1;k<active.length;k++)if(vehicleOverlap(active[j].pose,active[k].pose,vehicleSpec(active[j].type),vehicleSpec(active[k].type)))overlap++;
 }
 assert.equal(overlap,0);assert.equal(wet,0);
 for(const b of net.bays){const one=createOrganicTraffic(net,{maxVehicles:1,types:['bus']}),v=one.vehicles[0],lane=net.laneMap.get(b.lane),d=Math.max(0,b.start-3);Object.assign(v,{active:true,arc:lane.id,dist:d,speed:0,pose:{...sampleLane(lane.path,d),visible:true}});let entered=false,wait=false,exit=false;for(let i=0;i<800;i++){one.update(busData.busBays.find(a=>a.id===b.id).stop,.1,i/10);if(v.bay?.phase==='inside')entered=true;if(v.wait>0)wait=true;if(entered&&wait&&!v.bay&&v.lastBayLane===b.lane){exit=true;break}}assert(entered&&wait&&exit,b.id+' service');}
 console.log({simulation:{steps:7000,overlap,wet,dwell,bayVisited:[...visited]},allThreeDirectBays:true});
 // Fail if a previously unaccounted generated route is unsupported; authored
 // exceptions are reported separately and must be physically audited.
 for(const [type,s] of Object.entries(stats))assert.equal(s.bad,0,type+' wheel error > 10cm');
 assert.equal(failures.filter(f=>!f.authored).length,0,'generated route wheel support missing');
}finally{bazaar?.dispose();downtown?.dispose();roads.dispose();bays.dispose();await server.close();}
