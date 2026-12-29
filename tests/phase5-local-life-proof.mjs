// CPU proof with the actual existing graph, terrain and obstacle survey.
// No extra city zones or gameplay mounting. Run from repo root.
import assert from 'node:assert/strict';
import * as T from 'three';
import graph from '../assets/drone/planning/organic-city-graph.json' with {type:'json'};
import arch from '../assets/drone/planning/organic-architecture-data.json' with {type:'json'};
import {createOrganicTerrainProfile,createOrganicTerrain} from '../assets/drone/planning/organic-terrain.js';
import {planMountainForest,mountainRoadHit,FOREST_CABIN_SITE} from '../assets/drone/planning/mountain-geography.js';
import {createPhase5LocalLife,planPhase5Life,LOCAL_LIFE_BUDGETS,beginWildlifeJournal,wildlifeJournal} from '../assets/drone/phase5-local-life.js';
import {createDeerAssets,createBirdBatch} from '../assets/drone/wildlife-models.js';
import {grassMeshHeight} from '../assets/drone/grass-detail.js';
import {aabb} from '../assets/drone/collision.js';
const grade=arch.lots.map(l=>({...l.bounds,y:l.building.y}));for(const l of arch.clearanceRemoved||[])grade.splice(l.gradeOrder,0,{...l.bounds,y:l.y});
const terrain=createOrganicTerrainProfile(graph,{plots:grade,protectedBounds:arch.fixed}),forestTrees=planMountainForest(terrain);
const colliders=[...arch.colliders,...forestTrees.map(t=>({...aabb(t.x,t.y+6*t.scale,t.z,.62*t.scale,12*t.scale,.62*t.scale),id:t.id})),{...aabb(FOREST_CABIN_SITE.x,FOREST_CABIN_SITE.y+2,FOREST_CABIN_SITE.z,22,4,24),id:'cabin'}];
const root=new T.Scene(),rendered=createOrganicTerrain(root,graph,{profile:terrain,lite:true}),groundSample=(x,z)=>grassMeshHeight(rendered.ground,rendered.stats.grid,x,z);const plan=planPhase5Life({terrain,colliders,forestTrees,groundSample});
assert(plan.people.length>=6&&plan.deer.length>=14&&plan.birds.length>=18);assert(plan.people.some(a=>a.kind==='guide'));
const life=createPhase5LocalLife(root,{terrain,colliders,forestTrees,plan,groundSample});let t=0;
const near=(p,d=0)=>({x:p.x+d,z:p.z,y:groundSample(p.x+d,p.z)+.025,walking:true,rideMode:'walk',yaw:Math.PI/2});
let max={low:{people:0,deer:0,birds:0},medium:{people:0,deer:0,birds:0},high:{people:0,deer:0,birds:0}},calls=0,moveChecks=0;
function testTick(p,tier){const s=life.update(p,t+=.12,{quality:tier,heightAboveGround:.025,availablePeople:LOCAL_LIFE_BUDGETS[tier].people});for(const k of ['people','deer','birds']){assert(s[k]<=LOCAL_LIFE_BUDGETS[tier][k]);max[tier][k]=Math.max(max[tier][k],s[k]);}
 for(const a of life.states.filter(a=>a.active&&a.kind==='deer')){assert(!terrain.waterAt(a.x,a.z,.70));assert((mountainRoadHit(a.x,a.z)?.edge??100)>2.05);assert(Math.hypot(a.x-a.home.x,a.z-a.home.z)<=a.home.radius+.001);assert(Math.abs(a.y-groundSample(a.x,a.z))<.04);moveChecks++;}
 for(const a of life.states.filter(a=>a.active&&a.kind==='walker')){assert(!terrain.waterAt(a.x,a.z,.3));const f=terrain.roadAt(a.x,a.z,{priorY:a.y,radius:.2});assert(!f||!/road|bridge|highway|flyover/.test(f.kind),'walker crossed carriageway');}
 calls++;return s;}
for(const tier of ['low','medium','high'])for(const h of plan.habitats){const p=near(h,17);for(let i=0;i<18;i++)testTick(p,tier);}
for(const row of plan.people.filter(a=>a.kind==='walker'))for(let i=0;i<8;i++)testTick(near(row,2),'high');
assert(life.stats.personRigs<=LOCAL_LIFE_BUDGETS.high.people+1,'transit rigs accumulate');
const before=life.states.find(a=>a.kind==='deer');const player=near(before,3.8);let flee=0,travel=0;
for(let i=0;i<24;i++){const p={x:before.x,z:before.z};const s=testTick(player,'high');flee=Math.max(flee,s.fleeing);travel+=Math.hypot(p.x-before.x,p.z-before.z);}
assert(flee>0,'near walking visitor did not trigger flee');assert(travel>.25,'deer failed to take actual local steps');
const bird=life.states.find(a=>a.kind==='bird'),bp={...near(bird),y:bird.y-1,walking:true};let reacts=0,birdTravel=0;
for(let i=0;i<20;i++){const old={x:bird.x,z:bird.z};const s=testTick(bp,'high');reacts=Math.max(reacts,s.reactingBirds);birdTravel+=Math.hypot(bird.x-old.x,bird.z-old.z);}
assert(reacts>0&&birdTravel>.3,'woodland birds did not react and take off');
const guide=plan.people.find(a=>a.kind==='guide'),progress={npcVisits:{chai:2}},gp={...guide.approach,walking:true,rideMode:'walk',yaw:0};for(let i=0;i<5;i++)testTick(gp,'high');assert(life.nearestGuide(gp));assert(life.interactGuide(gp,progress)?.caption.includes('GAME FICTION'));assert.equal(progress.npcVisits.chai,2);beginWildlifeJournal(progress);
assert(!life.recordSighting({...gp,walking:false},'deer-0-0',progress).ok);assert(!life.recordSighting(gp,'invalid-deer',progress).ok);
let accepted=0,unique=[];
for(const h of plan.habitats){if(accepted>=3)break;for(const a of life.states.filter(a=>a.kind==='deer'&&a.home.id===h.id)){if(unique.includes(a.id))continue;for(let k=0;k<16&&accepted<3;k++){
 const yaw=k*Math.PI/8,p={x:a.x+13*Math.sin(yaw),z:a.z+13*Math.cos(yaw),y:a.y+.025,yaw,walking:true,rideMode:'walk'};p.y=groundSample(p.x,p.z)+.025;if(terrain.waterAt(p.x,p.z,.36))continue;testTick(p,'high');const q=life.sightingCandidate(p,progress);if(!q)continue;
 assert(life.recordSighting(p,q.id,progress).ok,'visible distant deer journal');assert(!life.recordSighting(p,q.id,progress).ok,'duplicate denied');unique.push(q.id);accepted++;break;
 }if(accepted>=3)break;}}
assert.equal(accepted,3,'complete real surveyed journal');assert(wildlifeJournal(progress).complete&&progress.npcVisits.chai===2);
// Occluded or airborne records refused even if an ID is known.
const isolatedProgress={};beginWildlifeJournal(isolatedProgress);const target=life.states.find(a=>a.kind==='deer'&&a.active);if(target){const p=near(target,12);p.yaw=Math.PI/2;const block=aabb((p.x+target.x)/2,p.y+1,(p.z+target.z)/2,1.4,3,2);colliders.push(block);testTick(p,'high');assert(!life.recordSighting(p,target.id,isolatedProgress).ok,'sighting through obstacle refused');colliders.pop();}
life.update({x:0,y:60,z:0,walking:false},t+.01,{quality:'low',heightAboveGround:60,availablePeople:0});assert.equal(life.stats.activeTotal,0);assert.equal(life.obstacles({x:0,y:60,z:0}).length,0);assert(life.humanDetailCandidates().length===0);assert(life.stats.personRigs<=1);assert.equal(life.stats.deerRigs,0);
const deerAssets=createDeerAssets(),d1=deerAssets.mount('doe'),d2=deerAssets.mount('doe'),stag=deerAssets.mount('stag');assert.equal(d1.mesh.geometry,d2.mesh.geometry);assert.notEqual(d1.mesh.skeleton,d2.mesh.skeleton);d1.animate(4.1,2.2);stag.animate(4.1,0,true);assert(deerAssets.stats().triangles<8000);
const bbox=new T.Box3().setFromObject(stag.root,true);assert(bbox.max.y>1.3&&bbox.max.y<2.05&&bbox.min.y>-.08);const modelStats=deerAssets.stats();deerAssets.dispose();assert.equal(deerAssets.stats().rigs,0);
const birdRoot=new T.Group(),batch=createBirdBatch(birdRoot,6);assert.equal(batch.update([{x:0,y:2,z:0,phase:0,mode:'flight'}],1),1);assert.equal(batch.meshes.length,3);batch.dispose();assert.equal(birdRoot.children.length,0);
life.dispose();rendered.dispose();assert.equal(root.children.length,0);
console.log(JSON.stringify({plan:plan.counts,habitats:plan.habitats.length,max,calls,moveChecks,flee,travel,reacts,birdTravel,accepted,unique,modelStats,bbox:{min:bbox.min.toArray(),max:bbox.max.toArray()}},null,2));
