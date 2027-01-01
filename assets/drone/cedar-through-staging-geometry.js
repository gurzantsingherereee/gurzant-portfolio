// Inactive real mesh of the surveyed Cedar origin through-platform sidings.
// This module is deliberately NOT called by world.js or the live rail network.
// Track geometry is a complete physical engineering fixture, not an active
// switch interlocking or public ticket. Existing mainline meshes remain intact.
import * as T from 'three';
const EPS=1e-7,HALF=5.05,W=1.17,SPACE=10.75,GAUGE=.72,RAIL_HALF=.065,RAIL_TOP=.235;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),side=(p,o,h=0)=>({x:p.x+p.dz*o,z:p.z-p.dx*o,y:p.y+h});
const box=(x,y,z,w,h,d,kind)=>({minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-d/2,maxZ:z+d/2,kind});
const within=(a,x,z,r=0)=>x>=a.minX-r&&x<=a.maxX+r&&z>=a.minZ-r&&z<=a.maxZ+r;
function rowAt(rows,d){d=clamp(d,rows[0].d,rows.at(-1).d);let lo=0,hi=rows.length-1;while(lo+1<hi){const m=(lo+hi)>>1;if(rows[m].d<=d)lo=m;else hi=m;}const a=rows[lo],b=rows[hi],t=(d-a.d)/(b.d-a.d||1),dx=mix(a.dx,b.dx,t),dz=mix(a.dz,b.dz,t),l=Math.hypot(dx,dz);return{x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),d,dx:dx/l,dz:dz/l};}
export function stagedCoachPose(rows,d){const q=rowAt(rows,d),a=rowAt(rows,d-3.15),b=rowAt(rows,d+3.15),l=dist(a,b);return{...q,x:(a.x+b.x)/2,z:(a.z+b.z)/2,y:(a.y+b.y)/2,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l,grade:(b.y-a.y)/l};}
function pointY(x,z,t){const [a,b,c]=t,u=b.x-a.x,v=b.z-a.z,w=c.x-a.x,k=c.z-a.z,den=u*k-v*w;if(Math.abs(den)<1e-10)return null;const s=((x-a.x)*k-(z-a.z)*w)/den,r=(u*(z-a.z)-v*(x-a.x))/den;return s>=-EPS&&r>=-EPS&&s+r<=1+EPS?a.y+s*(b.y-a.y)+r*(c.y-a.y):null;}
function strip(rows,lo,hi,h=0){const out=[];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],al=side(a,lo,h),ar=side(a,hi,h),bl=side(b,lo,h),br=side(b,hi,h);out.push([al,bl,ar],[ar,bl,br]);}return out;}
function fascia(rows,o,top,bottom){const out=[];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],A=side(a,o,top),B=side(b,o,top),C=side(a,o,bottom),D=side(b,o,bottom);out.push([A,C,B],[B,C,D]);}return out;}
// Clip to the outer side of an already-existing slab rather than layering
// coincident surfaces on it. Shared turnout bed is the actual original bed.
function clipPolygon(poly,inside,value){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],A=inside(a),B=inside(b);if(A)out.push(a);if(A!==B){const t=value(a)/(value(a)-value(b));out.push({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t)});}}return out;}
function triangulate(poly){const out=[];for(let i=1;i+1<poly.length;i++)out.push([poly[0],poly[i],poly[i+1]]);return out;}
function clipTriangles(tris,inside,value){return tris.flatMap(t=>triangulate(clipPolygon(t,inside,value)));}
const rect=(x0,x1,z0,z1,y)=>[[{x:x0,z:z0,y},{x:x1,z:z0,y},{x:x0,z:z1,y}],[{x:x1,z:z0,y},{x:x1,z:z1,y},{x:x0,z:z1,y}]];
export function createInactiveCedarSidings(scene,report,{profile,roadSample,solidBounds=[]}={}){
 if(!report?.candidate||report.live||report.lanes?.length!==2||!report.lanes.every(l=>l.geometry)||!profile?.heightAt||!scene?.add)return null;
 const root=new T.Group();root.name='INACTIVE surveyed paired Cedar through-platform sidings';root.userData.inactiveEngineering=true;scene.add(root);const geos=[],mats=[],surfaces=[],solids=[],lanes=[];
 const material=(color,roughness=.85,metalness=0)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});mats.push(m);return m;},stone=material(0x9b9f98),ballast=material(0x686963),steel=material(0x5c645f,.42,.72),dark=material(0x303941),paving=material(0xb8b4a6),yellow=material(0xe1be4d),teal=material(0x236b75,.6,.12),unit=new T.BoxGeometry(1,1,1);geos.push(unit);
 function meshTriangles(parent,tri,m,name,kind=null){if(!tri.length)return null;const xyz=new Float32Array(tri.length*9),uv=new Float32Array(tri.length*6);let i=0,j=0;for(const t of tri)for(const p of t){xyz[i++]=p.x;xyz[i++]=p.y;xyz[i++]=p.z;uv[j++]=p.x*.5;uv[j++]=p.z*.5;}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();geos.push(g);const o=new T.Mesh(g,m);o.name=name;o.receiveShadow=true;parent.add(o);if(kind)surfaces.push({triangles:tri,kind,name});return o;}
 function cuboid(parent,x,y,z,w,h,d,m,name,physical=false){const o=new T.Mesh(unit,m);o.name=name;o.position.set(x,y,z);o.scale.set(w,h,d);o.receiveShadow=true;parent.add(o);if(physical)solids.push(box(x,y,z,w,h,d,name));return o;}
 function instanced(parent,records,m,name){if(!records.length)return;const o=new T.InstancedMesh(unit,m,records.length),dummy=new T.Object3D();o.name=name;records.forEach((r,i)=>{dummy.position.set(r.x,r.y,r.z);dummy.rotation.set(0,r.yaw||0,0);dummy.scale.set(r.w,r.h,r.d);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);});o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();o.receiveShadow=true;parent.add(o);}
 function beam(parent,a,b,m,name,w=.065,h=.065,physical=false){const v=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z),o=new T.Mesh(unit,m);o.name=name;o.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);o.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),v.clone().normalize());o.scale.set(v.length(),h,w);parent.add(o);if(physical)solids.push({minX:Math.min(a.x,b.x)-w/2,maxX:Math.max(a.x,b.x)+w/2,minY:Math.min(a.y,b.y)-h/2,maxY:Math.max(a.y,b.y)+h/2,minZ:Math.min(a.z,b.z)-w/2,maxZ:Math.max(a.z,b.z)+w/2,kind:name});return o;}
 const Z=report.source.config.Z,y0=report.source.trackY,edge=5.1,roadBounds=solidBounds.filter(b=>b.maxX>340&&b.minX<540&&b.maxZ>Z-30&&b.minZ<Z+30);let invalid=null;
 for(const lane of report.lanes){const sign=lane.sign,plan=lane.geometry,g=new T.Group();g.name='Inactive physical through siding '+(sign>0?'north':'south');root.add(g);const turnIndex=plan.rows.findIndex(p=>Math.abs(p.x-plan.turn)<.001),branch=plan.rows.slice(turnIndex),outer=p=>sign*(p.z-Z)-edge,keep=p=>outer(p)>=-EPS;const bedTop=clipTriangles(strip(branch,-1.65,1.65,0),keep,outer),bed=meshTriangles(g,bedTop,stone,'Additional siding concrete bed');assertGeometry(bed,'additional siding bed');for(const t of bedTop){const xs=t.map(p=>p.x),ys=t.map(p=>p.y),zs=t.map(p=>p.z);solids.push({minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys)-.58,maxY:Math.max(...ys),minZ:Math.min(...zs),maxZ:Math.max(...zs),kind:'Inactive siding rail bed'});}for(const o of [-1.65,1.65])meshTriangles(g,clipTriangles(fascia(branch,o,0,-.58),keep,outer),stone,'Siding deck edge fascia');
 // Original ballast already covers the stock track: clip the second ballast
 // layer at the edge of that exact original 2.75m ballast footprint.
 const outsideBallast=p=>sign*(p.z-Z)-(3+1.375),ballastKeep=p=>outsideBallast(p)>=-EPS;meshTriangles(g,clipTriangles(strip(branch,-1.375,1.375,.055),ballastKeep,outsideBallast),ballast,'Siding ballast branch');
 const ties=[],piers=[];for(let d=branch[0].d+.35;d<branch.at(-1).d-.2;d+=.63){const p=rowAt(plan.rows,d),distance=sign*(p.z-Z);if(distance<4.55)continue;ties.push({x:p.x,y:p.y+.045,z:p.z,w:.19,h:.10,d:2.2,yaw:Math.atan2(-p.dz,p.dx)});}instanced(g,ties,dark,'Actual branch sleepers');
 for(let d=branch[0].d+4;d<branch.at(-1).d-1;d+=7.5){const p=rowAt(plan.rows,d);if(sign*(p.z-Z)<edge+.55)continue;const ground=profile.heightAt(p.x,p.z)-.12,h=p.y-.58-ground,coll=box(p.x,ground+h/2,p.z,.8,h,.8,'Inactive siding ground pier');if(!(h>.1&&h<8)||roadSample?.(p.x,p.z)||roadBounds.some(b=>within(b,p.x,p.z,.45))){invalid={reason:'siding support no longer clear',p,h};break;}piers.push({x:p.x,y:ground+h/2,z:p.z,w:.8,h,d:.8});solids.push(coll);}instanced(g,piers,stone,'Ground-supported surveyed siding piers');if(invalid)break;
 // Each turnout starts with tapered switch blades adjacent to the original
 // running rails, not an overlaid duplicate stock track. At the exact
 // outer-stock/inner-branch crossing use a short common crossing (frog)
 // and guarded flangeway: original main rail stays physically untouched.
 const stockZ=Z+sign*3,outerStock=stockZ+sign*GAUGE,innerBranchOffset=-sign*GAUGE;let frogD=null;for(let i=1;i<branch.length;i++){const a=side(branch[i-1],innerBranchOffset,RAIL_TOP),b=side(branch[i],innerBranchOffset,RAIL_TOP);if((a.z-outerStock)*(b.z-outerStock)<=0&&Math.abs(a.z-b.z)>1e-7){const k=clamp((outerStock-a.z)/(b.z-a.z),0,1);frogD=mix(branch[i-1].d,branch[i].d,k);break;}}
 if(!frogD){invalid={reason:'no surveyed turnout frog',sign};break;}
 const railMeshes=[];for(const gauge of [-GAUGE,GAUGE]){const tris=[],sides=[],isInner=Math.abs(gauge-innerBranchOffset)<1e-5;for(let i=1;i<branch.length;i++){const a=branch[i-1],b=branch[i],d=(a.d+b.d)/2,p=side(a,gauge),q=side(b,gauge),distance=Math.min(Math.abs(p.z-(stockZ+gauge)),Math.abs(q.z-(stockZ+gauge)));if(distance<.02)continue;const w0=RAIL_HALF*clamp((a.d-branch[0].d)/3,.12,1),w1=RAIL_HALF*clamp((b.d-branch[0].d)/3,.12,1);
 if(isInner&&Math.abs(d-frogD)<.36)continue;const A=side(a,gauge-w0,RAIL_TOP),B=side(a,gauge+w0,RAIL_TOP),C=side(b,gauge-w1,RAIL_TOP),D=side(b,gauge+w1,RAIL_TOP);tris.push([A,C,B],[B,C,D]);for(const s of [-1,1]){const x=side(a,gauge+s*w0,.105),z=side(b,gauge+s*w1,.105),u=side(a,gauge+s*w0,RAIL_TOP),v=side(b,gauge+s*w1,RAIL_TOP);sides.push([x,z,u],[u,z,v]);}}
 const rail=meshTriangles(g,tris,steel,isInner?'Actual switched branch inner running rail':'Actual switched branch outer running rail');if(rail)railMeshes.push(rail);meshTriangles(g,sides,steel,'Branch running rail webs');}
 // Low steel V crossing and check rails are physically attached to the
 // real turnout rail intersection. The fixed stock rail through the frog
 // still supplies the shared head at the exact crossing; no fake track gap.
 const f=rowAt(plan.rows,frogD),frog=side(f,innerBranchOffset,RAIL_TOP);for(const s of [-1,1]){const near=rowAt(plan.rows,frogD+s*.40),far=rowAt(plan.rows,frogD+s*1.8),a=side(near,innerBranchOffset+sign*.11,.19),b=side(far,innerBranchOffset+sign*.11,.19);beam(g,a,b,steel,'Turnout frog wing guard',.09,.09);}
 const tongueStart=rowAt(plan.rows,branch[0].d+1),tongueEnd=rowAt(plan.rows,branch[0].d+5);for(const o of [-GAUGE,GAUGE]){const a=side(tongueStart,o,.11),b=side(tongueEnd,o,.11);beam(g,a,b,steel,'Tapered turnout point rail',.07,.06);}cuboid(g,plan.turn-4,y0+.09,stockZ+sign*1.45,.65,.22,.40,dark,'Inactive physical switch actuator housing');
 // Actual terminal buffer with solid collision. Nothing is removed from the
 // original Cedar track. Three-coach stop remains 2.5m clear of this end.
 const e=branch.at(-1);cuboid(g,e.x+.25,e.y+.65,e.z,.45,1.15,2.3,steel,'New staging terminal buffer',true);
 const P=plan.platform,pt=rect(P.x0,P.x1,P.z0,P.z1,P.y);meshTriangles(g,pt,paving,'Actual independent through boarding platform','inactive through platform');cuboid(g,(P.x0+P.x1)/2,P.y-.28,(P.z0+P.z1)/2,P.x1-P.x0,.52,P.z1-P.z0,stone,'New boarding platform fascia',true);
 const boardingEdge=sign===1?P.z1:P.z0,warning=boardingEdge-sign*.13;meshTriangles(g,rect(P.x0,P.x1,warning-.055,warning+.055,P.y+.008),yellow,'Actual boarding tactile warning');
 const platformPiers=[];for(let x=P.x0+2;x<P.x1;x+=6){const z=(P.z0+P.z1)/2,h=P.y-.54-(profile.heightAt(x,z)-.12);if(h>.12){const r={x,y:P.y-.54-h/2,z,w:.60,h,d:.60};platformPiers.push(r);solids.push(box(r.x,r.y,r.z,r.w,r.h,r.d,'Boarding island ground support'));}}instanced(g,platformPiers,stone,'Actual platform supports');
 // Simple original Cedar-compatible canopy; far edge columns stay outside
 // the central walking route and all three boarding door positions.
 const farEdge=sign===1?P.z0:P.z1,zfar=farEdge+sign*.16,cx=(P.x0+P.x1)/2,cz=(P.z0+P.z1)/2;for(const x of [cx-12.5,cx+12.5])cuboid(g,x,P.y+1.55,zfar,.18,3.10,.18,steel,'New station canopy column',true);cuboid(g,cx,P.y+3.2,cz,28,.18,2.6,teal,'Through platform canopy roof',true);cuboid(g,cx,P.y+2.8,zfar,5.2,.4,.12,teal,'Through platform fascia');
 // Existing original island provides the central first metres; clip new
 // walkway within old island bounds to avoid coincident rendered faces.
 const original=report.source.station,walkAll=strip(plan.walk,-1.1,1.1),outside=p=>sign*(p.z-Z)-(original.maxZ-Z),walkTriangles=clipTriangles(walkAll,p=>outside(p)>=-EPS,outside);meshTriangles(g,walkTriangles,paving,'Actual new through-platform access deck','inactive through access');
 for(const o of [-1.1,1.1])meshTriangles(g,clipTriangles(fascia(plan.walk,o,0,-.24),p=>outside(p)>=-EPS,outside),stone,'Access deck side fascia');
 const walkPiers=[];for(let i=7;i<plan.walk.length-4;i+=10){const p=plan.walk[i];if(sign*(p.z-Z)<2.2||p.x>P.x0-1)continue;const h=p.y-.24-(profile.heightAt(p.x,p.z)-.12);if(h>.12){walkPiers.push({x:p.x,y:p.y-.24-h/2,z:p.z,w:.45,h,d:.45});solids.push(box(p.x,p.y-.24-h/2,p.z,.45,h,.45,'Access ground support'));}}instanced(g,walkPiers,stone,'Physical raised access supports');
 for(let i=1;i<plan.walk.length;i++){const a=plan.walk[i-1],b=plan.walk[i];if(a.d<3.3||b.x>=P.x0-.35)continue;for(const s of [-1,1])for(const h of [.44,.94]){const A=side(a,s*1.08,h),B=side(b,s*1.08,h);beam(g,A,B,steel,'Access guardrail',.055,.055,true);}if(i%6===0)for(const s of [-1,1])beam(g,side(a,s*1.08,.03),side(a,s*1.08,.98),steel,'Access guardrail post',.055,.055,true);}
 lanes.push({sign,plan,root:g,railMeshes,frogD,frog,bedTriangles:bedTop,walkTriangles,platformTriangles:pt,piers:piers.length,walkPiers:walkPiers.length,platformPiers:platformPiers.length,ties:ties.length});
 }
 function assertGeometry(x,label){if(!x)throw Error('Missing '+label);}
 function walkSurface(x,z,o={}){let best=null;for(const q of surfaces)for(const t of q.triangles){const y=pointY(x,z,t);if(y===null||Number.isFinite(o.priorY)&&Math.abs(y-o.priorY+.025)>.5||Number.isFinite(o.spawnFromY)&&y>o.spawnFromY+.1)continue;if(!best||y>best.y)best={y,kind:q.kind};}return best;}
 const dispose=()=>{root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());};if(invalid){dispose();return {candidate:true,live:false,invalid};}
 return{candidate:true,live:false,root,lanes,solids,surfaces,walkSurface,nearObstacles:(x,z,r=6)=>solids.filter(b=>within(b,x,z,r)),dispose};
}
