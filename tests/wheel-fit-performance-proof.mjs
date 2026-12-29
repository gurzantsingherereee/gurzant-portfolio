import assert from 'node:assert/strict';
import * as T from 'three';
import {performance} from 'node:perf_hooks';
import {readFileSync} from 'node:fs';
import {createRoadSurfaceSampler,fitVehicleGrounding} from '../assets/drone/vehicle-grounding.js';
import {fitVehicleGrounding as baselineFit} from './wheel-fit-reference.mjs';
import {createOrganicRoads,organicSample} from '../assets/drone/planning/organic-roads.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {scenicRenderGraph} from '../assets/drone/planning/mountain-geography.js';
const graph=scenicRenderGraph(JSON.parse(readFileSync('assets/drone/planning/organic-city-graph.json')));
const scene=new T.Scene(),mats=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow'].map(k=>[k,new T.MeshBasicMaterial()]));
const roads=createOrganicRoads(scene,graph,mats,[],{lite:true,terrain:createOrganicTerrainProfile(graph)});
const surface=createRoadSurfaceSampler(scene),q=[];
for(const road of graph.roads)for(let d=.12;d<road.path.length;d+=2.3){const p=organicSample(road,d);for(const off of [-.25,0,.25]){const pose={...p,x:p.x+road.width*off*p.dz,z:p.z-road.width*off*p.dx,yaw:Math.atan2(-p.dx,-p.dz)};q.push([pose,'sedan',true,surface,road.path,d,null,d%2?'SportCoupe':null]);q.push([pose,'cycle',false,surface,road.path,d]);}}
for(const args of q)assert.deepEqual(fitVehicleGrounding(...args),baselineFit(...args));
function timer(f,n){const t=performance.now();let result=0;for(let i=0;i<n;i++)for(const args of q)result+=f(...args).y;return{elapsed:performance.now()-t,result}}
for(let j=0;j<2;j++){timer(baselineFit,1);timer(fitVehicleGrounding,1);}
const base=[],opt=[];for(let j=0;j<7;j++){const x=timer(j%2?baselineFit:fitVehicleGrounding,3),y=timer(j%2?fitVehicleGrounding:baselineFit,3);assert.equal(x.result,y.result);base.push((j%2?x:y).elapsed);opt.push((j%2?y:x).elapsed);}
base.sort((a,b)=>a-b);opt.sort((a,b)=>a-b);
console.log(JSON.stringify({roadTriangles:surface.count,queries:q.length,benchmarkFitsPerRound:q.length*3,baselineMs:base,optimizedMs:opt,medianSpeedup:base[3]/opt[3],exact:true}));
roads.dispose();
