// Stream the surveyed town, retaining the same varied regional architecture
// across detail tiers. The market canopies have physical posts, not blockers.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createSandstoneMaps} from './desert-visuals.js';
import {createSandstoneStreet} from './sandstone-street.js';
import {createSandstoneDistrictProxy} from './sandstone-districts.js';
import {originalPaverPBR} from './road-materials.js';
import {CARAVAN_QUARTER as S,planCaravanQuarter} from './sandstone-caravan-layout.js';
export {CARAVAN_QUARTER} from './sandstone-caravan-layout.js';
const hit=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
const hash=(x,z)=>{const v=Math.sin(x*87.13+z*19.83)*41753.27;return v-Math.floor(v)};
function geometry(tris){const p=[],uv=[];for(const[a,b,c]of tris)for(const q of(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>=0?[a,b,c]:[a,c,b]){p.push(q.x-S.x,q.y,q.z-S.z);uv.push((q.x-S.x)*.4,(q.z-S.z)*.4);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;}
function marketDetail(root,plan,lite){
 const batches=new Map(),mats={timber:new T.MeshStandardMaterial({color:'#7d5940',roughness:.95}),cloth:new T.MeshStandardMaterial({color:'#c39256',roughness:1,side:T.DoubleSide}),accent:new T.MeshStandardMaterial({color:'#7f9b91',roughness:.95,side:T.DoubleSide}),stone:new T.MeshStandardMaterial({color:'#bfad92',roughness:1}),dry:new T.MeshStandardMaterial({color:'#958362',roughness:1}),leaves:new T.MeshStandardMaterial({color:'#72805b',roughness:1,side:T.DoubleSide})};
 function box(g,x,y,z,m){if(g.index){const p=g;g=g.toNonIndexed();p.dispose();}g.translate(x-S.x,y,z-S.z);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g);}
 for(const q of plan.shades){for(const p of q.posts){const x=(p.minX+p.maxX)/2,z=(p.minZ+p.maxZ)/2,y=(p.minY+p.maxY)/2;box(new T.BoxGeometry(.2,p.maxY-p.minY,.2),x,y,z,mats.timber);}for(const z of[-q.d/2+.1,q.d/2-.1])box(new T.BoxGeometry(q.w,.16,.14),q.x,q.y+2.64,q.z+z,mats.timber);for(let i=0;i<10;i++)box(new T.BoxGeometry(q.w/10+.02,.06,q.d),q.x-q.w/2+(i+.5)*q.w/10,q.y+2.78,q.z,i%3?mats.cloth:mats.accent);}
 // Drought-tolerant agave-like leaves in shallow sandstone/gravel wells.
 for(const q of plan.planters){box(new T.CylinderGeometry(q.r,q.r,.28,18),q.x,q.y+.14,q.z,mats.stone);box(new T.CylinderGeometry(q.r-.11,q.r-.11,.02,18),q.x,q.y+.286,q.z,mats.dry);for(let j=0;j<(lite?9:14);j++){const a=j*2.399,v=.35+hash(j,q.x)*.4,dx=Math.cos(a)*v,dz=Math.sin(a)*v,w=.075;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,dx*.37-dz*w,.18,dz*.37+dx*w,dx,.39+hash(j,q.z)*.06,dz,0,0,0,dx,.39+hash(j,q.z)*.06,dz,dx*.37+dz*w,.18,dz*.37-dx*w],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,1,1,0,0,0,1,0,1,1],2));g.computeVertexNormals();box(g,q.x,q.y+.3,q.z,mats.leaves);}}
 const meshes=[];for(const[m,g]of batches){const a=mergeGeometries(g);g.forEach(q=>q.dispose());if(!a)continue;const o=new T.Mesh(a,m);o.name='Caravan original shade and desert planting';o.castShadow=!lite;o.receiveShadow=true;root.add(o);meshes.push(o);}return{dispose(){meshes.forEach(o=>{o.geometry.dispose();o.removeFromParent()});Object.values(mats).forEach(m=>m.dispose());}};
}
export function createCaravanQuarter(scene,{base,road,railReserve,airfieldReserve,oldSolids,material=null,tier='low'}={}){
 const plan=planCaravanQuarter(base,road,{railReserve,airfieldReserve,oldSolids});if(!plan)return null;
 const root=new T.Group();root.name='AIR actual Sandstone Caravan Quarter';root.position.set(S.x,0,S.z);scene.add(root);let active=null,current=tier,closed=false,lastMode='';const source=material?.isMaterial?material:null;
 function mount(){const group=new T.Group();root.add(group);const maps=createSandstoneMaps(current==='low'),paver=originalPaverPBR(),materials={road:source||new T.MeshStandardMaterial({color:'#6d6860',roughness:.96}),walk:new T.MeshStandardMaterial({color:'#d4bc97',map:paver.map,normalMap:current==='low'?null:paver.normal,roughnessMap:current==='low'?null:paver.arm,roughness:.96}),mark:new T.MeshStandardMaterial({color:'#e9d6b3',roughness:.96}),court:new T.MeshStandardMaterial({color:'#bca17d',roughness:1,map:maps.map})},surfaces=[];
  for(const[k,tris]of Object.entries(plan.parts)){if(!tris.length)continue;const m=new T.Mesh(geometry(tris),materials[k]);m.name='Caravan actual '+k+' surface';m.receiveShadow=true;if(k==='road')m.userData.trafficRoadSurface=true;if(k==='walk')m.userData.trafficSidewalkSurface=true;group.add(m);surfaces.push(m);}
  const models=plan.plans.map(d=>({d,detail:null,far:createSandstoneDistrictProxy(group,d.plan,S)}));active={group,maps,paver,materials,surfaces,models,market:marketDetail(group,plan,current==='low')};
 }
 function unload(){if(!active)return;const a=active;active=null;for(const m of a.models){m.detail?.dispose();m.far.dispose();}a.market.dispose();for(const m of a.surfaces)m.geometry.dispose();Object.values(a.materials).forEach(m=>{if(m!==source)m.dispose()});Object.values(a.paver).forEach(t=>t.dispose());a.maps.dispose();a.group.removeFromParent();lastMode='';}
 function update(p){if(closed||!Number.isFinite(p?.x)||!Number.isFinite(p?.z))return;if(Math.hypot(p.x-S.x,p.z-S.z)>(active?480:410)){unload();return;}if(!active)mount();const agl=Math.max(0,(p.y??base.heightAt(p.x,p.z))-base.heightAt(p.x,p.z)),want=active.models.map(m=>Math.hypot(p.x-m.d.center.x,p.z-m.d.center.z)<(current==='low'?110:current==='medium'?150:210)&&agl<(current==='low'?65:105));const k=current+':'+want.join(',');if(k===lastMode)return;lastMode=k;for(const[i,m]of active.models.entries()){if(want[i]&&!m.detail)m.detail=createSandstoneStreet(active.group,{profile:base,anchor:S,maps:active.maps,lite:current==='low',customPlan:m.d.plan,core:false,label:m.d.name});if(!want[i]&&m.detail){m.detail.dispose();m.detail=null;}m.far.root.visible=!want[i];}}
 function setTier(t){if(t===current)return;current=t;if(active){for(const m of active.models){m.detail?.dispose();m.detail=null;}active.market.dispose();active.market=marketDetail(active.group,plan,t==='low');active.materials.walk.normalMap=t==='low'?null:active.paver.normal;active.materials.walk.roughnessMap=t==='low'?null:active.paver.arm;active.materials.walk.needsUpdate=true;lastMode='';}}
 const nearObstacles=(x,z,r=12)=>active?plan.solids.filter(b=>hit(b,x,z,r)):[];
 function residentAnchors(){if(!active)return[];const rows=[];for(const z of[19600,19608,19616,19625]){const x=plan.market.x;if(!nearObstacles(x,z,1.25).length&&plan.sample(x,z)?.kind==='sidewalk')rows.push({x,z,role:rows.length%2?'host':'artisan',site:S.id});}return rows;}
 const stats={...plan.stats,get loaded(){return !!active},get detail(){return active?.models.filter(m=>m.detail).length||0}};
 return{...plan,root,stats,update,prepare:update,setTier,nearObstacles,residentAnchors,zoneAt:p=>active&&hit(S,p.x,p.z,12)?S:null,dispose(){if(closed)return;closed=true;unload();root.removeFromParent();}};
}
