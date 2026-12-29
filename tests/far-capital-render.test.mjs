import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {CAPITAL_FAR_ENTER,CAPITAL_FAR_EXIT,outsideCapitalDistance,farCapitalWanted,createFarCapitalRender} from '../assets/drone/far-capital-render.js';
import {MOUNTAIN_PLAY_BOUNDS,scenicRenderGraph,MOUNTAIN_ROADS} from '../assets/drone/planning/mountain-geography.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createOrganicRoads,organicSample} from '../assets/drone/planning/organic-roads.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';

test('Far capital state hysteresis never changes inside playable city and avoids boundary flapping',()=>{
 const z=MOUNTAIN_PLAY_BOUNDS.minZ;
 assert.equal(outsideCapitalDistance({x:0,z:z+100}),0);
 assert(!farCapitalWanted({x:0,z:z-CAPITAL_FAR_ENTER+.1}));
 assert(farCapitalWanted({x:0,z:z-CAPITAL_FAR_ENTER-1}));
 const between=z-(CAPITAL_FAR_ENTER+CAPITAL_FAR_EXIT)/2;
 assert(!farCapitalWanted({x:0,z:between},false));assert(farCapitalWanted({x:0,z:between},true));
 assert(!farCapitalWanted({x:0,z:z-CAPITAL_FAR_EXIT+.1},true));
 assert(farCapitalWanted({x:-108,z:-1210}));
});

test('Actual original capital roads remain physical across visual proxy switches; scenic road included',()=>{
 const scene=new T.Scene(),graph=scenicRenderGraph(ORGANIC_CITY),terrain=createOrganicTerrainProfile(ORGANIC_CITY),mats=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow'].map(k=>[k,new T.MeshStandardMaterial({name:k})]));
 const transport=createOrganicRoads(scene,graph,mats,[],{lite:true,terrain});
 const scenicIds=new Set(MOUNTAIN_ROADS.map(r=>r.id));transport.stats.scenicSegments=transport.stats.roadSegments.filter(r=>scenicIds.has(r.id));transport.stats.roadSegments=transport.stats.roadSegments.filter(r=>!scenicIds.has(r.id));
 const metroRoot=new T.Group(),lampRoot=new T.Group();scene.add(metroRoot,lampRoot);
 const crown=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mats.stone,3);scene.add(crown);
 const sampler=createRoadSurfaceSampler(scene),priorCount=sampler.count,road=MOUNTAIN_ROADS[0],point=organicSample(road,road.path.length*.45),before=sampler.sample(point.x,point.z,point.y);
 assert(Number.isFinite(before),'sample actual mountain road');
 const objects=transport.group.children.map(o=>({mesh:o,geometry:o.geometry,index:o.geometry.index}));
 const originalCrown=crown.geometry,far=createFarCapitalRender(scene,{roadGraph:graph,transport,metroRoot,lamps:{root:lampRoot,placements:[{x:10,y:0,z:10,yaw:0}]},treeCrowns:crown});
 assert(!far.root.visible&&transport.group.visible);
 far.setActive(true);assert(far.root.visible&&!transport.group.visible&&!metroRoot.visible&&!lampRoot.visible);
 assert.equal(sampler.count,priorCount);assert.equal(sampler.sample(point.x,point.z,point.y),before);
 for(const o of objects){assert.equal(o.mesh.geometry,o.geometry);assert.equal(o.mesh.geometry.index,o.index);}
 const proxy=far.root.getObjectByName('Distant surveyed road surfaces');assert(proxy);
 // Render-only proxy retains the exact road centreline vicinity for the
 // old mountain connector, without adding any new physical sampler flag.
 const ray=new T.Raycaster(new T.Vector3(point.x,point.y+5,point.z),new T.Vector3(0,-1,0),0,10);
 scene.updateMatrixWorld(true);const hit=ray.intersectObject(proxy)[0];assert(hit&&Math.abs(hit.point.y-before)<.30);
 assert(!proxy.userData.trafficRoadSurface);
 assert(far.stats.triangles<transport.group.children.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0)*.25);
 far.setActive(false);assert(!far.root.visible&&transport.group.visible&&metroRoot.visible&&lampRoot.visible);assert.equal(crown.geometry,originalCrown);
 far.dispose();transport.dispose();originalCrown.dispose();crown.dispose();Object.values(mats).forEach(m=>m.dispose());
});
