// First real long-distance road between existing playable Cedar Junction and
// Sandstone Hamlet. Coordinates are fictional world metres. Deterministic
// surveyed longitudinal plan, never a full-country mesh or teleport.
import * as T from 'three';
export const COUNTRY_CORRIDOR_ID='cedar-sandstone-highway';
export const COUNTRY_CORRIDOR_END=Object.freeze({x:20000,z:19975,id:'sandstone-road-gateway',name:'Sandstone Hamlet · road entrance'});
const HALF=4,CHUNK=480,GRID=280,STEP=8,MAX_GRADE=.095;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const V=(x,z)=>new T.Vector2(x,z),key=(x,z)=>Math.floor(x/GRID)+','+Math.floor(z/GRID);
function triangleY(x,z,a,b,c){const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,det=ux*vz-uz*vx;if(Math.abs(det)<1e-9)return null;const px=x-a.x,pz=z-a.z,u=(px*vz-pz*vx)/det,v=(ux*pz-uz*px)/det;return u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001?a.y+u*(b.y-a.y)+v*(c.y-a.y):null;}
export function countryRoutePoints(){
 // East-facing town gateway followed by gentle curvature, a long interior
 // arterial, then a north-facing canyon approach that avoids both mesas.
 const a=V(910,-1160),b=V(1800,-300),c=V(19600,19150),d=V(20000,19600),e=V(20000,19975),dir=c.clone().sub(b).normalize();
 const curves=[new T.CubicBezierCurve(a,V(1240,-1160),b.clone().addScaledVector(dir,-300),b),new T.LineCurve(b,c),new T.CubicBezierCurve(c,c.clone().addScaledVector(dir,200),V(20000,19380),d),new T.LineCurve(d,e)];
 const points=[];for(const curve of curves){curve.arcLengthDivisions=800;curve.updateArcLengths();const length=curve.getLength(),n=Math.ceil(length/STEP);for(let i=points.length?1:0;i<=n;i++){const v=curve.getPointAt(i/n);const p=points.at(-1);points.push({x:v.x,z:v.y,d:p?p.d+Math.hypot(v.x-p.x,v.y-p.z):0});}}
 return points;
}
export function planCountryCorridor(base,cedar,{points=countryRoutePoints(),routeId=COUNTRY_CORRIDOR_ID,cutFade=null,terminalTurnaround=true,bridgeSection=null,endHeight=null}={}){
 if(!base?.heightAt||!base?.waterAt||!cedar?.sample)return null;
 const last=points.at(-1),length=last.d,first=points[0],start=cedar.sample(first.x,first.z)?.y;if(!Number.isFinite(start))return null;
 const sections=[];let dryChecks=0,wetChecks=0,bridgeRows=0,maxBridgeLift=0;for(let i=0;i<points.length;i++){const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;
  // At sampled full carriageway & cut width, refuse an unplanned wet crossing.
  const bridgeY=bridgeSection?.(p,{dx,dz,base});const bridged=Number.isFinite(bridgeY);if(bridged)bridgeRows++;
  for(const o of [-22,-9,0,9,22]){const x=p.x+dz*o,z=p.z-dx*o,w=base.waterAt(x,z,2);if(w){if(!bridged||w.kind!=='river'||!Number.isFinite(w.level)||bridgeY-w.level<17)return null;wetChecks++;}else dryChecks++;}
  const natural=base.heightAt(p.x,p.z);if(!Number.isFinite(natural))return null;
  let target=bridged?bridgeY:natural+.62;if(Number.isFinite(endHeight)&&length-p.d<48)target=mix(natural+(endHeight-base.heightAt(last.x,last.z)),target,smooth((length-p.d)/48));
  if(p.d<42){target=mix(start+.16,target,smooth(p.d/42));for(const o of [-HALF,-HALF/2,0,HALF/2,HALF]){const q=cedar.sample(p.x+dz*o,p.z-dx*o);if(q)target=Math.max(target,q.y+.055);}}
  sections.push({...p,dx,dz,natural,y:target,...(bridged?{bridge:true,bridgeY}:{} )});
 }
 // Explicit bounded grade both directions, followed by smoothing of the
 // vertical curve. End surveyed dry canyon remains the natural approach.
 for(let pass=0;pass<4;pass++){for(let i=1;i<sections.length;i++){const a=sections[i-1],b=sections[i],g=(b.d-a.d)*MAX_GRADE;b.y=clamp(b.y,a.y-g,a.y+g);}for(let i=sections.length-2;i>0;i--){const a=sections[i],b=sections[i+1],g=(b.d-a.d)*MAX_GRADE;a.y=clamp(a.y,b.y-g,b.y+g);}}
 for(let pass=0;pass<2;pass++){const h=sections.map(p=>p.y);for(let i=1;i<sections.length-1;i++)if(sections[i].d>45&&length-sections[i].d>35)sections[i].y=(h[i-1]+h[i]*2+h[i+1])/4;}
 let maxGrade=0,maxCut=0;for(let i=0;i<sections.length;i++){const p=sections[i];if(p.bridge){maxBridgeLift=Math.max(maxBridgeLift,p.y-p.natural);if(Math.abs(p.y-p.bridgeY)>.35||p.y<p.natural+.025||maxBridgeLift>48)return null;}else maxCut=Math.max(maxCut,Math.abs(p.y-p.natural));if(i)maxGrade=Math.max(maxGrade,Math.abs(p.y-sections[i-1].y)/(p.d-sections[i-1].d));p.left={x:p.x+p.dz*HALF,z:p.z-p.dx*HALF,y:p.y};p.right={x:p.x-p.dz*HALF,z:p.z+p.dx*HALF,y:p.y};if(Number.isFinite(endHeight)&&length-p.d<=48){const e=1-smooth((length-p.d)/48);for(const side of [p.left,p.right])side.y+=e*(base.heightAt(side.x,side.z)-p.natural);}}
 if(maxGrade>.105||maxCut>10)return null;
 const terminal=sections.at(-1),radius=terminalTurnaround?8:6,ring=Array.from({length:32},(_,i)=>({x:terminal.x+Math.cos(i*Math.PI/16)*radius,z:terminal.z+Math.sin(i*Math.PI/16)*radius,y:terminal.y+.008})),endTris=terminalTurnaround?ring.map((a,i)=>[{...terminal,y:terminal.y+.008},a,ring[(i+1)%ring.length]]):[[terminal.left,terminal.right,{...terminal.left,x:terminal.left.x+terminal.dx*4,z:terminal.left.z+terminal.dz*4}],[terminal.right,{...terminal.left,x:terminal.left.x+terminal.dx*4,z:terminal.left.z+terminal.dz*4},{...terminal.right,x:terminal.right.x+terminal.dx*4,z:terminal.right.z+terminal.dz*4}]];
 for(const q of ring)if(base.waterAt(q.x,q.z,2))return null;
 // Immutable compressed spatial index. Adjacent section ids in each original
 // 280m bucket become inclusive runs, not duplicated row object references.
 // The original row insertion order is preserved, even for a curved route
 // that visits one bucket in several nonadjacent runs.
 const grid=new Map(),chunks=new Map();let gx0=Infinity,gx1=-Infinity,gz0=Infinity,gz1=-Infinity;
 function bucket(k,i){let r=grid.get(k);if(!r){r=[i,i];grid.set(k,r);}else if(r[r.length-1]===i-1)r[r.length-1]=i;else r.push(i,i);}
 for(let i=1;i<sections.length;i++){const a=sections[i-1],b=sections[i],row={a,b,i};const minX=Math.min(a.x,b.x)-55,maxX=Math.max(a.x,b.x)+55,minZ=Math.min(a.z,b.z)-55,maxZ=Math.max(a.z,b.z)+55;
  const ix0=Math.floor(minX/GRID),ix1=Math.floor(maxX/GRID),iz0=Math.floor(minZ/GRID),iz1=Math.floor(maxZ/GRID);gx0=Math.min(gx0,ix0);gx1=Math.max(gx1,ix1);gz0=Math.min(gz0,iz0);gz1=Math.max(gz1,iz1);
  for(let x=ix0;x<=ix1;x++)for(let z=iz0;z<=iz1;z++)bucket(x+','+z,i);
  const id=Math.floor(a.d/CHUNK);if(!chunks.has(id))chunks.set(id,[]);chunks.get(id).push(row);
 }
 // Monotonic actual world axis lets us narrow each run to only segments whose
 // bounding interval can reach a query. No approximation: original exact
 // triangle/closest-point math and tie order below are unmodified. Fall back
 // to the full exact runs for future paths with no monotone axis.
 let axis=null,sign=1,span=0;for(const k of ['x','z']){const d=sections.at(-1)[k]-sections[0][k],sg=Math.sign(d)||1;if(Math.abs(d)>span&&sections.every((p,i)=>!i||sg*p[k]>=sg*sections[i-1][k])){axis=k;sign=sg;span=Math.abs(d);}}
 const sorted=axis?Float64Array.from(sections,p=>p[axis]*sign):null;
 function candidates(x,z){const i=Math.floor(x/GRID),j=Math.floor(z/GRID);return i<gx0||i>gx1||j<gz0||j>gz1?null:grid.get(i+','+j);}
 function firstCandidate(lo,hi,value,margin){if(!sorted)return lo;const v=value-margin-1e-7;let a=lo,b=hi+1;while(a<b){const m=(a+b)>>>1;if(sorted[m]<v)a=m+1;else b=m;}return a;}
 function lastCandidate(lo,hi,value,margin){if(!sorted)return hi;const v=value+margin+1e-7;let a=lo,b=hi+1;while(a<b){const m=(a+b)>>>1;if(sorted[m-1]<=v)a=m+1;else b=m;}return a-1;}
 const terminalChunk=Math.floor(sections.at(-2).d/CHUNK);
 function nearest(x,z,max=45){let best=null;const runs=candidates(x,z);if(!runs)return best;const value=(axis==='x'?x:z)*sign;
  for(let k=0;k<runs.length;k+=2){const lo=firstCandidate(runs[k],runs[k+1],value,max),hi=lastCandidate(runs[k],runs[k+1],value,max);for(let i=lo;i<=hi;i++){const a=sections[i-1],b=sections[i],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/l2,0,1),px=a.x+t*dx,pz=a.z+t*dz,distance=Math.hypot(x-px,z-pz);if(distance<=max&&(!best||distance<best.distance))best={x:px,z:pz,y:mix(a.y,b.y,t),d:mix(a.d,b.d,t),dx:dx/Math.sqrt(l2),dz:dz/Math.sqrt(l2),distance};}}
  return best;}
 function sample(x,z){let y=-Infinity;const runs=candidates(x,z),value=(axis==='x'?x:z)*sign;
  if(runs)for(let k=0;k<runs.length;k+=2){const lo=firstCandidate(runs[k],runs[k+1],value,HALF+.1),hi=lastCandidate(runs[k],runs[k+1],value,HALF+.1);for(let i=lo;i<=hi;i++){const a=sections[i-1],b=sections[i];if(x<Math.min(a.x,b.x)-HALF-.1||x>Math.max(a.x,b.x)+HALF+.1||z<Math.min(a.z,b.z)-HALF-.1||z>Math.max(a.z,b.z)+HALF+.1)continue;const q=triangleY(x,z,a.left,b.left,a.right),r=triangleY(x,z,a.right,b.left,b.right);if(q!==null)y=Math.max(y,q);if(r!==null)y=Math.max(y,r);}}
  if(Math.hypot(x-terminal.x,z-terminal.z)<=radius+.001)for(const t of endTris){const q=triangleY(x,z,...t);if(q!==null)y=Math.max(y,q);}return Number.isFinite(y)?{y,kind:'road',material:'asphalt',route:routeId}:null;}
 function roadNear(x,z,m=0){return !!nearest(x,z,HALF+m)||Math.hypot(x-terminal.x,z-terminal.z)<=radius+m;}
 function heightAt(x,z){const original=base.heightAt(x,z),q=nearest(x,z,50);if(!q||base.waterAt(x,z)||!cutFade&&(x<935||z>19945&&x>19920))return original;
  // 14m detailed terrain cells remain below the deck. Broad blend tapers the
  // cut into terrain; do not flatten the existing town or hamlet houses.
  const terminalD=Math.hypot(x-terminal.x,z-terminal.z),endFade=length-q.d<65?1-smooth((z-19915)/30):1;
  const fade=(1-smooth((q.distance-25)/20))*(cutFade?cutFade(x,z,q,length):smooth((x-935)/16)*endFade);
  const target=q.y-.5;return mix(original,target,fade);}
 const profile={...base,heightAt,roadAt(x,z,opts){const q=sample(x,z),a=base.roadAt?.(x,z,opts);return q&&(!a||q.y>=a.y)?q:a||null;},surfaceAt(x,z,opts={}){const q=sample(x,z),a=base.surfaceAt?.(x,z,opts);if(q&&(!a||q.y>=a.y)&&(!Number.isFinite(opts.priorY)||Math.abs(q.y-opts.priorY)<.75))return q;if(a&&a.kind!=='ground')return a;return a?{...a,y:heightAt(x,z)}:null;},continentSample(x,z){const q=base.continentSample(x,z);return{...q,height:heightAt(x,z)};},continentalRoadNear:(x,z,r=0)=>roadNear(x,z,r)||!!base.continentalRoadNear?.(x,z,r),capitalDevelopmentNear:(x,z,r=0)=>roadNear(x,z,r+9*smooth((Math.hypot(x-terminal.x,z-terminal.z)-16)/25))||!!base.capitalDevelopmentNear?.(x,z,r),groundMaterialAt(x,z){return sample(x,z)?'asphalt':base.groundMaterialAt?.(x,z)||'grass'},placeFlight(p,clearance=2.6){const q=base.placeFlight(p,clearance),floor=Math.max(heightAt(p.x,p.z)+clearance,(sample(p.x,p.z)?.y??-Infinity)+clearance);const h=Math.max(q.y,floor);return{...q,y:h,height:Math.max(q.height??q.y,floor)}}};
 // Only the measured long straight on the original Cedar/Sandstone
 // road can receive the ordinary highway envelope. Other uses of this
 // generic planner, curves, approaches and bridges stay at the old cap.
 const fastRuns=[];
 if(routeId===COUNTRY_CORRIDOR_ID){
  const dir=V(19600-1800,19150+300).normalize(),aligned=(a,b)=>{
   const h=Math.hypot(b.x-a.x,b.z-a.z);
   return h>.001&&!a.bridge&&!b.bridge&&Math.abs((b.y-a.y)/h)<=MAX_GRADE+.000001&&((b.x-a.x)*dir.x+(b.z-a.z)*dir.y)/h>1-1e-10;
  };
  let run=null;
  for(let i=1;i<sections.length;i++){
   const a=sections[i-1],b=sections[i];
   if(aligned(a,b)){if(run)run.end=b.d;else run={start:a.d,end:b.d};}
   else if(run){if(run.end-run.start>=1500)fastRuns.push(run);run=null;}
  }
  if(run&&run.end-run.start>=1500)fastRuns.push(run);
 }
 function normalHighway(p,q,side,yaw){
  const run=fastRuns.find(r=>q.d>=r.start+110&&q.d<=r.end-110);if(!run)return null;
  const lateral=(p.x-q.x)*q.dz-(p.z-q.z)*q.dx,heading=(p.yaw||0),headingError=Math.abs(Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw)));
  const min=side===1?1.35:-HALF+1.35,max=side===1?HALF-1.35:-1.35,velocityLateral=-Math.sin(heading)*q.dz+Math.cos(heading)*q.dx;
  const lateralRoom=Math.max(0,velocityLateral>0?max-lateral:lateral-min);
  return{runway:lateral>=min&&lateral<=max,remaining:side===1?run.end-q.d:q.d-run.start,headingError,edgeDistance:Math.abs(velocityLateral)>1e-5?lateralRoom/Math.abs(velocityLateral):Infinity};
 }
 function nearestRoad(p,{highwayAssist=false}={}){const q=nearest(p.x,p.z,12);if(!q)return null;const side=(p.x-q.x)*q.dz-(p.z-q.z)*q.dx>=0?1:-1,x=q.x+q.dz*HALF*.5*side,z=q.z-q.dx*HALF*.5*side;return {...q,x,z,yaw:Math.atan2(-q.dx,-q.dz)+(side===1?0:Math.PI),distance:Math.hypot(p.x-x,p.z-z),road:routeId,lane:{road:{kind:'expressway'}},...(highwayAssist&&routeId===COUNTRY_CORRIDOR_ID?{normalHighway:normalHighway(p,q,side,Math.atan2(-q.dx,-q.dz)+(side===1?0:Math.PI))}:{})};}
 const mapPaths=[sections];
 return {profile,sections,chunks,terminalChunk,endTris,terminal,sample,roadNear,nearestRoad,nearest,mapPaths,length,stats:{length,sections:sections.length,chunks:chunks.size,maxGrade,maxCut,dryChecks,waterCrossings:wetChecks?1:0,...(bridgeSection?{wetChecks,bridgeRows,maxBridgeLift}:{})}};
}
function geom(tris,ox,oz){const p=[],uv=[];for(const [a,b,c] of tris){for(const q of (b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>=0?[a,b,c]:[a,c,b]){p.push(q.x-ox,q.y,q.z-oz);uv.push(q.x/4,q.z/4)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;}
export function createCountryCorridor(scene,{base,cedar,material=null,plan:providedPlan=null,rootName='AIR Cedar–Sandstone streamed physical country road',destination=COUNTRY_CORRIDOR_END}={}){const plan=providedPlan||planCountryCorridor(base,cedar);if(!plan)return null;const root=new T.Group();root.name=rootName;scene.add(root);const source=material?.isMaterial?material:material?.material?.isMaterial?material.material:null,road=source||new T.MeshStandardMaterial({color:0x383a3b,roughness:.95}),white=new T.MeshStandardMaterial({color:0xe6e3d6,roughness:1}),yellow=new T.MeshStandardMaterial({color:0xd5b75a,roughness:1});const live=new Map();let lastKey='',built=0,removed=0,disposed=false;
 function load(id){const rows=plan.chunks.get(id);if(!rows||live.has(id))return;const ox=rows[0].a.x,oz=rows[0].a.z,g=new T.Group();g.position.set(ox,0,oz);g.name='Country route physical chunk '+id;const asphalt=[],edges=[],center=[];for(const {a,b} of rows){asphalt.push([a.left,b.left,a.right],[a.right,b.left,b.right]);function stripe(o,w,out){const pt=(p,k)=>({x:p.x+p.dz*(o+k),z:p.z-p.dx*(o+k),y:p.y+.014});const al=pt(a,-w/2),ar=pt(a,w/2),bl=pt(b,-w/2),br=pt(b,w/2);out.push([al,bl,ar],[ar,bl,br]);}if(a.d>16&&b.d<plan.length-12){stripe(-HALF+.3,.11,edges);stripe(HALF-.3,.11,edges);if(Math.floor(a.d/8)%2===0)stripe(0,.12,center);}}
 if(id===plan.terminalChunk)asphalt.push(...plan.endTris);function add(tris,m,name,physical=false){const o=new T.Mesh(geom(tris,ox,oz),m);o.name=name;o.receiveShadow=true;if(physical)o.userData.trafficRoadSurface=true;g.add(o)}add(asphalt,road,'Actual streamed country asphalt',true);add(edges,white,'Country edge markings');add(center,yellow,'Country centre markings');root.add(g);live.set(id,g);built++;}
 function drop(id){const g=live.get(id);if(g){g.removeFromParent();g.traverse(o=>o.geometry?.dispose());live.delete(id);removed++;}}
 function update(p){if(disposed||!Number.isFinite(p?.x)||!Number.isFinite(p?.z))return;const k=key(p.x,p.z);if(k===lastKey)return;lastKey=k;const want=new Set();for(const [id,rows] of plan.chunks){const a=rows[0].a,b=rows.at(-1).b;if(Math.hypot(p.x-(a.x+b.x)/2,p.z-(a.z+b.z)/2)<1700)want.add(id);}for(const id of live.keys())if(!want.has(id))drop(id);for(const id of want)load(id);}
 const stats={...plan.stats,get activeChunks(){return live.size},get built(){return built},get removed(){return removed},get activeTriangles(){let n=0;for(const g of live.values())g.traverse(o=>{if(o.isMesh)n+=o.geometry.attributes.position.count/3});return n}};
 return {...plan,root,stats,update,destination:{...destination,arrivalY:plan.terminal.y+5,regional:true,yaw:Math.PI},nearObstacles:()=>[],dispose(){if(disposed)return;disposed=true;for(const id of [...live.keys()])drop(id);root.removeFromParent();white.dispose();yellow.dispose();if(!source)road.dispose();}};
}
