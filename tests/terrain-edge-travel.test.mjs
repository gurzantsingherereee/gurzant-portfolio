import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {advanceGroundRide,safeGroundSpawn,resolveGroundRideSurface} from '../assets/drone/manual-traffic.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {chooseRegionalTravelSurface,terrainEdgeRecord} from '../assets/drone/regional-travel-surface.js';
import {resolvePedestrianFloor} from '../assets/drone/pedestrian.js';
const roadHeight=.5;
function fixture(){
 const scene=new T.Scene(),road=new T.Mesh(new T.PlaneGeometry(16,8));road.rotation.x=-Math.PI/2;road.position.y=roadHeight;road.userData.trafficRoadSurface=true;scene.add(road);
 const ground=new T.Mesh(new T.PlaneGeometry(80,80));ground.rotation.x=-Math.PI/2;ground.position.y=0;scene.add(ground);scene.updateMatrixWorld(true);
 const surface=createRoadSurfaceSampler(scene),terrain={heightAt:()=>0,waterAt:()=>null,groundMaterialAt:()=> 'grass'};
 const ray=new T.Raycaster(),floor=(x,z)=>{ray.set(new T.Vector3(x,10,z),new T.Vector3(0,-1,0));return ray.intersectObjects([road,ground],false)[0].point.y};
 return {surface,terrain,floor};
}
test('all five ground rides leave a half-metre road shoulder and return above actual visible floor',()=>{
 const {surface,terrain,floor}=fixture(),route=()=>({distance:0,yaw:0,lane:{road:{kind:'local'}}});
 for(const mode of ['car','jeep','bike','dirtbike','cycle']){
  const surfaceAt=(x,z,y)=>resolveGroundRideSurface(x,z,y,{surface,terrain,mode});
  const s=safeGroundSpawn({x:0,z:0,y:roadHeight,yaw:0,exact:true},mode,{surfaceAt});assert(s,mode);
  let sawGround=false;for(let i=0;i<160;i++){advanceGroundRide(s,{forward:.65},1/30,{mode,surfaceAt,nearestRoad:route,now:i/30});assert(s.y>=floor(s.x,s.z)+.095,JSON.stringify({mode,s}));sawGround||=s.groundKind==='ground';if(s.z<-7)break;}assert(sawGround&&s.z<-7,JSON.stringify({mode,s}));
  s.yaw=Math.PI;s.groundSpeed=0;s.vx=0;s.vz=0;
  for(let i=0;i<240;i++){advanceGroundRide(s,{forward:.65},1/30,{mode,surfaceAt,nearestRoad:route,now:i/30});assert(s.y>=floor(s.x,s.z)+.095,JSON.stringify({mode,s}));if(s.z>-1)break;}assert(s.z>-1&&s.groundKind==='road',JSON.stringify({mode,s}));
 }
});
test('dry edge surfaces keep pedestrians on visible high side, never board overhead or cross water',()=>{
 const {surface,terrain}=fixture();
 const f=(x,z,y)=>resolvePedestrianFloor(x,z,{priorY:y},{terrain,roadSurface:surface,fallback:null});
 assert.equal(f(0,4.5,.525).kind,'ground');assert.equal(f(0,4.5,.525).terrainEdge,true);
 assert.equal(f(0,3.5,.025).kind,'road');assert(Math.abs(f(0,3.5,.025).y-.5)<1e-9);
 const bridge={kind:'road',y:8},soil={kind:'ground',y:0};
 assert.equal(chooseRegionalTravelSurface(bridge,soil,0).y,0);
 assert.equal(chooseRegionalTravelSurface(bridge,soil,8).y,8);
 assert.equal(chooseRegionalTravelSurface(bridge,soil,1,{spawnFromY:1}).y,0);
 assert.equal(chooseRegionalTravelSurface(bridge,null,0,{water:{level:0}}),null);
 assert.equal(chooseRegionalTravelSurface(bridge,null,8,{water:{level:0}}).y,8);
 assert.equal(chooseRegionalTravelSurface({kind:'road',y:2},soil,1),null);
 assert.equal(chooseRegionalTravelSurface({kind:'road',y:.4},soil,0).y,.4);
});
test('no bigger natural cliff, wall or water crossing is enabled by terrain metadata',()=>{
 const terrain={heightAt:(x,z)=>z<-2?1.4:0,waterAt:()=>null},query=(x,z,y)=>resolveGroundRideSurface(x,z,y,{terrain});
 const s=safeGroundSpawn({x:0,z:0,y:0,yaw:0,exact:true},'car',{surfaceAt:query});assert(s);
 for(let i=0;i<150;i++)advanceGroundRide(s,{forward:1},1/30,{surfaceAt:query,now:i/30});assert(s.z>-2&&s.groundSpeed===0);
 const layer={kind:'road',y:1.4};assert.equal(terrainEdgeRecord(layer,0).terrainEdge,undefined);
});
