// Original North Quarter hardscape and street furniture. No remote assets:
// pavers are deterministic procedural texture; lamp posts reuse ordinary
// cylinders with real dimensions. The same ramp triangles drive rendering
// and grounding, and lamp colliders are derived from their actual solids.
import * as T from 'three';
import {planCapitalPark} from './capital-park.js';
import {createGrassGeometry} from './grass-detail.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t;
const overlap=(a,b,m=0)=>a.minX<b.maxX+m&&a.maxX>b.minX-m&&a.minZ<b.maxZ+m&&a.maxZ>b.minZ-m;
const distance=(p,b)=>Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ));
function terrainSampler(profile){
 const axes=new Map(),heights=new Map(),step=14,tile=280;
 function interval(v,axis){const lo=Math.floor(v/tile)*tile,key=axis+lo;let a=axes.get(key);if(!a){a=profile.continentAxes?.(lo,lo+tile,step,axis)||Array.from({length:21},(_,i)=>lo+i*step);axes.set(key,a)}let j=1;while(j<a.length-1&&v>a[j])j++;return [a[j-1],a[j]]}
 function h(x,z){const k=x+','+z;if(!heights.has(k))heights.set(k,profile.heightAt(x,z));return heights.get(k)}
 return (x,z)=>{const [a,b]=interval(x,'x'),[c,d]=interval(z,'z'),u=(x-a)/(b-a),v=(z-c)/(d-c);return u+v<=1?h(a,c)*(1-u-v)+h(a,d)*v+h(b,c)*u:h(b,d)*(u+v-1)+h(a,d)*(1-u)+h(b,c)*(1-v)};
}
function triangleY(x,z,a,b,c){const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,det=ux*vz-uz*vx;if(Math.abs(det)<1e-9)return null;const px=x-a.x,pz=z-a.z,u=(px*vz-pz*vx)/det,v=(ux*pz-uz*px)/det;return u>=-1e-6&&v>=-1e-6&&u+v<=1.000001?a.y+u*(b.y-a.y)+v*(c.y-a.y):null}
const boundsOf=points=>({minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minZ:Math.min(...points.map(p=>p.z)),maxZ:Math.max(...points.map(p=>p.z))});
const intersect=(p,b,m=0)=>p.x>=b.minX-m&&p.x<=b.maxX+m&&p.z>=b.minZ-m&&p.z<=b.maxZ+m;

export function planCapitalRoadsidePolish(expansion,arch){
 if(!expansion?.profile||!arch?.placements?.length)return null;
 const profile=expansion.profile,ground=terrainSampler(profile),ramps=[],frontage=[],edges=[],crosswalks=[],lamps=[],solids=[],skipped=[];
 const park=planCapitalPark({plots:expansion.plots,architecture:arch,profile,groundAt:ground});
 const land=(x,z)=>Math.max(ground(x,z),profile.heightAt(x,z));
 const occupied=(x,z,m,except)=>arch.colliders.some((b,j)=>j!==except&&intersect({x,z},b,m));
 for(let j=0;j<arch.placements.length;j++){
  const p=arch.placements[j],b=arch.colliders[j],fnd=arch.foundations[j],fx=Math.round(Math.sin(p.yaw)),fz=Math.round(Math.cos(p.yaw)),sx=fz,sz=-fx,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;
  const extent=fx?(b.maxX-b.minX)/2:(b.maxZ-b.minZ)/2,lateral=fx?(b.maxZ-b.minZ):(b.maxX-b.minX),ex=cx+fx*(extent+.03),ez=cz+fz*(extent+.03);
  // Search from the actual building facade outward along its front normal.
  // All frontage placements in this district are cardinal, not guessed yaw.
  let begin=null;
  for(let d=.35;d<=24;d+=.1){const x=ex+fx*d,z=ez+fz*d,h=expansion.localSample(x,z);
   if(h?.kind==='sidewalk'){begin={x,z,y:h.y,d};break;}
   if(h?.kind==='road')break;
  }
  if(!begin||begin.d<1.5){skipped.push({id:p.id,reason:'no connected front pavement'});continue;}
  const maxW=Math.min(5,lateral-.55),steps=Math.max(4,Math.ceil(begin.d/.5)),rows=[];
  let good=true;
  for(let i=0;i<=steps;i++){
   const t=i/steps,x=mix(begin.x,ex,t),z=mix(begin.z,ez,t),width=mix(2,Math.max(2,maxW),Math.min(1,t*2)),cols=4,row=[];
   for(let k=0;k<=cols;k++){
    const d=(k/cols-.5)*width,xx=x+sx*d,zz=z+sz*d,s=expansion.localSample(xx,zz),actual=land(xx,zz);
    if(!Number.isFinite(actual)||profile.waterAt(xx,zz,.12)||occupied(xx,zz,.04,j)||s?.kind==='road'||(i===0&&s?.kind!=='sidewalk')){good=false;break}
    let y=i===0?s.y:i===steps?fnd.maxY+.01:Math.max(actual+.014,mix(begin.y,fnd.maxY+.01,t));
    if(!Number.isFinite(y)||(i!==0&&y<actual-.025)||y-actual>1.65){good=false;break}
    row.push({x:xx,z:zz,y,ground:Math.min(ground(xx,zz),profile.heightAt(xx,zz))-.04});
   }
   if(!good)break;
   if(rows.length&&row.some((q,k)=>Math.abs(q.y-rows.at(-1)[k].y)>Math.hypot(q.x-rows.at(-1)[k].x,q.z-rows.at(-1)[k].z)*.32+.025)){good=false;break;}
   rows.push(row);
  }
  if(!good){skipped.push({id:p.id,reason:'wet, conflicting or steep approach'});continue;}
  const tri=[],wall=[];
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i];
   for(let c=1;c<a.length;c++)tri.push([a[c-1],b[c-1],a[c]],[a[c],b[c-1],b[c]]);
   for(const c of [0,a.length-1]){const u=a[c],v=b[c],l={...u,y:u.ground},r={...v,y:v.ground};if(u.y-u.ground>.055||v.y-v.ground>.055)wall.push([u,v,l],[l,v,r]);}
  }
  const bounds=boundsOf(rows.flat());if(ramps.some(r=>overlap(r.bounds,bounds,.15))){skipped.push({id:p.id,reason:'approach overlap'});continue;}
  ramps.push({id:p.id,bounds,rows,tris:tri,begin,end:{x:ex,z:ez,y:fnd.maxY+.01}});frontage.push(...tri);edges.push(...wall);
 }
 // Visible, painted pedestrian crossings beside the internal T junctions.
 // Paint samples the existing road; it never adds collision or a floor layer.
 for(const junction of expansion.aprons.filter((_,i)=>i%4>=2))for(const x of [junction.x-10,junction.x+10])for(let k=-3;k<=3;k++){
  const z=junction.z;
  const zz=z+k*.86,pts=[[x-1.05,zz-.21],[x+1.05,zz-.21],[x-1.05,zz+.21],[x+1.05,zz+.21]].map(([x,z])=>{const p=expansion.localSample(x,z);return p?.kind==='road'?{x,z,y:p.y+.026}:null});
  if(pts.every(Boolean))crosswalks.push([pts[0],pts[2],pts[1]],[pts[1],pts[2],pts[3]]);
 }
 // Grounded lightposts line the open verge, never the traffic lane, pavement
 // or driveway. A real taper base is represented by a conservative stem box.
 for(const [pathIndex,path] of expansion.paths.entries())for(let i=1;i<path.length-1;i++){
  const p=path[i];if(Math.floor(p.d/16)===Math.floor(path[i-1].d/16)||p.d<12||p.d>path.at(-1).d-12)continue;
  for(const side of [-1,1]){
   const x=p.x+p.dz*6.1*side,z=p.z-p.dx*6.1*side,r=.25,y=ground(x,z);
   if(!profile.capitalDevelopmentNear(x,z)||!Number.isFinite(y)||profile.waterAt(x,z,.5)||expansion.roadNear(x,z,2.35)||occupied(x,z,.85,-1)||ramps.some(b=>distance({x,z},b.bounds)<1.0)||park.sites.some(s=>Math.hypot(s.x-x,s.z-z)<s.radius+1.1)||lamps.some(q=>Math.hypot(q.x-x,q.z-z)<12))continue;
   const name='capital-verge-light:'+pathIndex+':'+i+':'+side;
   lamps.push({id:name,x,y,z,nx:-p.dz*side,nz:p.dx*side});
   solids.push({id:name,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,minY:y-.06,maxY:y+5.05});
  }
 }
 // The accepted ramps are immutable. A conservative aggregate bound avoids
 // scanning every ramp on distant continent and ocean floor queries.
 const rampBounds=ramps.length?ramps.reduce((b,r)=>({
  minX:Math.min(b.minX,r.bounds.minX),maxX:Math.max(b.maxX,r.bounds.maxX),
  minZ:Math.min(b.minZ,r.bounds.minZ),maxZ:Math.max(b.maxZ,r.bounds.maxZ)
 }),{minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity}):null;
 const sample=(x,z)=>{
  if(!rampBounds||!intersect({x,z},rampBounds,.001))return null;
  for(const r of ramps){if(!intersect({x,z},r.bounds,.001))continue;
   let y=-Infinity;for(const tri of r.tris){const h=triangleY(x,z,...tri);if(h!==null)y=Math.max(y,h);}
   if(Number.isFinite(y))return {y,kind:'sidewalk',material:'paving',route:(expansion.zoneAt(x,z)?.id||'north-quarter')+'-frontage'};
  }return null;
 };
 // A real grass verge, not another solid. Keep its coverage off all roads,
 // pavement, ramp faces, park stems and facade envelopes. Forty-eight
 // original ornamental clumps give Low graphics some street-level texture;
 // Medium/High may also use the existing locally streamed grass renderer.
 const grassAllowed=(x,z)=>profile.capitalDevelopmentNear(x,z)&&expansion.localRoadNear(x,z,6)&&!expansion.roadNear(x,z,2.0)&&!profile.waterAt(x,z,.45)&&!expansion.localSample(x,z)&&!occupied(x,z,.7,-1)&&!ramps.some(r=>distance({x,z},r.bounds)<.45)&&!lamps.some(q=>Math.hypot(q.x-x,q.z-z)<.5);
 const grass=[],grassCounts=new Map();
 for(const q of lamps){for(const side of [-1,1]){
   const x=q.x-q.nz*.83*side-q.nx*.8,z=q.z+q.nx*.83*side-q.nz*.8,y=ground(x,z);
   const zone=expansion.zoneAt(q.x,q.z)?.id||'north-quarter';
   if((grassCounts.get(zone)||0)>=48||!grassAllowed(x,z)||!Number.isFinite(y)||park.sites.some(s=>Math.hypot(s.x-x,s.z-z)<Math.min(s.radius,1.2)))continue;
   grass.push({x,y:y+.006,z,angle:Math.atan2(x,z)+side,scale:1.2+(grass.length%4)*.18});grassCounts.set(zone,(grassCounts.get(zone)||0)+1);
  }}
 return {ramps,frontage,edges,crosswalks,lamps,solids,skipped,sample,ground,grassAllowed,grass};
}
function geometry(tris,top=true){const pos=[],uv=[];for(const [a,b,c] of tris){const face=top&&((b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)<0)?[a,c,b]:[a,b,c];for(const p of face){pos.push(p.x,p.y,p.z);uv.push(p.x*.5,p.z*.5)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;}
function pavingTexture(){const w=64,data=new Uint8Array(w*w*4);for(let z=0;z<w;z++)for(let x=0;x<w;x++){const brick=(x+(Math.floor(z/8)%2)*8)%16,grout=brick===0||z%8===0;let h=Math.imul(x+17,73856093)^Math.imul(z+71,19349663);h=(h^(h>>>13))>>>0;const i=(z*w+x)*4,v=grout?95:159+(h%16);data.set([v,v-4,v-8,255],i);}const t=new T.DataTexture(data,w,w);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
export function createCapitalRoadsidePolish(scene,{expansion,architecture,tier='low'}={}){
 const plan=planCapitalRoadsidePolish(expansion,architecture?.plan||architecture);if(!plan)return null;
 const root=new T.Group();root.name='Capital connected frontage ramps and landscaped streets';scene.add(root);
 const map=pavingTexture(),paving=new T.MeshStandardMaterial({map,color:0xe3dacf,roughness:.94}),fascia=new T.MeshStandardMaterial({color:0x8a8177,roughness:1,side:T.DoubleSide}),paint=new T.MeshStandardMaterial({color:0xe3decf,roughness:.96}),iron=new T.MeshStandardMaterial({color:0x414b4a,roughness:.7,metalness:.24}),stone=new T.MeshStandardMaterial({color:0x847f78,roughness:1}),lens=new T.MeshStandardMaterial({color:0xffe9c9,roughness:.46,emissive:0x40341b,emissiveIntensity:.26});
 const mats=[paving,fascia,paint,iron,stone,lens],geometries=[];
 function add(tris,m,name,top=true,physical=false){if(!tris.length)return;const g=geometry(tris,top);geometries.push(g);const mesh=new T.Mesh(g,m);mesh.name=name;mesh.receiveShadow=tier!=='low';if(physical)mesh.userData.trafficSidewalkSurface=true;root.add(mesh);}
 add(plan.frontage,paving,'Grounded brick storefront ramps',true,true);
 add(plan.edges,fascia,'Frontage edges joined to actual terrain',false);
 add(plan.crosswalks,paint,'Surveyed pedestrian crossings');
 // Five instanced meshes, independent of lamp count. No point lights or
 // per-frame transform uploads; lamps add scale and believable street rhythm.
 function instances(g,m,name,pose){if(!plan.lamps.length){g.dispose();return;}geometries.push(g);const a=new T.InstancedMesh(g,m,plan.lamps.length),o=new T.Object3D();a.name=name;
  for(let i=0;i<plan.lamps.length;i++){o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);pose(o,plan.lamps[i]);o.updateMatrix();a.setMatrixAt(i,o.matrix);}a.instanceMatrix.needsUpdate=true;a.computeBoundingSphere();root.add(a);}
 instances(new T.CylinderGeometry(.115,.17,4.55,8),iron,'Tapered street lamp poles',(o,p)=>o.position.set(p.x,p.y+2.255,p.z));
 instances(new T.CylinderGeometry(.21,.25,.19,10),stone,'Street lamp grounded concrete bases',(o,p)=>o.position.set(p.x,p.y+.035,p.z));
 instances(new T.CylinderGeometry(.058,.058,.74,6),iron,'Cantilevered lamp arms',(o,p)=>{o.position.set(p.x+p.nx*.37,p.y+4.58,p.z+p.nz*.37);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(p.nx*.96,.28,p.nz*.96).normalize());});
 instances(new T.BoxGeometry(.24,.12,.52),iron,'Street lamp housing',(o,p)=>{o.position.set(p.x+p.nx*.76,p.y+4.73,p.z+p.nz*.76);o.rotation.y=Math.atan2(p.nx,p.nz)});
 instances(new T.BoxGeometry(.19,.035,.43),lens,'Street lamp inset glass lens',(o,p)=>{o.position.set(p.x+p.nx*.76,p.y+4.65,p.z+p.nz*.76);o.rotation.y=Math.atan2(p.nx,p.nz)});
 if(plan.grass.length){const g=createGrassGeometry(),m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.95}),a=new T.InstancedMesh(g,m,plan.grass.length),o=new T.Object3D();a.name='Grounded original verge ornamental grass';geometries.push(g);mats.push(m);
  for(let i=0;i<plan.grass.length;i++){const p=plan.grass[i];o.position.set(p.x,p.y,p.z);o.rotation.y=p.angle;o.scale.set(p.scale,1.55,p.scale);o.updateMatrix();a.setMatrixAt(i,o.matrix);}
  a.instanceMatrix.needsUpdate=true;a.computeBoundingSphere();root.add(a);
 }
 root.visible=false;let closed=false;
 const d=(x,z)=>distance({x,z},architecture?.plan?.bounds||architecture.bounds);
 const update=p=>{if(!closed&&Number.isFinite(p?.x)&&Number.isFinite(p?.z))root.visible=d(p.x,p.z)<900};
 const setTier=t=>{tier=t;root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)o.receiveShadow=tier!=='low';});};
 const stats={ramps:plan.ramps.length,lamps:plan.lamps.length,crosswalkBars:plan.crosswalks.length/2,grassClumps:plan.grass.length,skipped:plan.skipped,draws:root.children.length,triangles:root.children.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1),0)};
 return {root,plan,stats,update,prepare:update,setTier,grassAllowed:plan.grassAllowed,sample:(x,z)=>closed?null:plan.sample(x,z),nearObstacles(x,z,r=12){return closed?[]:plan.solids.filter(b=>overlap(b,{minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r}))},dispose(){if(closed)return;closed=true;root.removeFromParent();for(const g of geometries)g.dispose();for(const m of mats)m.dispose();map.dispose();}};
}
