// South Cedar: two independently mounted real neighborhood landmarks, with
// pedestrian floors derived from their actual rendered mesh triangles. Original
// geometry/fabric layouts and existing botanical/stone kits only. No copied
// game content or fabricated businesses. Country highway and old civic sites
// remain untouched.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CEDAR_SOUTH_LANDMARKS,CEDAR_REAR_BLOCKS} from './cedar-junction.js';
import {originalPaverPBR} from './road-materials.js';
import {createForestVegetation} from './forest-vegetation.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const inside=(x,z,b,m=0)=>x>=b.minX-m&&x<=b.maxX+m&&z>=b.minZ-m&&z<=b.maxZ+m;
const overlap=(a,b,m=0)=>a.minX<b.maxX+m&&a.maxX>b.minX-m&&a.minZ<b.maxZ+m&&a.maxZ>b.minZ-m;
const triangleY=(x,z,a,b,c)=>{const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,det=ux*vz-uz*vx;if(Math.abs(det)<1e-8)return null;const px=x-a.x,pz=z-a.z,u=(px*vz-pz*vx)/det,v=(ux*pz-uz*px)/det;return u>=-1e-6&&v>=-1e-6&&u+v<=1.000001?a.y+u*(b.y-a.y)+v*(c.y-a.y):null};
const accessBounds=s=>({minX:s.x-2.25,maxX:s.x+2.25,minZ:s.northRoad+5.35,maxZ:s.southRoad-5.35});
export const cedarLandmarkReserved=(x,z,m=0)=>CEDAR_SOUTH_LANDMARKS.some(s=>inside(x,z,s,m)||inside(x,z,accessBounds(s),m));
export function planCedarNeighborhoodLandmarks(cedar,architecture,frontages=null){
 if(!cedar?.profile||!cedar?.localSample)return null;const profile=cedar.profile,colliders=architecture?.colliders||[],plans=[];
 for(const s of CEDAR_SOUTH_LANDMARKS){
  // Survey the entire real dry parcel and both narrow public approach strips.
  // The nearest road junction or any existing GLB collider remains protected.
  let surveyed=0,min=Infinity,max=-Infinity,ok=true;for(let x=s.minX;x<=s.maxX;x+=1.5)for(let z=s.minZ;z<=s.maxZ;z+=1.5){const y=profile.heightAt(x,z);if(!Number.isFinite(y)||profile.waterAt(x,z,.4)||cedar.localSample(x,z))ok=false;min=Math.min(min,y);max=Math.max(max,y);surveyed++;}
  const approach=accessBounds(s);if(!ok||max-min>1.25||colliders.some(b=>overlap(b,s,.22)||overlap(b,approach,.22)))continue;
  const tris=[],patches=[],solids=[],trees=[],props=[];
  const natural=(x,z)=>profile.heightAt(x,z)+.055;
  function patch(id,x0,x1,z0,z1,yFn,step=1.25){const nx=Math.ceil((x1-x0)/step),nz=Math.ceil((z1-z0)/step),rows=[],local=[];
   for(let j=0;j<=nz;j++){const z=mix(z0,z1,j/nz),row=[];for(let i=0;i<=nx;i++){const x=mix(x0,x1,i/nx),y=yFn(x,z);if(!Number.isFinite(y)||profile.waterAt(x,z,.12)||cedar.localSample(x,z)?.kind==='road'||colliders.some(b=>inside(x,z,b,.03)))throw Error('Cedar neighborhood floor survey failed '+id);row.push({x,y,z})}rows.push(row)}
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=rows[j][i],b=rows[j+1][i],c=rows[j][i+1],d=rows[j+1][i+1];local.push([a,b,c],[c,b,d]);}
   tris.push(...local);patches.push({id,minX:x0,maxX:x1,minZ:z0,maxZ:z1,tris:local,rows});}
  const sidewalk=(x,z)=>{const q=cedar.localSample(x,z);return q?.kind==='sidewalk'?q.y:null};
  function link(id,z0,z1,fromRoad){const edge=fromRoad?z0:z1,street=cedar.localSample(s.x,edge);if(street?.kind!=='sidewalk')throw Error('Missing Cedar walk connection '+id);
   patch(id,s.x-2,s.x+2,z0,z1,(x,z)=>{const t=clamp(Math.abs(z-edge)/Math.abs(z1-z0),0,1),sy=sidewalk(x,edge);return mix(sy,natural(x,z),t)},.75)}
  try{link(s.id+'-north-access',s.northRoad+5.35,s.minZ,true);link(s.id+'-south-access',s.maxZ,s.southRoad-5.35,false);
   if(s.id==='south-grove'){patch('grove-main-walk',s.x-2,s.x+2,s.minZ,s.maxZ,natural);patch('grove-west-walk',s.minX,s.x-2,s.z-1.8,s.z+1.8,natural);patch('grove-east-walk',s.x+2,s.maxX,s.z-1.8,s.z+1.8,natural);}
   else patch('market-walkable-court',s.minX,s.maxX,s.minZ,s.maxZ,natural,1.0);
  }catch{continue}
  const solid=(id,x,z,w,d,y,h,kind='cedar-neighborhood-solid')=>{const b={id:'cedar-neighborhood:'+id,minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,minY:y,maxY:y+h,kind};if(!inside(b.minX,b.minZ,s)||!inside(b.maxX,b.maxZ,s)||colliders.some(c=>overlap(c,b,.03)))throw Error('Cedar landmark solid overlaps surveyed parcel '+id);solids.push(b);return b};
  function tree(id,x,z,scale){const y=profile.heightAt(x,z);trees.push({id,x,y,z,kind:'broadleaf',scale,yaw:trees.length*2.399});solid(id,x,z,.85*scale,.85*scale,y,8.2*scale);}
  function bench(id,x,z,yaw=0){const y=natural(x,z);props.push({type:'bench',id,x,y,z,yaw});solid(id,x,z,yaw? .72:1.9,yaw?1.9:.72,y-.05,1.18);}
  function lamp(id,x,z){const y=profile.heightAt(x,z);props.push({type:'lamp',id,x,y,z});solid(id,x,z,.46,.46,y,4.2);}
  if(s.id==='south-grove'){
   for(const [i,[x,z]] of [[-13,-14],[13,-14],[-13,14],[13,14],[-15,-6],[15,-6],[-15,6],[15,6]].entries())tree('grove-tree-'+i,s.x+x,s.z+z,.58+(i%3)*.045);
   for(const [i,[x,z,yaw]] of [[-5,-9,Math.PI/2],[5,-9,Math.PI/2],[-5,9,Math.PI/2],[5,9,Math.PI/2],[-9,-4,0],[9,4,0]].entries())bench('grove-seat-'+i,s.x+x,s.z+z,yaw);
   for(const [i,[x,z]] of [[-3,-17],[3,17],[-17,3],[17,-3]].entries())lamp('grove-lamp-'+i,s.x+x,s.z+z);
   // Characteristic circular flower planter in a quadrant, away from access.
   const x=s.x+8,z=s.z-10,y=profile.heightAt(x,z);props.push({id:'grove-planter',type:'planter',x,y,z});solid('grove-planter',x,z,3.7,3.7,y,.50);
  }else{
   // Six roofed stalls face the actual 8m-wide open pedestrian market aisle.
   for(const [i,[dx,dz]] of [[-10,-12],[10,-12],[-10,0],[10,0],[-10,12],[10,12]].entries()){
    const x=s.x+dx,z=s.z+dz,y=Math.max(...[-3,0,3].flatMap(a=>[-2.8,0,2.8].map(b=>natural(x+a,z+b))))+.025;
    props.push({id:'arcade-'+i,type:'stall',x,y,z,side:Math.sign(dx),index:i});
    for(const a of [-2.8,2.8])for(const b of [-2.8,2.8])solid('arcade-post-'+i+'-'+a+'-'+b,x+a,z+b,.20,.20,profile.heightAt(x+a,z+b),3.5);
    const front=x-Math.sign(dx)*2.4,base=Math.min(natural(front,z-2.4),natural(front,z+2.4))-.06,back=x+Math.sign(dx)*2.56,backBase=Math.min(natural(back,z-2.55),natural(back,z+2.55))-.06;solid('arcade-counter-'+i,front,z,.84,4.80,base,y+1.06-base);solid('arcade-back-'+i,back,z,.12,5.1,backBase,y+2.18-backBase);solid('arcade-roof-'+i,x,z,6.5,6.65,y+3.02,.66,'transport-deck');
   }
   for(const [i,[dx,dz]] of [[-16,-17],[16,-17],[-16,17],[16,17]].entries())tree('market-shade-'+i,s.x+dx,s.z+dz,.55+(i%2)*.04);
   for(const [i,[dx,dz]] of [[-3.7,-17],[3.7,17]].entries())lamp('market-lamp-'+i,s.x+dx,s.z+dz);
   for(const [i,[dx,dz]] of [[-5,-17],[5,17]].entries())bench('market-seat-'+i,s.x+dx,s.z+dz,0);
  }
  const signX=s.x+9,signZ=s.minZ+3,signY=profile.heightAt(signX,signZ);for(const dx of [-3.4,3.4]){const x=signX+dx,y=profile.heightAt(x,signZ);solid(s.id+'-sign-post-'+dx,x,signZ,.20,.20,y,1.9);}solid(s.id+'-sign-panel',signX,signZ,7.6,.12,signY+1.65,1.26);
  const sample=(x,z)=>{let y=-Infinity;for(const patch of patches){if(!inside(x,z,patch,.001))continue;for(const tri of patch.tris){const q=triangleY(x,z,...tri);if(q!==null)y=Math.max(y,q);}}return Number.isFinite(y)?{y,kind:'sidewalk',material:'paving',route:'cedar-'+s.id}:null};
  plans.push({...s,patches,tris,solids,trees,props,sample,surveyed,min,max});
 }
 // A restrained row of original broadleaf street trees on the new south
 // verges. Every crown is clear of physical model envelopes, both paving
 // and driveway ramps, while solid trunks cannot enter the lane/footpath.
 const streetTrees=[],streetSolids=[],radius=1.85,pointDist=(x,z,b)=>Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
 const paths=cedar.paths.filter(p=>p[0].z>=-1080&&p.at(-1).z>=-1080&&Math.abs(p[0].z-p.at(-1).z)<.01);
 for(const p of paths)for(let i=2;i<p.length-2;i++){const q=p[i];if(q.d<13||q.d>p.at(-1).d-13||Math.floor(q.d/17)===Math.floor(p[i-1].d/17))continue;
  for(const side of [-1,1]){if(streetTrees.length>=18)break;const x=q.x+q.dz*7.4*side,z=q.z-q.dx*7.4*side,y=profile.heightAt(x,z);
   if(z<-1073||cedarLandmarkReserved(x,z,radius+.25)||cedar.localSample(x,z)||cedar.localRoadNear(x,z,1.0)||profile.waterAt(x,z,1.9)||!Number.isFinite(y)||colliders.some(b=>pointDist(x,z,b)<radius+.20)||frontages?.ramps?.some(b=>pointDist(x,z,b.bounds)<.95)||frontages?.lamps?.some(b=>Math.hypot(x-b.x,z-b.z)<1.0)||streetTrees.some(b=>Math.hypot(x-b.x,z-b.z)<7.8))continue;
   const id='cedar-south-verge-tree-'+streetTrees.length,scale=.45;streetTrees.push({id,x,y,z,kind:'broadleaf',scale,yaw:streetTrees.length*2.399});streetSolids.push({id,kind:'cedar-neighborhood-street-tree',minX:x-.20,maxX:x+.20,minZ:z-.20,maxZ:z+.20,minY:y-.03,maxY:y+3.7});
  }
 }
 // Shaded mews courtyards sit on the north side of their real through-walk.
 // Prove each trunk and crown clear of both existing and added plot envelopes.
 for(const b of CEDAR_REAR_BLOCKS)for(const fraction of [.30,.70]){
  const x=b.x0+(b.x1-b.x0)*fraction,z=b.walkZ-4.8,y=profile.heightAt(x,z);
  if(!Number.isFinite(y)||cedarLandmarkReserved(x,z,2)||cedar.localSample(x,z)||cedar.localRoadNear(x,z,1)||profile.waterAt(x,z,1.6)||colliders.some(c=>pointDist(x,z,c)<1.7)||frontages?.ramps?.some(c=>pointDist(x,z,c.bounds)<1.2)||frontages?.lamps?.some(c=>Math.hypot(x-c.x,z-c.z)<1.1)||streetTrees.some(c=>Math.hypot(x-c.x,z-c.z)<4.5))continue;
  const id=b.id+'-tree-'+fraction;streetTrees.push({id,x,y,z,kind:'broadleaf',scale:.40,yaw:streetTrees.length*2.399,rear:true});streetSolids.push({id,kind:'cedar-neighborhood-street-tree',minX:x-.2,maxX:x+.2,minZ:z-.2,maxZ:z+.2,minY:y-.03,maxY:y+3.4});
 }
 return {plans,streetTrees,streetSolids,solids:[...plans.flatMap(p=>p.solids),...streetSolids]};
}
function patchGeometry(tris){const p=[],uv=[];for(const t of tris)for(const q of t){p.push(q.x,q.y,q.z);uv.push(q.x*.5,q.z*.5)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;}
export function createCedarNeighborhoodLandmarks(parent,{cedar,architecture,frontages=null,tier='low'}={}){
 const plan=planCedarNeighborhoodLandmarks(cedar,architecture,frontages);if(!plan)return null;const root=new T.Group();root.name='Cedar South neighborhood local landmarks';parent.add(root);let quality=tier,closed=false,streetLayer=null;const active=new Map();
 function mount(s){const group=new T.Group();group.name=s.name;root.add(group);const pbr=originalPaverPBR(),mats=[],geos=[],batches=new Map();
  const mat=(c,r=.9,metal=0,opts={})=>{const m=new T.MeshStandardMaterial({color:c,roughness:r,metalness:metal,...opts});mats.push(m);return m};
  const paving=mat('#dfd5c5',.88,0,{map:pbr.map,normalMap:quality==='high'?pbr.normal:null,roughnessMap:quality==='low'?null:pbr.arm,aoMap:quality==='low'?null:pbr.arm,normalScale:new T.Vector2(.44,.44)}),wood=mat('#897157'),dark=mat('#404e4c',.67,.32),stone=mat('#b9ad95'),soil=mat('#605142'),leaf=mat('#4d793e'),gold=mat('#e7ae63'),red=mat('#b2654e'),teal=mat('#547872'),linen=mat('#e2c798'),light=mat('#f8e7be',.5,0,{emissive:'#80704e',emissiveIntensity:.35}),cloth=[red,teal,gold,linen];
  const mesh=new T.Mesh(patchGeometry(s.tris),paving);mesh.name=s.id+' exact public walking triangles';mesh.userData.trafficSidewalkSurface=true;mesh.receiveShadow=true;group.add(mesh);geos.push(mesh.geometry);
  const temp=new T.Object3D();function add(g,m,x,y,z,yaw=0){temp.position.set(x,y,z);temp.rotation.set(0,yaw,0);temp.updateMatrix();const q=g.index?g.toNonIndexed():g;if(g!==q)g.dispose();q.applyMatrix4(temp.matrix);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(q);}
  const box=(x,y,z,w,h,d,m,yaw=0)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,yaw),cyl=(x,y,z,r,b,h,m,n=12)=>add(new T.CylinderGeometry(r,b,h,n),m,x,y,z);
  function shade(x,y,z,w,d,color,index){const q=new T.BufferGeometry(),pts=[-w/2,0,-d/2,w/2,0,-d/2,-w/2,.40,0,w/2,.40,0,-w/2,0,d/2,w/2,0,d/2];q.setAttribute('position',new T.Float32BufferAttribute(pts,3));q.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,.5,1,.5,0,1,1,1],2));q.setIndex([0,2,1,1,2,3,2,4,3,3,4,5]);q.computeVertexNormals();color.side=T.DoubleSide;add(q,color,x,y,z);for(const a of [-1,1])box(x,y-.065,z+a*d/2,w,.13,.12,color);box(x,y+.40,z,w+.12,.08,.08,dark);}
  for(const p of s.props){const{x,y,z}=p;
   if(p.type==='bench'){const c=Math.cos(p.yaw),sn=Math.sin(p.yaw),at=(u,v)=>[x+c*u+sn*v,z-sn*u+c*v];for(let i=0;i<4;i++){const a=at(0,(i-1.5)*.145);box(a[0],y+.48,a[1],1.85,.075,.115,wood,p.yaw);}for(let i=0;i<3;i++){const a=at(0,.28);box(a[0],y+.76+i*.15,a[1],1.85,.11,.065,wood,p.yaw);}for(const a of [-.72,.72]){const q=at(a,0);box(q[0],y+.23,q[1],.13,.46,.60,dark,p.yaw);}}
   if(p.type==='lamp'){cyl(x,y+1.95,z,.085,.16,3.9,dark,8);cyl(x,y+.10,z,.22,.23,.20,stone,12);cyl(x,y+4.02,z,.25,.18,.18,light,12);}
   if(p.type==='planter'){cyl(x,y+.23,z,1.82,1.86,.46,stone,28);cyl(x,y+.47,z,1.60,1.60,.045,soil,28);for(let j=0;j<24;j++){const a=j*2.399,r=(j%6)*.25;add(new T.IcosahedronGeometry(.16+(j%3)*.04,1),j%4?leaf:gold,x+r*Math.cos(a),y+.65,z+r*Math.sin(a));}}
   if(p.type==='stall'){
    const i=p.index,color=cloth[i%cloth.length],front=x-p.side*2.4;
    // Grounded tapered timber posts, contrasting pitched fabric roof and
    // realistic slatted counter. Open sides reveal produce baskets.
    for(const a of [-2.8,2.8])for(const b of [-2.8,2.8]){const py=cedar.profile.heightAt(x+a,z+b);cyl(x+a,(py+y+3.22)/2,z+b,.10,.15,y+3.22-py,dark,8);cyl(x+a,py+.10,z+b,.19,.22,.20,stone,10);}
    shade(x,y+3.17,z,6.5,6.65,color,i);for(const b of [-2.7,2.7])box(x,y+2.98,z+b,6.2,.13,.13,wood);
    const ground=(X,Z)=>cedar.profile.heightAt(X,Z)+.055,base=Math.min(ground(front,z-2.4),ground(front,z+2.4))-.06,back=x+p.side*2.56,backBase=Math.min(ground(back,z-2.55),ground(back,z+2.55))-.06;box(front,(base+y+.96)/2,z,.68,y+.96-base,4.60,wood);box(front,y+1.00,z,.88,.10,4.82,stone);
    for(let j=-3;j<=3;j++){box(front+p.side*.05,y+1.15,z+j*.57,.60,.18,.52,soil);for(let k=0;k<3;k++)add(new T.IcosahedronGeometry(.12,1),[red,leaf,gold][(i+j+k+9)%3],front+(k-1)*.15,y+1.29,z+j*.57);}
    for(let j=0;j<5;j++)box(front-p.side*.35,y+.32,z-1.66+j*.82,.045,.50,.50,dark);
    box(back,(backBase+y+2.18)/2,z,.11,y+2.18-backBase,5.10,wood);for(let j=-2;j<=2;j++)box(x+p.side*2.48,y+1.16,z+j*.95,.12,.12,.68,stone);
   }
  }
  // A small original wayfinding sign atlas: no real company/client claim.
  const signX=s.x+9,signZ=s.minZ+3,signY=cedar.profile.heightAt(signX,signZ);box(signX,signY+2.28,signZ,7.6,1.26,.085,teal);for(const dx of [-3.4,3.4]){const x=signX+dx,y=cedar.profile.heightAt(x,signZ);cyl(x,y+.94,signZ,.065,.09,1.90,dark,8);}
  if(typeof document!=='undefined'){const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;const c=canvas.getContext?.('2d');if(c){c.fillStyle='#365e57';c.fillRect(0,0,768,128);c.fillStyle='#fff1da';c.textAlign='center';c.font='bold 43px sans-serif';c.fillText(s.id==='south-grove'?'SOUTH GROVE GARDENS':'CEDAR SOUTH MARKET',384,57);c.font='bold 23px sans-serif';c.fillText(s.id==='south-grove'?'PUBLIC GARDEN  /  WALKING LOOP':'SHADED PUBLIC ARCADE  /  LOCAL MAKERS',384,97);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;const signMat=mat('#ffffff',.8,0,{map:tex,side:T.DoubleSide});const sign=new T.Mesh(new T.PlaneGeometry(7.6,1.26),signMat);sign.position.set(signX,signY+2.28,signZ-.052);sign.rotation.y=Math.PI;group.add(sign);geos.push(sign.geometry);signMat.userData.ownedMap=tex;}}
  for(const [m,parts] of batches){const g=mergeGeometries(parts,false);parts.forEach(q=>q.dispose());g.computeBoundingSphere();const o=new T.Mesh(g,m);o.name='Cedar local landmark architectural details';o.receiveShadow=true;o.castShadow=quality==='high';group.add(o);geos.push(g);}
  const vegetation=createForestVegetation(group,s.trees,{tier:quality});
  return{group,vegetation,setTier(t){quality=t;paving.normalMap=t==='high'?pbr.normal:null;paving.roughnessMap=paving.aoMap=t==='low'?null:pbr.arm;paving.needsUpdate=true;for(const o of group.children)if(o.isMesh)o.castShadow=t==='high'&&o!==mesh;vegetation.setTier(t);},update(p){vegetation.update(p,quality,{height:Math.max(0,(p.y??cedar.profile.heightAt(p.x,p.z)+1.5)-cedar.profile.heightAt(p.x,p.z))});},dispose(){vegetation.dispose();group.removeFromParent();geos.forEach(g=>g.dispose());for(const m of mats){m.userData.ownedMap?.dispose();m.dispose()}for(const t of [pbr.map,pbr.normal,pbr.arm])t.dispose();}};
 }
 const stats={sites:plan.plans.length,active:0,stalls:plan.plans.flatMap(p=>p.props).filter(p=>p.type==='stall').length,trees:plan.plans.flatMap(p=>p.trees).length,streetTrees:plan.streetTrees.length,rearTrees:plan.streetTrees.filter(t=>t.rear).length,streetActive:0,draws:0,triangles:0};
 function update(p){if(closed)return;const h=Math.max(0,(p.y??cedar.profile.heightAt(p.x,p.z)+2)-cedar.profile.heightAt(p.x,p.z)),aerial=h>30,viewRadius=aerial?(quality==='low'?270:430):155;for(const s of plan.plans){const d=Math.hypot(p.x-s.x,p.z-s.z),a=active.get(s.id);if(d<viewRadius+(a?35:0)){const layer=a||mount(s);if(!a)active.set(s.id,layer);layer.update(p)}else if(a){a.dispose();active.delete(s.id)}}stats.active=active.size;const nearTrees=plan.streetTrees.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<(aerial?viewRadius:125)+(streetLayer?28:0));if(nearTrees){if(!streetLayer)streetLayer=createForestVegetation(root,plan.streetTrees,{tier:quality});streetLayer.update(p,quality,{height:h});stats.streetActive=streetLayer.stats.active;}else if(streetLayer){streetLayer.dispose();streetLayer=null;stats.streetActive=0;}let draws=0,triangles=0;root.traverse(o=>{if(o.isMesh&&o.visible){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});stats.draws=draws;stats.triangles=triangles;}
 return{root,plan,stats,update,prepare:update,setTier(t){quality=t;for(const a of active.values())a.setTier(t);streetLayer?.setTier(t)},sample(x,z){if(closed)return null;let best=null;for(const s of plan.plans){if(!active.has(s.id))continue;const q=s.sample(x,z);if(q&&(!best||q.y>best.y))best=q;}return best;},nearObstacles(x,z,r=12){if(closed)return[];const q={minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r};return [...plan.plans.filter(p=>active.has(p.id)).flatMap(p=>p.solids.filter(b=>overlap(b,q))),...(streetLayer?plan.streetSolids.filter(b=>overlap(b,q)):[])]},dispose(){closed=true;streetLayer?.dispose();streetLayer=null;for(const a of active.values())a.dispose();active.clear();root.removeFromParent();}};
}
