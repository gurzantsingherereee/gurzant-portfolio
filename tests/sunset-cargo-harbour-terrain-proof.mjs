// Native Three terrain/water geometry ray proof at actual remote port.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {southeastGeographyCandidate} from '../assets/drone/southeast-geography-candidate.js';
import {sunsetPortCoord as c} from '../assets/drone/sunset-port-geography.js';
import {planSunsetCargoHarbour,createSunsetCargoHarbour} from '../assets/drone/sunset-cargo-harbour.js';
const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:t.length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx})};
const base=createOrganicTerrainProfile(ORGANIC_CITY),profile=createContinentalProfile(base,{geography:southeastGeographyCandidate,sunsetPortDetail:true}),old=createContinentalProfile(base,{geography:southeastGeographyCandidate}),scene=new T.Scene(),plan=planSunsetCargoHarbour(profile);
assert(plan);profile.capitalDevelopmentNear=(x,z,r)=>plan.reserve(x,z,r);
const stream=createContinentalTerrain(scene,{profile,tier:'low'}),port=createSunsetCargoHarbour(scene,{profile,plan,physicalTileAt:(x,z)=>stream.physicalTileAt(x,z)});
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
let dry=0,wet=0,minDepth=Infinity,maxFloorError=0,maxWaterError=0,moved=0,originalKindStable=0;
function mountAt(u,v){const p=c(u,v);stream.update({...p,y:Math.max(6,profile.heightAt(p.x,p.z)+5)});for(let i=0;i<70&&stream.stats.pending;i++)stream.update({...p,y:Math.max(6,profile.heightAt(p.x,p.z)+5)});port.update(p,10);scene.updateMatrixWorld(true);}
function check(u,v){
 const p=c(u,v);if(!stream.physicalTileAt(p.x,p.z))return;
 const floors=[],waters=[];stream.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')floors.push(o);if(o.name==='Continental water surface')waters.push(o);});
 const h=profile.heightAt(p.x,p.z),w=profile.waterAt(p.x,p.z),oldH=old.heightAt(p.x,p.z),oldW=old.waterAt(p.x,p.z);
 assert.equal(!!w,!!oldW,'bounded port sculpt never changes original wet/dry kind');
 originalKindStable++;if(Math.abs(h-oldH)>.01)moved++;
 ray.set(new T.Vector3(p.x,Math.max(70,h+50),p.z),down);const hit=ray.intersectObjects(floors,false)[0];assert(hit);
 maxFloorError=Math.max(maxFloorError,Math.abs(hit.point.y-h));if(w){const water=ray.intersectObjects(waters,false)[0];assert(water);maxWaterError=Math.max(maxWaterError,Math.abs(water.point.y-w.level));wet++;if(Math.abs(u)<100&&v<-120&&v>-4400)minDepth=Math.min(minDepth,w.level-h);}else dry++;
}
mountAt(0,110);for(let u=-420;u<=420;u+=42)for(let v=-350;v<=570;v+=42)check(u,v);
for(const offset of [-1400,-3000,-4000]){mountAt(0,offset);for(let u=-100;u<=100;u+=20)for(let v=offset-180;v<=offset+180;v+=40)check(u,v);}
assert(dry>60&&wet>100&&moved>100);assert(maxFloorError<.005);assert(maxWaterError<.005);assert(minDepth>11.98);
mountAt(-210,100);const concrete=scene.getObjectByName('Sunset concrete');assert(concrete);
for(let v=150;v>=-100;v-=10){const p=c(-210,v),floor=plan.floorAt(p.x,p.z);assert(floor);ray.set(new T.Vector3(p.x,floor.y+4,p.z),down);const hit=ray.intersectObject(concrete)[0];assert(hit);assert.ok(Math.abs(hit.point.y-floor.y)<.005);}
console.log(JSON.stringify({dry,wet,moved,originalKindStable,maxFloorError,maxWaterError,minDepth,port:port.stats,terrain:stream.stats}));port.dispose();stream.dispose();
