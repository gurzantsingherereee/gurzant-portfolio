import * as T from 'three';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {createCedarCivic} from '../assets/drone/cedar-civic.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,600);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#b1c9d3');scene.fog=new T.Fog('#b1c9d3',140,750);scene.add(new T.HemisphereLight('#dce6ed','#c0a37b',2.25));const sun=new T.DirectionalLight('#ffe3bb',3.0);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:180});sun.shadow.bias=-.0001;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
const base=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),highway=createContinentalHighway(scene,{terrain:base}),capital=createCapitalNetwork(scene,{highway}),town=createCedarJunction(scene,{base:capital}),profile=town.profile,terrain=createContinentalTerrain(scene,{profile,tier:'medium'}),civic=createCedarCivic(scene,{profile,tier:'high',physicalTileAt:terrain.physicalTileAt});
const p={x:780,z:-1200,y:profile.heightAt(780,-1200)+2};for(let i=0;i<45;i++){terrain.prepare(p,{frameToken:i});terrain.update(p,{frameToken:i})}assertCivic();
function assertCivic(){if(!civic.update(p))throw Error('Actual civic tiles were not ready');}
const cam=new T.PerspectiveCamera(60,960/600,.075,720);
window.civicStats=()=>civic.stats;
window.sampleCivic=(view)=>{const v={clinic:[779,3.0,-1230,780,2.2,-1205],lobby:[780,1.7,-1207.5,780,2,-1189],park:[681,3.0,-1222,680,1,-1198],market:[870,3.0,-1151,870,1,-1119],aerial:[820,65,-1250,777,0,-1182]}[view],x=v[0],z=v[2],y=(civic.floorAt(x,z)?.y??profile.heightAt(x,z))+v[1],ty=profile.heightAt(v[3],v[5])+v[4];const local={x,y,z};civic.update(local);cam.position.set(x,y,z);cam.lookAt(v[3],ty,v[5]);sun.position.set(x-35,y+57,z-38);sun.target.position.set(x,y,z);renderer.render(scene,cam);return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:renderer.getContext().getError()}};
window.civicReady=true;window.sampleCivic('clinic');
