// Geometry, grounding and safe verge-placement proof against real terrain.
// This CPU test is not an FPS or native-browser graphics claim.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createServer} from 'vite';
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCapitalRoadsidePolish} from '../assets/drone/capital-roadside-polish.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
const cache=await fs.mkdtemp(path.join(os.tmpdir(),'capital-roadside-'));
const server=await createServer({root:process.cwd(),configFile:false,cacheDir:cache,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
const scene=new T.Scene(),base=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true});
const highway=createContinentalHighway(scene,{terrain:createContinentalProfile(base,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground});
const expansion=createCapitalNetwork(scene,{highway}),stream=createContinentalTerrain(scene,{profile:expansion.profile,tier:'low'});
let layer=null;
try{
 const {planCapitalArchitecture}=await server.ssrLoadModule('/assets/drone/capital-architecture.js'),arch=planCapitalArchitecture(expansion.plots,expansion.profile);
 layer=createCapitalRoadsidePolish(scene,{expansion,architecture:arch,tier:'low'});assert(layer);
 const {plan,stats}=layer;console.log('PLAN',JSON.stringify(stats));
 assert(stats.ramps>=40,'must connect at least twelve real frontage ramps');assert(stats.lamps>=60);assert(stats.crosswalkBars>=48);assert(stats.grassClumps>=65&&stats.grassClumps<=96);assert(stats.draws<=9&&stats.triangles<=28000);assert(plan.ramps.filter(r=>r.id.startsWith('east-gardens-')).length>=15);
 layer.update({x:0,z:0});assert(!layer.root.visible);layer.prepare({x:78,z:-1214});assert(layer.root.visible);scene.updateMatrixWorld(true);
 const sampler=createRoadSurfaceSampler(scene),ray=new T.Raycaster(),ground=[];
 let checks=0,maxGap=0,maxGrade=0,minClearance=Infinity,lightsChecked=0,maxError=0;
 function streamAt(p){stream.prepare(p);stream.update(p);scene.updateMatrixWorld(true);ground.length=0;stream.root.traverse(o=>{if(o.isMesh&&o.name==='Continental terrain (sampled physical floor)')ground.push(o)});}
 function floor(x,z){ray.set(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));return ray.intersectObjects(ground,false)[0]?.point.y;}
 for(const ramp of plan.ramps){
  const first=ramp.rows[0][2],last=ramp.rows.at(-1)[2];assert.equal(expansion.localSample(first.x,first.z).kind,'sidewalk');assert(Math.abs(expansion.localSample(first.x,first.z).y-first.y)<.002);assert(Math.abs(ramp.end.y-last.y)<.002);
  streamAt(first);for(const [i,row] of ramp.rows.entries())for(const [k,p] of row.entries()){
   assert(!expansion.profile.waterAt(p.x,p.z,.1)&&expansion.localSample(p.x,p.z)?.kind!=='road');
   const expected=layer.sample(p.x,p.z),actual=sampler.sampleLayers(p.x,p.z)[0];assert(expected&&actual);
   assert(actual.kind==='sidewalk');assert(Math.abs(expected.y-actual.y)<.003,'sample/mesh mismatch');
   const h=floor(p.x,p.z);assert(Number.isFinite(h));assert(p.y>=h-.025,'frontage under rendered terrain');
   maxError=Math.max(maxError,Math.abs(expected.y-actual.y));maxGap=Math.max(maxGap,p.y-h);minClearance=Math.min(minClearance,p.y-h);
   if(i){const prev=ramp.rows[i-1][k],grade=Math.abs(p.y-prev.y)/Math.hypot(p.x-prev.x,p.z-prev.z);assert(grade<=.39);maxGrade=Math.max(maxGrade,grade);}
   checks++;
  }
 }
 // Every unpainted lane remains exactly the previous underlying road; all
 // crosswalk paint is physically nonblocking and lies on real asphalt.
 for(const tri of plan.crosswalks)for(const p of tri){const q=expansion.localSample(p.x,p.z);assert(q?.kind==='road');assert(Math.abs(p.y-q.y-.026)<1e-6);assert.equal(layer.sample(p.x,p.z),null);}
 for(const p of plan.lamps){streamAt(p);assert(!expansion.roadNear(p.x,p.z,2.3));assert(!expansion.profile.waterAt(p.x,p.z,.5));assert(Math.abs(p.y-floor(p.x,p.z))<.002,'lamp ground mismatch');const solid=layer.nearObstacles(p.x,p.z,1).find(b=>b.id===p.id);assert(solid);assert(!layer.sample(p.x,p.z));lightsChecked++;}
 for(const p of plan.grass){streamAt(p);assert(layer.grassAllowed(p.x,p.z));assert(Math.abs(p.y-floor(p.x,p.z)-.006)<.002);assert(!layer.sample(p.x,p.z)&&!expansion.localSample(p.x,p.z));}
 for(const route of [[100,-1260,0,-1]])for(let i=0;i<=26;i++){const [x,z,dx,dz]=route;assert(!layer.sample(x+dx*i,z+dz*i));assert.equal(layer.nearObstacles(x+dx*i,z+dz*i,3).length,0);}
 for(const tier of ['low','medium','high']){layer.setTier(tier);assert.equal(layer.stats.draws,stats.draws);}
 layer.dispose();assert(!scene.getObjectByName('Capital connected frontage ramps and landscaped streets'));
 console.log(JSON.stringify({status:'PASS',...stats,checks,lightsChecked,maxGap,maxGrade,minClearance,maxMeshSamplerError:maxError,FPS:'not tested'}));
}finally{layer?.dispose();stream.dispose();expansion.dispose();highway.dispose();original.dispose();await server.close();await fs.rm(cache,{recursive:true,force:true});}
