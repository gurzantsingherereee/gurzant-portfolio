// Reuse the licensed housing kit and the established original workshop
// geometry. The new quarter owns independent culling and its own map paths.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createEastReachVillage} from './east-reach-village.js';
import {createEastReachIndustry} from './east-reach-industry.js';
import {EAST_WORKYARD as S,planEastWorkyard} from './east-reach-workyard-layout.js';
export {EAST_WORKYARD} from './east-reach-workyard-layout.js';
function canteen(root,plan,tier){
 const mats=[new T.MeshStandardMaterial({color:0x55534b,roughness:.86,metalness:.22}),new T.MeshStandardMaterial({color:0x4a726a,roughness:.95}),new T.MeshStandardMaterial({color:0xceb58a,roughness:.94})],batches=[[],[],[]];
 function box(x,y,z,w,h,d,m){const src=new T.BoxGeometry(w,h,d),g=src.toNonIndexed();src.dispose();g.translate(x-S.x,y,z-S.z);batches[m].push(g);}
 for(const s of plan.shades){for(const p of s.posts)box((p.minX+p.maxX)/2,(p.minY+p.maxY)/2,(p.minZ+p.maxZ)/2,.20,p.maxY-p.minY,.20,0);for(const dz of[-s.d/2+.2,s.d/2-.2])box(s.x,s.y+2.61,s.z+dz,s.w,.12,.17,0);for(let i=0;i<8;i++)box(s.x-s.w/2+(i+.5)*s.w/8,s.y+2.72,s.z,s.w/8+.015,.075,s.d,i%3===0?2:1);}
 const meshes=[];for(let i=0;i<batches.length;i++){if(!batches[i].length)continue;const g=mergeGeometries(batches[i]);batches[i].forEach(q=>q.dispose());const o=new T.Mesh(g,mats[i]);o.name='Works Quarter open canteen pavilion';o.castShadow=tier!=='low';o.receiveShadow=true;root.add(o);meshes.push(o);}
 return{setTier(t){for(const o of meshes)o.castShadow=t!=='low';},dispose(){for(const o of meshes){o.geometry.dispose();o.removeFromParent();}mats.forEach(m=>m.dispose());}};
}
export function createEastWorkyard(scene,{base,village,railReserve,airfieldReserve,oldSolids,material=null,tier='low',hasTileAt=()=>true}={}){
 const plan=planEastWorkyard(base,village,{railReserve,airfieldReserve,oldSolids});if(!plan)return null;
 const core=createEastReachVillage(scene,{base,eastReach:village,material,tier,hasTileAt,site:S,planFactory:()=>plan,loadRadius:340});if(!core)return null;
 const original={update:core.update,setTier:core.setTier,dispose:core.dispose,nearObstacles:core.nearObstacles,interactionAt:core.interactionAt};let active=null,current=tier,closed=false;
 function unload(){if(!active)return;active.workshops.dispose();active.canteen.dispose();active.group.removeFromParent();active=null;}
 function mount(){if(active||closed)return;const group=new T.Group();group.position.set(S.x,0,S.z);core.root.add(group);const workshops=createEastReachIndustry(group,{buildings:plan.workshops,trucks:plan.trucks,silos:[],trees:[],mapPaths:[],triangles:[],sample:plan.sample,profile:plan.profile},S,current,{includeRoad:false,rootName:'Works Quarter original machine and textile workshops',originalYard:false});active={group,workshops,canteen:canteen(group,plan,current)};}
 function setTier(t){if(current===t)return;current=t;original.setTier(t);active?.workshops.setTier(t);active?.canteen.setTier(t);}
 function update(p,t=0,opts={}){if(closed)return;if(opts.quality)setTier(opts.quality);original.update(p,t,opts);if(core.stats.loaded){mount();active.workshops.update(p,current);}else unload();}
 const staticDetail=new Set(['industrial-building','industrial-canopy','parked-truck','market-shade-post']);
 function nearObstacles(x,z,r=12){return original.nearObstacles(x,z,r).filter(b=>active||!staticDetail.has(b.kind));}
 function interactionAt(p,r=3){const m=plan.market;if(active&&Math.hypot(p.x-m.x,p.z-m.z)<r+1)return{id:S.id+'-market',name:m.name,type:'scenery',x:m.x,z:m.z,y:plan.grade(m.x,m.z)+.1,description:'Actual sheltered workers’ canteen with connected public paths and original produce stalls. No accessible interior is claimed.'};return original.interactionAt(p,r);}
 Object.defineProperty(core.stats,'workshopsLoaded',{get:()=>!!active});
 return Object.assign(core,{setTier,update,prepare:update,nearObstacles,interactionAt,dispose(){if(closed)return;closed=true;unload();original.dispose();}});
}

