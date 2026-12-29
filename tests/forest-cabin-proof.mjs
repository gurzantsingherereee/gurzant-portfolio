// Actual Three geometry & real pedestrian collision, local dry site. Full map
// integration is checked separately against surveyed final forest terrain.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createForestCabin,FOREST_CABIN_FOOTPRINT} from '../assets/drone/forest-cabin.js';
import {protectFlightCamera,cameraSegmentHit} from '../assets/drone/camera-safety.js';
import {advanceWalk,pedestrianClear} from '../assets/drone/pedestrian.js';
const scene=new T.Scene(),site={x:-5,y:7.3,z:-416},terrain={heightAt(x,z){return site.y+.007*Math.sin((x-site.x)*.8)*Math.cos((z-site.z)*.9)},waterAt(){return null}};
for(const lite of [true,false]){
 const m=createForestCabin(scene,site,terrain,{lite});assert(m);
 scene.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(m.root);
 for(const [k,v] of [['minX',bounds.min.x-site.x],['maxX',bounds.max.x-site.x],['minZ',bounds.min.z-site.z],['maxZ',bounds.max.z-site.z]])assert(k.startsWith('min')?v>=FOREST_CABIN_FOOTPRINT[k]-.05:v<=FOREST_CABIN_FOOTPRINT[k]+.05,k+':'+v);
 assert(bounds.max.y-site.y>5.8&&bounds.min.y-site.y<.06);
 assert(m.stats.draws<=24&&m.stats.triangles<42000&&m.solids.length<140);
 const ground=(x,z)=>({y:terrain.heightAt(x,z),kind:'ground'});
 const surf=(x,z,opts)=>m.walkSurface(x,z,opts)||ground(x,z);
 for(const b of m.solids){assert([b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ].every(Number.isFinite));assert(b.maxX>b.minX&&b.maxY>b.minY&&b.maxZ>b.minZ);assert(b.minX>=site.x-11&&b.maxX<=site.x+11&&b.minZ>=site.z-12&&b.maxZ<=site.z+12)}
 // Cast downward onto the actual charcoal roof triangles over the porch.
 // Both underside and upper surface share the measured strip bounds.
 const porchRoof=m.solids.filter(b=>b.id.includes('porch-roof-')||b.id.includes('porch-gutter'));
 assert.equal(porchRoof.length,7);
 const contains=(p,b)=>p.x>=b.minX-.002&&p.x<=b.maxX+.002&&p.y>=b.minY-.002&&p.y<=b.maxY+.002&&p.z>=b.minZ-.002&&p.z<=b.maxZ+.002;
 let roofRays=0;
 for(const x of [-4.6,-2,0,2,4.6])for(let z=4.24;z<=6.22;z+=.15){
  const ray=new T.Raycaster(new T.Vector3(site.x+x,site.y+3.7,site.z+z),new T.Vector3(0,-1,0),0,1.25);
  const hit=ray.intersectObject(m.root,true).find(h=>h.point.y>site.y+2.57&&h.point.y<site.y+3.16);
  assert(hit,JSON.stringify({x,z}));
  assert(porchRoof.some(b=>contains(hit.point,b)),'visible roof surface outside colliders '+JSON.stringify(hit.point));
  roofRays++;
 }
 for(const z of [3.2,3.8,4.5,5.2]){
  const state={x:site.x,y:site.y+.325,z:site.z+z,yaw:0};
  const p=protectFlightCamera({state,wanted:[site.x+.1,state.y+2.75,site.z+5.15],target:[site.x,state.y+1.15,site.z+z-1.65],boxes:m.solids,mode:'walk',floorAt:()=>site.y+.30,manualLook:false});
  assert(!porchRoof.some(b=>cameraSegmentHit(p.position,p.position,b,.39)!==null),'camera eye entered roof');
 }
 assert(roofRays===70);
 // Actual surface rays confirm exported floor/porch height matches geometry.
 for(const [x,z] of [[0,0],[.5,2.0],[-.5,4.5],[0,5.8]]){
  const floor=m.walkSurface(site.x+x,site.z+z);assert(floor);const ray=new T.Raycaster(new T.Vector3(site.x+x,floor.y+.06,site.z+z),new T.Vector3(0,-1,0),0,.13);
  const hits=ray.intersectObject(m.root,true);assert(hits.length&&Math.abs(hits[0].point.y-floor.y)<.025,JSON.stringify({x,z,floor,hits:hits.slice(0,2).map(h=>h.point.y)}));
  assert(pedestrianClear({x:site.x+x,z:site.z+z,y:floor.y+.025},m.solids));
 }
 const s={x:site.x,z:site.z+8.5,y:terrain.heightAt(site.x,site.z+8.5)+.025,yaw:0,vx:0,vz:0,walking:true};
 let frames=0;
 for(;frames<150;frames++){advanceWalk(s,{forward:1},.055,m.solids,surf);if(s.z<site.z+.15)break}
 assert(s.z<site.z+.3,'could not enter cabin '+JSON.stringify(s));assert(Math.abs(s.y-site.y-.325)<.05);
 // Solid rear facade prevents walking through logs. Actual open door does
 // not require teleport; turn around and walk out the same passage.
 for(let i=0;i<80;i++)advanceWalk(s,{forward:1},.055,m.solids,surf);
 assert(s.z>site.z-3.35);
 s.yaw=Math.PI;s.vx=s.vz=0;
 for(let i=0;i<170;i++){advanceWalk(s,{forward:1},.055,m.solids,surf);if(s.z>site.z+7.4)break}
 assert(s.z>site.z+7.3,'could not leave cabin '+JSON.stringify(s));
 assert(pedestrianClear({x:m.parking.x,z:m.parking.z,y:m.parking.y+.025},m.solids));
 m.update({x:site.x,z:site.z,y:site.y},0,'night');m.setTier('low');m.update({x:0,z:0,y:30},1,'day');assert(!m.root.visible);
 console.log(JSON.stringify({lite,stats:m.stats,enterFrames:frames,exitZ:s.z-site.z,grounds:[bounds.min.toArray(),bounds.max.toArray()],parking:m.parking,geometry:'actual Three scene; no GPU FPS claim'}));
 m.dispose();assert.equal(scene.children.length,0);
}
