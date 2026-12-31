// Original regional food-processing / freight compound, on the existing East Reach village grid.
// All distances in metres; no external models or textures. Geometry is batched by material.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createForestVegetation} from './forest-vegetation.js';
export const EAST_INDUSTRY_SITE=Object.freeze({id:'east-reach-industry',name:'East Reach agricultural logistics',x:76328,z:-23177,minX:76240,maxX:76416,minZ:-23235,maxZ:-23112});
const S=EAST_INDUSTRY_SITE,H=4.2,C=4;
const inside=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const roads=[
 [76248,-23067.3,76248,-23120],[76408,-23067.3,76408,-23120],
 [76248,-23120,76408,-23120],[76248,-23120,76248,-23225],[76408,-23120,76408,-23225],[76248,-23225,76408,-23225]
];
const buildingDefs=[
 {id:'grain-processing',name:'EAST REACH · GRAIN PROCESSING',x:76301,z:-23183,w:64,d:38,h:8.4,roof:'saw'},
 {id:'distribution-warehouse',name:'REGIONAL DISTRIBUTION',x:76370,z:-23183,w:47,d:35,h:7.8,roof:'gable'},
 {id:'dispatch-office',name:'DISPATCH',x:76328,z:-23215,w:20,d:8,h:3.5,roof:'flat'}
];
function yTri(x,z,a,b,c){const u=b.x-a.x,v=b.z-a.z,s=c.x-a.x,t=c.z-a.z,det=u*t-v*s;if(!det)return null;const p=((x-a.x)*t-(z-a.z)*s)/det,q=(u*(z-a.z)-v*(x-a.x))/det;return p>=-1e-8&&q>=-1e-8&&p+q<=1.00000001?a.y+p*(b.y-a.y)+q*(c.y-a.y):null;}
export function planEastReachIndustry(village){
 const base=village.profile,grade=(x,z)=>{const f=smooth((-23067.3-z)/25);return (1-f)*village.grade(x,z)+f*(base.heightAt(x,z)+.43);};
 const rects=[],triangles=[],bins=new Map(),solids=[],buildings=[],trucks=[],trees=[],silos=[],key=(x,z)=>Math.floor(x/C)+','+Math.floor(z/C),point=(x,z)=>({x,z,y:grade(x,z)});
 let probes=0,maxGrade=0;
 function add(t){triangles.push(t);for(let i=Math.floor(Math.min(...t.map(p=>p.x))/C);i<=Math.floor(Math.max(...t.map(p=>p.x))/C);i++)for(let j=Math.floor(Math.min(...t.map(p=>p.z))/C);j<=Math.floor(Math.max(...t.map(p=>p.z))/C);j++){const k=i+','+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(t);}}
 function rect(x,z,X,Z){rects.push({minX:x,maxX:X,minZ:z,maxZ:Z});for(let a=x;a<X;a+=C)for(let b=z;b<Z;b+=C){const c=Math.min(a+C,X),d=Math.min(b+C,Z),q=[point(a,b),point(a,d),point(c,b),point(c,d)];for(const p of q){probes++;if(base.waterAt(p.x,p.z,.3)||village.solids.some(o=>inside(o,p.x,p.z,.9))||village.sample(p.x,p.z)&&p.z<-23067.7)return false;}for(const [i,j] of [[0,1],[0,2],[1,3],[2,3]])maxGrade=Math.max(maxGrade,Math.abs(q[i].y-q[j].y)/range(q[i],q[j]));add([q[0],q[1],q[2]]);add([q[2],q[1],q[3]]);}return true;}
 // Disjoint asphalt sections joined to two existing paved junctions, no duplicated surfaces.
 for(const [x,z,X,Z] of [[76248-3.3,-23072,76248+3.3,-23067.3],[76408-3.3,-23072,76408+3.3,-23067.3],[76248-H,-23120+H,76248+H,-23072],[76408-H,-23120+H,76408+H,-23072],[76248-H,-23120-H,76408+H,-23120+H],[76248-H,-23225+H,76248+H,-23120-H],[76408-H,-23225+H,76408+H,-23120-H],[76248-H,-23225-H,76408+H,-23225+H],[76248+H,-23160,76408-H,-23120-H]])if(!rect(x,z,X,Z))return null;
 if(maxGrade>.09)return null;
 const sample=(x,z)=>{for(const t of bins.get(key(x,z))||[]){const y=yTri(x,z,...t);if(y!==null)return {y,kind:'road',material:'asphalt',route:S.id};}return null;};
 const roadNear=(x,z,r=0)=>rects.some(b=>inside(b,x,z,r));
 for(const b of buildingDefs){let min=Infinity,max=-Infinity;for(let x=b.x-b.w/2-1;x<=b.x+b.w/2+1;x+=2)for(let z=b.z-b.d/2-1;z<=b.z+b.d/2+1;z+=2){probes++;if(base.waterAt(x,z,.4)||roadNear(x,z,.15)||village.developmentNear(x,z,.3))return null;const y=base.heightAt(x,z);min=Math.min(min,y);max=Math.max(max,y);}
 const y=max+.18;buildings.push({...b,y,min});solids.push({id:b.id,kind:'industrial-building',minX:b.x-b.w/2-.38,maxX:b.x+b.w/2+.38,minZ:b.z-b.d/2-.4,maxZ:b.z+b.d/2+.6,minY:min-.16,maxY:y+b.h+2.3});if(b.roof!=='flat'){const docks=b.roof==='saw'?4:3;for(let i=0;i<docks;i++){const px=b.x+(i-(docks-1)/2)*(b.roof==='saw'?9:10);solids.push({id:b.id+'-canopy-'+i,kind:'industrial-canopy',minX:px-2.1,maxX:px+2.1,minZ:b.z+b.d/2,maxZ:b.z+b.d/2+2.05,minY:y+3.75,maxY:y+3.91});}}}
 for(const [x,z] of [[76280,-23153],[76303,-23153],[76326,-23153],[76370,-23153],[76389,-23153]]){const y=sample(x,z)?.y;if(!Number.isFinite(y))return null;trucks.push({x,z,y});solids.push({id:'industry-truck-'+x,kind:'parked-truck',minX:x-1.3,maxX:x+1.3,minZ:z-4.1,maxZ:z+4.1,minY:y,maxY:y+3.6});}
 for(const z of [-23177,-23191]){const x=76340,r=3.2,y=base.heightAt(x,z);for(const dx of [-r,0,r])for(const dz of [-r,0,r])if(base.waterAt(x+dx,z+dz,.3)||roadNear(x+dx,z+dz,.4)||solids.some(o=>inside(o,x+dx,z+dz,.2)))return null;silos.push({x,z,y,r,h:12.8});solids.push({id:'grain-silo-'+z,kind:'industrial-building',minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,minY:y,maxY:y+13.5});}
 for(let x=76261;x<=76395;x+=11)for(const z of [-23093,-23104]){if(roadNear(x,z,2)||base.waterAt(x,z,1)||village.developmentNear(x,z,1))continue;const id='industry-buffer-'+x+':'+z,y=base.heightAt(x,z);trees.push({id,x,z,y,kind:'broadleaf',scale:.73,yaw:z%7});solids.push({id,kind:'tree',minX:x-.3,maxX:x+.3,minZ:z-.3,maxZ:z+.3,minY:y,maxY:y+8});}
 for(const x of [76238,76418])for(let z=-23103;z>=-23231;z-=15){if(roadNear(x,z,2)||base.waterAt(x,z,1)||village.developmentNear(x,z,1))continue;const id='industry-tree-'+x+':'+z,y=base.heightAt(x,z);trees.push({id,x,z,y,kind:'broadleaf',scale:.65,yaw:z%7});solids.push({id,kind:'tree',minX:x-.3,maxX:x+.3,minZ:z-.3,maxZ:z+.3,minY:y,maxY:y+8});}
 const mapPaths=roads.map(([x,z,X,Z])=>[point(x,z),point(X,Z)]);
 const nearestRoad=p=>{let best=null;for(let i=0;i<roads.length;i++){const [a,b,c,d]=roads[i],dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((p.x-a)*dx+(p.z-b)*dz)/(dx*dx+dz*dz))),x=a+t*dx,z=b+t*dz,dist=Math.hypot(p.x-x,p.z-z),q=sample(x,z);if(dist<35&&q&&(!best||dist<best.distance))best={x,z,y:q.y,distance:dist,yaw:Math.atan2(-dx,-dz),road:'industry-lane-'+i,lane:{road:{kind:'collector'}}};}return best;};
 const developmentNear=(x,z,r=0)=>inside(S,x,z,r)||roadNear(x,z,r);
 const profile={...base,roadAt(x,z,opts){return sample(x,z)||base.roadAt(x,z,opts)},surfaceAt(x,z,opts={}){const q=sample(x,z);return q&&(!Number.isFinite(opts.priorY)||Math.abs(opts.priorY-q.y)<.75)?q:base.surfaceAt(x,z,opts)},capitalDevelopmentNear:(x,z,r=0)=>developmentNear(x,z,r)||base.capitalDevelopmentNear?.(x,z,r),continentalRoadNear:(x,z,r=0)=>roadNear(x,z,r)||base.continentalRoadNear?.(x,z,r),groundMaterialAt:(x,z)=>sample(x,z)?.material||base.groundMaterialAt(x,z),placeFlight(p,c=2.6){const q=base.placeFlight(p,c),floor=(sample(p.x,p.z)?.y??-Infinity)+c;const y=Math.max(q.y,floor);return{...q,y,height:Math.max(q.height??q.y,floor)}}};
 return {profile,sample,roadNear,developmentNear,nearestRoad,solids,buildings,trucks,trees,silos,triangles,mapPaths,stats:{buildings:buildings.length,silos:silos.length,truckBays:trucks.length,roadMetres:mapPaths.reduce((s,[a,b])=>s+range(a,b),0),yardSqM:(160-2*H)*(40-H),probes,maxGrade}};
}
function surfaceGeometry(tris,A){const pos=[],uv=[];for(const t of tris)for(const q of t){pos.push(q.x-A.x,q.y,q.z-A.z);uv.push(q.x*.35,q.z*.35);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;}
export function createEastReachIndustry(parent,plan,A,tier='low',{includeRoad=true,rootName='East Reach physical grain processing and distribution compound',originalYard=true}={}){
 const root=new T.Group();root.name=rootName;parent.add(root);const batches=new Map(),textures=[],materials=[];
 const noise=(x,z)=>{let q=Math.sin(x*41.671+z*17.983)*43758.5453;return q-Math.floor(q)};
 function tex(corrugated=false){const n=128,data=new Uint8Array(n*n*4);for(let x=0;x<n;x++)for(let z=0;z<n;z++){const k=(z*n+x)*4,v=Math.min(255,Math.round((corrugated?175+54*Math.pow(Math.sin(x*Math.PI/8),2):167+57*noise(x,z))+12*noise(x>>2,z>>2)));data[k]=data[k+1]=data[k+2]=v;data[k+3]=255;}const t=new T.DataTexture(data,n,n);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;textures.push(t);return t;}
 function material(c,o={}){const m=new T.MeshStandardMaterial({color:c,roughness:.86,...o});materials.push(m);return m;}
 const asphalt=material(0x79746b,{map:tex()}),concrete=material(0xaca49a,{map:tex()}),brick=material(0xa07a60,{map:tex()}),steel=material(0x718a87,{map:tex(true),metalness:.36}),roof=material(0x485e65,{map:tex(true),metalness:.38}),glass=material(0x386073,{roughness:.22,metalness:.24}),dark=material(0x303835),white=material(0xe0d9c6),yellow=material(0xeecc69),red=material(0xae4f40),blue=material(0x547e8b),rubber=material(0x252725,{roughness:1}),metal=material(0x878e8b,{metalness:.55});
 const road=includeRoad?new T.Mesh(surfaceGeometry(plan.triangles,A),asphalt):null;if(road){road.name='East Reach industrial physical road and loading yard';road.userData.trafficRoadSurface=true;road.receiveShadow=true;root.add(road);}
 function add(g,m,x,y,z,rx=0,ry=0,rz=0){if(g.index){const q=g.toNonIndexed();g.dispose();g=q;}g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x-A.x,y,z-A.z);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g);}
 function box(w,h,d,m,x,y,z,rx=0,ry=0,rz=0){add(new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);}
 function pane(w,h,m,x,y,z,ry=0){box(w,h,.085,m,x,y,z,0,ry);}
 function tri(a,b,c,m,x,y,z){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));g.computeVertexNormals();add(g,m,x,y,z);}
 for(const b of plan.buildings){const {x,y,z,w,d,h}=b,industrial=b.roof!=='flat',foundation=y-b.min+.17;
 box(w+.45,foundation,d+.45,concrete,x,b.min-.17+foundation/2,z);
 box(w,h,d,industrial?steel:brick,x,y+h/2,z);
 box(w+.11,1.05,d+.11,brick,x,y+.53,z);box(w+.16,.13,d+.16,white,x,y+h-.07,z);
 // Articulated corrugated façade and structural bays; recessed windows and dock doors.
 for(const side of [-1,1]){for(let k=-w/2+.8;k<w/2;k+=4.6){box(.16,h-.8,.20,white,x+k,y+h/2+.35,z+side*(d/2+.07));if(industrial)pane(2.7,.85,glass,x+k+2,y+h-1.47,z+side*(d/2+.09));}
 for(let k=-d/2+2;k<d/2-1;k+=5.5){box(.19,h-.7,.22,white,x+side*(w/2+.07),y+h/2+.35,z+k);pane(2.4,industrial?1:1.25,glass,x+side*(w/2+.095),y+h-1.55,z+k+1.7,Math.PI/2);}}
 if(industrial){const docks=b.roof==='saw'?4:3;
 for(let i=0;i<docks;i++){const px=x+(i-(docks-1)/2)*(b.roof==='saw'?9:10),edge=z+d/2;
 pane(3.8,3.5,dark,px,y+1.78,edge+.10);pane(3.4,3.2,metal,px,y+1.74,edge+.17);
 for(let j=0;j<12;j++)box(3.42,.055,.06,dark,px,y+.3+j*.255,edge+.22);
 box(4.2,.16,2,roof,px,y+3.83,edge+1.05);
 box(4.25,.20,.7,concrete,px,y+.23,edge+.38);
 for(const dx of [-2.05,2.05]){box(.17,.85,.20,yellow,px+dx,y+.5,edge+.58);}}
 // Roof forms are actual slopes and clerestories, not a flat cube.
 const rows=b.roof==='saw'?4:1, span=d/rows;
 for(let i=0;i<rows;i++){const cz=z-d/2+(i+.5)*span, rise=b.roof==='saw'?1.9:2.3, half=span/2,slope=Math.atan2(rise,half),sl=Math.hypot(rise,half);
 if(b.roof==='saw'){box(w+.55,.19,Math.hypot(rise,span)+.2,roof,x,y+h+rise/2,cz,Math.atan2(rise,span));box(w+.08,rise,.12,glass,x,y+h+rise/2,cz-span/2+.08);for(let k=-w/2;k<w/2;k+=3.4)box(.105,rise,.16,white,x+k,y+h+rise/2,cz-span/2-.02);for(const s of [-1,1])tri([0,0,-half],s<0?[0,0,half]:[0,rise,-half],s<0?[0,rise,-half]:[0,0,half],white,x+s*w/2,y+h,cz);}
 else{for(const s of [-1,1])box(w+.55,.19,sl+.27,roof,x,y+h+rise/2,cz+s*half/2,s*slope);for(const s of [-1,1])tri([0,0,-half],s<0?[0,0,half]:[0,rise,0],s<0?[0,rise,0]:[0,0,half],white,x+s*w/2,y+h,cz);}
 }
 for(const dx of [-w*.33,w*.28]){box(2.35,.85,2.1,metal,x+dx,y+h+.55,z-2);for(let k=-.7;k<.8;k+=.35)box(.1,.1,1.65,dark,x+dx+k,y+h+1.03,z-2);}
 }else{box(w+.5,.23,d+.5,roof,x,y+h+.13,z);for(let i=-2;i<=2;i++)pane(2.1,1.2,glass,x+i*3.1,y+1.95,z+d/2+.1);pane(1.35,2.5,dark,x,y+1.27,z+d/2+.18);box(2.5,.17,1.2,roof,x,y+2.65,z+d/2+.6);}
 // Original signs, locally rendered once for each building.
 if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');if(ctx){ctx.fillStyle='#263b42';ctx.fillRect(0,0,512,96);ctx.strokeStyle='#c4cbbd';ctx.lineWidth=3;ctx.strokeRect(4,4,504,88);ctx.fillStyle='#f8f2dc';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 30px sans-serif';ctx.fillText(b.name,256,48,490);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;textures.push(t);const m=material(0xffffff,{map:t});const q=new T.Mesh(new T.PlaneGeometry(Math.min(w*.45,16),2),m);q.position.set(x-A.x,y+h-1.3,z+d/2+.15-A.z);root.add(q);}}
 }
 // Corrugated process storage silos with conical caps, metal ring seams,
 // service ladders and vent pipes; tightly surveyed between both buildings.
 for(const p of plan.silos){const {x,z,y,r,h}=p;add(new T.CylinderGeometry(r,r,h-1.7,24),metal,x,y+(h-1.7)/2,z);add(new T.ConeGeometry(r,1.7,24),roof,x,y+h-.85,z);for(let q=.6;q<h-1.8;q+=1.1)add(new T.TorusGeometry(r+.02,.032,4,24),white,x,y+q,z,Math.PI/2);for(const dx of [-.24,.24])box(.045,h-2.2,.045,dark,x+dx,y+(h-2.2)/2,z+r+.035);for(let q=.3;q<h-2.2;q+=.38)box(.5,.045,.055,white,x,y+q,z+r+.065);add(new T.CylinderGeometry(.28,.28,1.3,12),roof,x,y+h-.05,z);}
 // Mark the access loop and loading yard clearly, with sampled elevations.
 for(const [i,path] of plan.mapPaths.entries()){const [a,b]=path,dx=b.x-a.x,dz=b.z-a.z,l=range(a,b);for(let d=7;d<l-7;d+=5){const x=a.x+dx*d/l,z=a.z+dz*d/l,y=plan.sample(x,z)?.y;if(Number.isFinite(y))box(.12,.022,2.1,white,x,y+.02,z,0,Math.atan2(dx,dz));}}
 if(originalYard)for(let x=76255;x<=76401;x+=1.5){const z=-23126,y=plan.sample(x,z)?.y;if(Number.isFinite(y))box(1.25,.018,.1,yellow,x,y+.021,z);}
 // Five eight-metre original rigid delivery trucks. Cab, bumper, glass, mirrors,
 // wheels, chassis, cargo doors and ribbing; parked with explicit collision boxes.
 for(const [i,p] of plan.trucks.entries()){const {x,y,z}=p,cab=i%2?blue:white;
 box(2.25,.28,7.35,dark,x,y+.65,z);box(2.3,2.34,5.05,i%2?steel:white,x,y+1.96,z-1.35);box(2.18,1.65,2.27,cab,x,y+1.63,z+2.37);
 box(2.03,.54,1.96,cab,x,y+2.67,z+2.35);box(1.85,.88,.08,glass,x,y+2.22,z+3.54);for(const s of [-1,1]){box(.07,.67,1.21,glass,x+s*1.105,y+2.18,z+2.45);box(.40,.37,.19,dark,x+s*1.20,y+2.25,z+3.05);box(.23,.18,.12,white,x+s*.80,y+.90,z+3.61);box(.13,.22,.09,red,x+s*.96,y+.92,z-3.91);for(const dz of [-2.6,-1.45,2.55]){add(new T.CylinderGeometry(.59,.59,.31,14),rubber,x+s*1.02,y+.60,z+dz,0,0,Math.PI/2);add(new T.CylinderGeometry(.30,.30,.034,12),metal,x+s*1.192,y+.60,z+dz,0,0,Math.PI/2);}for(let k=-3.6;k<.65;k+=.34)box(.035,2.1,.055,metal,x+s*1.166,y+1.94,z+k);}
 box(2.12,2.05,.075,steel,x,y+1.96,z-3.90);box(.07,2.03,.09,dark,x,y+1.96,z-3.96);box(1.35,.38,.13,dark,x,y+.93,z+3.63);}
 // Loading yard lane markings, no collidable props in circulation lanes.
 for(const p of plan.trucks){for(const dx of [-1.9,1.9])for(let z=p.z-4.4;z<p.z+4.6;z+=1){const y=plan.sample(p.x+dx,z)?.y;if(Number.isFinite(y))box(.08,.017,.89,yellow,p.x+dx,y+.017,z);}}
 for(const [m,a] of batches){const g=mergeGeometries(a);a.forEach(q=>q.dispose());const q=new T.Mesh(g,m);q.castShadow=tier!=='low';q.receiveShadow=true;root.add(q);}
 const grove=createForestVegetation(root,plan.trees.map(p=>({...p,x:p.x-A.x,z:p.z-A.z})),{tier});
 return {root,update(p,q){let a={x:p.x-A.x,z:p.z-A.z,y:p.y};grove.update(a,q,{player:a,height:p.y-plan.profile.heightAt(p.x,p.z)});},setTier(q){grove.setTier(q);for(const o of root.children)if(o.isMesh&&o!==road)o.castShadow=q!=='low';},dispose(){grove.dispose();root.traverse(o=>o.geometry?.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.removeFromParent();}};
}
