// Original fictional coastal retreat, authored from architectural modules.
// No copied resort identity or official rating. Only the reception and grounds
// are walkable; upper guest rooms are represented by the exterior envelope.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createCoralCoastalAccess} from './coral-coastal-access.js';
import {createVillaSurfaceTextures,villaMaterialMaps,metreTile,projectVillaUV,createVillaProxyPalm} from './coastal-villa-finish.js';
export const CORAL_HOTEL=Object.freeze({id:'coral-haven-retreat',name:'Coral Haven Retreat',x:431110.54197708465,z:287923.7971784627,yaw:0});
const X=CORAL_HOTEL.x,Z=CORAL_HOTEL.z;
const inside=(x,z,a,b,c,d)=>x>=a&&x<=b&&z>=c&&z<=d;
const footprint=[-17.5,17.5,-14.5,14.5];
const samples=(fn)=>{for(let x=-18;x<=18;x+=2)for(let z=-15;z<=15;z+=2)if(!fn(X+x,Z+z))return false;return true;};
export function surveyCoralHotel(profile){
 let min=Infinity,max=-Infinity;
 if(!profile?.continental||!samples((x,z)=>{const y=profile.heightAt(x,z);if(!Number.isFinite(y)||profile.waterAt(x,z,.7)||profile.continentalRoadNear?.(x,z,1)||profile.capitalDevelopmentNear?.(x,z,1))return false;min=Math.min(min,y);max=Math.max(max,y);return true})||max-min>.20)return null;
 const x=X,z=Z+12;
 if(profile.waterAt(x,z,.7))return null;
 return {...CORAL_HOTEL,foundationY:max+.045,minGround:min,maxGround:max,arrivalX:x,arrivalZ:z,regional:true,arrivalY:max+5,hotel:true};
}
export function coralHotelDestination(profile){const s=surveyCoralHotel(profile);return s?{...s,x:s.arrivalX,z:s.arrivalZ}:null}
export function createRegionalHotel(scene,{profile,tier='low',physicalTileAt=()=>null,nearObstacles=()=>[],enableGLB=true}={}){
 const root=new T.Group();root.name='Coral Haven Retreat · fictional luxury coastal hotel';scene.add(root);
 const site=surveyCoralHotel(profile),access=site?createCoralCoastalAccess(scene,{profile,hotel:site,tier,physicalTileAt,nearObstacles}):null;let quality=tier,active=null,disposed=false,serial=0;
 const stats={loaded:false,draws:0,triangles:0,glass:true,glbPlants:false};
 function mount(){
  const generation=++serial,base=site.foundationY,house=new T.Group();house.position.set(X,base,Z);root.add(house);
  const mats=[],textures=[],geos=[],batches=new Map(),obstacles=[],floorRects=[],palmPositions=[];
  const mat=(color,roughness=.72,metalness=0,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness,metalness,...extra});mats.push(m);return m};
  const finish=createVillaSurfaceTextures();textures.push(...finish.textures);
  const stone=metreTile(mat('#dfc5a0',.85,0,villaMaterialMaps(finish.stone,.3)),2.3);
  const plaster=mat('#f4e8d4',.78),sand=mat('#cda77d',.91),wood=metreTile(mat('#9a6540',.62,0,villaMaterialMaps(finish.wood,.3)),2.1);
  const pavement=metreTile(mat('#d9d4c8',.81,0,villaMaterialMaps(finish.paver,.35)),2.2);
  const bronze=mat('#8c6740',.3,.65),dark=mat('#263d40',.65),glass=mat('#4b7575',.24,.18,{envMapIntensity:.85}),cream=mat('#f9e2b8',.65),teal=mat('#265b55',.76),grass=mat('#547346',.95),leaf=mat('#376446',.91),light=mat('#fed19d',.58,0,{emissive:0xf29b48,emissiveIntensity:.42}),roof=mat('#325350',.9),white=mat('#f7f1db',.8);
  function solid(x,y,z,w,h,d,id,kind='hotel-wall'){obstacles.push({id:'coral-hotel-'+id,kind,minX:X+x-w/2,maxX:X+x+w/2,minZ:Z+z-d/2,maxZ:Z+z+d/2,minY:base+y-h/2,maxY:base+y+h/2})}
  function add(g,m,x,y,z,rx=0,ry=0,rz=0){const o=new T.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.updateMatrix();const q=g.index?g.toNonIndexed():g;q.applyMatrix4(o.matrix);if(q!==g)g.dispose();projectVillaUV(q,m.userData.villaTileMetres);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(q);}
  function box(x,y,z,w,h,d,m,id){add(new T.BoxGeometry(w,h,d),m,x,y,z);if(id)solid(x,y,z,w,h,d,id)}
  function cyl(x,y,z,a,b,h,m,n=12){add(new T.CylinderGeometry(a,b,h,n),m,x,y,z)}
  function slab(x0,x1,z0,z1,top,m,id){const h=.20;box((x0+x1)/2,top-h/2,(z0+z1)/2,x1-x0,h,z1-z0,m);floorRects.push({x0,x1,z0,z1,y:base+top,id});}
  // Supported near-level plinth: no platform over water. Broad open entry.
  slab(-17.4,17.4,-14.4,14.4,0,pavement,'courtyard');
  slab(-12,12,-11,1.2,.06,stone,'reception');
  const w=(x,z,w,h,d,m,id,y=h/2+.06)=>box(x,y,z,w,h,d,m,id);
  // Ground reception with an actual 5m door opening on south and wide glazing.
  w(0,-10.8,24,4.6,.35,plaster,'rear-wall');w(-11.8,-4.8,.35,4.6,12,stone,'west-wing-wall');w(11.8,-4.8,.35,4.6,12,stone,'east-wing-wall');
  for(const s of [-1,1]){
   w(s*7.35,1.03,9.7,4.4,.32,glass,'lobby-glazing-'+s);
   for(const x of [3.1,5.7,8.3,10.9])box(s*x,2.27,1.2,.16,4.42,.23,bronze);
   box(s*2.63,2.27,1.2,.27,4.42,.65,stone);
   box(s*10.8,2.27,1.2,.32,4.42,.65,stone);
  }
  w(0,1.03,5.1,.6,.35,stone,'door-lintel',4.18);
  // Architectural wings with layered frames, dark inward glazing and curved
  // lintels, deep eaves and a rooftop restaurant silhouette (not enterable).
  box(0,4.72,-4.9,24.8,.35,12.8,plaster,'upper-floor-structure');
  for(let floor=0;floor<2;floor++){
   const y=4.9+floor*3.25,depth=11.8-floor*.5;
   box(0,y+.14,-5,24.6,.28,depth+.8,stone);
   box(0,y+1.55,-10.65,23.5,3.1,.3,plaster,'guest-rear-'+floor);
   for(const s of [-1,1]){box(s*11.55,y+1.55,-5,.34,3.1,depth,plaster,'guest-side-'+floor+'-'+s);box(s*10.8,y+1.55,.6,1.45,3.1,.4,stone);}
   for(let i=-4;i<=4;i++){
    const x=i*2.45;
    box(x,y+1.48,.48,1.95,2.36,.19,glass,'guest-window-'+floor+'-'+i);
    box(x,y+.14,1.12,2.05,.18,.85,plaster);
    box(x,y+.68,1.45,2.05,.95,.07,bronze);
    box(x,y+1.20,.62,2.10,.13,.26,stone);
    box(x-1.04,y+1.50,.66,.18,2.6,.33,stone);box(x+1.04,y+1.50,.66,.18,2.6,.33,stone);
    add(new T.TorusGeometry(.89,.12,6,14,Math.PI),stone,x,y+2.38,.67);
    for(let l=-2;l<=2;l++)box(x+l*.33,y+1.54,.61,.052,2.25,.10,bronze);
   }
   box(0,y+3.1,-5,25.0,.24,depth+1.3,plaster);
  }
  box(0,11.49,-5,26.0,.28,13,stone,'roof-deck');
  // Hipped terracotta-teal roof with a low central lantern. Roof collision
  // conservative solid envelope, no ability to land inside guest rooms.
  add(new T.CylinderGeometry(6.2,7.9,1.8,4),roof,0,12.52,-5,0,Math.PI/4,0);solid(0,12.5,-5,11.4,1.8,11.4,'roof-lantern');
  box(0,12.2,-5,24.1,.55,10.4,roof,'roof-upper');for(const s of [-1,1])box(s*11.5,12.68,-5,.28,.78,10.4,bronze);
  // Porte-cochère with warm recessed downlights and stone colonnade.
  box(0,3.52,4.1,12,.42,6.0,wood,'canopy-roof');box(0,3.78,4.1,12.4,.11,6.3,stone);
  for(const x of [-5.7,5.7])for(const z of [2.2,6.4]){
   cyl(x,1.7,z,.22,.33,3.4,stone);cyl(x,.18,z,.42,.42,.36,plaster);cyl(x,3.25,z,.38,.38,.28,plaster);solid(x,1.70,z,.66,3.4,.66,'portico-'+x+'-'+z);
  }
  for(const x of [-4,0,4])box(x,3.28,4.8,.25,.06,.25,light);
  // Open reception: welcome counter, seating groups with real collision,
  // drinks side table and decorative art. Wide central corridor remains clear.
  box(0,4.58,-4,22,.08,.15,light);
  box(0,.61,-8.4,6.6,1.10,1.15,wood,'reception-desk');box(0,1.18,-8.4,6.8,.10,1.28,cream);
  box(0,2.85,-10.52,7.9,2.1,.06,teal);for(let k=-8;k<=8;k++)box(k*.43,2.85,-10.43,.05,1.75,.04,bronze);
  // Raised stone rim and fluted timber backdrop, decorative brass relief.
  for(const side of [-1,1]){
   box(side*7.9,2.26,-10.53,5.0,4.28,.12,stone);
   for(let k=0;k<17;k++)box(side*(5.6+k*.27),2.26,-10.40,.095,4.1,.11,wood);
   box(side*9.95,2.7,-10.25,.64,1.55,.10,light);
   box(side*9.95,1.99,-10.19,.84,.09,.15,bronze);
  }
  for(let k=-10;k<=10;k++)box(k*.29,.62,-7.80,.09,1.04,.07,bronze);
  box(0,.09,-2.9,3.6,.014,8.0,teal);for(const side of [-1,1])box(side*1.69,.101,-2.9,.05,.01,7.9,cream);
  // Suspended brass ring light and a sculptural central chandelier.
  for(const side of [-1,1])box(side*.98,4.1,-3.6,.036,1.11,.036,bronze);
  for(const ring of [[1.55,3.78],[1.07,3.45],[.58,3.08]])add(new T.TorusGeometry(ring[0],.055,6,24),bronze,0,ring[1],-3.6,Math.PI/2,0,0);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;cyl(Math.sin(a)*1.55,3.58,-3.6+Math.cos(a)*1.55,.075,.11,.34,light,8);}
  // Hospitality mural on each wall with a non-branded art pattern.
  for(const side of [-1,1]){
   box(side*11.54,2.40,-3.4,.07,1.95,3.8,teal);
   for(let i=0;i<8;i++)cyl(side*11.47,2.2+Math.sin(i*.7)*.44,-4.88+i*.42,.15,.15,.07,bronze,10);
   box(side*9.8,.075,-3.5,3.3,.02,6.0,cream);
  }
  function chair(x,z,angle=0){box(x,.34,z,1.15,.68,.90,wood);box(x,.70,z,1.10,.18,.84,cream);box(x,.93,z+.39,1.1,.65,.19,teal);solid(x,.65,z,1.15,1.3,1.06,'chair-'+x+'-'+z);}
  function table(x,z){cyl(x,.53,z,.62,.62,.12,stone);cyl(x,.26,z,.13,.32,.51,bronze);solid(x,.30,z,1.25,.62,1.25,'table-'+x+'-'+z);}
  for(const x of [-8,8]){
   for(const z of [-5,-1.7])chair(x,z);table(x,-3.45);
   box(x-Math.sign(x)*1.65,.47,-3.5,.86,.82,2.15,teal,'sofa-'+x);box(x-Math.sign(x)*1.91,.91,-3.5,.31,.76,2.15,wood);
   box(x-Math.sign(x)*1.61,.87,-3.5,.79,.14,1.90,cream);
   box(x,1.3,-7.5,1.2,.25,1.2,stone);
   // Outdoor dining terrace, away from landing/walk line
   chair(x,8.1);chair(x,10.65);table(x,9.4);
   cyl(x,1.4,9.4,.055,.055,2.8,wood);
   add(new T.ConeGeometry(1.62,.45,12),cream,x,2.65,9.4);
   solid(x,1.48,9.4,.13,2.8,.13,'umbrella-'+x);
  }
  // Deep garden borders, palms, terracotta planters. Low-cost original palm
  // geometry stays available if optional licensed GLB fails to load.
  for(const x of [-14.7,14.7]){
   box(x,.10,1,3.2,.2,23.5,grass);for(const z of [-8.4,0,9.8]){
    cyl(x,.29,z,.78,.69,.58,stone);solid(x,.29,z,1.58,.58,1.58,'planter-'+x+'-'+z);
    palmPositions.push({id:'hotel-palm-'+x+'-'+z,name:'PottedTropical',x,y:.56,z,scale:1.3,yaw:(x+z)*.2});
    // fallback potted fan made from real merged proxy fronds, scaled locally.
   }
  }
  // Actual GLB foliage is lazy provided by the existing original kit. For
  // CPU fixtures or failed asset loads use original modelled foliage.
  for(const x of [-10.4,10.4]){cyl(x,.26,-8.35,.49,.43,.52,stone);solid(x,.26,-8.35,.99,.52,.99,'interior-planter-'+x);palmPositions.push({id:'interior-planter-'+x,name:'PottedTropical',x,y:.48,z:-8.35,scale:.9,yaw:x*.2});}
  // Four original pinned-height palm crowns, no extra licensed file decode;
  // instanced real fronds and trunk rather than block-like tree stand-ins.
  const palm=createVillaProxyPalm(973),bark=mat('#9b7755',.84),frond=mat('#d9e4c7',.92,0,{vertexColors:true,side:T.DoubleSide});
  const palmT=new T.InstancedMesh(palm.trunk,bark,4),palmF=new T.InstancedMesh(palm.fronds,frond,4);geos.push(palm.trunk,palm.fronds);house.add(palmT,palmF);
  const q=new T.Object3D();let pidx=0;for(const x of [-14.6,14.6])for(const z of [-11.4,5.4]){q.position.set(x,.20,z);q.scale.setScalar(1.35);q.rotation.y=pidx*1.71;q.updateMatrix();palmT.setMatrixAt(pidx,q.matrix);palmF.setMatrixAt(pidx++,q.matrix);solid(x,2.3,z,.45,4.6,.45,'palm-trunk-'+x+'-'+z);}
  palmT.instanceMatrix.needsUpdate=true;palmF.instanceMatrix.needsUpdate=true;palmT.computeBoundingSphere();palmF.computeBoundingSphere();
  const fanGeos=[];for(const p of palmPositions)for(let j=0;j<8;j++){const a=j*Math.PI/4,o=new T.Object3D();o.position.set(p.x+Math.sin(a)*.48,p.y+.65,p.z+Math.cos(a)*.48);o.rotation.z=-Math.sin(a)*.75;o.rotation.x=Math.cos(a)*.75;o.updateMatrix();const source=new T.ConeGeometry(.21,1.45,5),g=source.toNonIndexed();source.dispose();g.applyMatrix4(o.matrix);fanGeos.push(g);}const fan=mergeGeometries(fanGeos);fanGeos.forEach(g=>g.dispose());geos.push(fan);const foliageFallback=new T.Mesh(fan,leaf);house.add(foliageFallback);
  // Name sign is embedded vector strokes to avoid any external texture/font;
  // use the existing canvas drawing path with a crisp original identity.
  const canvas=typeof document!=='undefined'?document.createElement('canvas'):null;
  if(canvas){canvas.width=1024;canvas.height=160;const c=canvas.getContext('2d');if(c){c.fillStyle='#214d49';c.fillRect(0,0,1024,160);c.fillStyle='#f6e4bc';c.textAlign='center';c.font='bold 65px Georgia,serif';c.fillText('CORAL HAVEN',512,70);c.font='28px sans-serif';c.fillText('C O A S T A L   R E T R E A T',512,118);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;textures.push(tex);const sign=mat('#ffffff',.8,0,{map:tex});const mesh=new T.Mesh(new T.PlaneGeometry(7.9,1.23),sign);mesh.position.set(0,3.10,7.27);house.add(mesh);geos.push(mesh.geometry);}}
  for(const [m,gs] of batches){const g=mergeGeometries(gs,false);gs.forEach(q=>q.dispose());if(!g)continue;g.computeBoundingSphere();const o=new T.Mesh(g,m);o.castShadow=quality!=='low';o.receiveShadow=quality!=='low';house.add(o);geos.push(g);}
  const calculate=()=>{let draws=0,triangles=0;house.traverse(o=>{if(o.isMesh&&o.visible){draws++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});Object.assign(stats,{draws,triangles});};
  const a={house,obstacles,floorRects,mats,textures,geos,foliageFallback,assets:null,plantBatch:null,calculate};active=a;stats.loaded=true;calculate();
  if(enableGLB&&typeof window!=='undefined')import('./greenery.js').then(({createGreeneryAssets,createPlacementBatch})=>{if(active!==a||serial!==generation)return;const assets=createGreeneryAssets();a.assets=assets;return assets.ready.then(src=>{if(!src||active!==a||serial!==generation)return;const batch=createPlacementBatch(house,src,palmPositions,{prefix:'Hotel licensed tropical planters',tier:quality});if(!batch)return;a.plantBatch=batch;batch.setVisibleIds(new Set(palmPositions.map(p=>p.id)));foliageFallback.visible=false;stats.glbPlants=true;calculate();});}).catch(()=>{});
 }
 function unload(){access?.unload();serial++;if(!active)return;const a=active;active=null;a.plantBatch?.dispose?.();a.assets?.dispose();a.house.removeFromParent();a.geos.forEach(g=>g.dispose());a.mats.forEach(m=>m.dispose());a.textures.forEach(t=>t.dispose());Object.assign(stats,{loaded:false,draws:0,triangles:0,glbPlants:false});}
 function loaded(){return !!site&&samples((x,z)=>!!physicalTileAt(x,z));}
 function update(p){if(disposed||!site)return;const near=Math.hypot(p.x-X,p.z-Z)<(active?210:145);if(!near||!loaded()){unload();return;}if(!active){if(nearObstacles(X,Z,26).some(b=>b.minX<X+18&&b.maxX>X-18&&b.minZ<Z+15&&b.maxZ>Z-15))return;mount();}if(active)access?.update(p);}
 function setTier(t){access?.setTier(t);quality=t;if(active)active.house.traverse(o=>{if(o.isMesh){o.castShadow=t!=='low';o.receiveShadow=t!=='low'}});}
 function floorAt(x,z,opts={}){if(!active)return access?.floorAt(x,z,opts)||null;let y=-Infinity;for(const f of active.floorRects)if(inside(x-X,z-Z,f.x0,f.x1,f.z0,f.z1))y=Math.max(y,f.y);if(!Number.isFinite(y)||Number.isFinite(opts.priorY)&&Math.abs(y-opts.priorY+.025)>.5||Number.isFinite(opts.spawnFromY)&&y>opts.spawnFromY+.1)return access?.floorAt(x,z,opts)||null;return {y,kind:'hotel-courtyard',material:'paver'};}
 function near(x,z,r=12){return [...(active?active.obstacles.filter(b=>x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ):[]),...(access?.nearObstacles(x,z,r)||[])];}
 return {root,site,stats,access,update,setTier,floorAt,nearObstacles:near,plotBounds:site?{minX:X-17.5,maxX:X+17.5,minZ:Z-14.5,maxZ:Z+14.5}:null,dispose(){disposed=true;unload();access?.dispose();root.removeFromParent();}};
}
