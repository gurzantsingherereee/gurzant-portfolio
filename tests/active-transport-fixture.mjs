// Current runtime transport fixture: same immutable graph, grade/lot order,
// water filter, and validated cache used by scene.js. No legacy route helpers.
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {ORGANIC_CITY,organicWidthAt} from '../assets/drone/planning/organic-plan.js';
import {initOrganicRuntime,setOrganicLaneNetwork,disposeOrganicRuntime,ORGANIC_V2} from '../assets/drone/planning/organic-runtime.js';
import {buildOrganicLaneNetwork} from '../assets/drone/planning/organic-lane-network.js';
import {createOrganicRoads} from '../assets/drone/planning/organic-roads.js';
import {scenicRenderGraph} from '../assets/drone/planning/mountain-geography.js';
import {METRO_LOOP} from '../assets/drone/metro-network.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import arch from '../assets/drone/planning/organic-architecture-data.json' with {type:'json'};
import back from '../assets/drone/planning/organic-backlot-data.json' with {type:'json'};
import metroProtected from '../assets/drone/planning/metro-station-ground-protected.json' with {type:'json'};
import bays from '../assets/drone/planning/organic-bus-bay-data.json' with {type:'json'};
export function activeTransport({mesh=false}={}){
 if(!ORGANIC_V2)throw Error('Active organic world not enabled');
 const grade=arch.lots.map(l=>({...l.bounds,y:l.building.y}));for(const l of arch.clearanceRemoved||[])grade.splice(l.gradeOrder,0,{...l.bounds,y:l.y});
 const terrain=initOrganicRuntime({plots:[...grade,...back.lots.map(l=>({...l.bounds,y:l.building.y}))],protectedBounds:[...arch.fixed,...metroProtected]});
 const cache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
 const network=buildOrganicLaneNetwork(ORGANIC_CITY,{widthAt:organicWidthAt,busBays:bays.busBays,cache,cacheValidation:terrain.cfg,isPaved:p=>{const w=terrain.waterAt(p.x,p.z);return !w||p.y>=w.level+.42}});
 setOrganicLaneNetwork(network);
 let scene,geometry,surface,mats;
 if(mesh){
  scene=new T.Scene();mats=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow','paver','median'].map(k=>[k,new T.MeshStandardMaterial({name:k})]));
  geometry=createOrganicRoads(scene,scenicRenderGraph(ORGANIC_CITY),mats,[],{lite:true,terrain,busBays:bays.busBays,railPaths:[METRO_LOOP]});surface=createRoadSurfaceSampler(scene);
 }
 return {terrain,network,scene,geometry,surface,dispose(){geometry?.dispose();Object.values(mats||{}).forEach(m=>m.dispose());disposeOrganicRuntime()}};
}
