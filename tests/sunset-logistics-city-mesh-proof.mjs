// Bounded local Three.js CPU proof only, not public startup/native GPU FPS.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate} from '../assets/drone/southeast-geography-candidate.js';
import {sunsetPortCoord as c,sunsetPortLocal as local} from '../assets/drone/sunset-port-geography.js';
import {planSunsetCargoHarbour} from '../assets/drone/sunset-cargo-harbour.js';
import {planSunsetLogisticsCity} from '../assets/drone/sunset-logistics-city-layout.js';
installGLTFTestTransport();
const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY),{geography:southeastGeographyCandidate,sunsetPortDetail:true}),port=planSunsetCargoHarbour(profile),debug=[],plan=planSunsetLogisticsCity(profile,port,{debug});assert(plan,JSON.stringify(debug));
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
let city;
try{
 const {createSunsetLogisticsCity}=await server.ssrLoadModule('/assets/drone/sunset-logistics-city.js'),{createCityInfill,originalInfillPoolStats}=await server.ssrLoadModule('/assets/drone/city-infill.js');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.1,1200),p={...c(-270,575),y:16.8,walking:true};let kit=null;
 const before=originalInfillPoolStats();city=createSunsetLogisticsCity(scene,{profile,port,plan,physicalTileAt:()=>true,architectureFactory(...args){kit=createCityInfill(...args);return kit;}});
 assert(city);city.update({x:0,z:0,y:4});assert(!city.stats.loaded);
 function pose(u,v,tier){const p={...c(u,v),y:profile.heightAt(...Object.values(c(u,v)))+1.7,walking:true},a=c(u-12,v+8),b=c(u,v-40);camera.position.set(a.x,p.y+5,a.z);camera.lookAt(b.x,p.y+2,b.z);camera.updateMatrixWorld(true);city.update(p,camera,{quality:tier});scene.updateMatrixWorld(true);return city.stats;}
 pose(-270,575,'low');assert(city.stats.loaded);assert(await city.ready,'actual original shared GLB kit decoded');const low=pose(-270,575,'low');assert(low.architecture.fullDetailBuildings>0&&low.architecture.fullDetailBuildings<=8&&low.architecture.activeDetailedTriangles<=60000);assert.equal(originalInfillPoolStats().refs,before.refs+1);
 const bounds=Array.from({length:plan.placements.length},()=>new T.Box3()),parts=Array(bounds.length).fill(0);
 kit.forEachPlacementMesh((m,ids,matrices)=>{m.geometry.computeBoundingBox();for(const [k,i] of ids.entries()){bounds[i].union(m.geometry.boundingBox.clone().applyMatrix4(matrices[k]));parts[i]++;}});
 let footprints=0,worst=0;for(const [i,p]of plan.placements.entries()){
  const b=bounds[i],r=p.bounds;assert(parts[i]>=2&&!b.isEmpty());const e=Math.max(r.a-b.min.x,b.max.x-r.b,r.c-b.min.z,b.max.z-r.d,p.y-b.min.y);worst=Math.max(worst,e);assert(e<.035,JSON.stringify({id:p.id,e,b,r}));footprints++;
 }
 const high=pose(210,610,'high');assert(high.architecture.fullDetailBuildings>0&&high.architecture.fullDetailBuildings<=24&&high.architecture.activeDetailedTriangles<=180000);
 const meshNames=['Sunset Town physical road','Sunset Town physical sidewalk','Sunset Town physical frontage'],meshes=meshNames.map(n=>scene.getObjectByName(n));assert(meshes.every(Boolean));
 let meshRays=0,maxError=0,clearTrees=0,routeClear=0;
 // Actual source mesh vertical ray on representative physical route samples,
 // including old-port/new-town join and public frontage paths.
 for(const paths of[plan.mapPaths,plan.mapWalks])for(const line of paths)for(let i=1;i<line.length;i+=Math.max(1,Math.floor(line.length/8))){const a=line[i-1],b=line[i],x=(a.x+b.x)/2,z=(a.z+b.z)/2,s=city.sample(x,z);if(!s)continue;const ray=new T.Raycaster(new T.Vector3(x,s.y+30,z),new T.Vector3(0,-1,0)),hit=ray.intersectObjects(meshes,false)[0];assert(hit,JSON.stringify({x,z,s}));maxError=Math.max(maxError,Math.abs(hit.point.y-s.y));assert(Math.abs(hit.point.y-s.y)<.004);meshRays++;}
 for(const tree of plan.trees){const p=c(tree.x,tree.z);assert.equal(plan.sample(p.x,p.z),null);for(const r of plan.roadRects)assert(!(tree.x>=r.a-4.1*tree.scale[0]&&tree.x<=r.b+4.1*tree.scale[0]&&tree.z>=r.c-4.1*tree.scale[0]&&tree.z<=r.d+4.1*tree.scale[0]));clearTrees++;}
 for(const line of plan.mapPaths)for(const p of line){const s=plan.sample(p.x,p.z)||port.roadAt(p.x,p.z);assert(s?.kind==='road');const near=plan.nearObstacles(p.x,p.z,1.25).filter(b=>b.minY<s.y+2.45&&b.maxY>s.y+.1);assert(!near.length,JSON.stringify({p,near}));routeClear++;}
 const canteen=c(plan.canteen.u,plan.canteen.v);assert(city.interactionAt(canteen)?.id===plan.canteen.id);
 const distant={x:0,z:0,y:4};city.update(distant,camera);assert(!city.stats.loaded);assert.equal(city.sample(canteen.x,canteen.z),null);assert.equal(city.nearObstacles(canteen.x,canteen.z).length,0);assert.equal(originalInfillPoolStats().refs,before.refs);assert(!scene.getObjectByName('Sunset Town physical road'));
 city.dispose();assert.equal(scene.children.length,0);
 console.log(JSON.stringify({status:'PASS',footprints,modelFamilies:plan.stats.modelFamilies,actualModelParts:parts.reduce((a,b)=>a+b,0),worstFootprintOverhang:worst,meshRays,maxError,clearTrees,routeClear,low:{draws:low.draws,triangles:low.triangles,architecture:low.architecture},high:{draws:high.draws,triangles:high.triangles,architecture:high.architecture},unloaded:true,poolBefore:before,poolAfter:originalInfillPoolStats()}));
}finally{city?.dispose();await server.close();}
