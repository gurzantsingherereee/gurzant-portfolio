import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {DISTRICTS} from '../assets/drone/flight.js';
import {readProgress,saveProgress,RINGS,startRace,raceStep,deliveryStep,makePosters,photograph,stamp} from '../assets/drone/games.js';
import {GAME_POINTS,gameScore,getGameObjective,objectiveTargetLocations,objectivePosterViewpoints} from '../assets/drone/game-objective.js';
const fresh=()=>readProgress({getItem:()=>null});
const state={x:0,y:4.4,z:0,yaw:0};
test('race objective follows the actual next ring; distance is 3D and score awarded once',()=>{
 const progress=fresh(),race=startRace(1000);
 for(let i=0;i<RINGS.length;i++){
  const o=getGameObjective({state,race,progress});assert.equal(o.id,'ring-'+(i+1));assert.equal(o.count,i);assert.equal(o.total,RINGS.length);
  assert.deepEqual(o.target,RINGS[i]);assert.equal(o.distance,Math.hypot(RINGS[i].x-state.x,RINGS[i].y-state.y,RINGS[i].z-state.z));
  assert.equal(gameScore(progress).points,0);raceStep(race,RINGS[i],2000+i*1000,progress);
 }
 assert(race.done);assert.equal(getGameObjective({state,race,progress}),null);
 assert.equal(gameScore(progress).points,GAME_POINTS.race);
 raceStep(race,RINGS.at(-1),50000,progress);assert.equal(gameScore(progress).points,GAME_POINTS.race);
 const repeat=startRace(100);for(let i=0;i<RINGS.length;i++)raceStep(repeat,RINGS[i],200+i*200,progress);
 assert.equal(gameScore(progress).points,GAME_POINTS.race);
});
test('delivery objective direction agrees with yaw convention and completion is one-time',()=>{
 const progress=fresh(),target={...DISTRICTS[0],x:10,z:0},delivery={target,item:{name:'Product'},done:false};
 const o=getGameObjective({state,delivery,progress});assert.equal(o.distance,10);assert.equal(o.arrowDegrees,90);assert.equal(o.completed,false);assert.equal(o.detail,'Deliver Product to Old Bazaar');
 const facing=getGameObjective({state:{...state,yaw:-Math.PI/2},delivery,progress});assert(Math.abs(facing.arrowDegrees)<1e-9);
 assert.equal(deliveryStep(delivery,{x:target.x,y:100,z:target.z},progress),true);
 assert.equal(deliveryStep(delivery,target,progress),false);assert.equal(getGameObjective({state,delivery,progress}),null);assert.equal(gameScore(progress).points,GAME_POINTS.delivery);
});
test('poster guide uses a genuine mesh location, then selects a remaining poster and area-only fallback',()=>{
 const progress=fresh(),posters=makePosters({food:[{id:'food1',name:'Existing food',image:'real.webp'}],beauty:[{id:'beauty1',name:'Existing beauty',image:'real.webp'}]});
 const scene=new T.Scene(),group=new T.Group();group.position.set(9,2,-5);scene.add(group);
 const texture=new T.Texture(),mesh=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:texture}));mesh.position.set(1,3,0);mesh.userData.campaignPoster='food1';group.add(mesh);
 const loc=objectiveTargetLocations(scene,posters);assert.deepEqual(loc,[{id:'food1',x:10,y:5,z:-5}]);
 let o=getGameObjective({state,posters,progress,hunt:true,posterLocations:loc});assert.equal(o.id,'food1');assert.equal(o.areaOnly,false);assert.deepEqual(o.target,{x:10,y:5,z:-5});
 const viewpoints=objectivePosterViewpoints([{id:'food1',eye:{x:12,y:2,z:-8}},{id:'unknown',eye:{x:0,y:0,z:0}}],posters);assert.deepEqual(viewpoints,[{id:'food1',x:12,y:2,z:-8,viewpoint:true}]);
 o=getGameObjective({state,posters,progress,hunt:true,posterLocations:viewpoints});assert.equal(o.detail,'Photo viewpoint: Existing food');assert.deepEqual(o.target,{x:12,y:2,z:-8});
 assert.equal(photograph(progress,posters,'food1').id,'food1');assert.equal(photograph(progress,posters,'food1'),null);assert.equal(gameScore(progress).points,GAME_POINTS.poster);
 o=getGameObjective({state,posters,progress,hunt:true,posterLocations:loc});assert.equal(o.id,'beauty1');assert.equal(o.areaOnly,true);assert.equal(o.count,1);assert.match(o.detail,/Search Lakefront/);assert.deepEqual(o.target,{x:DISTRICTS[1].x,z:DISTRICTS[1].z});
 photograph(progress,posters,'beauty1');o=getGameObjective({state,posters,progress,hunt:true,posterLocations:loc});assert.equal(o.completed,true);assert.equal(o.distance,null);assert.equal(o.arrowDegrees,null);
 mesh.geometry.dispose();mesh.material.dispose();texture.dispose();
});
test('score uses existing device save across reload/flight reset, no mutation or duplicate stamps',()=>{
 const progress=fresh();stamp(progress,'food');stamp(progress,'food');stamp(progress,'beauty');stamp(progress,'tech');progress.deliveries=2;progress.posters=['existing','existing'];progress.bestRace=3.5;
 const before=JSON.stringify(progress),score=gameScore(progress);assert.equal(JSON.stringify(progress),before);
 assert.equal(score.points,GAME_POINTS.race+2*GAME_POINTS.delivery+GAME_POINTS.poster+3*GAME_POINTS.stamp);assert.equal(score.rewards.colours,true);
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};assert(saveProgress(storage,progress));const resumed=readProgress(storage);assert.deepEqual(gameScore(resumed),score);
 assert.equal(getGameObjective({state,progress:resumed}),null);assert.deepEqual(gameScore(resumed),score);
 assert.equal(gameScore({bestRace:null,deliveries:NaN,stamps:null}).points,0);
});
test('coincident or incomplete targets cannot generate misleading direction',()=>{
 const progress=fresh(),race=startRace(0),o=getGameObjective({state:{...RINGS[0],y:RINGS[0].y-5,yaw:Math.PI},race,progress});
 assert.equal(o.distance,5);assert.equal(o.vertical,5);assert.equal(o.bearing,null);assert.equal(o.arrowDegrees,null);
 assert.equal(getGameObjective({state:null,race,progress}).distance,null);
});
