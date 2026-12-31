// Phase B1 actual town geometry and stream ownership. This is intentionally
// independent of Phase A's harbour module; integration must pass its exact plan
// and the same canonical terrain. No active transport service is introduced.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SUNSET_PORT as P,sunsetPortCoord as coord,sunsetPortLocal as local} from './sunset-port-geography.js';
import {SUNSET_CITY,planSunsetLogisticsCity} from './sunset-logistics-city-layout.js';
import {createCityInfill} from './city-infill.js';
import {CAPITAL_ARCH_TRIANGLES,CAPITAL_ARCH_BUDGETS} from './capital-architecture.js';
import {createEastReachIndustry} from './east-reach-industry.js';
export {SUNSET_CITY,planSunsetLogisticsCity};
const YAW=Math.atan2(-P.uz,P.ux),tierName=t=>CAPITAL_ARCH_BUDGETS[t]?t:'low',DIST={minU:-620,maxU:620,minV:534,maxV:680};
function distance(p){const q=local(p.x,p.z);return Math.hypot(Math.max(DIST.minU-q.u,0,q.u-DIST.maxU),Math.max(DIST.minV-q.v,0,q.v-DIST.maxV));}
function surface(tris){const positions=[],uv=[];for(const t of tris)for(const p of t){positions.push(p.u,p.y,p.v);uv.push(p.u*.35,p.v*.35);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;}
function tileTexture(paving=false){const n=64,data=new Uint8Array(n*n*4);for(let z=0;z<n;z++)for(let x=0;x<n;x++){let h=Math.imul(x+71,73856093)^Math.imul(z+17,19349663);h=(h^(h>>>13))>>>0;const seam=paving&&(z%8===0||(x+(Math.floor(z/8)%2)*8)%16===0),v=seam?116:paving?164+h%23:107+h%32,i=(z*n+x)*4;data.set([v,v-(paving?5:1),v-(paving?9:1),255],i);}const t=new T.DataTexture(data,n,n);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
function civicGeometry(root,plan,ground,tier){
 const materials={},geos=[],textures=[],batches=new Map(),meshes=[];
 const mat=(id,color,params={})=>materials[id]??=(new T.MeshStandardMaterial({color,roughness:.85,...params}));
 function box(id,w,h,d,u,y,v,rx=0){const base=new T.BoxGeometry(w,h,d),g=base.toNonIndexed();base.dispose();if(rx)g.rotateX(rx);g.translate(u,y,v);const a=batches.get(id)||[];a.push(g);batches.set(id,a);}
 mat('stone',0xa7a39a);mat('steel',0x3b514e,{metalness:.27});mat('glass',0x2f515f,{metalness:.17,roughness:.26});mat('white',0xe0d9c8);mat('roof',0x596863,{metalness:.18});mat('wood',0xa47853);mat('sign',0xcdb67a);
 const t=plan.terminal,{u,v,w,d,y}=t;
 box('stone',w+.12,y-t.min+.04,d+.12,u,(y+t.min-.04)/2,v);
 box('stone',w,5.2,d,u,y+2.6,v);
 // Surveyed closed service/ticket hall with distinct steel ribs, window
 // lintels, recessed dark entrance and true shallow double-pitched roof.
 for(const dv of [-d/2-.055,d/2+.055]){
  for(let x=-w/2+1.2;x<w/2-1;x+=3.2){box('glass',2.2,1.3,.12,u+x,y+2.5,v+dv);box('white',2.36,.15,.22,u+x,y+1.79,v+dv);box('steel',.15,4.5,.18,u+x-1.22,y+2.4,v+dv);}
 }
 box('steel',2.2,2.85,.18,u,y+1.425,v-d/2-.11);box('glass',1.88,1.22,.2,u,y+1.85,v-d/2-.18);
 for(const side of[-1,1]){const span=d/2+.35,rise=1.12,sl=Math.hypot(span,rise),ang=Math.atan2(rise,span);box('roof',w+.65,.22,sl,u,y+5.2+rise/2,v+side*span/2,side*ang);}
 box('steel',w+.68,.19,.26,u,y+5.2+1.12,v);
 function pavilion(p,label){
  const top=p.y+3.2;
  for(const du of[-p.w/2+.35,p.w/2-.35])for(const dv of[-p.d/2+.35,p.d/2-.35]){
   const U=p.u+du,V=p.v+dv,b=ground(U,V);box('steel',.25,top-b,.25,U,(top+b)/2,V);
  }
  box('steel',p.w,.20,.18,p.u,top,p.v-p.d/2+.35);box('steel',p.w,.20,.18,p.u,top,p.v+p.d/2-.35);
  box('roof',p.w+.4,.16,p.d+.4,p.u,top+.13,p.v);
  for(let i=0;i<Math.ceil(p.w/1.1);i++){const x=p.u-p.w/2+(i+.5)*p.w/Math.ceil(p.w/1.1);box(i%3===0?'wood':'steel',.10,.12,p.d+.20,x,top-.16,p.v);}
  box('sign',Math.min(5,p.w*.65),.43,.10,p.u,top-.35,p.v-p.d/2-.22);
  sign(label,p.u,top-.35,p.v-p.d/2-.285,Math.min(4.7,p.w*.62),.34);
 }
 function sign(label,u,y,v,w,h){if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=384;c.height=64;const ctx=c.getContext?.('2d');if(!ctx)return;ctx.fillStyle='#304741';ctx.fillRect(0,0,384,64);ctx.fillStyle='#eee8d8';ctx.font='bold 26px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,192,32,367);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textures.push(tex);const m=new T.MeshStandardMaterial({map:tex,roughness:.9});materials['sign-'+label]=m;const g=new T.PlaneGeometry(w,h),o=new T.Mesh(g,m);o.position.set(u,y,v);o.rotation.y=Math.PI;o.name='Sunset '+label;root.add(o);meshes.push(o);geos.push(g);}
 sign('PASSENGER ROAD TERMINAL',u,y+4.36,v-d/2-.2,Math.min(w*.72,12),.7);
 pavilion(t.waiting,'WAITING SHELTER');pavilion(plan.canteen,'HARBOUR CANTEEN');
 // Individual bench collision envelopes are authored by the same plan.
 for(const b of plan.props){box('wood',b.w,.11,b.d,b.u,b.y+.48,b.v);box('wood',b.w,.37,.09,b.u,b.y+.73,b.v+b.d/2-.04);for(const dx of[-b.w*.36,b.w*.36])box('steel',.12,.46,.46,b.u+dx,b.y+.23,b.v);}
 // Mark two empty physical bus bays (station built; no invented scheduled bus).
 for(const x of [-76,-58])for(const side of[-1,1])for(let v=586;v<605;v+=1.5){const y=ground(x+side*2.15,v)+.087;box('white',.09,.018,1.1,x+side*2.15,y,v);}
 for(const [id,a] of batches){const g=mergeGeometries(a);a.forEach(q=>q.dispose());if(!g)continue;g.computeBoundingSphere();const o=new T.Mesh(g,materials[id]);o.name='Sunset civic '+id;o.castShadow=tier!=='low';o.receiveShadow=true;root.add(o);meshes.push(o);geos.push(g);}
 return{setTier(t){for(const o of meshes)o.castShadow=t!=='low';},dispose(){for(const o of meshes)o.removeFromParent();geos.forEach(g=>g.dispose());Object.values(materials).forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}
export function createSunsetLogisticsCity(scene,{profile,port,railReserve=()=>false,airfieldReserve=()=>false,plan=planSunsetLogisticsCity(profile,port,{railReserve,airfieldReserve}),tier='low',physicalTileAt=()=>true,architectureFactory=createCityInfill,roadMaterial=null}={}){
 if(!plan)return null;
 const root=new T.Group();root.name='Sunset Harbour Town · Phase B1 connected local streets';root.userData.sunsetCitySummary={locations:plan.markers,roads:plan.mapPaths,walks:plan.mapWalks,nationalTransport:false,localPassengerService:false};scene.add(root);
 let active=null,closed=false,current=tierName(tier),loads=0,releases=0,lastPlayer=null,lastCamera=null;
 const ground=(u,v)=>{const p=coord(u,v);return profile.heightAt(p.x,p.z);},localMatrix=new T.Matrix4(),cameraCopy=new T.PerspectiveCamera();
 function geometryStats(group){let draws=0,triangles=0;group.traverseVisible(o=>{if(!o.isMesh)return;const count=o.isInstancedMesh?o.count:1;if(count<=0)return;draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*count;});return{draws,triangles};}
 function selectionPolicy(base,{camera,tier,context}){const budgets=CAPITAL_ARCH_BUDGETS[tierName(tier)],p=context?.player,visible=new Set(base.visible),detail=[];let cost=0;
  if(p)for(const [i,a]of plan.placements.entries()){const b=a.bounds,d=Math.hypot(Math.max(b.a-p.x,0,p.x-b.b),Math.max(b.c-p.z,0,p.z-b.d));if(d<=48)visible.add(i);}
  if(camera?.isCamera&&p)for(const i of base.detail){const c=CAPITAL_ARCH_TRIANGLES[plan.placements[i].model];if(detail.length>=budgets.detail||cost+c>budgets.triangles||!visible.has(i))continue;detail.push(i);cost+=c;}
  const ids=[...visible].sort((a,b)=>a-b),high=new Set(detail);return {...base,visible:ids,detail,cap:budgets.detail,proxy:ids.filter(i=>!high.has(i))};
 }
 function mount(){
  const group=new T.Group();group.position.set(P.shoreX,0,P.shoreZ);group.rotation.y=YAW;root.add(group);group.name='Original harbour town local metre anchor';
  const geos=[],mats=[],maps=[],surfaceMeshes=[];
  const texture=(p)=>{const t=tileTexture(p);maps.push(t);return t;},material=(color,map)=>{const m=new T.MeshStandardMaterial({color,map:map||null,roughness:.94});mats.push(m);return m;};
  const rm=roadMaterial?.isMaterial?roadMaterial:material(0xc1c1bc,texture(false)),pm=material(0xe0dcd2,texture(true)),paint=material(0xe5ded1,null);
  for(const [k,tris]of Object.entries(plan.parts)){const g=surface(tris),m=new T.Mesh(g,k==='road'?rm:k==='stripe'?paint:pm);m.name='Sunset Town physical '+k;m.receiveShadow=current!=='low';if(k==='road')m.userData.trafficRoadSurface=true;if(k==='sidewalk'||k==='frontage')m.userData.trafficSidewalkSurface=true;group.add(m);surfaceMeshes.push(m);geos.push(g);}
  const fGeo=new T.BoxGeometry(1,1,1),fMat=material(0xa69c8b,null),plinth=new T.InstancedMesh(fGeo,fMat,plan.foundations.length),o=new T.Object3D();plinth.name='Sunset individually grounded facade foundations';plinth.castShadow=false;plinth.receiveShadow=current!=='low';
  for(const [i,f]of plan.foundations.entries()){const h=f.maxY-f.minY;o.position.set(f.u,(f.maxY+f.minY)/2,f.v);o.scale.set(f.w,h,f.d);o.updateMatrix();plinth.setMatrixAt(i,o.matrix);}plinth.instanceMatrix.needsUpdate=true;plinth.computeBoundingSphere();group.add(plinth);geos.push(fGeo);
  const architecture=architectureFactory(group,plan.placements,current==='low',{deferKits:true,selectionPolicy});
  const industryPlan={buildings:plan.workshops,trucks:plan.trucks,silos:[],trees:plan.trees,triangles:[],mapPaths:[],sample:(u,v)=>{const q=coord(u,v);return plan.sample(q.x,q.z);},profile:{heightAt:ground}};
  const industry=createEastReachIndustry(group,industryPlan,{x:0,z:0},current,{includeRoad:false,rootName:'Sunset original machine and freight works',originalYard:false});
  const civic=civicGeometry(group,plan,ground,current);
  active={group,architecture,industry,civic,plinth,geos,mats,maps,surfaceMeshes};loads++;
 }
 function unload(){if(!active)return;const a=active;active=null;a.architecture.dispose();a.industry.dispose();a.civic.dispose();a.plinth.dispose();a.geos.forEach(g=>g.dispose());a.mats.forEach(m=>m.dispose());a.maps.forEach(m=>m.dispose());a.group.removeFromParent();releases++;}
 function cameraLocal(camera,group){
  if(!camera?.isCamera)return null;group.updateWorldMatrix(true,false);camera.updateWorldMatrix(true,false);
  cameraCopy.projectionMatrix.copy(camera.projectionMatrix);cameraCopy.projectionMatrixInverse.copy(camera.projectionMatrixInverse);cameraCopy.near=camera.near;cameraCopy.far=camera.far;
  cameraCopy.matrix.copy(localMatrix.copy(group.matrixWorld).invert().multiply(camera.matrixWorld));cameraCopy.matrixAutoUpdate=false;cameraCopy.updateMatrixWorld(true);return cameraCopy;
 }
 function prepare(p,camera=lastCamera,{quality=current}={}){
  if(closed||!Number.isFinite(p?.x)||!Number.isFinite(p?.z))return false;lastPlayer=p;lastCamera=camera||lastCamera;if(quality!==current)setTier(quality,false);
  if(!active&&(Math.abs(p.x-SUNSET_CITY.x)>1500||Math.abs(p.z-SUNSET_CITY.z)>1500))return false;
  const d=distance(p);if(d>(active?850:650)){unload();return false;}if(!active&&physicalTileAt(p.x,p.z))mount();return !!active;
 }
 function update(p,camera=lastCamera,{quality=current,heightAboveGround=null}={}){
  if(!prepare(p,camera,{quality}))return;
  const q=local(p.x,p.z),player={x:q.u,z:q.v,y:p.y,walking:!!p.walking},height=heightAboveGround??Math.max(0,(p.y??ground(q.u,q.v))-ground(q.u,q.v)),view=cameraLocal(lastCamera,active.group);
  active.architecture.update(view,current,{player,height});active.industry.update(player,current);
 }
 function setTier(t,reprepare=true){const n=tierName(t);if(n===current)return;current=n;if(active){active.architecture.setTier(n);active.industry.setTier(n);active.civic.setTier(n);for(const s of active.surfaceMeshes)s.receiveShadow=n!=='low';active.plinth.receiveShadow=n!=='low';if(reprepare&&lastPlayer)update(lastPlayer,lastCamera);}}
 function interactionAt(p,r=3){if(!active)return null;const q=local(p.x,p.z);for(const [id,name,u,v,desc]of [[plan.terminal.id,'Sunset passenger road terminal',plan.terminal.waiting.u,plan.terminal.waiting.v,'Sheltered public waiting area with two marked bus bays. No scheduled passenger service in this phase.'],[plan.canteen.id,'Harbour canteen',plan.canteen.u,plan.canteen.v,'A connected open-air workers’ canteen and public seating.']]){
  if(Math.hypot(q.u-u,q.v-v)<=r+1){const spot=coord(u,v);return{id,name,type:'scenery',...spot,y:ground(u,v)+.165,description:desc};}}return null;}
 return{root,plan,destination:plan.destination,destinations:plan.markers,mapPaths:plan.mapPaths,mapWalks:plan.mapWalks,reserve:plan.reserve,update,prepare,setTier,interactionAt,sample:(x,z,o)=>active?plan.sample(x,z,o):null,nearObstacles:(x,z,r)=>active?plan.nearObstacles(x,z,r):[],nearestRoad:p=>active?plan.nearestRoad(p):null,get ready(){return active?.architecture.ready??Promise.resolve(false);},get loaded(){return !!active;},get stats(){return{...plan.stats,loaded:!!active,loads,releases,...(active?geometryStats(active.group):{draws:0,triangles:0}),architecture:active?{...active.architecture.stats,loadedKits:[...active.architecture.stats.loadedKits],requestedKits:[...active.architecture.stats.requestedKits],failedKits:[...active.architecture.stats.failedKits]}:null};},dispose(){if(closed)return;closed=true;unload();root.removeFromParent();}};
}
