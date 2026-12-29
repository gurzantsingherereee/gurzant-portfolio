// A real second connection from the northern connector's turnaround back to
// its same paved road, not a separate map or a national road claim. Width 6m,
// continuous corners, surveyed dry terrain, and one level T-junction apron.
import * as T from 'three';
export const NORTHERN_LOOP_ID='continental-northern-scenic-loop';
const W=6,MAX_GRADE=.105,STEP=2,CELL=28,R=30;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const key=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL);
function triangleY(x,z,a,b,c){
 const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,det=ux*vz-uz*vx;
 if(Math.abs(det)<1e-7)return null;const px=x-a.x,pz=z-a.z,u=(px*vz-pz*vx)/det,v=(ux*pz-uz*px)/det;
 return u>=-1e-6&&v>=-1e-6&&u+v<=1.000001?a.y+(b.y-a.y)*u+(c.y-a.y)*v:null;
}
function tripPath(connector){
 const last=connector.last;
 if(last.z>-1195)return null; // cannot force a loop if the dry connector was shortened
 const rejoin=connector.sections.reduce((a,b)=>Math.abs(b.z+1040)<Math.abs(a.z+1040)?b:a);
 const start={x:last.x,z:last.z-6.9,y:last.y+.014};
 const target={x:rejoin.x+2.25,z:rejoin.z,y:connector.sample(rejoin.x+2.25,rejoin.z)?.y+.007};
 if(!Number.isFinite(target.y))return null;
 const path=[start];let d=0;
 function append(x,z){const a=path.at(-1);if(Math.hypot(x-a.x,z-a.z)<.01)return;d+=Math.hypot(x-a.x,z-a.z);path.push({x,z,d});}
 function line(x,z){const a=path.at(-1),n=Math.max(1,Math.ceil(Math.hypot(x-a.x,z-a.z)/STEP));for(let i=1;i<=n;i++)append(mix(a.x,x,i/n),mix(a.z,z,i/n))}
 function arc(cx,cz,r,a,b){const n=Math.ceil(Math.abs(b-a)*r/STEP);for(let i=1;i<=n;i++){const t=mix(a,b,i/n);append(cx+r*Math.cos(t),cz+r*Math.sin(t));}}
 const top=last.z-62,bottom=rejoin.z,east=32,northCenter=top+R;
 // Tangents: north from old apron, then east, south, west to old road.
 line(start.x,northCenter);arc(start.x+R,northCenter,R,Math.PI,Math.PI*1.5);
 line(east-R,top);arc(east-R,northCenter,R,Math.PI*1.5,Math.PI*2);
 line(east,bottom-R);arc(east-R,bottom-R,R,0,Math.PI*.5);
 line(target.x,bottom);path[0].d=0;return{path,rejoin,start,target,length:d};
}
export function planContinentalLoop(connector){
 const route=tripPath(connector);if(!route)return null;
 const base=connector.profile,{path,start,target,rejoin,length}=route,n=path.length;
 const ground=path.map(p=>base.heightAt(p.x,p.z)+.30);
 // Smooth surveyed heights then gently grade to exact old road elevations.
 for(let i=0;i<n;i++){
  const p=path[i],natural=(ground[Math.max(0,i-1)]+2*ground[i]+ground[Math.min(n-1,i+1)])/4;
  p.y=mix(mix(start.y,natural,smooth(p.d/24)),target.y,1-smooth((length-p.d)/24));
 }
 path[0].y=start.y;path[n-1].y=target.y;
 for(let pass=0;pass<3;pass++){
  for(let i=1;i<n-1;i++){const a=path[i-1],b=path[i],delta=(b.d-a.d)*MAX_GRADE;b.y=clamp(b.y,a.y-delta,a.y+delta)}
  for(let i=n-2;i>0;i--){const a=path[i+1],b=path[i],delta=(a.d-b.d)*MAX_GRADE;b.y=clamp(b.y,a.y-delta,a.y+delta)}
 }
 const sections=path.map((p,i)=>{
  const a=path[Math.max(0,i-1)],b=path[Math.min(n-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;
  const at=(off)=>{const x=p.x+dz*off,z=p.z-dx*off,old=connector.sample(x,z);return{x,z,y:(i===0||i===n-1)&&old?old.y+.006:p.y}};
  return{...p,dx,dz,left:at(W/2),right:at(-W/2)};
 });
 const apronR=7.4,center={x:rejoin.x,z:rejoin.z,y:connector.sample(rejoin.x,rejoin.z).y+.009};
 const slope=(connector.sample(rejoin.x,rejoin.z+1)?.y-connector.sample(rejoin.x,rejoin.z-1)?.y)/2;
 const apronY=(x,z)=>connector.sample(x,z)?.y+.009||center.y+(z-center.z)*(Number.isFinite(slope)?slope:0);
 const apron=Array.from({length:32},(_,i)=>{const a=i*Math.PI/16,x=center.x+Math.cos(a)*apronR,z=center.z+Math.sin(a)*apronR;return{x,z,y:apronY(x,z)}});
 const apronTriangles=apron.map((p,i)=>[center,p,apron[(i+1)%apron.length]]);
 const segments=[],grid=new Map();
 for(let i=1;i<n;i++){
  const a=sections[i-1],b=sections[i],dx=b.x-a.x,dz=b.z-a.z,norm=dx*dx+dz*dz,row={a,b,dx,dz,norm,i};
  segments.push(row);
  const pad=43;
  for(let x=Math.floor((Math.min(a.x,b.x)-pad)/CELL);x<=Math.floor((Math.max(a.x,b.x)+pad)/CELL);x++)for(let z=Math.floor((Math.min(a.z,b.z)-pad)/CELL);z<=Math.floor((Math.max(a.z,b.z)+pad)/CELL);z++){
   const k=x+','+z,list=grid.get(k)||[];list.push(row);grid.set(k,list);
  }
 }
 function closest(x,z,margin=42){
  let best=null;for(const row of grid.get(key(x,z))||[]){
   const {a,b,dx,dz,norm}=row,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/norm,0,1),px=a.x+dx*t,pz=a.z+dz*t,distance=Math.hypot(x-px,z-pz);
   if(distance<=margin&&(!best||distance<best.distance))best={row,distance,x:px,z:pz,y:mix(a.y,b.y,t),d:mix(a.d,b.d,t),dx:dx/Math.sqrt(norm),dz:dz/Math.sqrt(norm)};
  }return best;
 }
 function sampleLoop(x,z){
  const hit=[];for(const {a,b} of grid.get(key(x,z))||[]){
   if(x<Math.min(a.x,b.x)-W/2-.1||x>Math.max(a.x,b.x)+W/2+.1||z<Math.min(a.z,b.z)-W/2-.1||z>Math.max(a.z,b.z)+W/2+.1)continue;
   for(const tri of [[a.left,b.left,a.right],[a.right,b.left,b.right]]){const y=triangleY(x,z,...tri);if(y!==null)hit.push(y)}
  }
  if(Math.hypot(x-center.x,z-center.z)<=apronR+.01)for(const tri of apronTriangles){const y=triangleY(x,z,...tri);if(y!==null)hit.push(y)}
  return hit.length?{y:Math.max(...hit),kind:'road',material:'asphalt',route:NORTHERN_LOOP_ID}:null;
 }
 function sample(x,z){const a=connector.sample(x,z),b=sampleLoop(x,z);return a&&b?(a.y>=b.y?a:b):a||b;}
 function roadNear(x,z,margin=0){const q=closest(x,z,W/2+margin);return connector.roadNear(x,z,margin)||!!q||Math.hypot(x-center.x,z-center.z)<=apronR+margin;}
 function heightAt(x,z){
  const h=base.heightAt(x,z),q=closest(x,z);
  const apronDist=Math.hypot(x-center.x,z-center.z)-apronR,edge=Math.min(q?q.distance-W/2:Infinity,apronDist);
  if(edge>=37||base.waterAt(x,z))return h;
  const y=q&&q.distance-W/2<apronDist?q.y:apronY(x,z);
  const grade=mix(h,y-.45,1-smooth((edge-25)/12));
  // Never undo the original connector's bed grading in shared shoulders.
  if(connector.roadNear(x,z,12))return Math.min(h,grade);
  return grade;
 }
 function surfaceAt(x,z,opts={}){
  const p=sample(x,z);if(p&&(!Number.isFinite(opts.priorY)||Math.abs(opts.priorY-p.y)<.75))return p;
  const existing=base.surfaceAt?.(x,z,opts);if(existing&&existing.kind!=='ground')return existing;
  return !base.waterAt(x,z,opts.radius||0)&&(!opts.vehicle||existing)?{y:heightAt(x,z),kind:'ground'}:null;
 }
 const profile={...base,heightAt,surfaceAt,roadAt:(x,z,opts)=>sample(x,z)||base.roadAt?.(x,z,opts)||null,
  continentSample(x,z){const q=base.continentSample?.(x,z)||{height:base.heightAt(x,z),kind:null,distance:Infinity};return{...q,height:heightAt(x,z)}},
  continentalRoadNear:roadNear,groundMaterialAt:(x,z)=>sample(x,z)?'asphalt':base.groundMaterialAt?.(x,z)??'grass',
  placeFlight(s,minClearance=2.6){const y=Math.max(heightAt(s.x,s.z),sample(s.x,s.z)?.y??-Infinity,base.waterAt(s.x,s.z)?.level??-Infinity)+minClearance;return {...s,y:Math.max(s.y,y),height:Math.max(s.height??s.y,y)}}
 };
 function nearestRoad(p){
  // Existing connector wins when the player is following its tangent through
  // either junction. The loop's nearest centre is otherwise authoritative.
  const old=connector.nearestRoad(p),q=closest(p.x,p.z,12);
  if(!q)return old;
  if(old&&Math.abs(old.yaw-(p.yaw??old.yaw))<.6&&connector.sample(p.x,p.z))return old;
  const side=(p.x-q.x)*q.dz-(p.z-q.z)*q.dx>=0?1:-1,x=q.x+q.dz*W*.25*side,z=q.z-q.dx*W*.25*side;
  const out={...q,x,z,yaw:Math.atan2(-q.dx,-q.dz)+(side===1?0:Math.PI),distance:Math.hypot(p.x-x,p.z-z),road:NORTHERN_LOOP_ID,lane:{road:{kind:'arterial'}}};
  return old&&!sampleLoop(p.x,p.z)?old:out;
 }
 // Full lane width and shoulder must be dry before geometry is mounted.
 for(const p of sections)if(base.waterAt(p.x,p.z,5.2))return null;
 if(base.waterAt(center.x,center.z,apronR+1))return null;
 return{profile,sections,apronTriangles,start,target,rejoin,center,length,sample,sampleLoop,nearestRoad,roadNear,
  maxGrade:Math.max(...sections.slice(1).map((p,i)=>Math.abs(p.y-sections[i].y)/(p.d-sections[i].d)))};
}
function geometry(tris){
 const pos=[],uv=[];for(const [a,b,c] of tris){const order=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>=0?[a,b,c]:[a,c,b];for(const p of order){pos.push(p.x,p.y,p.z);uv.push(p.x/4,p.z/4)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function createContinentalLoop(scene,connector,{material}={}){
 const plan=planContinentalLoop(connector);if(!plan)return null;
 const root=new T.Group();root.name='AIR physically connected northern scenic road loop';scene.add(root);
 const {sections,apronTriangles}=plan,paved=[],edge=[],center=[];
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i];paved.push([a.left,b.left,a.right],[a.right,b.left,b.right]);
  if(a.d<=9||b.d>=plan.length-12)continue;
  const stripe=(off,width,out)=>{const v=(p,o)=>({x:p.x+p.dz*o,y:p.y+.014,z:p.z-p.dx*o});const al=v(a,off-width/2),ar=v(a,off+width/2),bl=v(b,off-width/2),br=v(b,off+width/2);out.push([al,bl,ar],[ar,bl,br])};
  stripe(-2.7,.10,edge);stripe(2.7,.10,edge);if(Math.floor(a.d/3.9)%2===0)stripe(0,.115,center);
 }
 paved.push(...apronTriangles);
 const ownRoad=!material,roadMat=material||new T.MeshStandardMaterial({color:0x373a3b,roughness:.92}),white=new T.MeshStandardMaterial({color:0xe8e4d4,roughness:1}),yellow=new T.MeshStandardMaterial({color:0xd5b55a,roughness:1});
 function add(tris,m,name){const o=new T.Mesh(geometry(tris),m);o.name=name;o.receiveShadow=true;root.add(o);return o;}
 const road=add(paved,roadMat,'Continuous northern loop and T-junction');road.userData.trafficRoadSurface=true;
 add(edge,white,'Northern loop edge markings');add(center,yellow,'Northern loop centre markings');
 // Reflective blue arrow guide at the T-junction, deliberately outside both
 // lanes. Low polygon physical sign, no font or image dependencies.
 const signSite={x:plan.rejoin.x+9.4,z:plan.rejoin.z+7.6};
 const signY=plan.profile.heightAt(signSite.x,signSite.z),poleMat=new T.MeshStandardMaterial({color:0x777f82,metalness:.5,roughness:.5}),blue=new T.MeshStandardMaterial({color:0x1a547a,roughness:.65});
 const sign=new T.Group();sign.position.set(signSite.x,signY,signSite.z);root.add(sign);
 const pole=new T.Mesh(new T.CylinderGeometry(.045,.06,2.1,6),poleMat);pole.position.y=1.05;sign.add(pole);
 const plate=new T.Mesh(new T.BoxGeometry(1.65,.64,.055),blue);plate.position.y=2.04;sign.add(plate);
 const arrow=new T.Shape();arrow.moveTo(-.52,-.055);arrow.lineTo(.15,-.055);arrow.lineTo(.15,-.19);arrow.lineTo(.51,0);arrow.lineTo(.15,.19);arrow.lineTo(.15,.055);arrow.lineTo(-.52,.055);arrow.closePath();
 const indicator=new T.Mesh(new T.ShapeGeometry(arrow),white);indicator.position.set(0,2.04,.033);sign.add(indicator);
 const signage={minX:signSite.x-.08,maxX:signSite.x+.08,minZ:signSite.z-.08,maxZ:signSite.z+.08,minY:signY,maxY:signY+2.37,id:'northern-loop-arrow-sign'};
 return{...plan,root,road,signage,stats:{length:plan.length,maxGrade:plan.maxGrade,triangles:paved.length,draws:6,connections:2,junction:plan.center},dispose(){root.removeFromParent();root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});white.dispose();yellow.dispose();poleMat.dispose();blue.dispose();if(ownRoad)roadMat.dispose()}};
}
