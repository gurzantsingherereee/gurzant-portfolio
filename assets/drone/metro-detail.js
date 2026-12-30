// Original AIR compact-shuttle detailing. Geometry is tied to the existing metro alignment and
// station/stair dimensions; the network, train positions and simulation are deliberately unchanged.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {METRO_LOOP,METRO_TRACKS,METRO_STATIONS,METRO_SURFACE,TRACK_GAUGE,metroSample,METRO_SUPPORTS,METRO_ACCESS_PATHS} from './metro-network.js';
import {roadRibbon} from './road-ribbon.js';
import {slicePath,stationPedestrianLinks,distanceToRoadNetwork,ROAD_WIDTH} from './traffic-paths.js';
import {aabb} from './collision.js';
import {buildMetroGallery,METRO_GALLERY_ZONE} from './metro-gallery.js';
export const METRO_DETAIL={deckWidth:7.4,deckTop:METRO_SURFACE-.16,deckDepth:.62,platformInner:3.30,platformOuter:6.00,platformTop:METRO_SURFACE+.21,canopyInner:3.40,canopyUnderside:METRO_SURFACE+2.54,stairWidth:1.50,stairRun:13,stairCount:34,carWidth:2.46,carLength:4.03,carHeight:2.51};
export function metroMaterials(){
 const P={concrete:['#a9aa9f',.88],edge:['#d8d4c7',.82],ballast:['#545e60',.91],sleeper:['#77786d',.94],rail:['#79878b',.32,.63],steel:['#38515b',.42,.45],roof:['#688b91',.55,.28],roofTrim:['#d8e2df',.44,.32],platform:['#b8bdb5',.82],tactile:['#d9ad43',.75],black:['#242c30',.75],car:['#d8dedb',.38,.4],carLow:['#839597',.44,.4],orange:['#e46a32',.5,.22],glass:['#264753',.23,.36],window:['#719ba3',.26,.18],door:['#aab8b8',.38,.35],head:['#f3f8e8',.28,0,'#fff7cb',2.2],tail:['#8f422f',.32,0,'#d94a36',1.55],lamp:['#f6e2ac',.38,0,'#ffe2a5',.65]};
 return Object.fromEntries(Object.entries(P).map(([k,[color,roughness,metalness=0,emissive='#000000',emissiveIntensity=0]])=>[k,new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity})]));
}
const box=(g,x,y,z,w,h,d,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o};
function rounded(g,x,y,z,w,h,d,r,m,lite){const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,lite?1:2,r),m);o.position.set(x,y,z);g.add(o);return o}
function beam(g,a,b,w,d,m){const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p),o=new T.Mesh(new T.BoxGeometry(w,v.length(),d),m);o.position.copy(p.add(q).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());g.add(o);return o}
function cylinder(g,x,y,z,r,h,m,axis='y',n=10){const o=new T.Mesh(new T.CylinderGeometry(r,r,h,n),m);o.position.set(x,y,z);if(axis==='x')o.rotation.z=Math.PI/2;g.add(o);return o}
function strip(root,path,width,offset,y,depth,mat){const g=roadRibbon(path,width,offset,y,depth);if(g){const o=new T.Mesh(g,mat);root.add(o);return o}}
// Previously both track-wide hardware batches intersected nearly every
// camera (including the much smaller sun-shadow frustum). Keep identical
// source instances and transforms, but bound each batch locally so Three
// can independently reject offscreen pieces in both render passes.
const HARDWARE_CELL=80;
function instanced(root,geometry,mat,rows,lite,name){
 if(!rows.length)return [];const cells=new Map();
 for(const p of rows){const key=Math.floor(p.x/HARDWARE_CELL)+','+Math.floor(p.z/HARDWARE_CELL);let a=cells.get(key);if(!a){a=[];cells.set(key,a)}a.push(p);}
 const meshes=[],mx=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),sc=new T.Vector3(1,1,1),axis=new T.Vector3(0,1,0);
 for(const [key,items] of cells){const o=new T.InstancedMesh(geometry,mat,items.length);o.name='Metro '+name+' '+key;o.userData.metroHardware=name;
  for(let i=0;i<items.length;i++){const p=items[i];q.setFromAxisAngle(axis,p.yaw);mx.compose(v.set(p.x,p.y,p.z),q,sc);o.setMatrixAt(i,mx)}
  o.castShadow=!lite;o.receiveShadow=!lite;o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();root.add(o);meshes.push(o);
 }
 return meshes;
}
function stationSign(s,signTextures){
 const c=document.createElement('canvas');c.width=640;c.height=160;const ctx=c.getContext('2d');
 ctx.fillStyle='#163845';ctx.fillRect(0,0,640,160);ctx.fillStyle='#ef8a50';ctx.fillRect(0,0,14,160);ctx.fillStyle='#98dfe4';ctx.font='bold 27px sans-serif';ctx.textAlign='center';ctx.fillText('AIR METRO  /  '+String(s.index+1).padStart(2,'0'),320,43);
 ctx.fillStyle='#ffffff';ctx.font='bold 47px sans-serif';ctx.fillText(s.name.toUpperCase(),320,108,610);ctx.font='18px sans-serif';ctx.fillStyle='#e1f1ee';ctx.fillText('CONTINUOUS CITY LINE',320,148);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;signTextures.push(tex);return new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
}
function localBounds(s,x,y,z,w,h,d){const t=Math.atan2(s.dx,s.dz),c=Math.abs(Math.cos(t)),q=Math.abs(Math.sin(t));return aabb(s.x+x*s.dz+z*s.dx,y,s.z-x*s.dx+z*s.dz,c*w+q*d,h,q*w+c*d)}
export function buildMetroInfrastructure({scene,root,lite,materials:M,colliders,railPillars,signTextures}){
 const stationColliderStart=colliders.length,h=METRO_SURFACE,stats={stations:0,canopies:0,trusses:0,steps:0,railPosts:0,piers:0,sleepers:0,platformSafety:0};
 const repeatRoot=new T.Group();repeatRoot.name='AIR metro repeated rail hardware';scene.add(repeatRoot);
 // Slab, box-girder undersurface and continuous running rails at exactly the original levels.
 strip(root,METRO_LOOP,7.4,0,h-.16,.62,M.concrete);
 strip(root,METRO_LOOP,5.75,0,h-.38,.40,M.edge);
 strip(root,METRO_LOOP,6.78,0,h-.135,.085,M.ballast);
 const stationGaps=METRO_STATIONS.map(s=>[s.along-7.45,s.along+7.45]).sort((a,b)=>a[0]-b[0]);let end=0;
 const walkway=(a,b)=>{if(b-a<.1)return;const p=slicePath(METRO_LOOP,a,b);for(const side of [-1,1]){strip(root,p,.23,side*3.53,h+.23,.30,M.concrete);strip(root,p,.065,side*3.55,h+.66,.065,M.steel);}};
 for(const [a,b] of stationGaps){walkway(end,Math.max(end,a));end=Math.max(end,b)}walkway(end,METRO_LOOP.length);
 const ties=[],clips=[],trackPosts=[];
 for(const t of METRO_TRACKS){
  for(const side of [-1,1]){strip(root,t.path,.17,side*TRACK_GAUGE,h-.095,.035,M.rail);strip(root,t.path,.065,side*TRACK_GAUGE,h-.035,.08,M.steel);strip(root,t.path,.095,side*TRACK_GAUGE,h,.045,M.rail)}
  for(let d=0;d<t.path.length;d+=lite?1.28:.75){const p=metroSample(t.path,d);ties.push({...p,y:h-.12});if(!lite)for(const sign of [-1,1])clips.push({x:p.x+p.dz*sign*TRACK_GAUGE,z:p.z-p.dx*sign*TRACK_GAUGE,y:h-.072,yaw:p.yaw})}
 }
 stats.sleepers=ties.length;instanced(repeatRoot,new T.BoxGeometry(2.10,.12,.23),M.sleeper,ties,lite,'sleepers');
 if(clips.length)instanced(repeatRoot,new T.BoxGeometry(.24,.047,.14),M.black,clips,lite,'clips');
 // Authored piers and roadside portals: never insert columns into travel lanes.
 for(const support of METRO_SUPPORTS){
  const p=metroSample(METRO_LOOP,support.along),offs=support.feet.map(f=>(f.x-p.x)*p.dz-(f.z-p.z)*p.dx),H=h-.7;
  for(const f of support.feet){
   const baseY=f.y??0,shaftH=H-baseY,midY=baseY+shaftH/2,shaftW=support.kind==='water-column'?1.35:support.kind==='portal'?1.24:1.08;
   const shaft=rounded(root,f.x,midY,f.z,shaftW,shaftH,shaftW,.10,M.concrete,lite);shaft.rotation.y=p.yaw;
   const plinth=box(root,f.x,baseY+.13,f.z,shaftW+.18,.26,shaftW+.18,M.edge);plinth.rotation.y=p.yaw;
   railPillars.push(aabb(f.x,midY,f.z,shaftW,shaftH,shaftW));stats.piers++;
  }
  const lo=Math.min(-3.45,...offs.map(x=>x-.65)),hi=Math.max(3.45,...offs.map(x=>x+.65)),mid=(lo+hi)/2;
  const beamW=hi-lo,cross=rounded(root,p.x+p.dz*mid,h-.82,p.z-p.dx*mid,beamW,beamW>12?.65:.32,1.3,.10,beamW>12?M.steel:M.concrete,lite);cross.rotation.y=p.yaw;
  // Long portal headers are steel braced girders, not thin floating concrete strips.
  if(beamW>14){
   const rows=Math.ceil(beamW/2.5),at=(o,y,k)=>[p.x+p.dz*o+p.dx*k,y,p.z-p.dx*o+p.dz*k];
   for(const k of [-.48,.48]){
    beam(root,at(lo,h-.95,k),at(hi,h-.95,k),.15,.14,M.steel);
    beam(root,at(lo,h-1.36,k),at(hi,h-1.36,k),.15,.14,M.steel);
    for(let j=0;j<rows;j++){const o=lo+beamW*j/rows,e=lo+beamW*(j+1)/rows;beam(root,at(o,h-.95,k),at(e,h-1.36,k),.09,.10,M.steel);if(!lite)beam(root,at(o,h-1.36,k),at(e,h-.95,k),.075,.085,M.steel);}
   }
  }
  for(const side of [-1,1]){const x=p.x+p.dz*side*1.68,z=p.z-p.dx*side*1.68,b=box(root,x,h-.65,z,1.85,.13,.74,M.black);b.rotation.y=p.yaw}
 }
 for(const link of METRO_ACCESS_PATHS)if(link.path.length>.15)strip(root,link.path,link.width,0,.12,.05,M.platform);
 // Station building: two side platforms beneath steel-framed, pitched metal roofs. Train envelopes stay clear.
 for(const s of METRO_STATIONS){
  stats.stations++;const station=new T.Group();station.name='AIR station '+s.zone;station.position.set(s.x,0,s.z);station.rotation.y=Math.atan2(s.dx,s.dz);root.add(station);
  const signage=stationSign(s,signTextures),top=h+.21,outerRail=5.94,covered=s.zone===METRO_GALLERY_ZONE;
  if(covered)buildMetroGallery(station,{top,lite,collider:(...a)=>colliders.push(localBounds(s,...a))});
  for(const side of [-1,1]){
   const x=side*4.65;
   box(station,x,h+.06,0,2.7,.30,14,M.platform);
   box(station,x,h-.16,0,2.43,.22,14,M.concrete);
   box(station,side*3.39,top+.025,0,.18,.05,14,M.tactile);
   box(station,side*3.30,top-.04,0,.10,.12,14,M.edge);
   if(!lite)for(let z=-6.8;z<6.9;z+=.35)box(station,side*3.39,top+.054,z,.15,.012,.045,M.edge);
   // Metal roofing stays outside the running train envelope (inner edge 3.40m).
   const inner=side*3.40,outer=side*6.10,mid=side*4.75;
   if(!covered){const roof1=box(station,(inner+mid)/2,h+2.73,0,1.42,.105,14.32,M.roof);roof1.rotation.z=side*.18;
   const roof2=box(station,(outer+mid)/2,h+2.73,0,1.42,.105,14.32,M.roof);roof2.rotation.z=-side*.18;
   box(station,mid,h+2.88,0,.20,.08,14.34,M.roofTrim);
   box(station,inner,h+2.59,0,.11,.13,14.32,M.roofTrim);box(station,outer,h+2.59,0,.11,.13,14.32,M.roofTrim);}stats.canopies++;
   if(!covered&&!lite)for(let z=-6.8;z<=6.8;z+=1.45){beam(station,[inner,h+2.77,z],[mid,h+2.91,z],.045,.035,M.roofTrim);beam(station,[mid,h+2.91,z],[outer,h+2.77,z],.045,.035,M.roofTrim)}
   const frameZ=lite?[-5.65,0,5.65]:[-5.65,-1.88,1.88,5.65];
   for(const z of frameZ){
    const cx=side*5.82;box(station,cx,h+1.40,z,.16,2.38,.19,M.steel);box(station,cx,h+.30,z,.31,.18,.35,M.edge);
    if(!lite)for(const a of [-1,1])box(station,cx+a*.09,h+1.40,z,.055,2.38,.22,M.steel);
    beam(station,[inner,h+2.50,z],[outer,h+2.50,z],.11,.11,M.steel);beam(station,[inner,h+2.50,z],[mid,h+2.83,z],.075,.08,M.steel);beam(station,[mid,h+2.83,z],[outer,h+2.50,z],.075,.08,M.steel);
    beam(station,[mid,h+2.50,z],[mid,h+2.83,z],.06,.07,M.steel);beam(station,[cx,h+2.13,z],[side*5.18,h+2.50,z],.09,.09,M.steel);
    box(station,side*4.45,h+2.46,z,.52,.085,.20,M.lamp);stats.trusses++;
    colliders.push(localBounds(s,cx,h+1.4,z,.21,2.38,.22));
   }
   // Platform safety rail is on the outer edge; stair-side end is deliberately open.
   for(let z=-6.8;z<=6.81;z+=1.7){box(station,side*outerRail,top+.57,z,.085,1.12,.085,M.steel);stats.railPosts++}
   for(const y of [top+.48,top+1.10])box(station,side*outerRail,y,0,.072,.065,13.65,M.steel);
   // Short collision segments preserve the real clearance of diagonal platforms (not a broad AABB at the stair throat).
   for(let z=-6.7;z<=6.71;z+=.25)colliders.push(localBounds(s,side*outerRail,top+.57,z,.09,1.12,.28));stats.platformSafety++;
   for(const end of [-1,1]){if(side===s.side&&end===s.accessDirection)continue;for(const y of [top+.48,top+1.10])box(station,side*4.62,y,end*6.94,2.60,.067,.07,M.steel);for(const x of [3.36,4.62,5.9])box(station,side*x,top+.56,end*6.94,.075,1.1,.075,M.steel);for(let x=3.5;x<5.95;x+=.4)colliders.push(localBounds(s,side*x,top+.57,end*6.94,.42,1.12,.08))}
   // Signboard and benches use the outer furniture band, leaving a clear central walking lane.
   const sign=new T.Mesh(new T.PlaneGeometry(4.0,.84),signage);sign.rotation.y=Math.PI/2;sign.position.set(side*6.02,h+2.05,0);station.add(sign);
   for(const z of [-3.35,3.35]){box(station,side*5.45,top+.39,z,.52,.10,1.75,M.roof);box(station,side*5.67,top+.71,z,.085,.53,1.75,M.roof);for(const e of [-1,1])box(station,side*5.44,top+.18,z+e*.65,.19,.35,.14,M.steel);for(let j=-.70;j<=.701;j+=.35)colliders.push(localBounds(s,side*5.51,top+.42,z+j,.57,.83,.36))}
  }
  // Stairs: 34 individually visible treads/risers, open steel stringers, support legs and continuous handrails.
  const sx=s.side*5.15,dir=s.accessDirection,run=13,count=34,rise=top-.08,step=run/count;
  for(let i=0;i<count;i++){const y=.08+i/count*rise,z=dir*(19-(i+.5)*step);box(station,sx,y-.058,z,1.50,.116,step+.015,M.concrete);box(station,sx,y+.012,z+dir*step*.43,1.49,.026,.065,M.edge);if(i>0)box(station,sx,y-rise/count/2,z+dir*step/2,1.47,rise/count,.05,M.concrete);stats.steps++}
  for(const side of [-1,1]){
   const x=sx+side*.70;beam(station,[x,.025,dir*19],[x,top-.14,dir*6],.14,.24,M.steel);
   for(const f of [.28,.62,.94]){const y=.08+rise*f-.19,z=dir*(19-run*f);if(y>.3)box(station,x,y/2,z,.13,y,.17,M.steel)}
   for(let i=0;i<=7;i++){const f=i/7,y=.08+rise*f,z=dir*(19-run*f);box(station,sx+side*.77,y+.47,z,.08,.94,.08,M.steel);stats.railPosts++}
   for(const offset of [.45,.94])beam(station,[sx+side*.77,.08+offset,dir*19],[sx+side*.77,top+offset,dir*6],.065,.065,M.steel);
  }
 }
 return {repeatRoot,stats,stationColliders:colliders.slice(stationColliderStart),dispose(){const geometries=new Set();repeatRoot.traverse(o=>{if(o.isInstancedMesh){geometries.add(o.geometry);o.dispose()}});geometries.forEach(g=>g.dispose());repeatRoot.removeFromParent()}};
}
function batchStaticCar(car,doors,lite){
 const skip=new Set(doors),parts=new Map(),remove=[];car.updateMatrixWorld(true);
 for(const o of car.children){if(!o.isMesh||skip.has(o))continue;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);const k=o.material.uuid;if(!parts.has(k))parts.set(k,{m:o.material,gs:[]});parts.get(k).gs.push(g);remove.push(o)}
 for(const o of remove){car.remove(o);o.geometry.dispose()}
 for(const {m,gs} of parts.values()){const g=mergeGeometries(gs,false);gs.forEach(g=>g.dispose());if(g){const o=new T.Mesh(g,m);o.castShadow=!lite;o.receiveShadow=!lite;car.add(o)}}
}
export function buildMetroTrain(scene,track,lite,M,index=0){
 const train=new T.Group();train.name='AIR compact metro '+track.id;scene.add(train);const cars=[],doors=[];
 for(let k=-1;k<=1;k++){
  const car=new T.Group();car.name=k===0?'intermediate carriage':k===1?'leading cab':'trailing cab';train.add(car);cars.push({car,k});
  rounded(car,0,.47,0,2.28,.47,3.80,.10,M.carLow,lite);
  rounded(car,0,1.38,0,2.28,1.69,3.80,.16,M.car,lite);
  rounded(car,0,2.25,0,2.23,.29,3.76,.13,M.car,lite);
  box(car,0,2.41,0,1.34,.12,1.30,M.carLow);if(!lite)for(const z of [-.47,-.23,0,.23,.47])box(car,0,2.485,z,1.08,.025,.07,M.black);
  for(const side of [-1,1]){
   const x=side*1.145;
   box(car,x,.72,0,.035,.12,3.65,M.orange);
   box(car,x,1.64,0,.038,.64,3.36,M.glass);
   for(const z of [-1.13,1.13]){rounded(car,side*1.171,1.64,z,.045,.58,.83,.018,M.window,lite);box(car,side*1.197,1.64,z,.014,.61,.022,M.black)}
   // Recessed dark double-door opening; actual two sliding leaves remain dynamic.
   rounded(car,side*1.170,1.21,0,.048,1.63,1.04,.018,M.black,lite);
   for(const leaf of [-1,1]){const door=new T.Group();door.position.set(side*1.196,0,leaf*.245);car.add(door);box(door,0,1.20,0,.038,1.57,.475,M.door);rounded(door,side*.025,1.60,0,.023,.59,.355,.009,M.window,lite);box(door,side*.029,.66,leaf*-.20,.020,.46,.035,M.orange);doors.push({door,z:door.position.z,leaf})}
   // Underframe equipment and bogie housings, with wheels actually centered on the original gauge.
   box(car,side*.60,.27,0,.46,.20,.88,M.black);
   for(const z of [-1.16,1.16]){box(car,side*.72,.30,z,.28,.31,.78,M.black);for(const dz of [-.24,.24]){cylinder(car,side*.72,.235,z+dz,.245,.14,M.black,'x',lite?8:12);cylinder(car,side*.80,.235,z+dz,.14,.035,M.rail,'x',lite?8:12)}}
  }
  // Coupling ends within the existing 4.05m carriage pitch; rounded end cabs on the outermost vehicles.
  for(const z of [-1,1]){
   const cab=k===1&&z===-1||k===-1&&z===1;
   if(cab){
    rounded(car,0,1.37,z*1.79,2.26,1.82,.34,.16,M.car,lite);
    rounded(car,0,1.77,z*1.974,1.89,.76,.036,.017,M.glass,lite);
    box(car,0,1.77,z*1.997,.036,.76,.012,M.black);
    box(car,0,.89,z*1.970,1.81,.20,.036,M.orange);
    for(const x of [-.72,.72])rounded(car,x,.70,z*1.984,.37,.12,.025,.012,k===1?M.head:M.tail,lite);
    box(car,0,2.19,z*1.958,1.16,.13,.04,M.black);for(let j=-4;j<=4;j++)box(car,j*.095,2.19,z*1.982,.055,.055,.011,M.lamp);
   }else{box(car,0,1.26,z*1.94,1.36,1.44,.11,M.black);for(const x of [-.55,.55])box(car,x,1.23,z*2.005,.07,1.29,.015,M.steel)}
  }
  batchStaticCar(car,doors.map(d=>d.door),lite);
 }
 return {train,track,offset:index*25,doors,cars};
}
