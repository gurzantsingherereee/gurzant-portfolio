// Original surveyed working field basin, outside the existing village and town.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {HARVEST_VILLAGE as SITE} from './harvest-village-site.js';
import {harvestRoadNear} from './harvest-town-layout.js';
import {createHarvestCropArtwork} from './harvest-crop-field.js';
const plots=[[-132,-78,-92,-44,'gold'],[-132,-79,-36,17,'green'],[-130,-77,30,88,'gold'],[78,133,-88,-40,'green'],[79,134,-31,17,'gold'],[78,130,35,91,'stubble']];
const rgb={gold:['#8a7238','#c0a455','#e3c270'],green:['#586b39','#829d49','#a0b366'],stubble:['#8b7554','#ac9867','#c6b377']};
const hash=(a,b)=>{let q=Math.sin(a*91.17+b*123.65)*41953.82;return q-Math.floor(q)};
const clear=(p,x,z,r=.6)=>p.continentSample?.(x,z)?.biome==='farmland'&&Number.isFinite(p.heightAt(x,z))&&!p.waterAt(x,z,r)&&!p.continentalRoadNear?.(x,z,r)&&!harvestRoadNear(x,z,r+1.6);
const contains=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
export function planHarvestBasin(profile,obstacles=[]){const fields=[];let probes=0;
 for(const [i,[a,b,c,d,kind]] of plots.entries()){
  const bounds={id:'harvest-basin-'+i,minX:SITE.x+a,maxX:SITE.x+b,minZ:SITE.z+c,maxZ:SITE.z+d};
  let safe=true;for(let x=bounds.minX;x<=bounds.maxX;x+=2)for(let z=bounds.minZ;z<=bounds.maxZ;z+=2){probes++;if(!clear(profile,x,z,.45)||obstacles.some(o=>contains(o,x,z,.6)))safe=false;}
  if(safe)fields.push({bounds,kind,id:bounds.id,area:(b-a)*(d-c),seed:i});
 }
 // An actual walkable dirt entry meets the eastern loop sidewalk. It is
 // selected as a complete width-tested approach, not a teleport link.
 const accesses=[];for(const z of [26,23,29,20,32,17,34,14,38,10,42]){let safe=true;for(let x=47.2;x<=76;x+=.4)for(const side of [-.83,0,.83]){const a=SITE.x+x,b=SITE.z+z+side;if(!clear(profile,a,b,.08)||obstacles.some(o=>contains(o,a,b,.45)))safe=false;}if(safe){accesses.push({a:{x:SITE.x+47.2,z:SITE.z+z},b:{x:SITE.x+76,z:SITE.z+z}});break;}}
 const tractor={x:SITE.x+98,z:SITE.z+26,yaw:Math.PI/2};
 const vehicleClear=[-2.4,0,2.8].every(dx=>[-1.5,0,1.5].every(dz=>clear(profile,tractor.x+dx,tractor.z+dz,.4)&&!obstacles.some(o=>contains(o,tractor.x+dx,tractor.z+dz,.5))));
 return {fields,probes,accesses,tractor:vehicleClear?tractor:null};}
function meshData(pos,col,uv){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;}
function groundTexture(){const n=96,b=new Uint8Array(n*n*4);for(let j=0;j<n;j++)for(let i=0;i<n;i++){let v=170+hash(i,j)*53+Math.sin(i*1.87+j*.3)*15,idx=(j*n+i)*4;b[idx]=b[idx+1]=b[idx+2]=v;b[idx+3]=255;}const t=new T.DataTexture(b,n,n);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
function tractorMesh(root,anchor,profile,tractor,lite){
 const group=new T.Group();group.name='Original farm tractor · diesel engine, cab, wheels and 3 point attachment';root.add(group);const {x,z,yaw}=tractor,y=profile.heightAt(x,z);group.position.set(x-anchor.x,y,z-anchor.z);group.rotation.y=yaw;const parts=[];
 function add(g,color,x,y,z,rx=0,ry=0,rz=0){const o=new T.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.updateMatrix();const q=g.index?g.toNonIndexed():g;if(q!==g)g.dispose();q.applyMatrix4(o.matrix);const c=new T.Color(color),vc=[];for(let i=0;i<q.attributes.position.count;i++)vc.push(c.r,c.g,c.b);q.setAttribute('color',new T.Float32BufferAttribute(vc,3));parts.push(q);}
 const box=(a,b,c,x,y,z,color,rx=0,ry=0,rz=0)=>add(new T.BoxGeometry(a,b,c),color,x,y,z,rx,ry,rz),cyl=(r,s,l,x,y,z,color,rx=0,ry=0,rz=0,n=12)=>add(new T.CylinderGeometry(r,s,l,n),color,x,y,z,rx,ry,rz);
 box(1.16,.28,3.35,0,.61,0,'#333b38');box(.92,.60,1.68,0,1.19,-.69,'#ca3d28');box(1.04,.19,1.9,0,1.55,-.69,'#d34d34');box(.73,.45,.09,0,1.17,-1.56,'#252a27');for(let i=0;i<7;i++)box(.64,.024,.025,0,.99+i*.059,-1.62,'#a5a99b');
 box(.92,.22,1.03,0,.93,.91,'#d7c3a4');box(.59,.19,.62,0,1.15,.94,'#333a30');box(.59,.50,.14,0,1.40,1.19,'#333a30',-.12);cyl(.04,.04,.58,0,1.47,.37,'#303632',-.45);cyl(.20,.20,.045,0,1.72,.23,'#202523',Math.PI/2);
 for(const s of [-1,1]){box(.085,1.65,.085,s*.66,1.68,.45,'#d64c38',.045);box(.085,1.58,.085,s*.66,1.69,1.42,'#d64c38');box(.64,.15,1.42,s*.87,1.51,.86,'#d34d34',0,0,s*.08);box(.24,.64,.20,s*.67,1.07,-1.48,'#f0d7a3');box(.13,.11,.82,s*.80,.66,.24,'#4a5147');for(let j=0;j<4;j++)box(.21,.025,.09,s*.80,.7,-.09+j*.18,'#a6aa96');
  for(const [zz,r,width] of [[.89,.77,.43],[-1.18,.48,.32]]){let xx=s*(zz>0?.83:.72);cyl(r,r,width,xx,r,zz,'#282a27',0,0,Math.PI/2,20);cyl(r*.55,r*.55,width+.022,xx,r,zz,'#b3b7ab',0,0,Math.PI/2,16);cyl(r*.21,r*.21,width+.065,xx,r,zz,'#696f63',0,0,Math.PI/2,10);const N=lite?14:20;for(let j=0;j<N;j++){const a=j*Math.PI*2/N;box(width+.045,.07,r*.31,xx,r+Math.cos(a)*r,zz+Math.sin(a)*r,'#353733',a,0,s*.15);}}
 }
 box(1.40,.11,1.37,0,2.49,.95,'#d64c38');box(1.15,.07,1.02,0,2.54,.95,'#f1e4c4');cyl(.045,.045,.8,-.40,1.94,-.42,'#343833');cyl(.058,.058,.14,-.40,2.33,-.42,'#292e2c');
 // Rear three-point linkage, drawbar and realistic cultivator tines.
 for(const s of [-1,1])box(.08,.08,1.05,s*.38,.59,1.78,'#434a40',-.18,0,s*.08);box(2.05,.12,.13,0,.40,2.28,'#7f522c');for(let j=0;j<7;j++){box(.085,.38,.09,-.91+j*.30,.24,2.28,'#514b3d',-.34);box(.14,.05,.24,-.91+j*.30,.075,2.19,'#303630',-.18);}
 const g=mergeGeometries(parts);parts.forEach(q=>q.dispose());const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.06});const mesh=new T.Mesh(g,m);mesh.castShadow=!lite;mesh.receiveShadow=true;group.add(mesh);
 // Actual transformed model envelope: local rear attachment points east.
 const actual=new T.Box3().setFromObject(group);const bounds={id:'harvest-basin-tractor',kind:'farm-machinery',minX:actual.min.x+anchor.x,maxX:actual.max.x+anchor.x,minZ:actual.min.z+anchor.z,maxZ:actual.max.z+anchor.z,minY:actual.min.y,maxY:actual.max.y};return{group,bounds,dispose(){g.dispose();m.dispose();group.removeFromParent()}};
}
export function createHarvestBasin(parent,{profile,anchor,tier='low',obstacles=[]}){
 const root=new T.Group();root.name='Harvest surveyed outer working agricultural basin';parent.add(root);const plan=planHarvestBasin(profile,obstacles),lite=tier==='low',pos=[],col=[],uv=[];const tex=groundTexture(),material=new T.MeshStandardMaterial({map:tex,roughness:.98,vertexColors:true,side:T.DoubleSide});
 function quad(x,z,X,Z,c,offset=.025){const points=[[x,z],[x,Z],[X,z],[X,Z]];if(!points.every(([a,b])=>clear(profile,a,b,.05)))return;for(const k of [0,1,2,2,1,3]){const[a,b]=points[k];pos.push(a-anchor.x,profile.heightAt(a,b)+offset,b-anchor.z);col.push(c.r,c.g,c.b);uv.push((a-anchor.x)*.7,(b-anchor.z)*.7);}}
 for(const f of plan.fields){const b=f.bounds,palette=rgb[f.kind].map(c=>new T.Color(c));for(let row=0,x=b.minX+.8;x<b.maxX-.8;x+=1.0,row++){const edge=.55+hash(row,f.seed)*.36;for(let j=0,z=b.minZ+.8;z<b.maxZ-.8;z+=3.0,j++){const Z=Math.min(z+3,b.maxZ-.8);if(((row+j)%13===0)&& (j===0||Z===b.maxZ-.8))continue;const c=palette[0].clone().lerp(palette[1+((row+j)%2)],.50+hash(row,j)*.35);quad(x,z,x+edge,Z,c,.038);}}}
 // The private access is marked by a terrain-following compacted gravel track.
 for(const path of plan.accesses){for(let x=path.a.x;x<path.b.x;x+=.75){let w=.77+hash(x,21)*.15;quad(x,path.a.z-w,Math.min(x+.75,path.b.x),path.a.z+w,new T.Color('#9c885e'),.03);}}
 const ground=new T.Mesh(meshData(pos,col,uv),material);ground.name='Harvest field basin diffuse rows and surveyed access';ground.receiveShadow=true;root.add(ground);
 const art={},meshes={},a=new T.PlaneGeometry(.64,.9),b=a.clone().rotateY(Math.PI/2);a.translate(0,.45,0);b.translate(0,.45,0);const card=mergeGeometries([a,b]);a.dispose();b.dispose();const dummy=new T.Object3D(),cap=lite?450:tier==='medium'?800:1200;
 for(const kind of ['gold','green']){const map=createHarvestCropArtwork(kind,4100);art[kind]=map;const m=new T.MeshStandardMaterial({map,alphaTest:.4,side:T.DoubleSide,roughness:.97});let mesh=new T.InstancedMesh(card,m,cap);mesh.count=0;mesh.name='Harvest near crop silhouettes '+kind;mesh.receiveShadow=true;root.add(mesh);meshes[kind]=mesh;}
 const tractor=plan.tractor?tractorMesh(root,anchor,profile,plan.tractor,lite):null;
 let last='';function update(t,p){if(!p)return;const key=Math.floor(p.x/7)+':'+Math.floor(p.z/7)+':'+Math.floor((p.y-profile.heightAt(p.x,p.z))/8);if(last===key)return;last=key;const agl=p.y-profile.heightAt(p.x,p.z);for(const kind of ['gold','green']){const mesh=meshes[kind],q=[];if(agl<20){const radius=lite?16:23;for(const f of plan.fields.filter(v=>v.kind===kind)){const b=f.bounds;const xStart=Math.max(0,Math.floor((p.x-radius-b.minX-.85)/.50)),zStart=Math.max(0,Math.floor((p.z-radius-b.minZ-.85)/.63));for(let row=xStart,x=b.minX+.85+row*.50;x<Math.min(b.maxX-.85,p.x+radius);x+=.50,row++)for(let j=zStart,z=b.minZ+.85+j*.63;z<Math.min(b.maxZ-.85,p.z+radius);z+=.63,j++){const seed=hash(row,j),xx=x+(seed-.5)*.12,zz=z+(hash(j,row)-.5)*.14,d=Math.hypot(xx-p.x,zz-p.z);if(d<radius&&clear(profile,xx,zz,.08))q.push({x:xx,z:zz,seed,d});}}q.sort((a,b)=>a.d-b.d);q.length=Math.min(q.length,cap);}mesh.count=q.length;mesh.visible=q.length>0;for(const [i,a] of q.entries()){dummy.position.set(a.x-anchor.x,profile.heightAt(a.x,a.z)+.04,a.z-anchor.z);dummy.rotation.y=a.seed*Math.PI;dummy.scale.set(.85+a.seed*.4,.76+a.seed*.28,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}}
 return{root,plan,solids:tractor?[tractor.bounds]:[],update,get stats(){let draws=0,tris=0;root.traverse(o=>{if(o.isMesh&&o.visible){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}});return{fields:plan.fields.length,area:plan.fields.reduce((a,f)=>a+f.area,0),probes:plan.probes,accesses:plan.accesses.length,tractor:!!tractor,draws,triangles:tris};},dispose(){ground.geometry.dispose();material.dispose();tex.dispose();for(const k of ['gold','green']){art[k].dispose();meshes[k].material.dispose();meshes[k].dispose();}card.dispose();tractor?.dispose();root.removeFromParent();root.clear();}};
}
