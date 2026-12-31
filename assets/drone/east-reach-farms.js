// East Reach agricultural extension, metres in the original continuous world.
// Original procedural soil and crop artwork; no external assets.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createHarvestCropArtwork} from './harvest-crop-field.js';
import {createForestVegetation} from './forest-vegetation.js';
const A={x:76595,z:-23000},start=76411.6,half=3,step=3;
const bounds={minX:76442,maxX:76765,minZ:-23166,maxZ:-22834};
const inside=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
const h=(x,z)=>{const n=Math.sin(x*97.31+z*37.12)*35678.645;return n-Math.floor(n)};
const rectangles=[
 [start,-23003,76760+half,-22997],
 [76437-half,-23091,76437+half,-23003],
 [76437+half,-23091,76520+half,-23085],
 [76520-half,-23085,76520+half,-23083],
 [76520-half,-23083,76520+half,-23003],
 [76520-half,-22997,76520+half,-22917],
 [76760-half,-23083,76760+half,-23003],
 [76760-half,-22997,76760+half,-22917],
 [76520+half,-23083,76760-half,-23077],
 [76520+half,-22923,76760-half,-22917],
];
const routeSegments=[
 [[76408,-23000],[76437,-23000]],[[76437,-23000],[76520,-23000]],[[76437,-23000],[76437,-23088]],[[76437,-23088],[76520,-23088]],[[76520,-23088],[76520,-23080]],[[76520,-23000],[76760,-23000]],
 [[76520,-23000],[76520,-23080]],[[76520,-23080],[76760,-23080]],[[76760,-23080],[76760,-23000]],
 [[76520,-23000],[76520,-22920]],[[76520,-22920],[76760,-22920]],[[76760,-22920],[76760,-23000]],
];
const fields=[];
for(const [z1,z2] of [[-23162,-23091],[-23072,-23008],[-22992,-22928],[-22911,-22838]])
 for(const [x1,x2] of [[76530,76634],[76644,76750]])fields.push({minX:x1,maxX:x2,minZ:z1,maxZ:z2,kind:fields.length%3===0?'gold':fields.length%3===1?'green':'stubble'});
fields.push({minX:76448,maxX:76510,minZ:-23076,maxZ:-23010,kind:'green'},{minX:76448,maxX:76510,minZ:-22989,maxZ:-22924,kind:'gold'});
const barnSpecs=[{x:76478,z:-23101,w:13,d:8,height:7},{x:76496,z:-23101,w:10,d:8,height:6.2}],siloSpecs=[{x:76487,z:-23117,r:2.3,height:8.5},{x:76498,z:-23117,r:2.3,height:8.5}];
function interpTriangle(x,z,a,b,c){const u=b.x-a.x,v=b.z-a.z,s=c.x-a.x,t=c.z-a.z,det=u*t-v*s;if(!det)return null;const px=x-a.x,pz=z-a.z,p=(px*t-pz*s)/det,q=(u*pz-v*px)/det;return p>=-1e-8&&q>=-1e-8&&p+q<=1.00000001?a.y+p*(b.y-a.y)+q*(c.y-a.y):null;}
export function planEastReachFarms(village){
 const base=village.profile,grade=(x,z)=>{const f=Math.max(0,Math.min(1,(x-start)/20));return (1-f)*village.grade(x,z)+f*(base.heightAt(x,z)+.4);};
 const rects=[],triangles=[],bins=new Map(),key=(x,z)=>Math.floor(x/step)+','+Math.floor(z/step),point=(x,z)=>({x,z,y:grade(x,z)});
 function add(t){triangles.push(t);for(let i=Math.floor(Math.min(...t.map(p=>p.x))/step);i<=Math.floor(Math.max(...t.map(p=>p.x))/step);i++)for(let j=Math.floor(Math.min(...t.map(p=>p.z))/step);j<=Math.floor(Math.max(...t.map(p=>p.z))/step);j++){const k=i+','+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(t);}}
 let maxGrade=0,probes=0;
 for(const [x,z,X,Z] of rectangles){rects.push({minX:x,maxX:X,minZ:z,maxZ:Z});for(let a=x;a<X;a+=step)for(let b=z;b<Z;b+=step){const c=Math.min(a+step,X),d=Math.min(b+step,Z),q=[point(a,b),point(a,d),point(c,b),point(c,d)];for(const p of q){probes++;if(base.waterAt(p.x,p.z,.2)||village.solids.some(o=>inside(o,p.x,p.z,.6)))return null;}for(const [i,j] of [[0,1],[0,2],[1,3],[2,3]])maxGrade=Math.max(maxGrade,Math.abs(q[i].y-q[j].y)/Math.hypot(q[i].x-q[j].x,q[i].z-q[j].z));add([q[0],q[1],q[2]]);add([q[2],q[1],q[3]]);}}
 if(maxGrade>.08)return null;
 const sample=(x,z)=>{for(const t of bins.get(key(x,z))||[]){const y=interpTriangle(x,z,...t);if(y!==null)return {y,kind:'road',material:'asphalt',route:'east-reach-farm-lane'};}return null;};
 const roadNear=(x,z,r=0)=>rects.some(b=>inside(b,x,z,r));
 const fieldsOK=[];for(const f of fields){let safe=true;for(let x=f.minX;x<=f.maxX;x+=3)for(let z=f.minZ;z<=f.maxZ;z+=3){probes++;if(base.waterAt(x,z,.5)||village.developmentNear(x,z,1)||roadNear(x,z,1))safe=false;}if(safe)fieldsOK.push(f);}
 if(fieldsOK.length!==fields.length)return null;
 const solids=[],barns=[],silos=[],trees=[];
 for(const [i,b] of barnSpecs.entries()){const y=base.heightAt(b.x,b.z),o={id:'east-farm-barn-'+i,minX:b.x-b.w/2-.19,maxX:b.x+b.w/2+.19,minZ:b.z-b.d/2-.3,maxZ:b.z+b.d/2+.3,minY:y-.6,maxY:y+b.height+.15};if(base.waterAt(b.x,b.z,9)||roadNear(b.x,b.z,8)||village.developmentNear(b.x,b.z,1))return null;barns.push({...b,y});solids.push({...o,kind:'farm-building'});}
 for(const [i,b] of siloSpecs.entries()){const y=base.heightAt(b.x,b.z),o={id:'east-farm-silo-'+i,minX:b.x-b.r-.08,maxX:b.x+b.r+.08,minZ:b.z-b.r-.08,maxZ:b.z+b.r+.08,minY:y,maxY:y+b.height};if(base.waterAt(b.x,b.z,3)||roadNear(b.x,b.z,3)||solids.some(v=>inside(v,b.x,b.z,b.r+.5)))return null;silos.push({...b,y});solids.push({...o,kind:'farm-building'});}
 for(const z of [-23167,-23176,-22833,-22824])for(let x=76515+(z%2===0?7:0);x<=76748;x+=12){const y=base.heightAt(x,z);if(base.waterAt(x,z,2)||roadNear(x,z,2))continue;const id='east-farm-shelterbelt-'+x+':'+z;trees.push({id,x,z,y,kind:'broadleaf',scale:.65+h(x,z)*.37,yaw:h(z,x)*6.28});solids.push({id,kind:'tree',minX:x-.32,maxX:x+.32,minZ:z-.32,maxZ:z+.32,minY:y,maxY:y+9});}
 const mapPaths=routeSegments.map(([a,b],i)=>[{x:a[0],z:a[1],y:grade(...a)},{x:b[0],z:b[1],y:grade(...b)}]);
 function nearestRoad(p){let best=null;for(const [i,[a,b]] of routeSegments.entries()){const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[1])*dz)/l2)),x=a[0]+t*dx,z=a[1]+t*dz,d=Math.hypot(p.x-x,p.z-z),q=sample(x,z);if(d<12&&q&&(!best||d<best.distance))best={x,z,y:q.y,distance:d,yaw:Math.atan2(-dx,-dz),road:'farm-lane-'+i,lane:{road:{kind:'collector'}}};}return best;}
 const developmentNear=(x,z,r=0)=>inside(bounds,x,z,r)||roadNear(x,z,r);
 const profile={...base,roadAt(x,z,opts){return sample(x,z)||base.roadAt(x,z,opts)},surfaceAt(x,z,opts={}){const q=sample(x,z);return q&&(!Number.isFinite(opts.priorY)||Math.abs(opts.priorY-q.y)<.75)?q:base.surfaceAt(x,z,opts)},capitalDevelopmentNear:(x,z,r=0)=>developmentNear(x,z,r)||base.capitalDevelopmentNear?.(x,z,r),continentalRoadNear:(x,z,r=0)=>roadNear(x,z,r)||base.continentalRoadNear?.(x,z,r),groundMaterialAt:(x,z)=>sample(x,z)?.material||base.groundMaterialAt(x,z),placeFlight(p,c=2.6){const q=base.placeFlight(p,c),floor=(sample(p.x,p.z)?.y??-Infinity)+c;const y=Math.max(q.y,floor);return{...q,y,height:Math.max(q.height??q.y,floor)}}};
 return{profile,triangles,fields:fieldsOK,barns,silos,trees,solids,mapPaths,roadNear,sample,nearestRoad,developmentNear,stats:{fields:fieldsOK.length,hectares:fieldsOK.reduce((s,f)=>s+(f.maxX-f.minX)*(f.maxZ-f.minZ),0)/1e4,roadMetres:routeSegments.reduce((s,[a,b])=>s+Math.hypot(a[0]-b[0],a[1]-b[1]),0),probes,maxGrade}};
}
function meshTriangles(tris,S,material){const pos=[],uv=[];for(const t of tris)for(const q of t){pos.push(q.x-S.x,q.y,q.z-S.z);uv.push((q.x-S.x)*.18,(q.z-S.z)*.18);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return new T.Mesh(g,material);}
export function createEastReachFarms(group,plan,S,tier='low'){
 const root=new T.Group();root.name='East Reach connected agricultural fields';group.add(root);
 const nG=128,gravel=new Uint8Array(nG*nG*4),plaster=new Uint8Array(nG*nG*4);for(let i=0;i<nG;i++)for(let j=0;j<nG;j++){let k=(i*nG+j)*4,a=h(i,j),b=h(Math.floor(i/3),Math.floor(j/3)),v=Math.round(120+a*54+b*47);gravel[k]=v;gravel[k+1]=Math.round(v*.89);gravel[k+2]=Math.round(v*.72);gravel[k+3]=255;v=195+Math.floor(a*23+b*28);plaster[k]=v;plaster[k+1]=v;plaster[k+2]=Math.round(v*.96);plaster[k+3]=255;}const texture=d=>{const t=new T.DataTexture(d,nG,nG);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;};const gravelMap=texture(gravel),plasterMap=texture(plaster);
 const roadMat=new T.MeshStandardMaterial({color:0xc7b59a,map:gravelMap,roughness:.97}),road=meshTriangles(plan.triangles,S,roadMat);road.name='East Reach physical gravel farm lanes';road.userData.trafficRoadSurface=true;road.receiveShadow=true;root.add(road);
 const mats=['#ae8e43','#778c3d','#9c8259'].map(c=>new T.MeshStandardMaterial({color:c,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,vertexColors:true}));
 const n=128,diffuse=new Uint8Array(n*n*4); for(let i=0;i<n;i++)for(let j=0;j<n;j++){const k=(i*n+j)*4,v=Math.round(148+45*h(i,j)+48*Math.pow(Math.sin(j/6*Math.PI),2)+9*Math.sin(i/4));diffuse[k]=diffuse[k+1]=diffuse[k+2]=v;diffuse[k+3]=255;}const soil=new T.DataTexture(diffuse,n,n);soil.colorSpace=T.SRGBColorSpace;soil.wrapS=soil.wrapT=T.RepeatWrapping;soil.minFilter=T.LinearMipmapLinearFilter;soil.magFilter=T.LinearFilter;soil.generateMipmaps=true;soil.needsUpdate=true;for(const m of mats)m.map=soil;
 const batches=[[],[],[]],colour=new T.Color();for(const f of plan.fields){let k=['gold','green','stubble'].indexOf(f.kind);for(let x=f.minX;x<f.maxX;x+=2.4)for(let z=f.minZ;z<f.maxZ;z+=5){let X=Math.min(x+2.4,f.maxX),Z=Math.min(z+5,f.maxZ);let c=colour.setScalar(.76+h(x,z)*.24).multiplyScalar((Math.floor((x-f.minX)/2.4)%4===0)?.68:1);let q=[{x,z},{x,z:Z},{x:X,z},{x:X,z:Z}];for(const i of [0,1,2,2,1,3]){let a=q[i];batches[k].push([a.x-S.x,plan.profile.heightAt(a.x,a.z)+.10,a.z-S.z,c.r,c.g,c.b]);}}}
 for(let k=0;k<3;k++){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(batches[k].flatMap(v=>v.slice(0,3)),3));g.setAttribute('color',new T.Float32BufferAttribute(batches[k].flatMap(v=>v.slice(3)),3));g.setAttribute('uv',new T.Float32BufferAttribute(batches[k].flatMap(v=>[v[0]*.6,v[2]*.22]),2));g.computeVertexNormals();const m=new T.Mesh(g,mats[k]);m.name='Cultivated field '+['wheat','green crop','stubble'][k];m.receiveShadow=true;root.add(m);}
 const structures=new T.Group();root.add(structures);const wall=new T.MeshStandardMaterial({color:0xb8ab99,map:plasterMap,roughness:.92}),roof=new T.MeshStandardMaterial({color:0x5d615a,roughness:.66,metalness:.45}),trim=new T.MeshStandardMaterial({color:0x4c3b2b,roughness:.82}),metal=new T.MeshStandardMaterial({color:0x999b93,roughness:.6,metalness:.54}),gs=new Map();
 function add(g,m,x,y,z,ry=0,rz=0){if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);g.translate(x-S.x,y,z-S.z);const a=g.index?g.toNonIndexed():g;if(a!==g)g.dispose();if(!gs.has(m))gs.set(m,[]);gs.get(m).push(a);}
 const box=(w,h,d,m,x,y,z,ry=0,rz=0)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,ry,rz);
 for(const b of plan.barns){const e=b.height-2,sl=Math.hypot(b.w/2,2),ang=Math.atan2(2,b.w/2);box(b.w,e+.5,b.d,wall,b.x,b.y+e/2-.25,b.z);for(const side of [-1,1]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-b.w/2,0,0,b.w/2,0,0,0,2,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));g.computeVertexNormals();add(g,wall,b.x,b.y+e,b.z+side*b.d/2,side<0?Math.PI:0);for(let k=-b.w/2+.42;k<b.w/2;k+=.55)box(.038,e-.1,.035,trim,b.x+k,b.y+e/2,b.z+side*(b.d/2+.018));}for(const s of [-1,1])box(sl,.15,b.d+.5,roof,b.x+s*b.w/4,b.y+e+1,b.z,0,-s*ang);for(const side of [-1,1])for(let j=-b.d/2;j<=b.d/2;j+=.55)box(sl,.055,.035,roof,b.x+side*b.w/4,b.y+e+1.1,b.z+j,0,-side*ang);box(b.w*.36,3.0,.11,trim,b.x,b.y+1.5,b.z+b.d/2+.06);for(let k=-b.w*.17;k<b.w*.18;k+=.24)box(.027,2.88,.035,metal,b.x+k,b.y+1.51,b.z+b.d/2+.13);for(const i of [-1,1])box(.14,3.05,.15,metal,b.x+i*b.w*.185,b.y+1.55,b.z+b.d/2+.105);box(b.w*.39,.18,.18,metal,b.x,b.y+3.05,b.z+b.d/2+.11);for(let i=-1;i<=1;i+=2){box(.9,.72,.12,trim,b.x+i*b.w*.32,b.y+e*.65,b.z+b.d/2+.07);box(.72,.53,.06,metal,b.x+i*b.w*.32,b.y+e*.65,b.z+b.d/2+.14);}for(const side of [-1,1])for(let j=-2;j<=2;j+=2){box(.13,.62,.92,trim,b.x+side*(b.w/2+.06),b.y+e*.6,b.z+j);box(.06,.45,.74,metal,b.x+side*(b.w/2+.14),b.y+e*.6,b.z+j);}}
 for(const b of plan.silos){add(new T.CylinderGeometry(b.r,b.r,b.height-1.3,18),metal,b.x,b.y+(b.height-1.3)/2,b.z);add(new T.ConeGeometry(b.r,1.3,18),roof,b.x,b.y+b.height-.65,b.z);for(let i=1;i<b.height-1.3;i+=.7)add(new T.TorusGeometry(b.r+.028,.018,4,18).rotateX(Math.PI/2),trim,b.x,b.y+i,b.z);}
 for(const [m,a] of gs){const g=mergeGeometries(a);a.forEach(o=>o.dispose());const q=new T.Mesh(g,m);q.castShadow=tier!=='low';q.receiveShadow=true;structures.add(q);}
 const grove=createForestVegetation(root,plan.trees.map(p=>({...p,x:p.x-S.x,z:p.z-S.z})),{tier});
 const cropGeo=mergeGeometries([new T.PlaneGeometry(.58,.82).translate(0,.41,0),new T.PlaneGeometry(.58,.82).rotateY(Math.PI/2).translate(0,.41,0)]),cropMaps=['gold','green'].map(k=>createHarvestCropArtwork(k,4101)),cropMats=cropMaps.map(map=>new T.MeshStandardMaterial({map,roughness:.94,side:T.DoubleSide,alphaTest:.42})),cap=900,crops=cropMats.map(m=>{const o=new T.InstancedMesh(cropGeo,m,cap);o.count=0;o.visible=false;root.add(o);return o;}),dummy=new T.Object3D();let last='';
 function update(p,q){const key=[Math.floor(p.x/7),Math.floor(p.z/7),Math.floor(p.y/7),q].join(':');if(key===last)return;last=key;const player={x:p.x-S.x,z:p.z-S.z,y:p.y},agl=p.y-plan.profile.heightAt(p.x,p.z);grove.update(player,q,{player,height:agl});for(let j=0;j<2;j++){let pts=[];if(agl<20){const r=q==='low'?14:22;for(const f of plan.fields.filter(f=>f.kind===['gold','green'][j]))for(let x=Math.max(f.minX+.5,p.x-r);x<Math.min(f.maxX-.5,p.x+r);x+=.8)for(let z=Math.max(f.minZ+.5,p.z-r);z<Math.min(f.maxZ-.5,p.z+r);z+=.8){const d=Math.hypot(x-p.x,z-p.z);if(d<r)pts.push({x,z,d});}pts.sort((a,b)=>a.d-b.d);pts.length=Math.min(pts.length,q==='low'?320:cap);}const m=crops[j];m.count=pts.length;m.visible=!!pts.length;for(const [i,a] of pts.entries()){dummy.position.set(a.x-S.x,plan.profile.heightAt(a.x,a.z)+.12,a.z-S.z);dummy.rotation.y=h(a.x,a.z)*Math.PI;dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();}}
 return{root,update,dispose(){grove.dispose();root.traverse(o=>o.geometry?.dispose());for(const m of [...mats,roadMat,wall,roof,trim,metal,...cropMats])m.dispose();soil.dispose();gravelMap.dispose();plasterMap.dispose();cropMaps.forEach(m=>m.dispose());crops.forEach(m=>m.dispose());root.removeFromParent();},setTier(q){grove.setTier(q);last='';}};
}
