// Fictional civilian passenger charter on actual AIR airport geometry.
// Continuous passenger transit, not a player aircraft physics simulator.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const finite=Number.isFinite,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angle=(x,z)=>Math.atan2(-x,-z),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const boxNear=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
export const CHARTER_AIRPORT_IDS=Object.freeze(['capital-airport','west-ridge-airfield','east-reach-airfield']);
// Only directions that completed the actual public controller route are
// advertised. Both runtime and atlas exporter consume the same registry.
export const CHARTER_VERIFIED_ROUTES=Object.freeze([Object.freeze({from:'capital-airport',to:'west-ridge-airfield'}),Object.freeze({from:'west-ridge-airfield',to:'capital-airport'}),Object.freeze({from:'capital-airport',to:'east-reach-airfield'}),Object.freeze({from:'east-reach-airfield',to:'capital-airport'}),Object.freeze({from:'west-ridge-airfield',to:'east-reach-airfield'}),Object.freeze({from:'east-reach-airfield',to:'west-ridge-airfield'})]);
export const CHARTER_GEOMETRY=Object.freeze({halfSpan:6.25,length:12.2,gearHalfWidth:1.1,gearForward:2.4,clearance:7});
export const CHARTER_SPEEDS=Object.freeze({taxi:12,roll:43,cruise:140});
export function charterStand(site){
 if(!site?.p||!site.notes)return null;const N=site.notes,v=site.surfaces.find(q=>q.kind==='apron')?.v0+9;
 if(!finite(v))return null;
 const aircraft=site.p(0,v,site.grade(0)),walker=site.p(9,v-2,site.grade(9)+.025),end=site.notes.termW/2+17,road=site.destination,
  path=[road,site.p(end,N.roadV,site.grade(end)),site.p(end,v-2,site.grade(end)),walker];
 return {id:site.spec.id,name:site.spec.name,aircraft,walker,local:{u:0,v},path,airport:site};
}
export function charterBoardingSpot(p,airfields,{radius=4,heightTolerance=.65}={}){
 if(!p||p.rideMode!=='walk'||p.walking===false)return null;
 return (airfields?.sites||[]).map(charterStand).filter(Boolean).find(s=>dist(p,s.walker)<=radius&&Math.abs(p.y-s.walker.y)<=heightTolerance)||null;
}
function addPoint(out,q){if(!out.length||dist(out.at(-1),q)>.000001)out.push(q);}
function segment(out,a,b,step){const n=Math.max(1,Math.ceil(dist(a,b)/step));for(let i=1;i<=n;i++)addPoint(out,{x:mix(a.x,b.x,i/n),z:mix(a.z,b.z,i/n)});}
function rounded(points,radius,step){
 const out=[{...points[0]}];let from=points[0];
 for(let i=1;i<points.length-1;i++){const a=points[i-1],b=points[i],c=points[i+1],l=dist(a,b),L=dist(b,c);
  if(l<.01||L<.01)continue;const r=Math.min(radius,l*.32,L*.32),u={x:b.x+(a.x-b.x)*r/l,z:b.z+(a.z-b.z)*r/l},v={x:b.x+(c.x-b.x)*r/L,z:b.z+(c.z-b.z)*r/L};
  segment(out,from,u,step);const n=Math.max(4,Math.ceil((2*r)/step));for(let j=1;j<=n;j++){const t=j/n,s=1-t;addPoint(out,{x:s*s*u.x+2*s*t*b.x+t*t*v.x,z:s*s*u.z+2*s*t*b.z+t*t*v.z});}from=v;
 }segment(out,from,points.at(-1),step);return out;
}
function decorate(points){let d=0;return points.map((p,i)=>{if(i)d+=dist(points[i-1],p);const a=points[Math.max(0,i-1)],b=points[Math.min(i+1,points.length-1)],l=dist(a,b)||1;return{...p,d,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l,yaw:angle((b.x-a.x)/l,(b.z-a.z)/l)};});}
function surfaceGround(site,points,stats){
 const rows=decorate(points);for(const q of rows){const f=site.sample(q.x,q.z);if(!f){stats.groundFailure={site:site.spec.id,point:q,reason:"missing centre pavement"};return null;}q.y=f.y;
  // Physical pavement beneath gear and conservative wing-clearance envelope.
  for(const long of [-CHARTER_GEOMETRY.gearForward,0,CHARTER_GEOMETRY.gearForward])for(const side of [-CHARTER_GEOMETRY.gearHalfWidth,0,CHARTER_GEOMETRY.gearHalfWidth]){
   const x=q.x+q.dx*long+q.dz*side,z=q.z+q.dz*long-q.dx*side,g=site.sample(x,z);stats.gearProbes++;if(!g||Math.abs(g.y-f.y)>.28){stats.groundFailure={site:site.spec.id,point:{x,z},reason:"gear pavement missing or discontinuous"};return null;}}
  for(const b of site.solid)if(boxNear(b,q.x,q.z,CHARTER_GEOMETRY.clearance)&&b.maxY>=q.y-.1&&b.minY<q.y+5){stats.groundFailure={site:site.spec.id,point:q,reason:"wing envelope solid",solid:b.id};return null;}
 }return rows;
}
function runGround(site,startU,endU,stats){const N=site.notes,pts=[site.p(startU,N.rv)];segment(pts,pts[0],site.p(endU,N.rv),3);return surfaceGround(site,pts,stats);}
function taxiPath(site,sign,depart,stats){const N=site.notes,stand=charterStand(site),entry=(depart?-sign:sign)*(N.halfR-55),at=entry+(depart?sign:-sign)*15;
 const path=[site.p(0,stand.local.v),site.p(0,N.taxi),site.p(entry,N.taxi),site.p(entry,N.rv),site.p(at,N.rv)];
 if(!depart)path.reverse();
 return {rows:surfaceGround(site,rounded(path,4.5,2.25),stats),u:at};
}
function duration(rows,{max,start,end,accel,curve=false}){
 if(!rows?.length)return null;const v=rows.map((p,i)=>{if(!curve||!i||i===rows.length-1)return max;const d=Math.max(.2,rows[i+1].d-rows[i-1].d),k=Math.abs(wrap(rows[i+1].yaw-rows[i-1].yaw))/d;return Math.min(max,Math.max(3,Math.sqrt(2.5/Math.max(k,.0001))));});
 v[0]=start;v[v.length-1]=end;for(let i=1;i<v.length;i++)v[i]=Math.min(v[i],Math.sqrt(v[i-1]**2+2*accel*(rows[i].d-rows[i-1].d)));for(let i=v.length-2;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*accel*(rows[i+1].d-rows[i].d)));
 if(Math.abs(v[0]-start)>1e-5||Math.abs(v.at(-1)-end)>1e-5)return null;
 let t=0;return rows.map((p,i)=>{if(i)t+=2*(p.d-rows[i-1].d)/Math.max(.1,v[i]+v[i-1]);const a=rows[Math.max(0,i-1)],b=rows[Math.min(i+1,rows.length-1)],pitch=Math.atan2(b.y-a.y,Math.max(.1,dist(a,b)));return {...p,t,speed:v[i],pitch};});
}
function altitudeEnvelope(rows,from,to,terrain,ceilingAt,stats){
 const D=rows.at(-1).d,Y0=rows[0].y,Y1=rows.at(-1).y,all=rows.map(q=>{let highest=-Infinity,solid=-Infinity;
  for(const o of [-18,0,18]){const x=q.x+q.dz*o,z=q.z-q.dx*o,h=terrain.heightAt(x,z),w=terrain.waterAt?.(x,z)?.level;stats.airProbes++;if(!finite(h))return null;highest=Math.max(highest,h,finite(w)?w:-Infinity);solid=Math.max(solid,ceilingAt?.(x,z,8)??-Infinity);}
  return {highest,solid};});
 if(all.some(q=>!q))return false;
 const cruise=Math.max(Y0,Y1, ...all.map(q=>Math.max(q.highest+135,q.solid+35)));
 if(!finite(cruise)||cruise>3000)return false;
 for(let i=0;i<rows.length;i++){const q=rows[i],{highest,solid}=all[i],remaining=D-q.d,y=Math.min(cruise,Y0+.16*q.d,Y1+.16*remaining),gate=from.near(q.x,q.z,1)||to.near(q.x,q.z,1),required=gate?Math.min(4,q.d*.12,remaining*.12):55;
  if(y+1e-7<highest+required||finite(solid)&&y<solid+7){stats.clearanceFailure={x:q.x,z:q.z,y,highest,solid,required,d:q.d,remaining,gate};return false;}stats.minAirClearance=Math.min(stats.minAirClearance,i&&i<rows.length-1&&!gate?y-highest:Infinity);q.y=y;}
 rows[0].y=Y0;rows.at(-1).y=Y1;stats.cruiseY=cruise;stats.airLength=D;
 return true;
}
function tryPlan(from,to,terrain,signA,signB,ceilingAt,diagnostics){
 const stats={gearProbes:0,airProbes:0,minAirClearance:Infinity},fail=reason=>{diagnostics?.push({signs:[signA,signB],reason,stats});return null;},A=from.notes,B=to.notes,dep=taxiPath(from,signA,true,stats),arr=taxiPath(to,signB,false,stats);if(!dep.rows||!arr.rows)return fail("taxi clearance");
 const liftU=dep.u+signA*390,touchU=-signB*(B.halfR-330);
 const takeoff=runGround(from,dep.u,liftU,stats),landing=runGround(to,touchU,arr.u,stats);if(!takeoff||!landing)return fail("runway roll clearance");
 const controls=[from.p(liftU,A.rv),from.p(signA*(A.halfR+950),A.rv),to.p(-signB*(B.halfR+950),B.rv),to.p(touchU,B.rv)],air=decorate(rounded(controls,260,14));
 air[0].y=takeoff.at(-1).y;air.at(-1).y=landing[0].y;if(!altitudeEnvelope(air,from,to,terrain,ceilingAt,stats))return fail("airborne clearance");
 let total=0,length=0;const legs=[];
 const add=(name,rows,opts)=>{const q=duration(rows,opts);if(!q){stats.durationFailure=name;return false;}const last=q.at(-1);legs.push({name,rows:q,start:total,end:total+last.t,length:last.d});total+=last.t;length+=last.d;return true;};
 if(!add('Taxi to runway',dep.rows,{max:12,start:0,end:7,accel:2,curve:true})||
    !add('Takeoff roll',takeoff,{max:43,start:7,end:43,accel:2.6})||
    !add('Scenic flight',air,{max:140,start:43,end:43,accel:3.2,curve:false})||
    !add('Landing roll',landing,{max:43,start:43,end:7,accel:2.6})||
    !add('Taxi to terminal',arr.rows,{max:12,start:7,end:0,accel:2,curve:true}))return fail('velocity continuity');
 const connected=legs.every((l,i)=>{if(!i)return true;const a=legs[i-1].rows.at(-1),b=l.rows[0];return dist(a,b)<.01&&Math.abs(a.y-b.y)<.01&&Math.abs(a.speed-b.speed)<.01;});if(!connected)return fail("leg continuity");
 return {id:from.spec.id+'--'+to.spec.id,from:charterStand(from),to:charterStand(to),legs,duration:total,length,stats,runwayDirections:[signA,signB],mapPath:air.filter((q,i)=>i%10===0||i===air.length-1).map(({x,y,z})=>({x,y,z}))};
}
export function planCharter(from,to,terrain,{ceilingAt=()=>-Infinity,diagnostics=null}={}){
 if(!from||!to||from===to||!terrain?.heightAt)return null;const dx=to.cx-from.cx,dz=to.cz-from.cz,a=dx*from.dx+dz*from.dz>=0?1:-1,b=dx*to.dx+dz*to.dz>=0?1:-1;
 for(const [A,B] of [[a,b],[-a,b],[a,-b],[-a,-b]]){const q=tryPlan(from,to,terrain,A,B,ceilingAt,diagnostics);if(q)return q;}return null;
}
export function charterPose(plan,t){
 if(!plan?.legs?.length)return null;const time=clamp(t,0,plan.duration),leg=plan.legs.find(l=>time<l.end)||plan.legs.at(-1),rows=leg.rows,local=clamp(time-leg.start,0,rows.at(-1).t);
 let lo=0,hi=rows.length-1;while(hi-lo>1){const m=(hi+lo)>>1;if(rows[m].t<=local)lo=m;else hi=m;}
 const a=rows[lo],b=rows[hi],f=time>=plan.duration?1:clamp((local-a.t)/Math.max(.000001,b.t-a.t),0,1),yaw=a.yaw+wrap(b.yaw-a.yaw)*f;
 const bank=leg.name==='Scenic flight'?clamp(-wrap(b.yaw-a.yaw)*2.5,-.12,.12):0,pitch=mix(a.pitch,b.pitch,f);
 return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f),z:mix(a.z,b.z,f),yaw,pitch,bank,dx:-Math.sin(yaw),dz:-Math.cos(yaw),speed:mix(a.speed,b.speed,f),stage:leg.name,remaining:Math.max(0,plan.duration-time),finished:time>=plan.duration};
}
export function charterCamera(pose,{side=1,terrain=null,ceilingAt=()=>-Infinity}={}){
 const {x,y,z,dx,dz}=pose,ground=pose.stage!=='Scenic flight',back=ground?23:36,aside=ground?12:19,tx=x+dx*7,tz=z+dz*7;
 const px=x-dx*back+dz*aside*side,pz=z-dz*back-dx*aside*side,floor=terrain?.heightAt(px,pz)??-Infinity,s=ceilingAt(px,pz,2);
 return {position:[px,Math.max(y+(ground?10:13),floor+4,finite(s)?s+4:-Infinity),pz],target:[tx,y+2.7,tz],fov:ground?64:72};
}

// Original civilian commuter model; append to planner.js.
export function createPassengerCharterAircraft(scene){
 const root=new T.Group();root.name='AIR civil passenger charter';scene.add(root);root.visible=false;
 const mats=[],make=(c,o={})=>{const m=new T.MeshStandardMaterial({color:c,roughness:.62,...o});mats.push(m);return m;};
 const pearl=make(0xe0e3df,{metalness:.21}),blue=make(0x365f83,{metalness:.3}),glass=make(0x15374b,{roughness:.16,metalness:.4}),metal=make(0x858b8d,{metalness:.5}),dark=make(0x282c31),orange=make(0xc78743),batches=new Map(),props=[];
 const put=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);g.translate(x,y,z);if(g.index){const n=g.toNonIndexed();g.dispose();g=n;}if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g);};
 const box=(w,h,d,m,x,y,z,rx=0,ry=0,rz=0)=>put(new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
 const cylinder=(r0,r1,h,m,x,y,z,rx=0,rz=0)=>put(new T.CylinderGeometry(r0,r1,h,16),m,x,y,z,rx,0,rz);
 const rings=[[-6.1,.04,.04,2.02],[-5.7,.37,.35,2.04],[-5.15,.73,.68,2.07],[-4.35,.96,.94,2.09],[-3.45,1.04,1.03,2.1],[2.7,1.04,1.03,2.1],[4.3,.68,.74,2.23],[5.6,.29,.39,2.36],[6.1,.045,.07,2.41]],sides=24,vertices=[],uv=[],indices=[];
 for(const [z,rx,ry,y] of rings)for(let i=0;i<sides;i++){const t=2*Math.PI*i/sides;vertices.push(Math.cos(t)*rx,y+Math.sin(t)*ry,z);uv.push(i/sides,(z+6.1)/12.2);}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<sides;i++){const a=j*sides+i,b=j*sides+(i+1)%sides,c=a+sides,d=b+sides;indices.push(a,b,c,b,d,c);}
 const fus=new T.BufferGeometry();fus.setAttribute('position',new T.Float32BufferAttribute(vertices,3));fus.setAttribute('uv',new T.Float32BufferAttribute(uv,2));fus.setIndex(indices);fus.computeVertexNormals();put(fus,pearl);
 for(const s of [-1,1]){for(let i=0;i<8;i++){const z=-3.26+i*.75;box(.085,.36,.43,glass,s*1.01,2.48,z,0,0,s*.1);}
  box(.085,.17,5.9,blue,s*1.05,1.9,-.37);box(.075,.09,5.8,orange,s*1.047,1.75,-.36);
  box(.09,.55,1.19,glass,s*.83,2.66,-4.30,0,-s*.18,s*.28);box(.86,.48,.10,glass,s*.42,2.66,-5.12,-.21,s*.34);
  box(.07,1.35,.86,blue,s*1.02,1.99,-2.98);box(.095,1.26,.76,pearl,s*1.027,1.99,-2.98);box(.11,.12,.13,metal,s*1.071,2.14,-2.73);
 }
 function loft(poly,y,thick,m){const sh=new T.Shape();sh.moveTo(poly[0][0],poly[0][1]);for(const p of poly.slice(1))sh.lineTo(...p);sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:thick,bevelEnabled:false,steps:1});g.rotateX(Math.PI/2);put(g,m,0,y+thick/2,0);}
 for(const s of [-1,1]){
  loft([[s*.85,-2.25],[s*5.9,-1.20],[s*6.25,-.36],[s*5.95,.42],[s*.85,.87]],2.87,.18,pearl);loft([[s*5.6,-1.26],[s*5.9,-1.20],[s*6.25,-.36],[s*5.95,.42],[s*5.6,.44]],2.88,.19,blue);
  loft([[s*.24,4.15],[s*2.6,4.68],[s*2.5,5.38],[s*.24,5.64]],2.55,.13,pearl);
  cylinder(.45,.36,1.85,blue,s*2.65,2.60,-.94,Math.PI/2);cylinder(.33,.38,.17,metal,s*2.65,2.60,-1.96,Math.PI/2);
  const pr=new T.Group();pr.position.set(s*2.65,2.60,-2.11);root.add(pr);const gg=[];for(let k=0;k<4;k++){const q=new T.BoxGeometry(.12,1.02,.055);q.translate(0,.51,0);q.rotateZ(k*Math.PI/2+.16);gg.push(q.index?q.toNonIndexed():q);if(q.index)q.dispose();}
  const pm=new T.Mesh(mergeGeometries(gg),dark);gg.forEach(g=>g.dispose());pr.add(pm);const hub=new T.Mesh(new T.SphereGeometry(.17,12,8),metal);pr.add(hub);props.push(pr);
 }
 const fin=new T.Shape();fin.moveTo(3.70,2.38);fin.lineTo(4.52,4.32);fin.lineTo(5.25,4.18);fin.lineTo(5.77,2.39);fin.closePath();const fg=new T.ExtrudeGeometry(fin,{depth:.14,bevelEnabled:false});fg.rotateY(-Math.PI/2);put(fg,blue,.07,0,0);
 for(const s of [-1,1]){box(.10,1.06,.10,metal,s*.78,.93,.53);cylinder(.34,.34,.21,dark,s*1.06,.34,.58,0,Math.PI/2);cylinder(.16,.16,.22,metal,s*1.06,.34,.58,0,Math.PI/2);}
 box(.09,.83,.08,metal,0,1.02,-3.72);cylinder(.30,.30,.20,dark,0,.30,-3.74,0,Math.PI/2);cylinder(.13,.13,.21,metal,0,.30,-3.74,0,Math.PI/2);
 for(const [m,gs] of batches){const g=mergeGeometries(gs);gs.forEach(q=>q.dispose());const mesh=new T.Mesh(g,m);mesh.castShadow=false;mesh.receiveShadow=true;root.add(mesh);}
 let disposed=false;return {root,update(pose,dt=.016){if(disposed||!pose)return false;root.visible=true;root.position.set(pose.x,pose.y,pose.z);root.rotation.order='YXZ';root.rotation.set(pose.pitch||0,pose.yaw,pose.bank||0);for(const p of props)p.rotation.z+=Math.max(0,dt)*(pose.speed>0?34:12);return true;},hide(){root.visible=false;},dispose(){if(disposed)return;disposed=true;root.removeFromParent();root.traverse(o=>o.geometry?.dispose());mats.forEach(m=>m.dispose());}};
}
