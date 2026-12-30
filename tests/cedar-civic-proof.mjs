// Actual Cedar road+clinic geometry, walking controller and bounded teardown.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {createCedarCivic} from '../assets/drone/cedar-civic.js';
import {advanceWalk,pedestrianClear} from '../assets/drone/pedestrian.js';
const scene=new T.Scene(),base=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),highway=createContinentalHighway(scene,{terrain:base}),capital=createCapitalNetwork(scene,{highway}),town=createCedarJunction(scene,{base:capital});
assert(town?.profile);
const q=createCedarCivic(scene,{profile:town.profile,tier:'low'}),p={x:780,z:-1234.6,y:town.localSample(780,-1234.6).y+.025,yaw:Math.PI,vx:0,vz:0};
assert(q.update(p));assert(q.stats.solids>70&&q.stats.signs===10&&q.stats.parkTrees===8&&q.stats.marketStalls===4);
const floor=(x,z,opts)=>q.floorAt(x,z,opts)??town.profile.surfaceAt(x,z,opts);
assert(Math.abs(q.floorAt(p.x,p.z).y-town.localSample(p.x,p.z).y)<1e-5);
const all=q.nearObstacles(780,-1170,300),overlap=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ;let grounded=0,roadChecks=0;
for(const b of all){assert(all.every(a=>Number.isFinite(a.minY)&&Number.isFinite(a.maxY)));const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;assert(!town.profile.waterAt(x,z,.1));for(const a of town.plots)assert(!overlap(a.bounds,b),'civic solid enters architecture plot '+a.id+' '+b.id);
 for(const X of [b.minX,x,b.maxX])for(const Z of [b.minZ,z,b.maxZ]){assert(town.localSample(X,Z,false)===null,b.id+' enters paved carriageway');roadChecks++;}}
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);q.root.updateMatrixWorld(true);
for(const [x,z0,z1] of [[780,-1234.6,-1193],[680,-1234.6,-1165.4],[870,-1154.6,-1105],[877,-1154.6,-1152.4]])for(let z=z0+.021;z<=z1-.021;z+=.5){
 const s=q.floorAt(x,z);if(!s)continue;assert(s.y>=town.profile.heightAt(x,z)-.025,'visible walkway buried below land');ray.set(new T.Vector3(x,s.y+.19,z),down);const hit=ray.intersectObject(q.root,true).find(h=>Math.abs(h.point.y-s.y)<.025);
 assert(hit,'physical floor has no matching geometry: '+x+' '+z+' '+s.y);grounded++;
}
let n=0;for(;n<220;n++){advanceWalk(p,{forward:1},.1,all,floor);if(p.z>-1199)break;}
assert(p.z>-1199,'clinic door blocked: '+JSON.stringify(p));assert(pedestrianClear(p,all));assert.equal(q.interactionAt(p)?.id,'cedar-clinic-help');const arrived={...p};
for(let i=0;i<150;i++)advanceWalk(p,{forward:-1},.1,all,floor);assert(p.z<-1230,'clinic exit blocked');
q.setTier('high');q.update(p);const high={...q.stats};assert(high.draws<30&&high.triangles<80000);
q.update({x:1200,z:-1200,y:50});assert(!q.stats.loaded&&q.nearObstacles(780,-1200,300).length===0,'far civic colliders survived unload');
q.update({x:780,z:-1200,y:18});assert(q.stats.loaded);q.dispose();assert(!scene.getObjectByName('Cedar Junction original civic spaces'));
console.log(JSON.stringify({walkSteps:n,clinicArrived:arrived,clinicExit:p,physicalFloors:grounded,roadProbes:roadChecks,zeroRoadOverlap:true,high}));
