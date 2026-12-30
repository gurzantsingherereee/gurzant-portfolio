import assert from 'node:assert/strict';import * as T from 'three';
import {execFileSync} from 'node:child_process';import {writeFileSync,unlinkSync,existsSync} from 'node:fs';
import {createServer} from 'vite';
import {setupWestRail} from './west-foothill-rail-fixture.js';
import {createSylvanWestbankRoad} from '../assets/drone/sylvan-westbank-road.js';
import {createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {sylvanGroveWeight} from '../assets/drone/sylvan-wooded-verges.js';
const file=new URL('../assets/drone/planning/continental-terrain-grove-test-baseline.js',import.meta.url);
if(existsSync(file))throw Error('Remove temp test baseline');
writeFileSync(file,execFileSync('git',['show','e2f3bbe7b6295dc842b687b962e342317ca078b5:assets/drone/planning/continental-terrain.js']));
process.on('exit',()=>unlinkSync(file));const {createContinentalTerrain:baseline}=await import(file.href);
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
try{
 const {planWestRidgeMarket}=await server.ssrLoadModule('/assets/drone/west-ridge-market.js'),f=setupWestRail(),market=planWestRidgeMarket(f.west),road=createSylvanWestbankRoad(f.scene,{base:market.profile,market,existingWest:f.west,oldSolids:market.solids});
 assert(road);let oldCount=0,addedCount=0,meshRays=0,roadChecks=0,highCount=0;
 const a=new T.Scene(),b=new T.Scene(),old=baseline(a,{profile:road.profile,tier:'medium'}),next=createContinentalTerrain(b,{profile:road.profile,tier:'medium'}),ray=new T.Raycaster(),seen=new Map();
 const settle=(layer,p)=>{for(let i=0;i<150;i++){layer.update(p);if(!layer.stats.pending)break;}assert(!layer.stats.pending);};
 const geom=layer=>{const m=new Map();layer.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)'||o.name==='Continental water surface')m.set(o.parent.name+o.name,o.geometry)});return m;};
 for(const frac of [.67,.70,.72,.75]){
  const q=road.sections[Math.floor(road.sections.length*frac)],p={x:q.x,z:q.z,y:road.profile.heightAt(q.x,q.z)+2};settle(old,p);settle(next,p);const g=geom(old),h=geom(next);
  assert.equal(g.size,h.size);for(const [key,v] of g){const w=h.get(key);assert(w);for(const n of ['position','normal','uv'])if(v.attributes[n])assert.deepEqual(v.attributes[n].array,w.attributes[n].array);assert.deepEqual(v.index?.array,w.index?.array);}
  const original=old.nearPlannedObstacles(p.x,p.z,500),current=next.nearPlannedObstacles(p.x,p.z,500),m=new Map(current.map(x=>[x.id,x]));for(const v of original)assert.deepEqual(m.get(v.id),v);oldCount+=original.length;
  const baseIds=new Set(original.map(x=>x.id)),added=current.filter(v=>!baseIds.has(v.id));addedCount+=added.length;assert(added.length>100);
  const terrain=[];next.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)'&&o.parent.name.endsWith('L1'))terrain.push(o)});b.updateMatrixWorld(true);
  for(const box of added){const x=(box.minX+box.maxX)/2,z=(box.minZ+box.maxZ)/2;assert(sylvanGroveWeight(x,z)>.1);assert(!road.profile.continentalRoadNear(x,z,52));assert(!road.profile.capitalDevelopmentNear(x,z,9));assert(!road.profile.waterAt(x,z,9));assert.equal(box.minY,road.profile.heightAt(x,z));
   if(seen.has(box.id))assert.deepEqual(seen.get(box.id),box);else seen.set(box.id,box);
   if(Math.hypot(x-p.x,z-p.z)<110){ray.set(new T.Vector3(x,box.minY+150,z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(terrain,false)[0];assert(hit&&Math.abs(hit.point.y-box.minY)<.002,`tree floor ${x},${z}: ${hit?.point.y} vs ${box.minY}`);meshRays++;}
  }
  const i0=Math.floor(road.sections.length*frac);for(let i=i0-20;i<=i0+20;i++){const s=road.sections[i],boxes=next.nearPlannedObstacles(s.x,s.z,8);assert(!boxes.some(box=>!baseIds.has(box.id)));roadChecks++;}
  const v=next.stats.visibleForest,o=old.stats.visibleForest;assert(v.sylvanGroveVisible>150&&v.far<=1250&&v.near<=12&&v.mid<=38&&v.triangles<60000&&v.draws<=20);console.log({frac,original:original.length,added:added.length,visibleBefore:o.active,visibleAfter:v.active,grove:v.sylvanGroveVisible,draws:v.draws,triangles:v.triangles,meshRays,roadChecks});
 }
 const q=road.sections[Math.floor(road.sections.length*.74)],p={x:q.x,z:q.z,y:road.profile.heightAt(q.x,q.z)+120};settle(next,p);for(const tier of ['low','high']){next.setTier(tier);settle(next,p);const s=next.stats.visibleForest;assert(s.near===0&&s.mid===0&&s.under===0&&s.far<=(tier==='low'?850:1750)&&s.triangles<30000);console.log(tier,s);highCount+=s.sylvanGroveVisible;}
 next.setOrigin(40000,-10000);next.update(p);const beforeRebase=next.nearPlannedObstacles(p.x,p.z,200);next.setOrigin(-40000,10000);next.update(p);assert.deepEqual(next.nearPlannedObstacles(p.x,p.z,200),beforeRebase);
 next.dispose();old.dispose();assert.equal(a.children.length,0);assert.equal(b.children.length,0);assert(addedCount>400&&meshRays>100&&highCount>300);console.log({oldCount,addedCount,uniqueAdded:seen.size,meshRays,roadChecks,highCount});
}finally{await server.close();}
