// Original Coral Haven pedestrian promenade and supported scenic overlook.
// It does not create a road, marina berth, ferry, new travel destination or
// change any of the existing coastal terrain, hotel or natural swim bank.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CORAL_COVE} from './coral-coast-geography.js';
export const CORAL_OVERLOOK=Object.freeze({id:'coral-haven-overlook',name:'Coral Haven scenic overlook',x:431131.71997708466,z:287960.54317846266});
const A=CORAL_COVE,coord=(u,v)=>({x:A.x+u*.432-v*.901,z:A.z-u*.901-v*.432}),YAW=Math.atan2(.901,.432),TOP=-.02,HALF=1.48,clamp=v=>Math.max(0,Math.min(1,v));
const inverse=(x,z)=>{const dx=x-A.x,dz=z-A.z,k=.432**2+.901**2;return {u:(dx*.432-dz*.901)/k,v:(-dx*.901-dz*.432)/k};};
const finite=(...a)=>a.every(Number.isFinite),inside=(b,x,z,p=0)=>x>=b.minX-p&&x<=b.maxX+p&&z>=b.minZ-p&&z<=b.maxZ+p;
const overlap=(x,z,r,b)=>x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ;
function triY(x,z,a,b,c){const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,det=ux*vz-uz*vx;if(Math.abs(det)<1e-10)return null;const px=x-a.x,pz=z-a.z,u=(px*vz-pz*vx)/det,v=(ux*pz-uz*px)/det;return u>=-1e-8&&v>=-1e-8&&u+v<=1.00000001?a.y+u*(b.y-a.y)+v*(c.y-a.y):null;}
function envelope(id,u,v,w,d,minY,maxY,kind){const corners=[coord(u-w/2,v-d/2),coord(u+w/2,v-d/2),coord(u+w/2,v+d/2),coord(u-w/2,v+d/2)];return{id,kind,corners,minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z)),minY,maxY};}
export function planCoralCoastalAccess(profile,hotel){
 if(!profile?.continental||!hotel||!finite(hotel.x,hotel.z,hotel.foundationY))return null;
 const start={x:hotel.x,z:hotel.z+14.39},exit={x:hotel.x,z:hotel.z+15.1},bank=coord(0,3.6),ramp=coord(30,10),deck=coord(30,4),end=coord(30,-18),parts={paver:[],timber:[],frame:[]},paths=[],solids=[],props=[],bins=new Map(),C=5;
 const dryY=(x,z)=>profile.heightAt(x,z)+.038,rampY=d=>(dryY(ramp.x,ramp.z)+.006)+(TOP-dryY(ramp.x,ramp.z)-.006)*clamp(d/6);
 let dryChecks=0,wetChecks=0,minBed=Infinity,maxGrade=0;
 function push(k,a,b,c){if((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)>0)[b,c]=[c,b];const tri=[a,b,c];parts[k].push(tri);if(k==='frame')return;for(let i=Math.floor(Math.min(...tri.map(p=>p.x))/C);i<=Math.floor(Math.max(...tri.map(p=>p.x))/C);i++)for(let j=Math.floor(Math.min(...tri.map(p=>p.z))/C);j<=Math.floor(Math.max(...tri.map(p=>p.z))/C);j++){const s=i+':'+j,q=bins.get(s)||[];q.push({k,tri});bins.set(s,q);}}
 function ribbon(points,width,kind,height,allowWet=false){
  const pairs=[],map=[];let previous=null;
  for(let i=0;i<points.length;i++){
   const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;
   const pair=[-1,1].map(s=>{const x=p.x+s*dz/l*width/2,z=p.z-s*dx/l*width/2,y=height(x,z,p);return {x,z,y}});
   for(const q of [...pair,{x:p.x,z:p.z,y:height(p.x,p.z,p)}]){
    const bed=profile.heightAt(q.x,q.z),wet=profile.waterAt(q.x,q.z);
    if(!finite(q.y,bed)||profile.capitalDevelopmentNear?.(q.x,q.z,.4)||profile.continentalRoadNear?.(q.x,q.z,.4)||(!allowWet&&wet)||q.y<bed+.008)return false;
    if(wet){wetChecks++;minBed=Math.min(minBed,wet.level-bed);}else dryChecks++;
   }
   if(previous){const d=Math.hypot(p.x-previous.x,p.z-previous.z);if(d>.001)maxGrade=Math.max(maxGrade,Math.abs(height(p.x,p.z,p)-height(previous.x,previous.z,previous))/d);}
   previous=p;pairs.push(pair);map.push({...p,y:height(p.x,p.z,p)});
  }
  for(let i=1;i<pairs.length;i++){const [a,b]=pairs[i-1],[c,d]=pairs[i];push(kind,a,c,b);push(kind,c,d,b);
   if(kind==='timber'){for(const side of [0,1]){const q=pairs[i-1][side],r=pairs[i][side],q0={...q,y:q.y-.11},r0={...r,y:r.y-.11};push('frame',q,r,q0);push('frame',r,r0,q0);}const a0={...a,y:a.y-.11},b0={...b,y:b.y-.11},c0={...c,y:c.y-.11},d0={...d,y:d.y-.11};parts.frame.push([a0,b0,c0],[b0,d0,c0]);}
  }
  paths.push(map);return true;
 }
 function segment(a,b,step=.5){const L=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(L/step);return Array.from({length:n+1},(_,i)=>({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n,d:L*i/n}));}
 // Preserve the existing courtyard slab and natural shoreline. Make the
 // new thin stone walkway touch the actual hotel edge without regrading it.
 const entryLeg=[...segment(start,exit),...segment(exit,ramp).slice(1)],beachLeg=segment(ramp,bank),approach=[...entryLeg,...beachLeg.slice(1)],approachY=(x,z)=>{const t=clamp((z-start.z)/Math.max(.001,exit.z-start.z));return hotel.foundationY-.002+(dryY(x,z)-hotel.foundationY+.002)*t};
 // One continuous ribbon through the junction: no overlapping copy of
 // almost the same beach path. Split only the truthful map path registry.
 if(!ribbon(approach,2.6,'paver',approachY))return null;
 const shared=paths.pop();paths.push(shared.slice(0,entryLeg.length),shared.slice(entryLeg.length-1));
 const timber=[...segment(ramp,deck),...segment(deck,end).slice(1)];
 // Use physical local v, not station-index interpolation, so every left/right
 // deck point shares the exact slope, support and generated collision height.
 const deckY=(x,z)=>rampY(10-inverse(x,z).v);
 if(!ribbon(timber,HALF*2,'timber',deckY,true)||maxGrade>.16)return null;
 // The deck itself is solid below its exact walking surface. Conservative
 // short oriented pieces avoid a huge invisible AABB across open water.
 for(let v=10;v>-18;v-=.75){const d=Math.min(.75,v+18),mid=v-d/2,a=coord(30,v),b=coord(30,v-d),y=deckY(a.x,a.z),y2=deckY(b.x,b.z);solids.push(envelope('coral-overlook-planks-'+v,30,mid,HALF*2,d,Math.min(y,y2)-.11,Math.max(y,y2),'transport-deck'));}
 function prop(id,u,v,w,d,low,high,material,kind='coastal-prop'){const q=coord(u,v);if(!finite(low,high)||high<=low)return false;const b=envelope(id,u,v,w,d,low,high,kind);props.push({id,u,v,w,d,y:(low+high)/2,h:high-low,material,...q});solids.push(b);return true;}
 // Real piers have supported timber piles. They reach measured seabed, not
 // a fictitious flat water floor; each is registered for swimmers/boats.
 for(const v of [2,-4,-10,-16])for(const u of [28.95,31.05]){
  const q=coord(u,v),bed=profile.heightAt(q.x,q.z),y=deckY(q.x,q.z);if(!prop('coral-overlook-pile-'+u+':'+v,u,v,.24,.24,bed-.10,y-.06,'post'))return null;
 }
 // Rails only on the deck section. Leave the side of the real natural swim
 // bank unmodified. Short exact colliders keep the central walking lane open.
 for(const u of [30-HALF+.055,30+HALF-.055]){
  for(let v=2;v>-18;v-=1.25){const d=Math.min(1.25,v+18),mid=v-d/2;prop('coral-overlook-rail-'+u+':'+v,u,mid,.10,d,TOP+.99,TOP+1.10,'rail');prop('coral-overlook-midrail-'+u+':'+v,u,mid,.085,d,TOP+.47,TOP+.55,'rail');prop('coral-overlook-post-'+u+':'+v,u,v,.13,.13,TOP-.04,TOP+1.12,'post');}
 }
 for(let u=30-HALF+.055;u<30+HALF-.055;u+=.7){const w=Math.min(.7,30+HALF-.055-u);for(const y of [.48,1.0])prop('coral-overlook-endrail-'+u+':'+y,u+w/2,-17.94,w,.10,TOP+y,TOP+y+.10,'rail');}
 for(const u of [30-HALF+.055,30,30+HALF-.055])prop('coral-overlook-endpost-'+u,u,-17.94,.13,.13,TOP-.04,TOP+1.12,'post');
 // Two backed seats in small dry side pockets; no furniture in the through
 // pedestrian corridor, no new fictional shop or dock.
 for(const [u,v] of [[12,9.3],[21,11.2]]){
  const q=coord(u,v),y=dryY(q.x,q.z),mid=coord(u,v-2.15);
  if(!ribbon(segment(mid,q),2.2,'paver',(x,z)=>dryY(x,z)+.006))return null;
  prop('coral-promenade-seat-'+u,u,v,1.9,.57,y+.40,y+.52,'rail');
  prop('coral-promenade-back-'+u,u,v+.24,1.9,.10,y+.53,y+1.0,'rail');
  for(const d of [-.72,.72])prop('coral-promenade-leg-'+u+':'+d,u+d,v,.13,.46,y-.03,y+.40,'post');
 }
 const bounds={minX:Math.min(...paths.flat().map(p=>p.x))-4,maxX:Math.max(...paths.flat().map(p=>p.x))+4,minZ:Math.min(...paths.flat().map(p=>p.z))-4,maxZ:Math.max(...paths.flat().map(p=>p.z))+4};
 function floorAt(x,z,o={}){if(!inside(bounds,x,z))return null;let best=null;for(const {k,tri} of bins.get(Math.floor(x/C)+':'+Math.floor(z/C))||[]){const y=triY(x,z,...tri);if(y!==null&&(!best||y>best.y))best={y,kind:k==='timber'?'coastal-overlook':'coastal-promenade',material:k==='timber'?'wood':'paving'};}if(!best||Number.isFinite(o.priorY)&&Math.abs(best.y-o.priorY+.025)>.50||Number.isFinite(o.spawnFromY)&&best.y>o.spawnFromY+.10)return null;return best;}
 const reserve=(x,z,r=0)=>inside(bounds,x,z,r)&&paths.some(q=>q.some((a,i)=>{if(i===0)return Math.hypot(a.x-x,a.z-z)<2.5+r;const b=q[i-1],dx=a.x-b.x,dz=a.z-b.z,t=clamp(((x-b.x)*dx+(z-b.z)*dz)/(dx*dx+dz*dz||1));return Math.hypot(x-b.x-t*dx,z-b.z-t*dz)<2.5+r;}));
 return {start,exit,bank,ramp,deck,end,paths,parts,props,solids,bounds,floorAt,reserve,stats:{dryChecks,wetChecks,minBed,maxGrade,paths:paths.length,deckLength:Math.hypot(end.x-deck.x,end.z-deck.z),pierPiles:8}};
}
function originalPattern(kind){const n=128,data=new Uint8Array(n*n*4);for(let z=0;z<n;z++)for(let x=0;x<n;x++){const i=(z*n+x)*4,noise=(Math.sin(x*33.17+z*71.71)*43758.5453)%1,v=kind==='wood'?176+15*Math.sin(x*.11+z*.08)+16*noise-(z%16<2?52:0):205+12*noise-((x+Math.floor(z/24)*20)%42<2||z%24<2?25:0);data[i]=data[i+1]=data[i+2]=Math.max(0,Math.min(255,v));data[i+3]=255;}const t=new T.DataTexture(data,n,n);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
export function createCoralCoastalAccess(parent,{profile,hotel,plan=planCoralCoastalAccess(profile,hotel),tier='low',physicalTileAt=()=>null,nearObstacles=()=>[]}={}){
 if(!plan)return null;const root=new T.Group();root.name='Coral Haven physical coastal access';parent.add(root);let active=null,closed=false,current=tier;
 const stats={...plan.stats,loaded:false,draws:0,triangles:0};
 function clear(){if(!active)return;const a=active;active=null;a.group.removeFromParent();a.geos.forEach(g=>g.dispose());a.mats.forEach(m=>m.dispose());a.maps.forEach(t=>t.dispose());Object.assign(stats,{loaded:false,draws:0,triangles:0});}
 function mount(){
  const group=new T.Group();group.position.set(A.x,0,A.z);root.add(group);const maps=[originalPattern('wood'),originalPattern('stone')],mats=[new T.MeshStandardMaterial({color:'#ad9275',map:maps[1],roughness:.92}),new T.MeshStandardMaterial({color:'#ad7b4e',map:maps[0],roughness:.84}),new T.MeshStandardMaterial({color:'#73523a',roughness:.91,side:T.DoubleSide}),new T.MeshStandardMaterial({color:'#695440',roughness:.84}),new T.MeshStandardMaterial({color:'#927356',roughness:.87})],geos=[];
  for(const [i,k] of ['paver','timber','frame'].entries()){const pos=[],uv=[];for(const tri of plan.parts[k])for(const p of tri){pos.push(p.x-A.x,p.y,p.z-A.z);const q=inverse(p.x,p.z);uv.push(q.u/2.3,q.v/2.3);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,mats[i]);mesh.name='Coral coastal '+k+' physical surface';mesh.receiveShadow=true;group.add(mesh);geos.push(g);}
  for(const [material,m] of [['post',mats[3]],['rail',mats[4]]]){const shapes=[];for(const p of plan.props.filter(p=>p.material===material)){const src=new T.BoxGeometry(p.w,p.h,p.d),g=src.toNonIndexed();src.dispose();g.rotateY(YAW);g.translate(p.x-A.x,p.y,p.z-A.z);shapes.push(g);}const g=mergeGeometries(shapes);shapes.forEach(q=>q.dispose());if(!g)continue;g.computeBoundingSphere();const mesh=new T.Mesh(g,m);mesh.name='Coral coastal original supported '+material;mesh.receiveShadow=true;group.add(mesh);geos.push(g);}
  active={group,mats,maps,geos};stats.loaded=true;group.traverse(o=>{if(o.isMesh){stats.draws++;stats.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;o.castShadow=current!=='low';}});
 }
 function usable(){return plan.paths.every(q=>q.every(p=>{const tile=physicalTileAt(p.x,p.z);return !!tile&&(!profile.waterAt(p.x,p.z)||tile.hasWater)}))&&!plan.paths.some(q=>q.some(p=>nearObstacles(p.x,p.z,2.4).some(b=>overlap(p.x,p.z,1.48,b))));}
 function update(p){if(closed)return;const d=Math.hypot(p.x-A.x,p.z-A.z);if(d>(active?225:165)){clear();return;}if(!active&&usable())mount();}
 return{root,plan,stats,update,setTier(t){current=t;active?.group.traverse(o=>{if(o.isMesh)o.castShadow=t!=='low'})},floorAt:(x,z,o)=>active?plan.floorAt(x,z,o):null,nearObstacles:(x,z,r=12)=>active&&inside(plan.bounds,x,z,r)?plan.solids.filter(b=>overlap(x,z,r,b)):[],reserve:plan.reserve,unload:clear,dispose(){closed=true;clear();root.removeFromParent()}};
}
