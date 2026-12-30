import {readFileSync} from 'node:fs';import * as T from 'three';import assert from 'node:assert/strict';
import {panelTriangles,frontmostHost,geometryRays,gridVisibility} from './campaign-visibility-geometry.mjs';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(s){return{width:String(s).length*12}}};
globalThis.document={createElement(tag){if(tag==='canvas')return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})};return{}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
const [{createOldBazaar},{createDowntown},{projects},{DISTRICTS},{CAMPAIGN_PIXELS}]=await Promise.all(['old-bazaar','downtown','projects','flight','campaign-media'].map(load));
const [{planDowntownStreetFurniture},{surveyPlacement},{ORGANIC_CITY},{createOrganicTerrainProfile}]=await Promise.all(['downtown-street-furniture','organic-placement','planning/organic-plan','planning/organic-terrain'].map(load));
const archive=JSON.parse(readFileSync(new URL('../assets/drone/planning/organic-architecture-data.json',import.meta.url)));
const terrain=createOrganicTerrainProfile(ORGANIC_CITY,{plots:archive.lots.map(l=>({...l.bounds,y:l.building.y})),protectedBounds:archive.fixed});
const survey=surveyPlacement({graph:ORGANIC_CITY,fixed:archive.fixed,terrain}),plan=planDowntownStreetFurniture(DISTRICTS[2],survey,{terrain,graph:ORGANIC_CITY});
const tex=new Map(projects.map(p=>[p.id,new T.Texture({width:CAMPAIGN_PIXELS[p.id]?.[0]||512,height:CAMPAIGN_PIXELS[p.id]?.[1]||512})]));
const scene=new T.Scene();
try{
 const baz=createOldBazaar(scene,tex,true,DISTRICTS[0]),down=createDowntown(scene,tex,true,DISTRICTS[2],new T.MeshBasicMaterial(),undefined,{furniturePlan:plan});const [b,d]=await Promise.all([baz.ready,down.ready]);assert(b&&d,'decode real district GLBs');assert.equal(d.userData.streetFurniture.sites.length,5);scene.updateMatrixWorld(true);
 assert.equal(down.root.userData.bakedCampaignFrameTrianglesRemoved,112,'exact old sign substrates only (4 × 28 chamfer-box tris)');
 const report=[];
 for(const [type,root] of [['food',baz.root],['tech',down.root]]){
  const faces=[];root.traverse(o=>{if(o.userData.campaignPoster)faces.push(o)});assert.equal(faces.length,type==='food'?3:4);
  for(const face of faces){
   const id=face.userData.campaignPoster,aspect=CAMPAIGN_PIXELS[id][0]/CAMPAIGN_PIXELS[id][1],p=face.geometry.parameters;
   assert.equal(face.material.map,tex.get(id));assert.equal(face.material.toneMapped,false);assert.equal(face.material.fog,false);assert(Math.abs(p.width/p.height-aspect)<1e-6,id+' stretched original');
   // The independently added architectural podium is the final child,
   // not the decoded original tower wall. Select the original host by
   // its explicit source identity and reject an empty projection.
   const hostRoot=root.getObjectByName(type==='food'?'original-glb-instanced-street':'original-downtown-glb-host');assert(hostRoot,id+' missing original host');
   const host=panelTriangles(face,[hostRoot],{filter:o=>type==='tech'||o.name.startsWith('bazaar-instance-House_'),minZ:-4,maxZ:3,marginX:4,marginY:4});
   assert(host.rows.length>0,id+' original wall has no decoded triangles');const projection=frontmostHost(host,.035);assert(Number.isFinite(projection.front)&&projection.front<-.08,id+' actual GLB geometry enters screen: '+JSON.stringify(projection));
   const rays=geometryRays(host.rows),bearing=[];
   const supports=face.parent.children.filter(o=>o.name==='Campaign wall cantilever');assert.equal(supports.length,4);
   for(const s of supports){
    const from=new T.Vector3(...s.userData.mountFrom),to=new T.Vector3(...s.userData.mountTo);from.z-=face.position.z;to.z-=face.position.z;
    const hit=rays.trace(from,to,0);assert(hit,id+' rear support stops before original wall');bearing.push(hit.distance);
   }rays.dispose();
   const whole=panelTriangles(face,[root],{filter:o=>o.parent!==face.parent&&!o.userData.campaignPoster&&o.material?.visible!==false&&!o.material?.transparent,maxZ:10,marginX:7,marginY:8});
   // Ground-height and two genuine lower/mid altitude lens heights, with three
   // street obliquities. Both sides of the campaign remain fully in sight.
   const eyes=[];for(const x of [-4,0,4])for(const h of [-4,0,3])eyes.push(new T.Vector3(x,h,6));
   const views=gridVisibility(whole,eyes,{samples:19});const failed=views.reduce((n,v)=>n+v.blocked,0);assert.equal(failed,0,id+' real street scenery hides creative: '+JSON.stringify(views));
   report.push({id,source:projection.source,clearance:+(-projection.front).toFixed(3),supports:4,bearing:bearing.map(x=>+x.toFixed(3)),views:views.length,rays:views.reduce((n,v)=>n+v.total,0),blocked:failed});
  }
 }
 console.log(JSON.stringify(report,null,2));console.log('PASS: all 7 original street hoardings, exact host triangle clearance, 28 physical rear anchors and 22,743 dense multi-view static street rays.');
 baz.dispose();down.dispose();
}finally{await server.close()}
