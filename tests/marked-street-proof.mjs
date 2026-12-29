import assert from 'node:assert/strict';
import * as T from 'three';
import {ORGANIC_CITY,planNearest} from '../assets/drone/planning/organic-plan.js';
import {createOrganicRoads} from '../assets/drone/planning/organic-roads.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import busBayData from '../assets/drone/planning/organic-bus-bay-data.json' with {type:'json'};
const M=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow','paver'].map(k=>[k,new T.MeshStandardMaterial({name:k})]));
const terrain=createOrganicTerrainProfile(ORGANIC_CITY),root=new T.Group(),m=createOrganicRoads(root,ORGANIC_CITY,M,[],{lite:true,terrain,busBays:busBayData.busBays}),s=m.stats,sampler=createRoadSurfaceSampler(root);
assert(s.junctionWalkJoins.length>50&&s.junctionCurbJoins.length>40);
for(const [x,z] of [[-84,-82],[-94.499286,-60.775716],[-88,-47],[-147.936238,-50.021984]]){const p=s.junctionWalkJoins.find(q=>Math.hypot(q.x-x,q.z-z)<.001);assert(p,'missing marked junction join');const {witness:w}=p,layer=sampler.sampleLayers(w.x,w.z);assert(layer.some(v=>v.kind==='sidewalk'&&Math.abs(v.y-w.y)<.004),'physical walk patch missing at '+JSON.stringify(p));assert(!layer.some(v=>v.kind==='road'&&Math.abs(v.y-w.y)<.29),'patch covers carriageway');assert(!terrain.waterAt(w.x,w.z),'patch floods lake');}
console.log('joins',s.junctionWalkJoins.length,s.junctionCurbJoins.length,'m2',s.junctionWalkJoins.reduce((a,b)=>a+b.area,0),s.junctionCurbJoins.reduce((a,b)=>a+b.area,0));
for(const [x,z] of [[-64,-142],[-90,-79],[-97,-61],[-93,-49],[-144,-53]])console.log(x,z,'junctions',s.junctionPoints.filter(p=>Math.hypot(x-p.x,z-p.z)<14),'walk joins',s.junctionWalkJoins.filter(p=>Math.hypot(x-p.x,z-p.z)<14),'curb joins',s.junctionCurbJoins.filter(p=>Math.hypot(x-p.x,z-p.z)<14));
console.log('witnesses',JSON.stringify(s.junctionWalkJoins.filter(q=>[[-84,-82],[-94.499286,-60.775716],[-88,-47],[-147.936238,-50.021984]].some(([x,z])=>Math.hypot(q.x-x,q.z-z)<.001)).map(q=>q.witness)));
m.dispose();Object.values(M).forEach(m=>m.dispose());
