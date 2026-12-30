// The next actual connected neighbourhood: continuation east of North Quarter,
// not a disconnected scene. Existing North Quarter source is unmodified by the
// new render meshes; only the local verge cut is extended into surveyed land.
import * as T from 'three';
import {createCapitalExpansion} from './capital-expansion-layout.js';

export const EAST_GARDENS_ZONE=Object.freeze({
  id:'east-gardens',name:'East Gardens',x:300,z:-1190,minX:232,maxX:464,minZ:-1228,maxZ:-1093
});
function gardenLots(){
 const lots=[];
 for(const x of [255,277,299,317,355,377,399,421]){
  if(x!==377&&x!==399)lots.push([x,-1173,Math.PI,'retail'],[x,-1147,0,x<335?'residential':'retail']);
  // Four central plots intentionally reserved for a large landscaped park.
  lots.push([x,-1207,0,x<335?'residential':'office'],[x,-1113,Math.PI,x>350?'civic':'residential']);
 }
 // Center street-facing blocks face their real access pavement.
 for(const z of [-1160]){
  lots.push([319,z,Math.PI/2,'residential'],[353,z,-Math.PI/2,'office'],
    [422,z,Math.PI/2,'residential'],[457,z,-Math.PI/2,'retail']);
 }
 return lots;
}
export function createCapitalNetwork(scene,{highway,material=null}={}){
 const futureJunctions=[{x:232,z:-1190},{x:232,z:-1130}];
 const north=createCapitalExpansion(scene,{highway,material,options:{futureJunctions}});if(!north)return null;
 const east=createCapitalExpansion(scene,{highway:{...north,loop:highway.loop},material,options:{
   zone:EAST_GARDENS_ZONE,entry:{x:232,z:-1190},exit:{x:232,z:-1130},
   crossX:336,east:440,radius:16,preserveWest:223,highestSurface:true,priorPlots:north.plots,lots:gardenLots()
 }});
 if(!east){north.dispose();return createCapitalExpansion(scene,{highway,material});} // No open future junctions without the connecting road.
 const root=new T.Group();root.name='AIR connected North Quarter and East Gardens streets';
 scene.add(root);root.add(north.root,east.root);
 const choose=(a,b)=>{if(!a)return b;if(!b)return a;
   // Same rule used by existing layered physical grounding: choose the
   // highest surface, with new asphalt taking the junction over old sidewalk.
   return b.y>a.y?b:a};
 const localSample=(x,z,wantSide=true)=>choose(north.localSample(x,z,wantSide),east.localSample(x,z,wantSide));
 const developmentNear=(x,z,m=0)=>north.developmentNear(x,z,m)||east.developmentNear(x,z,m);
 const localRoadNear=(x,z,m=0)=>north.localRoadNear(x,z,m)||east.localRoadNear(x,z,m);
 const profile=east.profile;
 profile.capitalDevelopmentZones=[north.zoneAt(north.entry.x,north.entry.z),EAST_GARDENS_ZONE];
 const plans=[north,east],paths=plans.flatMap(p=>p.paths),aprons=plans.flatMap(p=>p.aprons),plots=plans.flatMap(p=>p.plots);
 const stats={connections:north.stats.connections+east.stats.connections,oldConnections:north.stats.oldConnections, plots:plots.length,
  roadLength:north.stats.roadLength+east.stats.roadLength,maxGrade:Math.max(north.maxGrade,east.maxGrade),
  physicalTriangles:north.stats.physicalTriangles+east.stats.physicalTriangles,draws:north.stats.draws+east.stats.draws};
 return {...east,root,profile,plans,paths,sections:paths,mapPaths:paths,aprons,plots,stats,localSample,localRoadNear,developmentNear,
   zoneAt(x,z){return east.zoneAt(x,z)||north.zoneAt(x,z);},
   sample(x,z){return choose(highway.sample(x,z),localSample(x,z));},
   dispose(){east.dispose();north.dispose();root.removeFromParent();}};
}
