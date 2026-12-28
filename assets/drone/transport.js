// Original real graded transport corridor. Existing baked low bridge is removed before rendering.
import * as T from 'three';
import {aabb} from './collision.js';
import {roadRibbon,gradedRoadRibbon} from './road-ribbon.js';
import {districtStreetRoutes,downtownHighway,originalDowntownHighway,roadRoutes,railRoutes,nearestPathPoint,samplePath,slicePath,HIGHWAY_DECK,HIGHWAY_DEPTH,HIGHWAY_WIDTH,HIGHWAY_MEDIAN,HIGHWAY_LANES,RAMP_WIDTH,streetWidthAt} from './traffic-paths.js';
// The Blender source batches by material. Identify its old flyover's actual height bands and path;
// do not discard building materials or unrelated ground surfaces.
export function removeLegacyHighway(mesh,district){
 const g=mesh.geometry,pos=g?.attributes?.position,m=mesh.material?.name;if(!pos||!['warm limestone','weathered asphalt','steel mullions','lane paint'].includes(m))return 0;
 const idx=g.index?.array||Array.from({length:pos.count},(_,i)=>i),keep=[];let removed=0;
 const bands={'warm limestone':[2.09,2.63,6.10],'weathered asphalt':[2.62,2.71,5.42],'steel mullions':[2.70,3.41,5.65],'lane paint':[2.71,2.75,5.45]};
 const [a,b,width]=bands[m],cached=new Map();
 const near=(i)=>{if(cached.has(i))return cached.get(i);const y=pos.getY(i),x=district.x+pos.getX(i),z=district.z+pos.getZ(i),hit=nearestPathPoint({x,z},originalDowntownHighway),v={y,d:hit.distance};cached.set(i,v);return v};
 for(let i=0;i<idx.length;i+=3){
  const ids=[idx[i],idx[i+1],idx[i+2]],p=ids.map(near),strip=p.every(v=>v.y>=a-.012&&v.y<=b+.012&&v.d<width);
  const oldCross=m==='weathered asphalt'&&ids.every(j=>{const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j);return (Math.abs(x+45)<.015||Math.abs(x-19)<.015)&&Math.abs(Math.abs(z)-5)<.015&&y>=.21&&y<=.27});
  const pier=m==='warm limestone'&&p.every(v=>(Math.abs(v.y-.06)<.012||Math.abs(v.y-2.14)<.015)&&v.d<2.1);
  if(strip||pier||oldCross)removed++;else keep.push(...ids)
 }
 if(removed){g.setIndex(keep);g.computeBoundingBox();g.computeBoundingSphere()}return removed;
}
const lowGround=[...roadRoutes().map(r=>({path:r.path,width:13.5})),...districtStreetRoutes().filter(r=>!r.graded).map(r=>({path:r.path,width:r.width}))];
function clearPier(x,z,colliders){
 for(const r of lowGround){if(nearestPathPoint({x,z},r.path).distance<r.width/2+2.0)return false}
 for(const r of railRoutes())if(nearestPathPoint({x,z},r.path).distance<4.3)return false;
 return !colliders.some(b=>x>b.minX-.85&&x<b.maxX+.85&&z>b.minZ-.85&&z<b.maxZ+.85);
}
function deckBounds(p,w,h,depth){return aabb(p.x,p.y-depth/2,p.z,Math.abs(p.dx)*h+Math.abs(p.dz)*w,depth,Math.abs(p.dz)*h+Math.abs(p.dx)*w)}
export function makeTransportInfrastructure(root,materials,colliders,lite=false){
 const {asphalt,stone,concrete,white,steel}=materials,geometries=[],supportPoints=[],barriers=[],slabs=[];
 const add=(g,m)=>{if(!g)return;const mesh=new T.Mesh(g,m);mesh.name='connected transport infrastructure';mesh.castShadow=!lite;mesh.receiveShadow=!lite;root.add(mesh);geometries.push(g);return mesh};
 const box=(m,x,y,z,w,h,d,yaw=0)=>{const o=add(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.y=yaw;return o};
 const rampRoutes=districtStreetRoutes().filter(r=>r.id.startsWith('downtown-flyover-'));
 const ribbon=(p,w,offset=0,raise=0,depth=HIGHWAY_DEPTH)=>gradedRoadRibbon(p,w,offset,raise,depth);
 // Single elevated carriageway. Raised center separator and two directional lanes per side.
 add(ribbon(downtownHighway,HIGHWAY_WIDTH,0,0),asphalt);
 add(ribbon(downtownHighway,HIGHWAY_MEDIAN,0,.26,.26),concrete);
 for(const side of [-1,1]){
  add(ribbon(downtownHighway,.15,side*(HIGHWAY_WIDTH/2-.20),.71,.15),steel);
  add(ribbon(downtownHighway,.12,side*6.69,.018,0),white);
  for(let d=3;d<downtownHighway.length-3;d+=7)add(ribbon(slicePath(downtownHighway,d-1.65,d+1.65),.13,side*3.525,.018,0),white);
 }
 // The ramps retain a usable shoulder and one 3.7m lane each way. Widen into the deck over final 12m.
 for(const [i,r] of rampRoutes.entries()){
  const p=r.path;
  const taper=(geo)=>{const pos=geo.attributes.position,n=p.points.length;for(let j=0;j<pos.count;j++){const k=Math.floor((j%(2*n))/2),c=p.points[k],d=i===0?p.length-p.cumulative[k]:p.cumulative[k],blend=Math.max(0,1-d/13),scale=1+(HIGHWAY_WIDTH/RAMP_WIDTH-1)*blend;pos.setX(j,c.x+(pos.getX(j)-c.x)*scale);pos.setZ(j,c.z+(pos.getZ(j)-c.z)*scale)}pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();geo.computeBoundingBox();return geo};
  add(taper(ribbon(p,RAMP_WIDTH,0,0)),asphalt);
  // Centerline median begins once the ramp has diverged, and ends before joining the ground junction.
  const start=i===0?8:0,end=i===0?p.length:p.length-8;
  add(ribbon(slicePath(p,start,end),HIGHWAY_MEDIAN,0,.15,.15),concrete);
  for(const side of [-1,1]){
   add(taper(ribbon(p,.11,side*4.95,.017,0)),white);
   add(taper(ribbon(p,.13,side*(RAMP_WIDTH/2-.16),.64,.12)),steel);
   for(let d=2;d<p.length-1;d+=3){const q=samplePath(p,d),w=RAMP_WIDTH+(HIGHWAY_WIDTH-RAMP_WIDTH)*Math.max(0,1-(i===0?p.length-d:d)/13),off=side*(w/2-.16),x=q.x+q.dz*off,z=q.z-q.dx*off;box(steel,x,q.y+.30,z,.13,.60,.13);const b=aabb(x,q.y+.32,z,.21,.64,.21);colliders.push(b);barriers.push(b)}
  }
 }
 // Continuous collision deck and median: remain out of the driving lanes and preserve ground clearance.
 for(const [p,width,isMain,street] of [[downtownHighway,HIGHWAY_WIDTH,true,null],...rampRoutes.map(r=>[r.path,RAMP_WIDTH,false,r])]){
  for(let d=.45;d<p.length;d+=.9){const q=samplePath(p,d);if(q.y>.82){const b=deckBounds(q,street?streetWidthAt(street,d):width,.99,HIGHWAY_DEPTH);b.kind='transport-deck';colliders.push(b);slabs.push(b)}
   if(isMain||d>8&&d<p.length-8){let b=deckBounds({...q,y:q.y+.26},HIGHWAY_MEDIAN,.98,.25);b.kind='transport-median';colliders.push(b);barriers.push(b)}
   if(isMain){for(const side of [-1,1]){const off=side*(width/2-.2),r={...q,x:q.x+q.dz*off,z:q.z-q.dx*off,y:q.y+.65};const b=deckBounds(r,.20,.99,.62);colliders.push(b);barriers.push(b)}}
  }
  // Piers are explicitly placed clear of streets, existing villas/buildings and the metro.
  for(let d=8;d<p.length-8;d+=16){const q=samplePath(p,d),h=q.y-HIGHWAY_DEPTH+.10;if(h<1.15)continue;
   const candidates=[0,-width*.32,width*.32];for(const off of candidates){const x=q.x+q.dz*off,z=q.z-q.dx*off;if(!clearPier(x,z,colliders.filter(b=>b.kind!=='transport-deck'&&b.kind!=='transport-median')))continue;
    box(stone,x,h/2-.10,z,1.55,h,1.55);box(concrete,x,q.y-HIGHWAY_DEPTH-.22,z,2.9,.42,2.2,q.yaw);colliders.push(aabb(x,h/2-.1,z,1.55,h,1.55));supportPoints.push({x,z,height:h});break}
  }
 }
 return {root,supportPoints,barriers,slabs,clearance:HIGHWAY_DECK-HIGHWAY_DEPTH-.058,width:HIGHWAY_WIDTH};
}
