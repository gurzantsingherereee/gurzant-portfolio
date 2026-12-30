// Original fictional coastal mansion below-grade garage. Dimensions in metres.
// A genuine down-ramp joins the existing estate driveway, with ten numbered
// parking bays and independent retaining walls/ceiling. No external assets.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const GARAGE=Object.freeze({floor:-5.0,top:.12,x0:-21.5,x1:16.3,z0:-8.68,z1:10.7,
 rampStart:17.8,rampEnd:-11.2,rampZ:-10.25,rampHalf:1.52,rampBottom:-20.9,transition:3,
 opening:{minX:-21.15,maxX:17.8,minZ:-11.77,maxZ:-8.73}});
export const garageBays=()=>Array.from({length:10},(_,i)=>({id:'B1-'+String(i+1).padStart(2,'0'),x:-6.3+(i%5)*3.35,z:i<5?-5.8:7.25,w:3.35,l:5.65,yaw:i<5?0:Math.PI}));
const inRect=(r,x,z,p=0)=>x>=r.minX-p&&x<=r.maxX+p&&z>=r.minZ-p&&z<=r.maxZ+p;
const open=GARAGE.opening,turnout={minX:-21.5,maxX:-11.2,minZ:-12.9,maxZ:open.minZ};
export function rampHeight(x){
 const L=GARAGE.rampStart-GARAGE.rampEnd, t=clamp(x-GARAGE.rampEnd,0,L),e=GARAGE.transition,s=(GARAGE.top-GARAGE.floor)/(L-e);
 return GARAGE.floor+s*(t<e?t*t/(2*e):t>L-e?L-e-(L-t)**2/(2*e):t-e/2);
}
export function splitAroundGarageRamp(x0,x1,z0,z1){
 const a=Math.max(x0,open.minX),b=Math.min(x1,open.maxX),c=Math.max(z0,open.minZ),d=Math.min(z1,open.maxZ);
 if(b<=a||d<=c)return[[x0,x1,z0,z1]];
 return [[x0,a,z0,z1],[b,x1,z0,z1],[a,b,z0,c],[a,b,d,z1]].filter(q=>q[1]-q[0]>.001&&q[3]-q[2]>.001);
}
export function garageSurface(site,x,z,{priorY=null,spawnFromY=null}={}){
 const a=x-site.x,b=z-site.z;
 let top=null;
 if(inRect(open,a,b,.02))top=rampHeight(a);
 else if(inRect(turnout,a,b,.025))top=GARAGE.floor;
 else if(a>=GARAGE.x0&&a<=GARAGE.x1&&b>=GARAGE.z0-.055&&b<=GARAGE.z1)top=GARAGE.floor;
 if(top===null)return null;
 top+=site.y;
 // An airborne visitor must never spawn through the intact upper deck
 // into the basement. Walking/driving follows the frame's actual elevation.
 if(!Number.isFinite(priorY)&&!(Number.isFinite(spawnFromY)&&inRect(open,a,b)&&spawnFromY>=top-.03))return null;
 if(Number.isFinite(priorY)&&Math.abs(priorY-top)>.48)return null;
 return {y:top,kind:'plaza',material:'paving',garage:true};
}
export function garageBelow(site,p){
 const a=p.x-site.x,b=p.z-site.z;
 return p.y<site.y-.06&&(inRect(open,a,b,.14)||inRect(turnout,a,b,.14)||a>=GARAGE.x0-.15&&a<=GARAGE.x1+.15&&b>=GARAGE.z0-.15&&b<=GARAGE.z1+.15);
}
export function garageCameraFloor(site,x,z){
 const a=x-site.x,b=z-site.z;
 if(inRect(open,a,b,.03))return rampHeight(a)+site.y;if(inRect(turnout,a,b,.1))return GARAGE.floor+site.y;
 if(a>=GARAGE.x0-.20&&a<=GARAGE.x1+.20&&b>=GARAGE.z0-.20&&b<=GARAGE.z1+.20)return site.y+GARAGE.floor;
 return null;
}
// Exact planar clipping of indexed triangles against an axis-aligned cutout.
// Retain all original vertices/attributes (existing height-map grid still
// references their stable indices), interpolate only new cut-edge vertices.
export function cutGroundRect(mesh,bounds){
 const g=mesh.geometry,p=g.attributes.position,idx=g.index?.array??Array.from({length:p.count},(_,i)=>i);
 const attrs=Object.entries(g.attributes),data=attrs.map(([_,a])=>Array.from(a.array)),out=[];
 let cut=0,added=0;const positionData=data[attrs.findIndex(([k])=>k==='position')];
 const coords=(i,axis)=>positionData[i*3+axis];
 function edge(a,b,axis,value){
  const x=coords(a,axis),y=coords(b,axis),f=(value-x)/(y-x),j=data[0].length/attrs[0][1].itemSize;
  for(let k=0;k<attrs.length;k++){const n=attrs[k][1].itemSize,q=data[k];for(let v=0;v<n;v++)q.push(q[a*n+v]+(q[b*n+v]-q[a*n+v])*f)}
  added++;return j;
 }
 function partition(poly,axis,value,greater){
  const inside=[],outside=[];
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],u=greater?coords(a,axis)>=value:coords(a,axis)<=value,v=greater?coords(b,axis)>=value:coords(b,axis)<=value;(u?inside:outside).push(a);if(u!==v){const q=edge(a,b,axis,value);inside.push(q);outside.push(q)}}
  return[inside,outside];
 }
 function emit(poly){for(let i=1;i+1<poly.length;i++){const a=poly[0],b=poly[i],c=poly[i+1];const area=(coords(b,0)-coords(a,0))*(coords(c,2)-coords(a,2))-(coords(c,0)-coords(a,0))*(coords(b,2)-coords(a,2));if(Math.abs(area)>1e-8)out.push(a,b,c)}}
 for(let i=0;i<idx.length;i+=3){
  const tri=[idx[i],idx[i+1],idx[i+2]],xs=tri.map(j=>coords(j,0)),zs=tri.map(j=>coords(j,2));
  if(Math.max(...xs)<=bounds.minX||Math.min(...xs)>=bounds.maxX||Math.max(...zs)<=bounds.minZ||Math.min(...zs)>=bounds.maxZ){out.push(...tri);continue;}
  cut++;let poly=tri;
  for(const [axis,n,greater] of [[0,bounds.minX,true],[0,bounds.maxX,false],[2,bounds.minZ,true],[2,bounds.maxZ,false]]){
   if(!poly.length)break;const [ins,outs]=partition(poly,axis,n,greater);emit(outs);poly=ins;
  }
 }
 for(let k=0;k<attrs.length;k++){const [name,a]=attrs[k];g.setAttribute(name,new T.BufferAttribute(new a.array.constructor(data[k]),a.itemSize,a.normalized))}
 g.setIndex(out);g.computeVertexNormals();g.computeBoundingSphere();
 return{cut,added,triangles:out.length/3};
}
export function cutEstateTerrain(terrain,site){
 const bounds=r=>({minX:r.minX+site.x,maxX:r.maxX+site.x,minZ:r.minZ+site.z,maxZ:r.maxZ+site.z});
 const terrainCut=cutGroundRect(terrain.ground,bounds(open));terrain.stats.vertices=terrain.ground.geometry.attributes.position.count;terrain.stats.triangles=terrainCut.triangles;const sea=terrain.root.getObjectByName('Western sea');
 // Ocean spans the old city as a broad plane; its invisible under-land
 // portion would otherwise occlude the underground room at sea level.
 const seaCut=sea?cutGroundRect(sea,bounds({minX:GARAGE.x0-.3,maxX:GARAGE.rampStart+.1,minZ:turnout.minZ-.2,maxZ:GARAGE.z1+.3})):null;
 return{terrainCut,seaCut};
}
export function createEstateGarage(root,site,{lite=false}={}){
 const group=new T.Group();group.name='Mansion B1 · 10-bay parking garage';root.add(group);
 const geom=[],mats=[],solids=[],batches=new Map(),views=[];
 const material=(color,roughness=.86,extras={})=>{const m=new T.MeshStandardMaterial({color,roughness,...extras});mats.push(m);return m};
 const cement=material('#a6a9a2'),floor=material('#647073',.68),dark=material('#25313a',.85),white=material('#e1e6df'),yellow=material('#f5b643'),red=material('#b84b38'),light=material('#e2f5ff',.50,{emissive:'#c5f3ff',emissiveIntensity:1.65}),pipe=material('#77898f',.38,{metalness:.65});
 function add(g,m,x,y,z,rx=0,ry=0,rz=0){const ob=new T.Object3D();ob.position.set(x,y,z);ob.rotation.set(rx,ry,rz);ob.updateMatrix();const q=g.index?g.toNonIndexed():g.clone();g.dispose();q.applyMatrix4(ob.matrix);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(q)}
 function solid(x,y,z,w,h,d,id,kind){const b={id:'villa-B1-'+id,minX:site.x+x-w/2,maxX:site.x+x+w/2,minY:site.y+y-h/2,maxY:site.y+y+h/2,minZ:site.z+z-d/2,maxZ:site.z+z+d/2};if(kind)b.kind=kind;solids.push(b)}
 function box(x,y,z,w,h,d,m,id=null,kind){add(new T.BoxGeometry(w,h,d),m,x,y,z);if(id)solid(x,y,z,w,h,d,id,kind)}
 const H=GARAGE.floor,ceil=Math.min(site.baseY-site.y-.16,-.35),height=ceil-H,mid=(ceil+H)/2,cx=(GARAGE.x0+GARAGE.x1)/2,cz=(GARAGE.z0+GARAGE.z1)/2,w=GARAGE.x1-GARAGE.x0,d=GARAGE.z1-GARAGE.z0;
 box(cx,H-.13,cz,w,.26,d,floor,'main-deck','transport-deck');
 box(cx,ceil+.14,cz,w,.28,d,cement,'ceiling','transport-deck');
 box(GARAGE.x0-.13,mid,cz,.26,height,d,cement,'west-wall');
 box(GARAGE.x1+.13,mid,cz,.26,height,d,cement,'east-wall');
 box(cx,mid,GARAGE.z1+.13,w,height,.26,cement,'north-wall');
 // South wall is open at the western turnaround; the ramp arrives at floor level.
 const start=GARAGE.rampEnd+1.5;
 box((start+GARAGE.x1)/2,mid,GARAGE.z0-.11,GARAGE.x1-start,height,.22,cement,'south-wall');
 box(open.minX-.11,mid,GARAGE.rampZ,.22,height,open.maxZ-open.minZ,cement,'turnaround-west');
 const tx=(turnout.minX+turnout.maxX)/2,tz=(turnout.minZ+turnout.maxZ)/2,tw=turnout.maxX-turnout.minX,td=turnout.maxZ-turnout.minZ;
 box(tx,H-.13,tz,tw,.26,td,floor,'turn-pocket-floor','transport-deck');box(tx,ceil+.14,tz,tw,.28,td,cement,'turn-pocket-ceiling','transport-deck');box(tx,mid,turnout.minZ-.12,tw,height,.24,cement,'turn-pocket-south');box(turnout.minX-.12,mid,tz,.24,height,td,cement,'turn-pocket-west');box(turnout.maxX+.12,mid,tz,.24,height,td,cement,'turn-pocket-east');
 // Deck and retaining walls follow a surveyed, eased 17.8% max ramp.
 const n=Math.ceil((open.maxX-open.minX)/.18),pos=[],uv=[],ix=[];
 for(let i=0;i<=n;i++){
  const x=open.minX+(open.maxX-open.minX)*i/n,y=rampHeight(x);
  for(const z of [open.minZ,open.maxZ]){pos.push(x,y,z);uv.push(x/3,z/3)}
  if(i){const j=i*2;ix.push(j-2,j-1,j,j-1,j+1,j)}
 }
 const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(pos,3));rg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));rg.setIndex(ix);rg.computeVertexNormals();const ramp=new T.Mesh(rg,floor);ramp.name='B1 continuous vehicle ramp';ramp.receiveShadow=!lite;group.add(ramp);geom.push(rg);
 // Wall pieces are measured to the local ramp; no collision slab crosses the lane.
 const panels=Math.ceil((open.maxX-open.minX)/1.25);
 for(let i=0;i<panels;i++){
  const x0=open.minX+(open.maxX-open.minX)*i/panels,x1=open.minX+(open.maxX-open.minX)*(i+1)/panels,a=(x0+x1)/2,low=Math.min(rampHeight(x0),rampHeight(x1))-.07;
  const top=.60;
  if(x1<=turnout.maxX)box(a,.33,open.minZ-.10,x1-x0,.54,.20,cement,'ramp-top-guard-'+i);else box(a,(low+top)/2,open.minZ-.10,x1-x0,top-low,.20,cement,'ramp-south-'+i);
  if(x0>=start)box(a,(low+top)/2,open.maxZ+.10,x1-x0,top-low,.20,cement,'ramp-north-'+i);
  box(a,.62,open.minZ-.10,x1-x0,.055,.23,yellow);
  if(x0>=start)box(a,.62,open.maxZ+.10,x1-x0,.055,.23,dark);
 }
 // Wall-end guards and hazard marker keep the visible drop protected.
 for(let i=0;i<12;i++){const z=open.minZ+.12+i*.248;box(open.maxX+.04,.13,z,.055,.015,.14,i%2?yellow:dark)}
 const bays=garageBays();
 for(const b of bays){
  for(const s of [-1,1])box(b.x+s*(b.w/2-.04),H+.014,b.z,.06,.018,b.l,white);
  box(b.x,H+.015,b.z+Math.sign(b.z)*(b.l/2-.095),b.w-.12,.02,.065,white);
  box(b.x,H+.055,b.z+Math.sign(b.z)*(b.l/2-.40),b.w-.35,.11,.22,yellow,'wheelstop-'+b.id);
  // Charging posts sit beyond the marked parking envelope.
  box(b.x,H+.5,b.z+Math.sign(b.z)*(b.l/2+.20),.37,1,.35,dark,'charger-'+b.id);
  box(b.x,H+.83,b.z+Math.sign(b.z)*(b.l/2+.01),.20,.15,.035,light);
 }
 const signs=typeof document!=='undefined'?document.createElement('canvas'):null;
 if(signs?.getContext){signs.width=1024;signs.height=128;const c=signs.getContext('2d');c.fillStyle='#15262c';c.fillRect(0,0,1024,128);c.font='bold 52px sans-serif';c.fillStyle='#fbe8a8';c.textAlign='center';c.textBaseline='middle';c.fillText('B1  •  PRIVATE PARKING    ↓',512,64);const tex=new T.CanvasTexture(signs);tex.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});mats.push(m);const sign=new T.Mesh(new T.PlaneGeometry(3.3,.42),m);sign.position.set(open.maxX-.95,1.1,open.maxZ+.11);sign.rotation.y=Math.PI;group.add(sign);geom.push(sign.geometry);views.push(tex);if(site.garageEntry){const gate=new T.Mesh(new T.PlaneGeometry(3.4,.43),m);gate.position.set(22.27,2.68,GARAGE.rampZ);gate.rotation.y=Math.PI/2;group.add(gate);geom.push(gate.geometry);}
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;const d=canvas.getContext('2d');d.fillStyle='#f4e7ac';d.font='bold 50px sans-serif';d.textAlign='center';d.textBaseline='middle';bays.forEach((b,i)=>d.fillText(String(i+1).padStart(2,'0'),i*102.4+51.2,64));const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;views.push(t);const nm=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:T.DoubleSide});mats.push(nm);const labels=[];for(const [i,b] of bays.entries()){const q=new T.PlaneGeometry(.85,.85);q.rotateX(-Math.PI/2);q.rotateY(b.yaw);for(let j=0;j<q.attributes.uv.count;j++)q.attributes.uv.setX(j,(q.attributes.uv.getX(j)+i)/10);q.translate(b.x,H+.027,b.z-Math.sign(b.z)*2.17);labels.push(q)}const labelsGeo=mergeGeometries(labels);labels.forEach(g=>g.dispose());group.add(new T.Mesh(labelsGeo,nm));geom.push(labelsGeo);
 }
 // Open-span main aisle, no centre columns in turning space; overhead
 // ductwork and emissive strip lights are above physical ride clearance.
 for(const z of [-3.2,5.0]){
  box(cx,ceil-.12,z,w-.4,.19,.30,dark);
  box(cx,ceil-.235,z,w-.4,.035,.16,light);
 }
 for(const z of [-7.7,9.8]){box(cx,ceil-.24,z,w-.5,.11,.11,pipe);for(let x=GARAGE.x0+.7;x<GARAGE.x1;x+=4.8)box(x,mid,z,.14,height-.3,.14,pipe)}
 for(const x of [-17.4,12.2]){
  const z=8.85;box(x,H+.48,z,2.0,.96,.66,dark,'cabinet-'+x);
  for(let i=0;i<3;i++)box(x-.62+i*.62,H+.82,z-.35,.42,.04,.035,red);
 }
 for(const [m,gs] of batches){const g=mergeGeometries(gs);gs.forEach(q=>q.dispose());const mesh=new T.Mesh(g,m);mesh.castShadow=false;mesh.receiveShadow=!lite;group.add(mesh);geom.push(g)}
 group.visible=false;
 const point=new T.PointLight('#d7efff',0,12,1.5);point.position.set(cx,ceil-.30,cz);point.castShadow=false;point.visible=false;group.add(point);
 return{group,solids,bays,site,ceil,opening:(x,z)=>inRect(open,x-site.x,z-site.z),stats:()=>({bays:bays.length,headroom:height,draws:group.children.filter(o=>o.isMesh).length,triangles:geom.reduce((n,g)=>n+(g.index?.count??g.attributes.position.count)/3,0)}),surface:(x,z,o)=>garageSurface(site,x,z,o),below:p=>garageBelow(site,p),cameraFloor:(x,z)=>garageCameraFloor(site,x,z),update(p,tier){group.visible=Math.hypot(p.x-site.x,p.z-site.z)<72;point.visible=group.visible&&garageBelow(site,p)&&tier!=='low';point.intensity=point.visible?24:0},dispose(){group.removeFromParent();geom.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());views.forEach(t=>t.dispose())}};
}
