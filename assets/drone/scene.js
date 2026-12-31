import {planDamScenery,createDamScenicGround} from './mountain-dam-scenery.js';
import {createMountainDamStructure} from './mountain-dam-structure.js';
import {createFarCapitalRender,farCapitalWanted} from './far-capital-render.js';
import {createAtmosphericEffects} from './atmospheric-effects.js';
import {createStaticTriangleStream} from './static-triangle-stream.js';
import {createStaticInstanceStream} from './static-instance-stream.js';
import {SceneColliderList,createColliderQuery} from './spatial-colliders.js';
import {collectCameraVisualSolids} from './camera-visual-bounds.js';
import streetKitURL from './street-infrastructure/urban-infrastructure-lite.glb?url';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import busBayData from './planning/organic-bus-bay-data.json' with {type:'json'};
import {createOrganicBusBays} from './organic-bus-bays.js';
import {ORGANIC_CITY,organicWidthAt,organicRoads,organicWalks} from './planning/organic-plan.js';
import {initOrganicRuntime,disposeOrganicRuntime,setOrganicLaneNetwork} from './planning/organic-runtime.js';
import {createOrganicTerrain} from './planning/organic-terrain.js';
import {createOrganicRoads,organicRoadRibbon} from './planning/organic-roads.js';
import {streamBudget,createDistrictStream,CITY_CHUNK_METRES} from './streaming-policy.js';
import {buildOrganicLaneNetwork,createOrganicTraffic} from './planning/organic-lane-network.js';
import backlotData from './planning/organic-backlot-data.json' with {type:'json'};
import architectureData from './planning/organic-architecture-data.json' with {type:'json'};
import {METRO_LOOP,METRO_STATIONS,METRO_ACCESS_PATHS} from './metro-network.js';
import metroProtected from './planning/metro-station-ground-protected.json' with {type:'json'};
import {planOrganicStreetDetails,createOrganicStreetDetails,trafficSignalObstacles} from './organic-street-details.js';
import {projectWorldUV,cityRoadPBR,originalPaverPBR} from './road-materials.js';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DISTRICTS, CONTACT, LAUNCH, ROAD_LINKS, roadDistance, distanceToPad } from './flight.js';
import { districtProjects } from './projects.js';
import { createCityDetails,createCampaignFacadePlanner,ORGANIC_LANDMARKS } from './city-details.js';
import {planTechPark,createTechPark} from './tech-park.js';
import {surveyPlacement,planDistrictGallery,planDistrictMarker,planSurveyedLamps,planFictionalHome,LAMP_BOUNDS} from './organic-placement.js';
import {createSurveyedStreetLamps} from './organic-street-lamps.js';
import {createFictionalPunjabHome} from './fictional-punjab-home.js';
import {createCityLife} from './city-life.js';
import {createPhase5LocalLife,LOCAL_LIFE_BUDGETS} from './phase5-local-life.js';
import {planCoastalBeach} from './coastal-beach-layout.js';
import {createCoastalBeach} from './coastal-beach.js';
import {planCoastalVilla} from './coastal-villa-layout.js';
import {createCoastalVilla} from './coastal-villa.js';
import {cutEstateTerrain} from './estate-garage.js';
import {aabb} from './collision.js';
import {createOldBazaar,createBazaarFrontage,OLD_BAZAAR_COLLIDERS} from './old-bazaar.js';
import {createDowntown,downtownColliders,loadDowntownHDR} from './downtown.js';
import {planDowntownStreetFurniture} from './downtown-street-furniture.js';
import {roadSegment,roadRoutes,districtStreetRoutes,streetWidthAt,samplePath,slicePath,nearestPathPoint,junctionApproach,JUNCTION_RADIUS,closestRoad} from './traffic-paths.js';
import {decorationSpans,isDecorationAllowed,streetJunctions} from './street-junctions.js';
import {makeTransportInfrastructure} from './transport.js';
import {roadRibbon,roadStrip,gradedRoadRibbon,profiledRoadRibbon} from './road-ribbon.js';
import {createCityInfill} from './city-infill.js';
import {planInfillBuilding} from './infill-layout.js';
import {AVENUE,isAvenueRoad,inAvenueFootprint,toLocal,toWorld,LAMP_PLACEMENTS} from './avenue/layout.js';
import {createCityLighting} from './city-lighting.js';
import {createRainField} from './rain-field.js';
import {createCampaignBalloon} from './campaign-balloon.js';
import {createPalmAvenue,createAvenueRoad} from './palm-avenue.js';
import {createGreeneryAssets,createGreeneryLayer} from './greenery.js';
import {createGrassLayer,grassMeshHeight} from './grass-detail.js';
import {createHarvestCourtyard} from './harvest-courtyard.js';
import {createForestVegetation,FOREST_PLANT_DIMENSIONS} from './forest-vegetation.js';
import {planLegacyCivicPalms} from './civic-palm-clearance.js';
import {planUpperRiparian,createUpperRiparianGround} from './upper-riparian.js';
import {createForestCabin} from './forest-cabin.js';
import {planOrganicLandscape} from './planning/organic-landscape-layout.js';
import {citySurface} from './surface-shaders.js';
import {createWaterSurface} from './water-surface.js';
import {createGroundPBR} from './ground-materials.js';
import {loadPureSky} from './sky-light.js';
import {loadCumulusPanorama,createDistantVista} from './environment-vista.js';
import {scenicRenderGraph,MOUNTAIN_ROADS,mountainRoadHit,planMountainForest,FOREST_CABIN_SITE} from './planning/mountain-geography.js';
import {MOODS as SUNS,tierBudget,moodFor,environmentAzimuth,shadowNormalBias,supportsReflection,makeVisualReadability,shouldRefreshSelection,createTrafficContacts,createTrafficHeadlights} from './visual-quality.js';
import logoUrl from '../identity/category-all-dark.svg';
const V=(...a)=>new T.Vector3(...a);
const rnd=(n)=>{const v=Math.sin(n*127.1+31.17)*43758.5453;return v-Math.floor(v)};
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{let t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function hdr(renderer,preset,size=128){
 const w=size,h=size/2,data=new Float32Array(w*h*4),storm=preset.storm||0,cloud=new T.Color(preset.fogColor||preset.fog),up=new T.Color(preset.sky).lerp(cloud,storm*.72),hor=new T.Color(preset.horizon).lerp(cloud,storm),sun=V(...preset.dir).normalize();
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const phi=(i/w-.5)*2*Math.PI,theta=(j/h-.5)*Math.PI,n=V(Math.cos(theta)*Math.cos(phi),Math.sin(theta),Math.cos(theta)*Math.sin(phi));
   const t=smooth(-.12,.70,n.y),hot=Math.pow(Math.max(0,n.dot(sun)),700)*35*(1-storm)*(1-storm),halo=Math.pow(Math.max(0,n.dot(sun)),22)*1.35*(1-storm),below=n.y<0?.25:1,k=(j*w+i)*4;
   for(const [c,a,b] of [[0,hor.r,up.r],[1,hor.g,up.g],[2,hor.b,up.b]])data[k+c]=(mix(a,b,t)*below+hot+halo*(c===2?.58:1))*(preset.sky===SUNS.night.sky?.44:1);
   data[k+3]=1;
 }
 const texture=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);texture.mapping=T.EquirectangularReflectionMapping;texture.needsUpdate=true;
 let generator;try{generator=new T.PMREMGenerator(renderer);return generator.fromEquirectangular(texture)}finally{texture.dispose();generator?.dispose()}
}
export function buildScene(renderer,textures,logo,lite,{deferHDR=false,laneCache=null,campusPrototype=false,streetPlanAudit=null}={}){
 let hdrRequested=!deferHDR&&!lite;const reflectionSupported=supportsReflection(renderer);let hdrEnabled=hdrRequested&&reflectionSupported;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.15,3800);scene.background=new T.Color('#93a7b3');scene.fog=new T.FogExp2('#e8b4a1',.0018);
 const skyUniform={top:{value:new T.Color()},horizon:{value:new T.Color()},haze:{value:new T.Color()},sun:{value:V(0,1,0)},night:{value:0},warm:{value:1},weather:{value:0},clock:{value:0},hdrSky:{value:null},hdrMix:{value:0},hdrRotation:{value:0},hdrExposure:{value:.72},cumulusMap:{value:null},cumulusReady:{value:0},detail:{value:lite?0:2}};
 const atmosphere=createAtmosphericEffects(scene,{tier:lite?'low':'high',sun:skyUniform.sun,night:skyUniform.night,weather:skyUniform.weather,warm:skyUniform.warm});
 const sky=new T.Mesh(new T.SphereGeometry(3100,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyUniform,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec3 p;uniform vec3 top,horizon,haze,sun;uniform float night,warm,weather,clock,hdrMix,hdrRotation,hdrExposure,detail,cumulusReady;uniform sampler2D hdrSky,cumulusMap;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 float fbm(vec2 p){return n(p)*.52+n(p*2.03)*.27+n(p*4.13)*.14+n(p*8.1)*.07;}
 void main(){vec3 d=normalize(p);float h=smoothstep(-.04,mix(.40,.72,max(warm,night)),d.y);vec3 c=mix(horizon,top,h);
 if(hdrMix>0.01){vec2 uv=vec2(fract((atan(d.z,d.x)+hdrRotation)*.159154943+.5),asin(clamp(d.y,-1.,1.))*.318309886+.5);vec3 photo=texture2D(hdrSky,uv).rgb*hdrExposure;float blend=hdrMix*smoothstep(-.03,.09,d.y);c=mix(c,photo,blend);}
 float a=max(0.,dot(d,sun));float clear=(1.-weather)*(1.-hdrMix);
 // Angular solar disc stays small; broad atmosphere glow remains separate.
 float solar=smoothstep(.999970,.999991,a);float glow=pow(a,18.)*.25+pow(a,70.)*.19;
 c+=mix(mix(vec3(.72,.79,.88),vec3(1.,.43,.16),warm),vec3(.31,.46,.72),night)*glow*clear*(1.-night*.82);
 c+=mix(mix(vec3(1.,.95,.85),vec3(1.,.79,.52),warm)*3.0,vec3(.65,.76,1.)*.65,night)*solar*clear;
 // Offline ray-integrated density/illumination, sampled once. No GPU
 // raymarch, cloud geometry or second atmosphere pass. Low uses a 512x256 map.
 if(cumulusReady>.5&&night<.5&&hdrMix<.5){
  vec2 uv=vec2(fract(atan(d.z,d.x)*.159154943+.5+clock*.00022),asin(clamp(d.y,-1.,1.))*.318309886+.5);
  vec4 vapour=texture2D(cumulusMap,uv);
  vec3 darkCloud=mix(vec3(.235,.33,.46),mix(horizon*.38,vec3(.23,.15,.14),.25),warm);
  vec3 lightCloud=mix(vec3(1.36,1.47,1.55),mix(vec3(.93,.65,.50),vec3(1.72,1.08,.63),pow(max(a,.0),3.)),warm);
  vec3 cumulus=mix(darkCloud,lightCloud,vapour.r);
  c=mix(c,cumulus,vapour.a*smoothstep(.018,.11,d.y)*(1.-weather*.50)*(1.-warm*.16));
 }else{
  // Analytic and actual sunset HDR retain the original sky fallback.
  vec2 q=d.xz/(.16+max(d.y,0.))*2.6+vec2(clock*.009,0);
  float cl=.48;if(detail>1.5)cl=fbm(q);else if(detail>.5)cl=n(q)*.66+n(q*2.03)*.34;float clouds=smoothstep(.43-weather*.21,.62,cl)*smoothstep(.025,.15,d.y);
  vec3 cloud=mix(horizon*1.14,vec3(.61,.66,.70),smoothstep(.1,.8,d.y));cloud=mix(cloud,vec3(.063,.083,.117),night);
  c=mix(c,cloud,clouds*(detail>.5?(.52+weather*.35):0.)*(1.-hdrMix*.90));
 }
 // The horizon shares actual scene fog colour, rather than a visibly different
 // grey sky strip. Low never samples a HDR texture; one compact cloud map.
 c=mix(c,haze,weather*.52);
 float airHorizonVisibility=smoothstep(-.025,.075,d.y);
 float stars=0.;if(detail>1.5&&night>.5&&d.y>.1)stars=step(.997,hash(floor(d.xz/(.04+d.y)*330.)));c+=stars*night*(1.-weather)*smoothstep(.1,.8,d.y)*.3;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 // Standard meshes blend fog after tone mapping/colour conversion. Match
 // only the existing horizon band; high sky, clouds, HDR and sun stay intact.
 if(airHorizonVisibility<1.)gl_FragColor.rgb=mix(linearToOutputTexel(vec4(haze,1.)).rgb,gl_FragColor.rgb,airHorizonVisibility);
 }`}));
 scene.add(sky);
 const hemi=new T.HemisphereLight('#f2e5df','#2a6876',1.55),key=new T.DirectionalLight('#ffd0a0',3.2);scene.add(hemi,key,key.target);
 key.castShadow=!lite;key.shadow.mapSize.set(lite?1024:2048,lite?1024:2048);Object.assign(key.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:.5,far:110});key.shadow.normalBias=shadowNormalBias(23,lite?1024:2048);key.shadow.bias=-.00020;key.shadow.radius=3;key.shadow.autoUpdate=false;key.shadow.needsUpdate=true;
 const mat=(color,roughness=.72,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const concrete=mat('#d5c9b5'),sand=mat('#dfc59c'),stone=mat('#72887e'),asphalt=mat('#575b5c'),white=mat('#f5ede0'),dark=mat('#192a33',.48,.3),steel=mat('#a2b6be',.28,.76),glass=mat('#4b8495',.16,.72),wood=mat('#9e6745'),green=mat('#3c754d'),leaf=mat('#417c40',.75),leaf2=mat('#679b49'),orange=mat('#ff5b26',.35,.32);
 const cityWet={value:0,detail:{value:lite?0:2},clock:{value:0}};citySurface(asphalt,'road',cityWet);citySurface(concrete,'concrete',cityWet);citySurface(glass,'glass',cityWet)
 const lit=new T.MeshStandardMaterial({color:'#ffe2a1',emissive:'#ffc164',emissiveIntensity:.4,roughness:.45});
 const windowMat=new T.MeshStandardMaterial({color:'#8fa8aa',emissive:'#ffd0a0',emissiveIntensity:.08,roughness:.27,metalness:.55});
 const instanceStream=createStaticInstanceStream(scene,{tier:lite?'low':'high',shadowActive:renderer=>!!renderer?.shadowMap?.enabled&&key.castShadow});
 // Detailed facade and surveyed lamp selections remain unchanged. Only exact
 // per-view GPU submission removes parts wholly outside the real frustum.
 const placementRenderStream=createStaticInstanceStream(scene,{tier:lite?'low':'high',shadowActive:renderer=>!!renderer?.shadowMap?.enabled&&key.castShadow,minInstances:1});
 const batches=new Map(),extraTextures=[],islands=[],baseDistricts=new Map(),padGroups=new Map(),colliders=new SceneColliderList(),cameraSolids=new SceneColliderList();let oldBazaar=null,foodDecoded=false,downtown=null,downtownFurniturePlan=null,closed=false,pureSky=null,pureSkyLoading=false;const frontageInstances=[],hdrPresets=new Map(),hdrLoading=new Set();
 const greeneryAssets=createGreeneryAssets();const avenueRoad=createAvenueRoad(lite,cityWet);const roadMaterial=cityRoadPBR(avenueRoad,asphalt,lite);const paving=mat('#dedbd2',.88,0),paver=originalPaverPBR();paving.map=paver.map;paving.normalScale.set(.53,.53);paving.userData.cityNearNormal=true;paving.aoMapIntensity=.45;let paverDetail=null;const setPaverTier=t=>{const on=t!=='low';if(paverDetail===on)return;const release=paverDetail===true&&!on;paverDetail=on;paving.normalMap=on?paver.normal:null;paving.roughnessMap=paving.aoMap=on?paver.arm:null;paving.needsUpdate=true;if(release){paver.normal.dispose();paver.arm.dispose()}if(on){paver.normal.needsUpdate=true;paver.arm.needsUpdate=true}};setPaverTier(lite?'low':'high');extraTextures.push(paver.map,paver.normal,paver.arm);citySurface(paving,'concrete',cityWet);const avenue=createPalmAvenue(scene,lite,colliders,greeneryAssets,cityWet);
 const staticRoot=new T.Group();scene.add(staticRoot);
 const streetLightPositions=LAMP_PLACEMENTS.map(p=>toWorld(p.x,p.z,3.7));
 // Removed secondary infill becomes open walkable ground. Retain exactly the
 // original flattening sequence/levels, not its collision or rendered building.
 const gradedLots=architectureData.lots.map(l=>({...l.bounds,y:l.building.y}));
 for(const l of architectureData.clearanceRemoved||[])gradedLots.splice(l.gradeOrder,0,{...l.bounds,y:l.y});
 const terrainProfile=initOrganicRuntime({plots:[...gradedLots,...backlotData.lots.map(l=>({...l.bounds,y:l.building.y}))],protectedBounds:[...architectureData.fixed,...metroProtected]});
 const organicLaneNetwork=buildOrganicLaneNetwork(ORGANIC_CITY,{widthAt:organicWidthAt,busBays:busBayData.busBays,cache:laneCache,cacheValidation:terrainProfile.cfg,isPaved:p=>{const w=terrainProfile.waterAt(p.x,p.z);return !w||p.y>=w.level+.42}});setOrganicLaneNetwork(organicLaneNetwork);const organicTraffic=createOrganicTraffic(organicLaneNetwork,{maxVehicles:36,lite});
 // Real gallery, poles and labels share a single surveyed physical placement source.
 const allSurveyedLots=[...architectureData.lots,...backlotData.lots],allLotColliders=[...architectureData.colliders,...backlotData.colliders];
 // Isolated, opt-in next-phase candidate. Canonical frozen release is the
 // default; the campus never mounts unless its physical survey succeeds.
 const campusSite=campusPrototype?planTechPark({graph:ORGANIC_CITY,lots:allSurveyedLots,fixed:[...architectureData.fixed,...metroProtected,...(architectureData.parks||[]).map(p=>p.bounds),...colliders],railPaths:[METRO_LOOP],accessPaths:METRO_ACCESS_PATHS,terrain:terrainProfile,busBays:busBayData.reservations,lanes:[...organicLaneNetwork.lanes,...organicLaneNetwork.turns]}):null;
 const campus=createTechPark(scene,campusSite,textures,{lite});
 const surveyedLots=campusSite?allSurveyedLots.filter(l=>!campusSite.replace.includes(l.id)):allSurveyedLots,retainedLotColliders=campusSite?allLotColliders.filter(l=>!campusSite.replace.includes(l.id)):allLotColliders;
 const campusReserves=campusSite?.reserve||[];
 if(campus)colliders.push(...campus.colliders);

 const scenicGraph=scenicRenderGraph(ORGANIC_CITY),urbanPlacementGraph={...ORGANIC_CITY,roads:scenicGraph.roads};
 const placementSurvey=surveyPlacement({graph:urbanPlacementGraph,lanes:[...organicLaneNetwork.lanes,...organicLaneNetwork.turns],railPaths:[METRO_LOOP],accessPaths:METRO_ACCESS_PATHS,fixed:[...architectureData.fixed,...retainedLotColliders,...campusReserves,...(architectureData.parks||[]).map(p=>p.bounds),...metroProtected,...colliders],terrain:terrainProfile,busBays:busBayData.reservations});
 const galleryPlans=new Map(),districtMarkers=new Map(),galleryVisibility=[];
 for(const zone of [LAUNCH,...DISTRICTS,CONTACT]){if(zone.id==='food'||zone.id==='tech')continue;
  const plan=planDistrictGallery(zone,districtProjects[zone.id]||[],placementSurvey,{terrain:terrainProfile});galleryPlans.set(zone.id,plan);galleryVisibility.push(...plan.viewReserves);
  for(const b of plan.placements)colliders.push({...b.bounds,id:b.id});
  const marker=planDistrictMarker(zone,placementSurvey,{terrain:terrainProfile});if(marker){districtMarkers.set(zone.id,marker);colliders.push({...marker.bounds,id:marker.id})}
 }
 // Protect the original street-facing campaigns' street-eye optical corridor against newly surveyed props.
 const campaignSurvey=createCampaignFacadePlanner({graph:ORGANIC_CITY,lots:surveyedLots,fixed:[...architectureData.fixed,...campusReserves],colliders:retainedLotColliders});
 for(const zone of DISTRICTS)for(const m of campaignSurvey.select(zone,districtProjects[zone.id]||[]).mounts){const e=m.eye;galleryVisibility.push({minX:Math.min(e.x,m.x)-.45,maxX:Math.max(e.x,m.x)+.45,minZ:Math.min(e.z,m.z)-.45,maxZ:Math.max(e.z,m.z)+.45})}
 for(const v of galleryVisibility)placementSurvey.add(v);
 const homeSite=planFictionalHome(ORGANIC_CITY,DISTRICTS.find(d=>d.id==='village'),placementSurvey,{terrain:terrainProfile}),fictionalHome=createFictionalPunjabHome(scene,homeSite,{lite});if(homeSite)colliders.push({...homeSite.bounds,id:homeSite.id});
 const lampPlan=planSurveyedLamps(ORGANIC_CITY,placementSurvey,{terrain:terrainProfile,existing:LAMP_PLACEMENTS.map(p=>toWorld(p.x,p.z,p.y))});
 const surveyedLamps=createSurveyedStreetLamps(scene,lampPlan,{lite,registerBatch:mesh=>placementRenderStream.add(mesh,{capacity:true})});for(const p of lampPlan.placements){colliders.push({...p.poleBounds,id:p.id});streetLightPositions.push({x:p.x,y:p.y+LAMP_BOUNDS.headY,z:p.z})}
 // Authored Bazaar/Downtown get a small urban sign only where a real clear
 // street-side parcel survives the actual road, storefront and lamp survey.
 // Existing gallery sightlines were registered before this step.
 const authoredLampBounds=lampPlan.placements.map(p=>p.bounds),authoredMarkerSurvey={...placementSurvey,occupied:[...placementSurvey.occupied,...authoredLampBounds],fit:(box,opts={})=>placementSurvey.fit(box,{...opts,extra:[...(opts.extra||[]),...authoredLampBounds]})};
 for(const zone of DISTRICTS.filter(z=>z.id==='food'||z.id==='tech')){const marker=planDistrictMarker(zone,authoredMarkerSurvey,{terrain:terrainProfile,width:1.8});if(marker){districtMarkers.set(zone.id,marker);colliders.push({...marker.bounds,id:marker.id})}}



 // Original 256px periodic soil/turf PBR; measured terrain geometry and
 // biome vertex colours stay unchanged. Low binds the albedo only.
 const groundPBR=createGroundPBR({tier:lite?'low':'high'}),groundTex=groundPBR.map;

 const shadowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(14,26,29,.52)');g.addColorStop(.35,'rgba(14,26,29,.27)');g.addColorStop(1,'rgba(14,26,29,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);extraTextures.push(t);return t})();
 function mesh(g,m,p,x=0,y=0,z=0,cast=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast&&!lite;o.receiveShadow=!lite;p.add(o);return o}
 function box(w,h,d,m,p,x=0,y=0,z=0){return mesh(new T.BoxGeometry(w,h,d),m,p,x,y,z)}
 function cyl(r1,r2,h,m,p,x=0,y=0,z=0,n=40){return mesh(new T.CylinderGeometry(r1,r2,h,n),m,p,x,y,z)}
 function ring(r,w,m,p,x=0,y=0,z=0){const o=mesh(new T.TorusGeometry(r,w,6,64),m,p,x,y,z,false);o.rotation.x=-Math.PI/2;return o}
 function shade(p,x,z,w,h=w,y=.035){const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.75}),p,x,y,z,false);o.rotation.x=-Math.PI/2;return o}
 function label(text,color='#fff3e0',bg='#152a35'){
  const c=document.createElement('canvas');c.width=640;c.height=144;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,640,144);ctx.font='bold 60px Arial';ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,320,72,615);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;extraTextures.push(t);return t;
 }
 function palm(p,x,z,seed=1){
  const h=2.9+rnd(seed)*1.3;const shadow=shade(p,x,z,3.1,2.3);shadow.name='legacy-civic-palm-'+seed+'-shadow';
  const trunk=cyl(.095,.19,h,wood,p,x,h/2,z,8);trunk.rotation.z=.13*(rnd(seed+3)-.5);
  const crown=new T.Group();crown.position.set(x,h,z);p.add(crown);
  for(let i=0;i<7;i++){
   const a=i*2*Math.PI/7+rnd(seed)*1.5,points=[],indices=[],verts=[];
   for(let k=0;k<=7;k++){const t=k/7,r=t*1.85,y=.72*Math.sin(t*Math.PI)-.77*t*t,w=.27*Math.sin(Math.PI*t);for(const s of [-1,1])verts.push(Math.cos(a)*r+Math.sin(a)*w*s,y,Math.sin(a)*r-Math.cos(a)*w*s);if(k<7){const j=k*2;indices.push(j,j+1,j+2,j+1,j+3,j+2)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();mesh(g,i%2?leaf:leaf2,crown);
  }
 }
 leaf.side=leaf2.side=T.DoubleSide;
 function tower(p,x,z,w,d,h,tint=glass,seed=0){
  p.updateWorldMatrix(true,false);const center=p.localToWorld(V(x,h/2,z));colliders.push(aabb(center.x,center.y,center.z,w,h,d));
  shade(p,x,z,w*2,d*2);box(w,h,d,tint,p,x,h/2,z);
  box(w+.14,.21,d+.14,white,p,x,h+.1,z);
  for(let y=.65;y<h-.2;y+=.76){
   box(w+.06,.10,d+.06,concrete,p,x,y,z);
   if(!lite){box(w*.79,.31,.035,windowMat,p,x,y+.28,z+d/2+.024);box(.035,.31,d*.79,windowMat,p,x+w/2+.024,y+.28,z)}
  }
  for(const side of [-1,1])box(.09,h,.10,steel,p,x+side*(w/2-.12),h/2,z+d/2+.034);
 }
 function board(p,item,x,z,w=4.7,h=4.1){
  shade(p,x,z,w*1.4,2.8);
  box(w+.22,h+.35,.48,dark,p,x,h/2+.32,z);
  box(w+.55,.11,.83,steel,p,x,h+.53,z);
  box(w+.58,.14,.96,stone,p,x,.17,z);
  const tex=textures.get(item.id)||label(item.name,'#242e50','#d1d5ff'),aspect=(tex.image.width||640)/(tex.image.height||144);
  const aw=Math.min(w-.16,(h-.16)*aspect),ah=aw/aspect;
  const artwork=mesh(new T.PlaneGeometry(aw,ah),new T.MeshBasicMaterial({map:tex}),p,x,h/2+.31,z+.252,false);artwork.name='District gallery artwork '+item.id;if(textures.has(item.id))artwork.userData.campaignPoster=item.id;
  const title=label(item.name);mesh(new T.PlaneGeometry(w,.40),new T.MeshBasicMaterial({map:title}),p,x,.45,z+.256,false);
 }
 function createArrivalContext(d){
  // Non-rendering anchor keeps launch / district travel and project panels
  // compatible. The street underneath remains actual surveyed road/terrain.
  // No floating disc, airport H, rings, beacons or elevated floor overlay.
  const p=new T.Group();p.name='District arrival context '+d.id;p.position.set(d.x,0,d.z);p.userData={districtArrival:d.id,logicalOnly:d!==LAUNCH};scene.add(p);padGroups.set(d.id,p);
  // Central Square remains the original real rectangular civic plaza, not an
  // airport landing platform. The actual ground disc was decorative only.
  if(d===LAUNCH){box(47,.10,47,concrete,p,0,-.025,0);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(Math.abs(i)+Math.abs(j)>1)box(.8,.05,.8,stone,p,i*8,.055,j*8);batchPart(p)}
 }
 function district(d,r=12){
  const p=new T.Group();p.name='District base '+d.id;p.position.set(d.x,0,d.z);scene.add(p);islands.push({x:d.x,z:d.z,r});
  const accent=mat(d.color,.42,.35);
  const marker=districtMarkers.get(d.id);if(marker){const holder=new T.Group(),w=marker.width??5;holder.name='District wayfinding '+d.id;holder.position.set(marker.x-d.x,marker.y,marker.z-d.z);holder.rotation.y=marker.yaw;p.add(holder);mesh(new T.PlaneGeometry(w-.23,.58),new T.MeshBasicMaterial({map:label(d.name.toUpperCase(),'#f5ebd7','#263a3a')}),holder,0,.91,.116,false);box(w-.10,.72,.20,dark,holder,0,.91,0);box(w-.22,.056,.21,accent,holder,0,.58,0);for(const x of [-w*.41,w*.41])box(.12,.55,.20,steel,holder,x,.28,0);}

  if(d.id==='food'){
   oldBazaar=createOldBazaar(scene,textures,lite,d);
   oldBazaar.ready?.then(r=>{foodDecoded=!!r;if(r&&!closed)r.getObjectByName('original-glb-instanced-street')?.traverse(o=>instanceStream.add(o))}).catch(e=>console.warn('Old Bazaar asset load',e?.message));
   batchPart(p);baseDistricts.set(d.id,p);return p;
  }

  if(d.id==='tech'){downtown=createDowntown(scene,textures,lite,d,water.material,cityWet,{furniturePlan:downtownFurniturePlan,registerFurniture:b=>colliders.push(...b),sharedRoad:roadMaterial.material,sharedPaving:paving,greeneryAssets});downtown.setRenderTier(quality);downtown.ready.catch(e=>console.warn('Downtown preview asset:',e?.message));batchPart(p);baseDistricts.set(d.id,p);return p;}
  // Legacy radial palms/poles are superseded by graph-surveyed actual greenery and street lamps.
  const items=districtProjects[d.id]||[];

  if(items.length){
    for(const f of galleryPlans.get(d.id)?.placements||[]){const holder=new T.Group();holder.name='Surveyed gallery '+f.item.id;holder.position.set(f.x-d.x,f.y,f.z-d.z);holder.rotation.y=f.yaw;p.add(holder);board(holder,f.item,0,0,f.w,f.h);}
    // Each district has its own architectural palette and profile.
    if(d.id==='food'){for(const s of [-1,1]){box(2.4,.2,4.3,accent,p,s*8.4,3.15,-.9);for(const dz of [-2,1])cyl(.11,.15,3.05,wood,p,s*8.4,1.5,dz,10);box(2,.65,1.3,wood,p,s*8.4,.35,-.9)}}
    if(d.id==='beauty'){for(const s of [-1,1]){cyl(1.5,1.65,.25,accent,p,s*8.2,.13,-1);cyl(.91,1.25,3.7,white,p,s*8.2,1.85,-1,32);cyl(1.21,1.2,.2,accent,p,s*8.2,3.76,-1)}}
    if(d.id==='tech'){}
    if(d.id==='drinks'){for(const s of [-1,1]){cyl(1.21,1.46,4.9,accent,p,s*8.0,2.45,-1,32);for(let j=0;j<5;j++)ring(1.23,.065,steel,p,s*8,1+j*.8,-1);cyl(1.2,1.4,.22,dark,p,s*8,5,-1)}}
    if(d.id==='studio'){}
  } // Existing surveyed urban signs and real venues provide wayfinding; no ground H or logo decal.
  
  batchPart(p);baseDistricts.set(d.id,p);return p;
 }
 function batchPart(p){
  collectCameraVisualSolids(p,cameraSolids,{prefix:p.name||'district'});p.updateMatrixWorld(true);const inverse=p.matrixWorld.clone().invert(),entries=new Map(),remove=[];
  p.traverse(o=>{if(!o.isMesh||o.material.transparent||o.material.map||!o.geometry.attributes.uv)return;const k=o.material.uuid+'-'+o.castShadow;const e=entries.get(k)||{m:o.material,cast:o.castShadow,geoms:[]};const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));e.geoms.push(g);entries.set(k,e);remove.push(o)});
  remove.forEach(o=>{o.removeFromParent();o.geometry.dispose()});for(const e of entries.values()){const g=mergeGeometries(e.geoms,false);e.geoms.forEach(x=>x.dispose());if(g){const mesh=new T.Mesh(g,e.m);mesh.castShadow=e.cast;mesh.receiveShadow=!lite;p.add(mesh)}}
 }
 const anchors=[LAUNCH,...DISTRICTS,CONTACT],baseStream=createDistrictStream(anchors,baseDistricts,d=>district(d,d===LAUNCH?22:d===CONTACT?50:51));
 for(const d of anchors)createArrivalContext(d);
 district(LAUNCH,22);
 // Existing physical legacy road links keep an inexpensive source-grade strip and
 // building silhouette until the real authored district has entered streaming range.
 // These visual proxies are NOT added to the exact vehicle grounding sampler.
 const authoredFallbacks=new Map();
 const makeAuthoredFallback=(id,boxes)=>{
  const root=new T.Group();root.name='Distant authored district '+id;scene.add(root);
  const parts=[],material=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:0}),tint=new T.Color(id==='food'?'#bdab8d':'#859b9f');
  for(const b of boxes){const w=b.maxX-b.minX,d=b.maxZ-b.minZ,h=b.maxY-b.minY;if(w<2.7||d<2.7||h<3.4)continue;
   const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2,body=.91*h;
   const part=(g,c)=>{const colors=new Float32Array(g.attributes.position.count*3);for(let i=0;i<colors.length;i+=3)colors.set([c.r,c.g,c.b],i);g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g)};
   for(const [bw,bh,bd,y,c] of [[w*.982,body,d*.982,b.minY+body/2,tint],[w*.82,.09*h,d*.82,b.maxY-.045*h,tint.clone().multiplyScalar(.84)]]){
    const g=new T.BoxGeometry(bw,bh,bd);g.translate(x,y,z);part(g,c);
   }
   // All four facades remain legible from any approach, even before the
   // original project-containing district is decoded. Windows use cheap
   // planar geometry rather than columns of decorative cuboids.
   const floors=Math.max(1,Math.min(22,Math.floor(body/(id==='tech'?1.9:2.75)))),fh=body/floors;
   for(let f=0;f<floors;f++){
    const y=b.minY+(f+.54)*fh;
    for(let face=0;face<4;face++){
     const along=face%2===0?w:d,n=Math.max(2,Math.min(9,Math.round(along/(id==='tech'?1.45:1.85)))),step=along*.89/n;
     for(let j=0;j<n;j++){
      const g=new T.PlaneGeometry(step*.73,fh*.64),a=-along*.445+(j+.5)*step,angle=face*Math.PI/2;g.rotateY(angle);
      g.translate(x+Math.sin(angle)*(w*.492+.025)+Math.cos(angle)*a,y,z+Math.cos(angle)*(d*.492+.025)-Math.sin(angle)*a);
      const glass=new T.Color((j+f*3+face*7)%9===0?'#d2bd92':id==='tech'?'#354b57':'#485b60');part(g,glass);
     }
    }
   }
  }
  if(parts.length){const geo=mergeGeometries(parts,false),o=new T.Mesh(geo,material);o.name='Measured distant envelope '+id;root.add(o);}else material.dispose();parts.forEach(g=>g.dispose());
  const roads=ORGANIC_CITY.roads.filter(r=>id==='food'?(r.authored&&r.id.includes('bazaar')||r.id==='existing-bazaar-launch-tie'):r.authored&&r.id.includes('downtown'));
  for(const r of roads){const end=r.id==='existing-bazaar-launch-tie'?Math.max(.01,r.path.length-1):r.path.length,g=organicRoadRibbon(r,0,end,{raise:-.001,depth:.035});if(g){const o=new T.Mesh(g,roadMaterial.material);o.name='Distant original road '+r.id;root.add(o)}}
  authoredFallbacks.set(id,root);return root;
 };
 const foodZone=DISTRICTS.find(d=>d.id==='food'),techZone=DISTRICTS.find(d=>d.id==='tech');
 const oldBazaarBounds=OLD_BAZAAR_COLLIDERS.map(b=>({...b,minX:b.minX+foodZone.x,maxX:b.maxX+foodZone.x,minZ:b.minZ+foodZone.z,maxZ:b.maxZ+foodZone.z}));
 const downtownBounds=downtownColliders(techZone);
 makeAuthoredFallback('food',oldBazaarBounds);makeAuthoredFallback('tech',downtownBounds);
 // One geographic road network. Continuous world-coordinate ribbons use the exact shared route source.
 function ribbon(geometry,material){if(!geometry)return null;return mesh(geometry,material,staticRoot,0,0,0,false)}
 function bridge(a,b,width=13.5){
   const route=roadSegment(a,b);if(!route)return;const p=route.path,l=p.length,approach=junctionApproach(route),from=approach.start,oldBazaarJoin=a.id==='launch'&&b.id==='food'?nearestPathPoint({x:0,z:-85.5},p).along:l,to=Math.min(oldBazaarJoin,l-approach.end);
   if(isAvenueRoad(a,b)){
    // Retain Palm Avenue's exact 39m PBR section and the unaltered connector centreline.
    const breakAt=a.id==='tech'?AVENUE.length:l-AVENUE.length;
    ribbon(roadStrip(p,0,breakAt,width,0,.058,.035),a.id==='tech'?avenueRoad.material:asphalt);
    ribbon(roadStrip(p,breakAt,l,width,0,.058,.035),a.id==='tech'?asphalt:avenueRoad.material);
   }else if(oldBazaarJoin<l-.1)ribbon(roadStrip(p,0,oldBazaarJoin,width,0,.058,.035),asphalt);else ribbon(roadRibbon(p,width,0,.058,.035),asphalt);
   for(const side of [-1,1]){
    for(const [start,end] of decorationSpans(route,from,to,side*(width/2+1.12),2.05))ribbon(roadStrip(p,start,end,2.05,side*(width/2+1.12),.153,.13),paving);
    for(const [start,end] of decorationSpans(route,from,to,side*(width/2+.04),.18))ribbon(roadStrip(p,start,end,.18,side*(width/2+.04),.183,.13),stone);
   }
   const inAvenue=d=>isAvenueRoad(a,b)&&(a.id==='tech'?d<AVENUE.length:d>l-AVENUE.length);
   for(let d=Math.max(from+2,4);d<to-3;d+=7){
    if(inAvenue(d)||!isDecorationAllowed(route,d,0,.14,true))continue;ribbon(roadStrip(p,d-1.5,d+1.5,.14,0,.079,.018),white)
   }
   // Crosswalks outside the shared approach apron, before autonomous cars enter their reserved lanes.
   for(const d of [route.trimStart===0?22.5:null,route.trimEnd===0?l-22.5:null]){
    if(d===null||d<1.2||d>l-1.2||inAvenue(d)||!isDecorationAllowed(route,d,0,1.8,true))continue;
    for(let side=-5;side<=5;side+=1.1)ribbon(roadStrip(p,d-.9,d+.9,.6,side,.082,0),white)
   }
   for(let d=Math.max(from+1,14);d<to-2;d+=24){
    if(inAvenue(d))continue;
    const q=samplePath(p,d),yaw=Math.atan2(q.dx,q.dz);
    for(const side of [-1,1]){
     const offset=side*(width/2+1.2),x=q.x+q.dz*offset,z=q.z-q.dx*offset;if(!isDecorationAllowed(route,d,offset,.3))continue;
     box(.13,3,.13,steel,staticRoot,x,1.57,z);const lamp=box(.45,.10,.26,lit,staticRoot,x,3.12,z);lamp.rotation.y=yaw;streetLightPositions.push({x,y:3.12,z});
     colliders.push(aabb(x,1.5,z,.16,3,.16))
    }
   }
 }
 // V2 shared physical transport graph: one source for render, lanes, junctions, walking and map.
 // Retain only existing authored asset surfaces explicitly identified by the road renderer.
 const yellow=mat('#e4bc64'),roadConstraints=[...colliders,...architectureData.fixed.filter(b=>!String(b.id).includes('landing')&&b.id!=='central civic plaza')];
 const transport=createOrganicRoads(scene,scenicGraph,{asphalt,concrete,stone,white,steel,yellow,paver:paving,median:concrete,avenueRoad},roadConstraints,{lite,railPaths:[METRO_LOOP],terrain:terrainProfile,busBays:busBayData.busBays});
 // Keep the original 292-road source stats semantics; five independent
 // manually drivable rural roads are a real rendered addition, not NPC lanes.
 transport.stats.totalRoutes=transport.stats.routes;transport.stats.scenicRoutes=MOUNTAIN_ROADS.length;transport.stats.routes=ORGANIC_CITY.roads.length;
 transport.stats.totalRendered=transport.stats.rendered;const scenicIds=new Set(MOUNTAIN_ROADS.map(r=>r.id));
 transport.stats.scenicSegments=transport.stats.roadSegments.filter(r=>scenicIds.has(r.id));transport.stats.roadSegments=transport.stats.roadSegments.filter(r=>!scenicIds.has(r.id));transport.stats.rendered-=transport.stats.scenicSegments.length;
 colliders.push(...transport.colliders);const busBays=createOrganicBusBays(scene,busBayData.busBays,{asphalt,paving,kerbMaterial:stone,markingMaterial:yellow});
 // Only surveyed architectural footprints belong in the city. The former
 // decorative 42-position ring placed bare isolated cubes in playable terrain;
 // continuous forest, hills and coastline now provide the real backdrop.
 const organicPlots=surveyedLots;
 const instance=(geo,material,list)=>{if(!list.length)return;const o=new T.InstancedMesh(geo,material,list.length),m=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();for(let i=0;i<list.length;i++){const row=list[i];m.compose(v.set(row[0],row[1],row[2]),q,s.set(row[3],row[4],row[5]));o.setMatrixAt(i,m)}o.castShadow=!lite;o.receiveShadow=!lite;scene.add(o);return o};
 const infillPlacements=organicPlots.map(l=>l.building);
 colliders.push(...retainedLotColliders);
 const infillInstances=createCityInfill(scene,infillPlacements,lite,{deferKits:true,registerDetailedBatch:mesh=>placementRenderStream.add(mesh,{capacity:true})});frontageInstances.push(infillInstances);

 const beachPlan=planCoastalBeach(placementSurvey,terrainProfile),beach=createCoastalBeach(scene,beachPlan,terrainProfile,greeneryAssets,{lite});colliders.push(...beachPlan.solid);
 const villaSite=planCoastalVilla({graph:ORGANIC_CITY,terrain:terrainProfile,survey:placementSurvey,colliders}),villa=createCoastalVilla(scene,villaSite,terrainProfile,greeneryAssets,{lite,textures,onMooredObstacle:b=>{if(!closed)colliders.push(b)}});if(villa)colliders.push(...villa.solids);const villaReserves=villaSite?.reserves||[];
 const landscape=planOrganicLandscape({graph:urbanPlacementGraph,terrain:terrainProfile,
  blockers:[...architectureData.fixed,...campusReserves,...colliders,...beachPlan.reserves,...villaReserves,...galleryVisibility,...(busBayData.reservations||[]),{minX:-95,maxX:-25,minZ:90,maxZ:150}],
  railPaths:[METRO_LOOP],accessPaths:METRO_ACCESS_PATHS,
  courtyards:organicPlots.filter(l=>l.courtyard).map(l=>l.courtyard),parkPlots:architectureData.parks||[]});
 const {sites:treeSites,detail:treeDetails}=landscape;
 // Low-cost distant silhouettes, terrain-aligned and irregular crowns rather than a floating block.
 const trunkGeo=new T.CylinderGeometry(.13,.2,1,7);
 const crowns=[[-.46,.06,.1,1.1,.82,.93],[.36,.13,-.4,1.12,.91,.92],[.15,.32,.48,1,.82,1]];
 const parts=crowns.map(([x,y,z,sx,sy,sz])=>{const g=new T.IcosahedronGeometry(1,1);g.scale(sx,sy,sz);g.translate(x,y,z);return g});
 const crownGeo=mergeGeometries(parts);parts.forEach(g=>g.dispose());
 const treeRows=(list,kind)=>list.map(p=>{const height=(p.kind==='palm'?8.4:7.9)*p.scale,canopy=(p.kind==='palm'?2.7:3.3)*p.scale;
  return kind==='trunk'?[p.x,p.y+height*.30,p.z,p.scale*1.6,height*.6,p.scale*1.6]:
  [p.x,p.y+height*.72,p.z,canopy,canopy*.74,canopy]});
 const fallbackTrunks=instance(trunkGeo,wood,treeRows(treeSites,'trunk'));
 const fallbackCrowns=instance(crownGeo,leaf,treeRows(treeSites,'crown'));
 if(fallbackTrunks){fallbackTrunks.name='generic-tree-fallback-trunk';instanceStream.add(fallbackTrunks)}if(fallbackCrowns){fallbackCrowns.name='generic-tree-fallback-crown';instanceStream.add(fallbackCrowns)}
 function syncStreetTreeFallback(selected){
  const remaining=treeSites.filter(p=>!selected.has(p.id)),m=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
  for(const [mesh,kind] of [[fallbackTrunks,'trunk'],[fallbackCrowns,'crown']]){if(!mesh)continue;
   treeRows(remaining,kind).forEach((p,i)=>mesh.setMatrixAt(i,m.compose(v.set(p[0],p[1],p[2]),q,s.set(p[3],p[4],p[5]))));
   mesh.count=remaining.length;mesh.visible=remaining.length>0;if(remaining.length){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.computeBoundingBox()}}
 }
 // Trunk-only obstacles follow terrain slope; foliage remains a non-solid overhang.
 for(const p of treeDetails)colliders.push(aabb(p.x,p.y+1.6,p.z,.38,3.2,.38));
 const cityGreenery=createGreeneryLayer(scene,greeneryAssets,treeDetails,{kind:'city',lite,onSelection:syncStreetTreeFallback});
 // Small stalls and trees at central square approach, not on the roadway.
 const civicPalmSurvey=planLegacyCivicPalms(placementSurvey);for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,x=Math.cos(a)*25,z=Math.sin(a)*25;box(2.3,1.2,1.6,wood,staticRoot,x,.6,z);box(2.7,.14,2,orange,staticRoot,x,2.3,z);for(const s of [-1,1])box(.08,2.1,.08,steel,staticRoot,x+s,1.2,z);}for(const p of civicPalmSurvey.accepted)palm(staticRoot,p.x,p.z,p.i);
 // Batch all static opaque pieces, keeping the real artwork and contact shadows intact.
 collectCameraVisualSolids(staticRoot,cameraSolids,{prefix:'static-city'});staticRoot.updateMatrixWorld(true);
 const list=[];staticRoot.traverse(o=>{if(o.isMesh&&!o.material.transparent){const k=o.material.uuid+'-'+o.castShadow;const b=batches.get(k)||{m:o.material,cast:o.castShadow,geometries:[]};const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(o.material===asphalt)projectWorldUV(g,4);else if(o.material===paving)projectWorldUV(g,2.4);b.geometries.push(g);batches.set(k,b);list.push(o)}});
 for(const o of list){o.removeFromParent();o.geometry.dispose()}
 for(const b of batches.values()){const g=mergeGeometries(b.geometries,false);b.geometries.forEach(v=>v.dispose());if(g){const o=new T.Mesh(g,b.m);o.castShadow=b.cast;o.receiveShadow=!lite;scene.add(o)}}
 // Shared physically motivated water, continuously matching this scene's sky.
 const waterSurface=createWaterSurface(skyUniform,lite),waterU=waterSurface.uniforms;
 const water=new T.Mesh(new T.PlaneGeometry(5200,5200),waterSurface.material);
 const organicTerrain=createOrganicTerrain(scene,ORGANIC_CITY,{profile:terrainProfile,lite,groundTexture:groundTex,waterMaterial:water.material,includeRetainedRiverSurface:false,lazyReservoir:true});
 const mountainDam=createMountainDamStructure(scene,terrainProfile,{lite});colliders.push(...mountainDam.solids);
 villa?.conformPavedSurfaces?.(organicTerrain.ground,organicTerrain.stats.grid);
 if(villa?.garage)villa.garage.terrainCut=cutEstateTerrain(organicTerrain,villa.site);
 createHarvestCourtyard(scene,(x,z)=>grassMeshHeight(organicTerrain.ground,organicTerrain.stats.grid,x,z));
 const terrainRenderStream=createStaticTriangleStream(organicTerrain.ground,{tier:lite?'low':'high',size:64});
 groundPBR.bind(organicTerrain.ground.material);citySurface(organicTerrain.ground.material,'terrain',cityWet);
 const distantVista=createDistantVista(scene,terrainProfile,{lite});
 // Actual surveyed rural roots follow the rendered terrain triangles. Extra
 // small foliage is non-solid and stays clear of the road and cabin pad.
 const forestTrees=planMountainForest(terrainProfile).map(p=>({...p,y:grassMeshHeight(organicTerrain.ground,organicTerrain.stats.grid,p.x,p.z)??p.y}));
 const forestUnder=[];
 const cabinDist=(x,z)=>Math.hypot(Math.max(FOREST_CABIN_SITE.minX-x,x-FOREST_CABIN_SITE.maxX,0),Math.max(FOREST_CABIN_SITE.minZ-z,z-FOREST_CABIN_SITE.maxZ,0));
 for(const [i,p] of forestTrees.entries())for(let j=0;j<2;j++){
  const angle=(i*2.399963+j*2.7),radius=1.4+(i%5)*.43,x=p.x+Math.cos(angle)*radius,z=p.z+Math.sin(angle)*radius;
  if(terrainProfile.waterAt(x,z,1.1)||cabinDist(x,z)<1.8||(mountainRoadHit(x,z)?.edge??Infinity)<1.65)continue;
  const y=grassMeshHeight(organicTerrain.ground,organicTerrain.stats.grid,x,z);if(!Number.isFinite(y))continue;
  forestUnder.push({id:'mountain-under-'+i+'-'+j,x,y,z,yaw:angle,kind:(i+j)%3===0?'shrub':'fern',scale:.75+((i*13+j*5)%19)/42});
 }
 const damSceneryPlan=planDamScenery(terrainProfile,organicTerrain.ground,organicTerrain.stats.grid,{solids:colliders,forest:[...forestTrees,...forestUnder]});
 forestUnder.push(...damSceneryPlan.under);
 const damScenic=createDamScenicGround(scene,damSceneryPlan,{tier:lite?'low':'high'});
 const riparian=planUpperRiparian(terrainProfile,organicTerrain.ground,organicTerrain.stats.grid,{solids:colliders});
 forestTrees.push(...riparian.trees);forestUnder.push(...riparian.under);
 const upperDetail=createUpperRiparianGround(scene,riparian,{tier:lite?'low':'high'});
 for(const p of forestTrees){const radius=.31*p.scale,height=FOREST_PLANT_DIMENSIONS[p.kind].height*p.scale;colliders.push({...aabb(p.x,p.y+height*.5,p.z,radius*2,height,radius*2),id:p.id});}
 const forestVegetation=createForestVegetation(scene,[...forestTrees,...forestUnder],{tier:lite?'low':'high'});
 const forestCabin=createForestCabin(scene,FOREST_CABIN_SITE,terrainProfile,{lite});
 colliders.push(...forestCabin.solids);
 
 const drone=new T.Group();scene.add(drone);drone.scale.setScalar(.54);
 const shell=mat('#d5dfe0',.27,.72),carbon=mat('#17212a',.42,.4);
 mesh(new RoundedBoxGeometry(.92,.42,1.34,3,.16),shell,drone,0,.13,0);
 mesh(new RoundedBoxGeometry(.80,.085,.94,3,.035),carbon,drone,0,.37,-.01);
 const decal=mesh(new T.PlaneGeometry(.64,.64),new T.MeshBasicMaterial({map:logo,transparent:true,depthWrite:false}),drone,0,.418,-.02,false);decal.rotation.x=-Math.PI/2;
 box(.72,.06,.05,orange,drone,0,.24,.69);
 const gimbal=mesh(new RoundedBoxGeometry(.40,.35,.38,3,.07),carbon,drone,0,-.13,-.57);
 const lens=mesh(new T.SphereGeometry(.14,18,10),glass,drone,0,-.11,-.76);lens.scale.z=.4;
 const rotors=[];
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const x=sx*1.04,z=sz*.91,arm=mesh(new RoundedBoxGeometry(.21,.115,1.28,2,.04),carbon,drone,x*.53,.065,z*.50);arm.rotation.y=sx*sz*.82;
  cyl(.19,.21,.24,carbon,drone,x,.17,z,20);cyl(.15,.15,.10,steel,drone,x,.32,z,20);
  const rotor=new T.Group();rotor.position.set(x,.39,z);drone.add(rotor);rotors.push(rotor);
  box(1.28,.025,.115,carbon,rotor);box(.115,.025,1.28,carbon,rotor);
  ring(.65,.014,steel,rotor);const bulb=new T.MeshBasicMaterial({color:sz===-1?'#39f6c2':'#ff573a'});mesh(new T.SphereGeometry(.069,10,8),bulb,drone,x,.17,z+.19,false);
  const skid=box(.085,.3,.11,carbon,drone,sx*.4,-.18,sz*.32);
 }
 const droneShadow=shade(scene,0,5,4.1,4.1,.18);
 const rainField=createRainField(scene),balloon=createCampaignBalloon(scene,textures);
 let cycleMixActive=false;
 let cityDetails=null,cityLighting=null;let cloudPanorama=null,cloudLoading=false,cloudLite=null;let time='sunset',weather='clear',renderTargets=new Map(),lastShadowX=Infinity,lastShadowZ=Infinity,lastShadow=-Infinity,shadowRange=23,quality=lite?'low':'high',lastSelection=null,reflectionFailed=false;
 const trafficContacts=createTrafficContacts(scene,shadowTex),lampObstacles=createColliderQuery(),trafficHeadlights=createTrafficHeadlights(scene,{queryBoxes:(...args)=>lampObstacles.rect(...args)}),selectionForward=V();
 // Release heavyweight buffers promptly when dropping tiers; promises may finish
 // later but never re-enable a stale HDR or resurrect an exited scene.
 function releaseReflection(){
  scene.environment=null;scene.environmentRotation.y=0;renderTargets.forEach(t=>t.dispose());renderTargets.clear();
  hdrPresets.forEach(h=>h.dispose());hdrPresets.clear();
  pureSky?.dispose();pureSky=null;skyUniform.hdrSky.value=null;skyUniform.hdrMix.value=0;
  cityLighting?.setEnvironment(false);
 }
 function reflectionWanted(){return !closed&&hdrRequested&&quality!=='low'&&reflectionSupported&&!reflectionFailed}
 function updateReflection(t,p){
  hdrEnabled=reflectionWanted();if(!hdrEnabled){scene.environment=null;cityLighting?.setEnvironment(false);return}
  try{
   const high=quality==='high',size=tierBudget(quality).envSize;
   // Clear panoramas should not reflect a sharp direct sun through dense rain/fog.
   const actual=high&&weather==='clear'?hdrPresets.get(t):null,keyName=t+'-'+size+'-'+weather;
   if(actual){scene.environment=actual.target.texture;scene.environmentRotation.y=environmentAzimuth(actual.sun.azimuth,skyUniform.sun.value)}
   else{scene.environmentRotation.y=0;if(!renderTargets.has(keyName)){renderTargets.set(keyName,hdr(renderer,p,size));
    // Keep no more than three analytic PMREM variants: the active one and the
    // two most recently built moods, no per-frame target or reflection pass.
    if(renderTargets.size>3){const oldest=renderTargets.keys().next().value;renderTargets.get(oldest).dispose();renderTargets.delete(oldest)}
   }scene.environment=renderTargets.get(keyName).texture}
   cityLighting?.setEnvironment(!!scene.environment);
   if(high&&weather==='clear'&&(t==='sunset'||t==='night')&&!hdrPresets.has(t)&&!hdrLoading.has(t)){
    hdrLoading.add(t);loadDowntownHDR(renderer,t,{prepare:()=>reflectionWanted()&&quality==='high'}).then(h=>{
     if(!h)return;if(!reflectionWanted()||quality!=='high'){h.dispose();return}hdrPresets.set(t,h);
     if(time===t)environment(time,weather)
    }).catch(e=>console.warn('HDRI optional photo fallback:',e?.message)).finally(()=>hdrLoading.delete(t))
   }
   if(high&&weather==='clear'&&t==='sunset'&&!pureSky&&!pureSkyLoading){
    pureSkyLoading=true;loadPureSky(renderer).then(h=>{if(!h)return;if(!reflectionWanted()||quality!=='high'){h.dispose();return}pureSky=h;skyUniform.hdrSky.value=h.source;if(time==='sunset')environment(time,weather)}).catch(e=>console.warn('Pure sky optional fallback:',e?.message)).finally(()=>pureSkyLoading=false)
   }
  }catch(e){reflectionFailed=true;hdrEnabled=false;releaseReflection();console.warn('AIR reflection unavailable; analytic lighting retained:',e?.message)}
 }

 function releaseCumulus(){cloudPanorama?.dispose();cloudPanorama=null;cloudLite=null;skyUniform.cumulusMap.value=null;skyUniform.cumulusReady.value=0;}
 function ensureCumulus(){
  const lite=quality==='low';
  if(closed||!renderer?.capabilities?.isWebGL2)return;
  if(cloudPanorama&&cloudLite===lite)return;
  if(cloudLoading)return;
  if(cloudPanorama)releaseCumulus();
  cloudLoading=true;loadCumulusPanorama(renderer,{lite}).then(t=>{if(!t)return;
   if(closed||(quality==='low')!==lite){t.dispose();return;}
   cloudPanorama=t;cloudLite=lite;skyUniform.cumulusMap.value=t;skyUniform.cumulusReady.value=1;
  }).catch(e=>console.warn('Optional cumulus panorama fallback:',e?.message)).finally(()=>{cloudLoading=false;if(!closed&&((quality==='low')!==lite)&&time!=='night')ensureCumulus()});
 }
 function environment(t,w){
  cycleMixActive=false;time=SUNS[t]?t:'sunset';weather=w;cityWet.value=w==='rain'?1:0;t=time;skyUniform.hdrMix.value=t==='sunset'&&pureSky&&reflectionWanted()&&quality==='high'&&w==='clear'?.84:0;cityDetails?.environment(t,w);cityLighting?.set(t,w);trafficContacts.set(quality,t);trafficHeadlights.set(quality,t);avenue.environment(t);avenueRoad.material.roughness=w==='rain'?.32:.78;asphalt.roughness=w==='rain'?.32:.72;concrete.roughness=w==='rain'?.46:.72;const p=moodFor(t,w,quality),storm=p.storm;
  const sun=V(...p.dir).normalize();if(t==='sunset'&&pureSky&&skyUniform.hdrMix.value>0){const az=Math.atan2(sun.z,sun.x),elev=Math.max(.09,Math.min(.30,pureSky.sun.elevation));skyUniform.hdrRotation.value=environmentAzimuth(pureSky.sun.azimuth,sun);sun.set(Math.cos(az)*Math.cos(elev),Math.sin(elev),Math.sin(az)*Math.cos(elev));}skyUniform.sun.value.copy(sun);skyUniform.top.value.set(p.sky);skyUniform.horizon.value.set(p.horizon);skyUniform.haze.value.set(p.fogColor);skyUniform.night.value=t==='night'?1:0;skyUniform.warm.value=t==='sunset'?1:0;skyUniform.weather.value=storm;
  waterU.sun.value.copy(sun);waterU.base.value.set(p.ocean);waterU.horizon.value.set(p.horizon);waterU.weather.value=storm;waterU.night.value=t==='night'?1:0;
  waterU.rain.value=w==='rain'?1:0;
  key.color.set(p.light);key.intensity=p.direct;hemi.intensity=p.ambient;hemi.color.set(p.hemi);hemi.groundColor.set(p.ground);scene.fog.color.set(p.fogColor);scene.background.set(p.horizon);scene.fog.density=p.fogDensity;key.position.copy(key.target.position).addScaledVector(sun,58);key.shadow.needsUpdate=true;
  lit.emissiveIntensity=t==='night'?2:.35;windowMat.emissiveIntensity=t==='night'?1.3:.08;
  updateReflection(t,p);scene.environmentIntensity=p.reflection;
  if(!hdrEnabled)skyUniform.hdrMix.value=0;
  if(t!=='night')ensureCumulus();
  rainField.set(w,quality);lastShadowX=Infinity;lastShadow=-Infinity;
 }
 // The analytic sky/light transition is evaluated at 5 Hz by the optional
 // clock. Reflection targets still use cached static presets, never a new
 // PMREM per tick. Night lamps and traffic use the closest discrete preset.
 const cycleColorA=new T.Color(),cycleColorB=new T.Color(),cycleDir=V(),cycleNextDir=V();
 function setDayCycleBlend(sample,w){
  if(!sample||!SUNS[sample.from]||!SUNS[sample.to])return;
  const m=T.MathUtils.clamp(sample.mix||0,0,1);
  if(m<=0||m>=1){if(cycleMixActive){cycleMixActive=false;environment(sample.preset,w)}return;}
  cycleMixActive=true;
  const a=moodFor(sample.from,w,quality),b=moodFor(sample.to,w,quality);
  const color=(target,k)=>target.copy(cycleColorA.set(a[k])).lerp(cycleColorB.set(b[k]),m);
  cycleDir.fromArray(a.dir).normalize();cycleNextDir.fromArray(b.dir).normalize();cycleDir.lerp(cycleNextDir,m).normalize();
  const night=mix(sample.from==='night'?1:0,sample.to==='night'?1:0,m),warm=mix(sample.from==='sunset'?1:0,sample.to==='sunset'?1:0,m);
  // Fade the photographic sunset panorama into the analytic sky, retaining
  // its exact original appearance outside the gradual transition.
  const fade=sample.from==='sunset'?1-smooth(0,.22,m):sample.to==='sunset'?smooth(.78,1,m):0;
  const hdrFade=pureSky&&reflectionWanted()&&quality==='high'&&w==='clear'?fade*.84:0;
  if(hdrFade>0)skyUniform.hdrRotation.value=environmentAzimuth(pureSky.sun.azimuth,cycleDir);
  skyUniform.hdrMix.value=hdrFade;
  skyUniform.sun.value.copy(cycleDir);color(skyUniform.top.value,'sky');color(skyUniform.horizon.value,'horizon');color(skyUniform.haze.value,'fogColor');skyUniform.night.value=night;skyUniform.warm.value=warm;skyUniform.weather.value=a.storm;
  waterU.sun.value.copy(cycleDir);color(waterU.base.value,'ocean');color(waterU.horizon.value,'horizon');waterU.night.value=night;waterU.weather.value=a.storm;
  color(key.color,'light');key.intensity=mix(a.direct,b.direct,m);color(hemi.color,'hemi');hemi.intensity=mix(a.ambient,b.ambient,m);color(hemi.groundColor,'ground');color(scene.fog.color,'fogColor');color(scene.background,'horizon');scene.fog.density=mix(a.fogDensity,b.fogDensity,m);
  key.position.copy(key.target.position).addScaledVector(cycleDir,58);
  lit.emissiveIntensity=mix(.35,2,night);windowMat.emissiveIntensity=mix(.08,1.3,night);scene.environmentIntensity=mix(a.reflection,b.reflection,m);
 }
 environment('sunset','clear');
 // Use only surveyed actual lamp heads.
 cityLighting=createCityLighting(scene,streetLightPositions,{lite});cityLighting.set(time,weather);cityLighting.setTier(quality);cityLighting.setEnvironment(!!scene.environment);
 colliders.push(...downtownBounds);cityDetails=createCityDetails(scene,textures,logo,lite,colliders,{graph:ORGANIC_CITY,lots:organicPlots,fixed:[...architectureData.fixed,...campusReserves],colliders:retainedLotColliders,propReserves:[...galleryVisibility,...beachPlan.reserves,...villaReserves,...treeSites.map(t=>({minX:t.x-t.radius,maxX:t.x+t.radius,minZ:t.z-t.radius,maxZ:t.z+t.radius}))]});const cityLife=createCityLife(scene,lite,textures,colliders,organicTraffic,beachPlan.sites,(x,z,opts)=>villa?.walkSurface(x,z,opts)??forestCabin.walkSurface(x,z,opts),{bazaar:()=>oldBazaar?.root,downtown:()=>downtown?.root});
 const streetPlanOptions={signalNetwork:organicLaneNetwork,signalSurvey:placementSurvey,signalTerrain:terrainProfile,lots:organicPlots,rails:[METRO_LOOP.points],lanePaths:[...organicLaneNetwork.lanes,...organicLaneNetwork.turns],accessPaths:METRO_ACCESS_PATHS,fixed:[...architectureData.fixed,...campusReserves,...(transport.colliders||[]),...lampPlan.placements.map(p=>p.bounds),...villaReserves,...galleryVisibility,...[...galleryPlans.values()].flatMap(p=>p.placements.map(g=>g.bounds)),...[...districtMarkers.values()].map(p=>p.bounds)],protectedArea:q=>!!terrainProfile.waterAt(q.x,q.z,.5)||(mountainRoadHit(q.x,q.z)?.edge??Infinity)<1.0,widthAt:organicWidthAt,sidewalkAt:r=>r.kind==='arterial'?1.85:r.kind==='collector'?1.5:r.kind==='local'?1.12:0,sidewalkHeight:(r,d,p)=>p.y+.10,limit:680};
 const streetPlan=planOrganicStreetDetails(ORGANIC_CITY,streetPlanOptions);streetPlanAudit?.(ORGANIC_CITY,streetPlanOptions,streetPlan);
 downtownFurniturePlan=planDowntownStreetFurniture(techZone,placementSurvey,{terrain:terrainProfile,graph:urbanPlacementGraph,extra:[...colliders,...streetPlan.placements.map(p=>p.bounds),...lampPlan.placements.map(p=>p.bounds),...galleryVisibility,...treeSites.map(t=>({minX:t.x-t.radius,maxX:t.x+t.radius,minZ:t.z-t.radius,maxZ:t.z+t.radius}))]});
 streetPlan.placements.push(...busBays.placements);const signalCoverage={junctions:0,heads:0,unpowered:0,status:'loading'};const streetDetails=createOrganicStreetDetails(scene,streetPlan,{lite,signalState:organicTraffic.signalState,subscribeSignals:organicTraffic.subscribeSignals,load:()=>fetch(streetKitURL).then(r=>{if(!r.ok)throw Error('street infrastructure unavailable');return r.arrayBuffer()}).then(b=>new GLTFLoader().parseAsync(b,''))});colliders.push(...(cityLife.railPillars||[]),...oldBazaarBounds);
 // No decoded/visible signal kit = no powered controller or invisible pole.
 // In the meantime the existing AI right-of-way reservations stay in force.
 streetDetails.ready.then(mounted=>{if(closed)return;if(!mounted){signalCoverage.status='unavailable';return}
  Object.assign(signalCoverage,organicTraffic.configureSignals(streetPlan.placements),{status:'ready'});
  for(const p of streetPlan.placements)if(p.kind==='signal')colliders.push(...trafficSignalObstacles(p));
 });
 const grassPads=[LAUNCH,...DISTRICTS,CONTACT];
 const localGrass=createGrassLayer(scene,{graph:scenicGraph,terrain:terrainProfile,ground:organicTerrain.ground,grid:organicTerrain.stats.grid,colliders,
  blockers:[...architectureData.fixed,...campusReserves,...metroProtected,...galleryVisibility,...(busBayData.reservations||[]),...streetPlan.placements.map(p=>p.bounds),...(downtownFurniturePlan?.placements||[]).map(p=>p.bounds),...(downtownFurniturePlan?.trees||[]).map(p=>p.pitBounds),...villaReserves,...ORGANIC_LANDMARKS.charpoys.map(([x,z])=>({minX:x-1.5,maxX:x+1.5,minZ:z-.85,maxZ:z+.85}))],
  railPaths:[METRO_LOOP],accessPaths:[...METRO_ACCESS_PATHS,{points:ORGANIC_LANDMARKS.gardenPath.map(([x,z])=>({x,z}))}],parks:architectureData.parks||[],
  extraBlocked:(x,z)=>terrainProfile.seaSigned(x,z)<12||beachPlan.reserves.some(b=>x>=b.minX-.3&&x<=b.maxX+.3&&z>=b.minZ-.3&&z<=b.maxZ+.3)||inAvenueFootprint(x,z,.6)||grassPads.some(p=>Math.hypot(x-p.x,z-p.z)<(p===LAUNCH?34:6.5)),lite});
 // Keep wildlife in the same world and resident budget. Build on the first
 // nearby ground-level frame, not during the game's 3D import / high sweep.
 let localLife=null;
 const localWalkSurface=(x,z,opts)=>villa?.walkSurface(x,z,opts)??forestCabin.walkSurface(x,z,opts)??campus?.walkSurface(x,z,opts)??cityDetails.walkSurface(x,z,opts)??avenue.walkSurface(x,z,opts);
 // Regional extension stays opt-in. City construction, authored roads,
 // buildings, residents and all of their exact terrain references remain intact.
 const farCapital=createFarCapitalRender(scene,{roadGraph:scenicGraph,transport,metroRoot:cityLife.metroRoot,lamps:surveyedLamps,treeCrowns:fallbackCrowns});
 let continentalProfile=null,continentalObstacleQuery=null,continentalCompanionTerrain=null,remoteRegion=false,remoteUpdates=0,cityUpdates=0,riparianNear=false;
 function setContinentalProfile(profile,{nearObstacles=null,companionTerrainFor=null}={}){
  if(profile&&(!profile.heightAt||!profile.waterAt))throw new TypeError('Continental terrain profile must sample ground and water');
  continentalProfile=profile||null;continentalObstacleQuery=typeof nearObstacles==='function'?nearObstacles:null;continentalCompanionTerrain=typeof companionTerrainFor==='function'?companionTerrainFor:null;lastSelection=null;
 }
 function update(s,elapsed,cam){
  organicTerrain.reservoirFinish?.update?.(s,elapsed);
  const extent=Math.max(Math.abs(s.x),Math.abs(s.z)),remote=!!continentalProfile&&farCapitalWanted(s,remoteRegion);
  // City terrain's original rendered grid spans ±840m. Keep the existing
  // sampler there; outside it, use the same profile as the streamed mesh.
  const sampled=continentalProfile&&extent>840?continentalProfile:terrainProfile;
  // The exterior gameplay sampler already follows the actual retained or
  // streamed floor. Reuse it for render-only clearance and contact shadows
  // outside the original district bounds; leave authored city behaviour and
  // validated deck precedence unchanged.
  const exterior=continentalCompanionTerrain?.(s)||null,visualFloor=exterior?.heightAt?.(s.x,s.z),
   ground=Number.isFinite(visualFloor)?visualFloor:sampled.heightAt(s.x,s.z),
   water=exterior?exterior.waterAt(s.x,s.z,0):sampled.waterAt(s.x,s.z,0),road=sampled.roadAt?.(s.x,s.z,{radius:.08});
  const floor=road&&road.y<s.y-.25?Math.max(ground,road.y):ground,clearance=s.y-floor,heightAboveGround=Math.max(0,clearance,(cam.position.y-floor)-2.2),stream=streamBudget(quality);
  upperDetail.update(s,heightAboveGround);damScenic.update(s,heightAboveGround);const nearRiver=Math.hypot(s.x-581,s.z+557)<180;
  if(remote&&!remoteRegion){
   // Release only expensive selection/animation work. Keep distant original
   // city geometry mounted so the edge and return path remain seamless.
   cityLife.suspendCity();if(localLife)localLife.root.visible=false;
   if(oldBazaar)oldBazaar.root.visible=false;if(downtown)downtown.root.visible=false;
   authoredFallbacks.get('food').visible=true;authoredFallbacks.get('tech').visible=true;
   trafficContacts.update([],null,s);trafficHeadlights.update([],null,s);cityLighting?.update(s,elapsed);balloon.update(cam,elapsed,quality,time,weather);
   localGrass.update(cam.position,elapsed,heightAboveGround);
   // One far selection retires old near-detail instances; subsequent remote
   // frames retain only measured city visual proxies, not city CPU simulation.
   baseStream.update(s,elapsed,quality,{height:heightAboveGround});avenue.update(s);cityGreenery.update(s);streetDetails.update(s,elapsed,quality);campus?.update(s,quality);forestVegetation.update(cam,quality,{player:s,height:heightAboveGround});
   farCapital.setActive(true);lastSelection=null;
  }
  if(!remote&&remoteRegion){farCapital.setActive(false);lastSelection=null;if(localLife)localLife.root.visible=true;}
  remoteRegion=remote;
  if(remote){
   remoteUpdates++;cityLife.updateCompanion(s,elapsed,{quality,terrain:exterior||sampled,nearObstacles:continentalObstacleQuery});
   cam.getWorldDirection(selectionForward);if(shouldRefreshSelection(lastSelection,cam.position,selectionForward,elapsed,quality)){
    lastSelection={x:cam.position.x,y:cam.position.y,z:cam.position.z,forward:selectionForward.clone(),t:elapsed};
    infillInstances.update(cam,quality,{player:s,height:heightAboveGround,farCity:true});
    if(nearRiver||riparianNear){forestVegetation.update(cam,quality,{player:s,height:heightAboveGround});riparianNear=nearRiver;}
   }
  }else{
   cityUpdates++;
  cam.getWorldDirection(selectionForward);
  if(shouldRefreshSelection(lastSelection,cam.position,selectionForward,elapsed,quality)){
   lastSelection={x:cam.position.x,y:cam.position.y,z:cam.position.z,forward:selectionForward.clone(),t:elapsed};
   baseStream.update(s,elapsed,quality,{height:heightAboveGround});infillInstances.update?.(cam,quality,{player:s,height:heightAboveGround});surveyedLamps.update(cam);avenue.update(s);cityGreenery.update(s);streetDetails.update(s,elapsed,quality);campus?.update(s,quality);forestVegetation.update(cam,quality,{player:s,height:heightAboveGround});
  }
  // Authored district is exact when nearby/low. Far visual fallback keeps its
  // road and silhouette drawn; no collider or landing pad is ever removed.
  const foodNear=foodDecoded&&distanceToPad(s,foodZone)<Math.max(92,stream.propRadius+35)&&heightAboveGround<78;
  const techNear=!!downtown&&distanceToPad(s,techZone)<Math.max(110,stream.propRadius+45)&&heightAboveGround<90;
  if(oldBazaar){oldBazaar.root.visible=foodNear;if(foodNear)oldBazaar.update(s,elapsed,weather,time,{quality,heightAboveGround});}
  if(downtown)downtown.root.visible=techNear&&downtown.root.userData.legacyHighwayTrianglesRemoved!==undefined;
  authoredFallbacks.get('food').visible=!foodNear;authoredFallbacks.get('tech').visible=!downtown?.root.visible;
  const bazaarReserved=foodNear?(oldBazaar?.visibleWalkers||0):0;
  cityDetails.update(s,elapsed,weather,time,{quality,heightAboveGround,cam});
  const sharedPeople=Math.max(0,stream.npcMax-bazaarReserved);
  if(!localLife&&(s.walking||heightAboveGround<=LOCAL_LIFE_BUDGETS[quality].height)){
   localLife=createPhase5LocalLife(scene,{terrain:terrainProfile,roadSurface:cityLife.roadSurface,authoredSurface:localWalkSurface,colliders,forestTrees,groundSample:(x,z)=>grassMeshHeight(organicTerrain.ground,organicTerrain.stats.grid,x,z),dynamicObstacles:p=>cityLife.pedestrianObstacles(p,false),lite});cityLife.setLocalLife(localLife);
  }
  if(localLife)localLife.update(s,elapsed,{quality,heightAboveGround,availablePeople:sharedPeople});
  cityLife.update(s,elapsed,{quality,cam,heightAboveGround,time,weather,npcBudget:Math.max(0,sharedPeople-(localLife?.stats.people||0)),companionTerrain:exterior,companionObstacleQuery:continentalObstacleQuery});cityLighting?.update(s,elapsed);
  beach.update(s,elapsed,heightAboveGround,weather,time);villa?.update(s,elapsed,time);forestCabin.update(s,elapsed,time);localGrass.setWeather(weather);localGrass.update(cam.position,elapsed,heightAboveGround);
  trafficContacts.update(cityLife.vehicles,cityLife.roadSurface,s);lampObstacles.sync(colliders);const ownLight=['car','bike','cycle','jeep','dirtbike'].includes(s.rideMode)?{type:s.rideMode==='jeep'?'car':s.rideMode==='dirtbike'?'bike':s.rideMode,front:s.rideMode==='car'?2.05:s.rideMode==='jeep'?1.96:['bike','dirtbike'].includes(s.rideMode)?.63:.94,pose:{...s,y:s.y-.1,visible:true},grounding:{contact:true,pitch:s.pitch||0,roll:s.roll||0}}:null;trafficHeadlights.update(ownLight?[ownLight,...cityLife.vehicles]:cityLife.vehicles,cityLife.roadSurface,s);
  }
  sky.position.copy(cam.position);skyUniform.clock.value=elapsed;waterU.time.value=elapsed;atmosphere.update(cam,elapsed);
  cityWet.clock.value=elapsed;
  // Ground-relative drone contact shadow; for elevated decks use a validated roadway
  // below the drone (never paint the contact shadow at ocean level).
  droneShadow.visible=!water&&clearance>.18&&clearance<18;droneShadow.position.set(s.x,floor+.085,s.z);droneShadow.scale.setScalar(1+Math.min(11,clearance)*.10);droneShadow.material.opacity=Math.max(.04,(quality==='low'?.42:.26)-clearance*.022);
  const budget=tierBudget(quality),cameraHeight=remote?cam.position.y-floor:cam.position.y,range=cameraHeight>24?42:cameraHeight>10?30:23;
  if(budget.shadowHz>0&&(elapsed>=lastShadow+1/budget.shadowHz||elapsed<lastShadow)){
   lastShadow=elapsed;
   if(range!==shadowRange){shadowRange=range;Object.assign(key.shadow.camera,{left:-range,right:range,top:range,bottom:-range,far:135});key.shadow.camera.updateProjectionMatrix();lastShadowX=Infinity;}
   key.shadow.normalBias=shadowNormalBias(range,budget.shadowSize);
   const texel=2*range/Math.max(1,budget.shadowSize),x=Math.round(s.x/texel)*texel,z=Math.round(s.z/texel)*texel;
   if(Math.abs(x-lastShadowX)>texel||Math.abs(z-lastShadowZ)>texel||remote&&Math.abs(key.target.position.y-ground)>texel){lastShadowX=x;lastShadowZ=z;key.target.position.set(x,remote?ground:Math.min(Math.max(ground,0),8),z);key.position.copy(key.target.position).addScaledVector(skyUniform.sun.value,58);}
   key.shadow.needsUpdate=true;
  }
  rainField.update(cam.position,elapsed);if(!remote)balloon.update(cam,elapsed,quality,time,weather);
 }
 return {scene,camera,drone,rotors,sky,waterMaterial:waterSurface.material,atmosphere,bindRegionalFoliage:m=>atmosphere.bindFoliage(m),environment,setDayCycleBlend,update,setContinentalProfile,farCapital,get continentalUpdateStats(){return{remote:remoteRegion,cityUpdates,remoteUpdates}},streaming:{chunkMetres:CITY_CHUNK_METRES,base:baseStream.stats,authoredFallbacks,padGroups,get loadedBase(){return[...baseDistricts.keys()]}},cityLife,get localLife(){return localLife},cityDetails,beach,villa,forestCabin,forestVegetation,forestTrees,forestUnder,upperDetail,riparian,colliders,cameraSolids,transport,organicTerrain,mountainDam,damScenic,damSceneryPlan,localGrass,organicLaneNetwork,organicTraffic,signalCoverage,streetDetails,surveyedLamps,downtownFurniturePlan,galleryPlans,districtMarkers,fictionalHome,homeSite,busBays,terrainProfile,distantVista,avenue,avenueRoad,roadMaterial,pavingMaterial:paving,walkSurface:(x,z,opts)=>villa?.vehicleSurface(x,z,opts)??campus?.walkSurface(x,z,opts)??cityDetails.walkSurface(x,z,opts)??avenue.walkSurface(x,z,opts),interactionPoints:[...avenue.interactionPoints,...(homeSite?[homeSite.entrance]:[]),...(campus?.entrances||[])],campus,campusSite,infill:infillInstances,infillPlacements,cityLighting,greenery:{assets:greeneryAssets,city:cityGreenery,avenue:avenue.greenery,sites:treeSites,civicPalms:civicPalmSurvey},instanceStream,placementRenderStream,restoreRenderStreams(){placementRenderStream.restore();instanceStream.restore();transport.restoreRenderStreams();cityLife.restoreRenderStreams();downtown?.restoreRenderStreams();terrainRenderStream?.restore()},setGraphics(tier){
 const previousQuality=quality;quality=tierBudget(tier)===tierBudget('low')?'low':tier;instanceStream.setTier(quality);placementRenderStream.setTier(quality);const b=tierBudget(quality);atmosphere.setTier(quality);
 cityWet.detail.value=skyUniform.detail.value=waterU.detail.value=b.detail;organicTerrain.reservoirFinish?.setTier(quality);transport.setRenderTier(quality);cityLife.setRenderTier(quality);downtown?.setRenderTier(quality);terrainRenderStream?.setTier(quality);groundPBR.setTier(quality);setPaverTier(quality);lastSelection=null;
 beach.setTier(quality);villa?.setTier(quality);forestVegetation.setTier(quality);upperDetail.setTier(quality);mountainDam.setTier(quality);damScenic.setTier(quality);forestCabin.setTier(quality);localGrass.setTier(quality);infillInstances.setTier?.(quality);surveyedLamps.setTier(quality);avenue.setGraphics(quality);cityGreenery.setTier(quality);cityLighting?.setTier(quality);trafficContacts.set(quality,time);trafficHeadlights.set(quality,time);
 const size=b.shadowSize;key.castShadow=!!size;if(size&&key.shadow.mapSize.x!==size){key.shadow.mapSize.set(size,size);key.shadow.map?.dispose();key.shadow.map=null}
 if(!size){key.shadow.map?.dispose();key.shadow.map=null}
 lastShadowX=Infinity;lastShadow=-Infinity;key.shadow.needsUpdate=true;
 // Environment preparation is deferred until entry animation has completed.
 if(previousQuality!==quality){releaseReflection();releaseCumulus();hdrEnabled=false}
 if(quality!=='low')hdrRequested=true;
 environment(time,weather)
 },enableHDR(){if(quality==='low')return;hdrRequested=true;if(!hdrEnabled||!scene.environment)environment(time,weather)},visualState(){return{quality,budget:tierBudget(quality),hdr:!!scene.environment,photographicSky:skyUniform.hdrMix.value>.01,photographicEnvironment:hdrPresets.has(time),reflectionSupported,detail:cityWet.detail.value,groundPBR:groundPBR.stats,paverTextures:paverDetail?3:1}}, setStars(n){cityDetails.setStars(n)},dispose(){closed=true;placementRenderStream.dispose();instanceStream.dispose();farCapital.dispose();atmosphere.dispose();releaseCumulus();distantVista.dispose();for(const r of authoredFallbacks.values()){r.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.name.startsWith('Measured distant envelope '))o.material.dispose()}});r.removeFromParent()}authoredFallbacks.clear();releaseReflection();campus?.dispose();balloon.dispose();rainField.dispose();trafficContacts.dispose();trafficHeadlights.dispose();disposeOrganicRuntime();forestCabin.dispose();forestVegetation.dispose();upperDetail.dispose();villa?.dispose();beach.dispose();streetDetails.dispose();surveyedLamps.dispose();fictionalHome.dispose();busBays.dispose();localGrass.dispose();damScenic.dispose();mountainDam.dispose();organicTerrain.dispose();groundPBR.dispose();water.geometry.dispose();waterSurface.dispose();transport.dispose();cityLighting?.dispose();downtown?.dispose();avenue.dispose();cityGreenery.dispose();greeneryAssets.dispose();for(const mesh of [fallbackTrunks,fallbackCrowns])if(mesh){mesh.removeFromParent();mesh.geometry.dispose()}roadMaterial.dispose();avenueRoad.dispose();paving.dispose();oldBazaar?.dispose();frontageInstances.forEach(i=>i.dispose());cityDetails.dispose();cityLife.dispose?.();localLife?.dispose();localLife=null;renderTargets.forEach(t=>t.dispose());extraTextures.forEach(t=>t.dispose())}};
}
