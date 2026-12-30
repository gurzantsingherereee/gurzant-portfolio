import {createSylvanRiverside} from '../assets/drone/sylvan-riverbank-town.js';
import {createRegionalTraffic} from '../assets/drone/regional-traffic.js';
// Bounded real geometry/terrain fixture only, not the full portfolio runtime.
import * as T from 'three';import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';import {createContinentalHighway} from '../assets/drone/continental-highway.js';import {createWestHarvestCorridor} from '../assets/drone/west-harvest-corridor.js';import {planWestRidgeMarket} from '../assets/drone/west-ridge-market.js';import {createSylvanWestbankRoad} from '../assets/drone/sylvan-westbank-road.js';import {withFloatingOrigin} from '../assets/drone/world-origin.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,600);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;document.body.append(renderer.domElement);const scene=new T.Scene();scene.background=new T.Color('#c0d5df');scene.fog=new T.FogExp2('#d2d8ce',.00065);scene.add(new T.HemisphereLight('#e8f1ff','#8d957c',2.0));const sun=new T.DirectionalLight('#ffe0b3',2.8);scene.add(sun,sun.target);
const ld=new T.TextureLoader(),[map,normalMap,arm]=await Promise.all(['asphalt_diff_512.webp','asphalt_normal_512.webp','asphalt_arm_512.webp'].map(n=>ld.loadAsync('/assets/drone/avenue/'+n)));for(const t of [map,normalMap,arm]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;}map.colorSpace=T.SRGBColorSpace;const material=new T.MeshStandardMaterial({color:0xbebebe,map,normalMap,roughnessMap:arm,aoMap:arm,roughness:.95,metalness:0});material.normalScale.set(.42,.42);
const p=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:p,lite:true}),highway=createContinentalHighway(scene,{terrain:createContinentalProfile(p,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground,material}),west=createWestHarvestCorridor(scene,{base:highway.profile,highway,material}),market=planWestRidgeMarket(west),road=createSylvanWestbankRoad(scene,{base:market.profile,market,existingWest:west,material,oldSolids:market.solids});if(!road)throw Error('actual Sylvan road plan unavailable');const town=createSylvanRiverside(scene,{base:road.profile,road,material,tier:'medium',hasTileAt:(x,z)=>terrain.hasTileAt(x,z)});if(!town)throw Error('town plan missing');const terrain=createContinentalTerrain(scene,{profile:town.profile,tier:'medium'}),camera=new T.PerspectiveCamera(64,960/600,.1,2600);let tick=0;
const sample=(x,z)=>[town.sample(x,z),road.sample(x,z)].filter(Boolean).sort((a,b)=>b.y-a.y)[0]||null;
const traffic=createRegionalTraffic(scene,{highway:west,sylvanTown:town,sylvanRoad:road,sample,tier:'medium',nearObstacles:(x,z,r)=>town.nearObstacles(x,z,r)});
let elapsed=0;
window.renderSylvan=async(view)=>{
 const x=-23100,z=view==='street'?-8090:-8044,gy=town.grade(x,z),bike=town.homes.find(h=>h.label==='Bicycle repair');
 const pos={x:view==='shop'?bike.x:-23117,y:gy+2.2,z:view==='shop'?z+4.6:z+4.6,rideMode:'walk',walking:true};
 road.update(pos);terrain.prepare(pos,{frameToken:++tick});terrain.update(pos,{frameToken:tick});town.update(pos,elapsed,{quality:'medium',heightAboveGround:1.7});
 if(!await town.ready)throw Error('detailed native models not ready');
 const update=()=>{elapsed+=.075;terrain.prepare(pos,{frameToken:++tick});terrain.update(pos,{frameToken:tick});town.update(pos,elapsed,{quality:'medium',heightAboveGround:1.7});traffic.update(pos,elapsed,{quality:'medium',heightAboveGround:1.7});};
 for(let i=0;i<180;i++)update();
 const deadline=performance.now()+16000;
 while((terrain.stats.terrainPBR?.photoStatus==='loading'||town.stats.residents===0||traffic.stats.active===0||((view==='street'||view==='inner')&&traffic.stats.real===0)||!document.fonts.check('600 19px "AIR Gurmukhi Signage"','ਪੰਜਾਬੀ'))&&performance.now()<deadline){for(let i=0;i<15;i++)update();await new Promise(r=>setTimeout(r,90));}
 for(let i=0;i<12;i++)update();
 if(view==='street'||view==='inner'){
  camera.position.set(x-35,town.grade(x-35,z)+2.1,z+.3);
  camera.lookAt(x+18,gy+2.7,z);
 }else if(view==='shop'){
  camera.position.set(bike.x+3.2,bike.y+2.0,bike.z+bike.face*(bike.front+8));
  camera.lookAt(bike.x,bike.y+2.75,bike.z+bike.face*(bike.front+.07));
 }else{camera.position.set(x-50,gy+100,z-150);camera.lookAt(x,gy,z+20)}
 sun.position.set(x-180,gy+240,z+160);sun.target.position.set(x,gy,z);scene.updateMatrixWorld(true);withFloatingOrigin(scene,camera,()=>renderer.render(scene,camera));
 return {view,glError:renderer.getContext().getError(),webgl2:renderer.capabilities.isWebGL2,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,homes:town.stats.detailedHomes,photoBuildings:town.stats.photoBuildings,townLoaded:town.stats.loaded,residents:town.stats.residents,walkers:town.stats.walkers,traffic:traffic.stats.active,realTraffic:traffic.stats.real,signFont:document.fonts.check('600 19px "AIR Gurmukhi Signage"','ਪੰਜਾਬੀ')};
};
window.sylvanReady=true;
