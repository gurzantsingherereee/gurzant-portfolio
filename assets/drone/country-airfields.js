// Three original, surveyed, ground-connected airfields. Civilian scenery only:
// no simulated air service nor fictitious travel route. World metres; one
// bounded cut/fill, one physical surface query, one map position per airfield.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t;
export const AIRFIELD_SPECS=Object.freeze([
 Object.freeze({id:'capital-airport',name:'Capital Airport',route:'west',length:2200,halfW:155,runway:2000,width:45,choices:[[6974.656,-700],[6518.862,-1100],[6518.862,-700],[5151.478,700],[6974.656,700],[7430,700]]}),
 Object.freeze({id:'west-ridge-airfield',name:'West Ridge Airport',route:'west',length:1200,halfW:110,runway:1000,width:30,choices:[[17393.957,450],[16170.509,-700],[16986.141,-700],[16986.141,450],[17798,-700],[17798,700]]}),
 Object.freeze({id:'east-reach-airfield',name:'East Reach Airport',route:'east',length:1400,halfW:110,runway:1200,width:32,choices:[[63016.7,450],[62512.749,700],[59489.041,450],[59992.992,700],[63016.7,-700],[64024,-700]]})
]);
const nearRect=(r,u,v,p=0)=>u>=r.u0-p&&u<=r.u1+p&&v>=r.v0-p&&v<=r.v1+p;
const finite=Number.isFinite;
const boundsNear=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
function rect(u0,v0,u1,v1,kind='road'){return{u0,v0,u1,v1,kind};}
function makeSite(base,route,spec,choice,{railReserve=()=>false,solidBounds=[]}={}){
 const [d,offset]=choice,section=route.sections.reduce((a,b)=>Math.abs(a.d-d)<Math.abs(b.d-d)?a:b);
 const {dx,dz}=section,sg=Math.sign(offset),nx=dz*sg,nz=-dx*sg,dist=Math.abs(offset),cx=section.x+nx*dist,cz=section.z+nz*dist,halfL=spec.length/2,halfW=spec.halfW;
 const p=(u,v,y=0)=>({x:cx+dx*u+nx*v,z:cz+dz*u+nz*v,y});
 const uv=(x,z)=>({u:(x-cx)*dx+(z-cz)*dz,v:(x-cx)*nx+(z-cz)*nz});
 const margin=30,parcel=rect(-halfL,-halfW,halfL,halfW),bounds={minX:cx-Math.abs(dx)*(halfL+margin)-Math.abs(nx)*(dist+margin),maxX:cx+Math.abs(dx)*(halfL+margin)+Math.abs(nx)*(dist+margin),minZ:cz-Math.abs(dz)*(halfL+margin)-Math.abs(nz)*(dist+margin),maxZ:cz+Math.abs(dz)*(halfL+margin)+Math.abs(nz)*(dist+margin)};
 let probes=0,min=Infinity,max=-Infinity,maxCut=0;
 const check=(u,v,r=8,{road=false}={})=>{const q=p(u,v);probes++;if(base.waterAt(q.x,q.z,r)||railReserve(q.x,q.z,r)||solidBounds.some(b=>boundsNear(b,q.x,q.z,r)))return null;
  if(!road&&(base.continentalRoadNear?.(q.x,q.z,r)||base.capitalDevelopmentNear?.(q.x,q.z,r)))return null;const h=base.heightAt(q.x,q.z);return finite(h)?h:null;};
 const endMeans=[-halfL,halfL].map(u=>[-halfW,0,halfW].map(v=>base.heightAt(p(u,v).x,p(u,v).z)).reduce((a,b)=>a+b,0)/3);
 const slope=(endMeans[1]-endMeans[0])/spec.length,mid=(endMeans[0]+endMeans[1])/2; if(!finite(mid)||Math.abs(slope)>.015)return null;
 const grade=u=>mid+slope*u+.24;
 // Sweep every 14m across the complete grade footprint including the blend.
 const scanStep=14,n=Math.ceil((spec.length+margin*2)/scanStep),m=Math.ceil((2*halfW+margin*2)/scanStep);
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const u=lerp(-halfL-margin,halfL+margin,i/n),v=lerp(-halfW-margin,halfW+margin,j/m),y=check(u,v,10);if(y===null)return null;min=Math.min(min,y);max=Math.max(max,y);maxCut=Math.max(maxCut,Math.abs(y-grade(u)));}
 if(maxCut>7)return null;
 // Runway far side of the terminal, taxi lane and secure apron are physically separate
 // from the landside traffic loop. Through road retains its original surface.
 const primary=spec.id==='capital-airport',rv=primary?65:42,taxi=primary?3:0,roadV=primary?-117:-84,apronV=primary?-45:-32,termV=primary?-78:-55,termW=primary?128:66,termD=primary?32:23;
 const halfR=spec.runway/2,halfRW=spec.width/2,halfT=primary?8:6, apronHalf=primary?160:85,accessHalf=4.6;
 const surfaces=[
  rect(-halfR,rv-halfRW,halfR,rv+halfRW,'runway'),
  rect(-halfR+55,taxi-halfT,halfR-55,taxi+halfT,'taxi'),
  // Fill the two end-turn elbows with disjoint real pavement. The original
  // longitudinal taxi strip ended at the connector centre and left the
  // outside gear wheel over grass during a turn.
  rect(-halfR+55-halfT,taxi-halfT,-halfR+55,taxi+halfT,'taxi'),
  rect(halfR-55,taxi-halfT,halfR-55+halfT,taxi+halfT,'taxi'),
  rect(-halfR+55-halfT,taxi+halfT,-halfR+55+halfT,rv-halfRW,'taxi'),
  rect(halfR-55-halfT,taxi+halfT,halfR-55+halfT,rv-halfRW,'taxi'),
  rect(-apronHalf,apronV,apronHalf,taxi-halfT,'apron'),
  rect(-apronHalf,roadV-5,apronHalf,roadV+5,'road'),
  rect(-apronHalf-5,roadV+5,-apronHalf+5,termV-5,'road'),
  rect(apronHalf-5,roadV+5,apronHalf+5,termV-5,'road'),
  rect(-apronHalf-5,termV-5,apronHalf+5,termV+5,'road'),
  rect(-termW/2-5,termV-termD/2-4,termW/2+5,termV-termD/2,'walk')
 ];
 // Put terminal behind landside loop; keep all connection roads outside solid
 // footprint. Apron ends remain separate from parking & passenger approach.
 surfaces.pop(); // the original loop north segment would overlap terminal: split it.
 surfaces.pop();
 surfaces.push(rect(-apronHalf-5,termV-5,-termW/2-8,termV+5,'road'),rect(termW/2+8,termV-5,apronHalf+5,termV+5,'road'));
 surfaces.push(rect(-termW/2-6,termV-termD/2-4,termW/2+6,termV-termD/2,'walk'));
 surfaces.push(rect(-termW/2,roadV+5,termW/2,termV-termD/2-4,'parking'));
 const buildings=[{id:'terminal',u:0,v:termV,w:termW,d:termD,h:primary?13:8.5,name:spec.name.toUpperCase(),kind:'terminal'},
 {id:'tower',u:apronHalf+24,v:termV-2,w:9,d:9,h:primary?25:16,kind:'tower'},
 {id:'hangar-a',u:-apronHalf-55,v:apronV,w:primary?56:34,d:primary?31:24,h:primary?12:9,kind:'hangar'},
 {id:'hangar-b',u:apronHalf+55,v:apronV,w:primary?50:33,d:primary?30:23,h:primary?11:9,kind:'hangar'}];
 // Exact junction at actual highway edge, backing up only .02m for numerical
 // seams. New mesh begins at the surveyed physical pavement boundary.
 const tie=route.sample(section.x,section.z);if(!tie||!finite(tie.y))return null;
 let edge=0;for(let k=.05;k<20;k+=.05){const q=p(0,-dist+k);if(!route.sample(q.x,q.z)){edge=k-.075;break;}}if(!(edge>1))return null;
 const accessStart=-dist+edge,accessEnd=roadV-5,joinY=route.sample(p(0,accessStart).x,p(0,accessStart).z)?.y??tie.y;
 const accessL=accessEnd-accessStart;if(!(accessL>65))return null;
 const solid=[];
 // Plan a gentle access road on natural ground, blending the existing road
 // elevation and the terminal grade for a true junction.
 const nodes=[],count=Math.ceil(accessL/4);
 for(let i=0;i<=count;i++){const v=lerp(accessStart,accessEnd,i/count),q=p(0,v),h=base.heightAt(q.x,q.z),f=smooth((v-accessStart)/32),g=smooth((accessEnd-v)/55),y=i===0?joinY:i===count?grade(0):lerp(grade(0),lerp(joinY,h+.5,f),g);
  if(!finite(y))return null;for(const u of [-30,-accessHalf,0,accessHalf,30]){const w=p(u,v);probes++;if(base.waterAt(w.x,w.z,4)||railReserve(w.x,w.z,6)||solidBounds.some(b=>boundsNear(b,w.x,w.z,5)))return null;if(v>accessStart+50&&v< -halfW-30&&(base.continentalRoadNear?.(w.x,w.z,5)||base.capitalDevelopmentNear?.(w.x,w.z,5)))return null;}nodes.push({v,y});}
 const maxAccessGrade=Math.max(...nodes.slice(1).map((q,i)=>Math.abs(q.y-nodes[i].y)/(q.v-nodes[i].v)));if(maxAccessGrade>.085)return null;
 const accessY=v=>{const i=clamp(Math.floor((v-accessStart)/accessL*count),0,count-1),a=nodes[i],b=nodes[i+1];return lerp(a.y,b.y,clamp((v-a.v)/(b.v-a.v),0,1));};
 const localHeight=(u,v)=>{let h=grade(u);if(v<accessEnd&&v>=accessStart-.05&&Math.abs(u)<=accessHalf+.01)h=accessY(v);return h;};
 function sample(x,z){if(!boundsNear(bounds,x,z,0))return null;const{u,v}=uv(x,z);if(v>=accessStart-.0001&&v<=accessEnd+.0001&&Math.abs(u)<accessHalf+.0001)return{y:accessY(v),kind:'road',material:'asphalt',route:spec.id};
  const r=surfaces.find(r=>nearRect(r,u,v,.0001));return r?{y:grade(u)+(r.kind==='walk'?.08:0),kind:r.kind==='walk'?'sidewalk':'road',material:r.kind==='walk'?'paving':'asphalt',route:spec.id}:null;}
 function earth(x,z,orig){if(!boundsNear(bounds,x,z,0))return orig;const{u,v}=uv(x,z),d=Math.max(Math.abs(u)-halfL,Math.abs(v)-halfW);if(v<accessStart+40&&base.roadAt?.(x,z))return orig;
  const parcelW=1-smooth(d/28);let y=lerp(orig,grade(u)-.47,parcelW);
  if(v>=accessStart&&v<=accessEnd+10&&Math.abs(u)<38){const w=(1-smooth((Math.abs(u)-20)/18))*smooth((v-accessStart)/18)*(1-smooth((v-accessEnd)/10));y=lerp(y,accessY(v)-.48,w);}return y;}
 // Terminal and hangars conservative world AABBs; true physical exterior
 // volumes, no invented accessible interiors. Keep clearance off roads.
 for(const b of buildings){const y=grade(b.u),parts=Math.ceil(b.w/8);for(let i=0;i<parts;i++){const a=b.u-b.w/2+b.w*i/parts,z=b.u-b.w/2+b.w*(i+1)/parts,points=[p(a,b.v-b.d/2),p(z,b.v-b.d/2),p(a,b.v+b.d/2),p(z,b.v+b.d/2)],o={id:spec.id+'-'+b.id+'-'+i,kind:'airport-building',minX:Math.min(...points.map(q=>q.x))-.3,maxX:Math.max(...points.map(q=>q.x))+.3,minZ:Math.min(...points.map(q=>q.z))-.3,maxZ:Math.max(...points.map(q=>q.z))+.3,minY:y-.8,maxY:y+b.h+2};solid.push(o);}b.y=y;}
 // Reconstruct exact 14m near-terrain triangular height samples from the
 // final amended profile vertices; every paved cross-section must float
 // above the actual rendered terrain, not an ideal analytical plane.
 const verts=new Map(),vert=(x,z)=>{const k=x+':'+z;if(!verts.has(k))verts.set(k,earth(x,z,base.continentSample(x,z).height));return verts.get(k);};
 function bed(x,z){const X=Math.floor(x/14)*14,Z=Math.floor(z/14)*14,a=vert(X,Z),b=vert(X+14,Z),c=vert(X,Z+14),d=vert(X+14,Z+14),u=(x-X)/14,v=(z-Z)/14;return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);}
 let minClearance=Infinity,groundProbes=0;const pavement=(u,v,y)=>{const q=p(u,v),h=bed(q.x,q.z),gap=y-h;minClearance=Math.min(gap,minClearance);groundProbes++;return finite(h)&&gap>.035;};
 for(const r of surfaces){const n=Math.ceil((r.u1-r.u0)/9),m=Math.ceil((r.v1-r.v0)/9);for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const u=lerp(r.u0,r.u1,i/n),v=lerp(r.v0,r.v1,j/m);if(!pavement(u,v,grade(u)+(r.kind==='walk'?.08:0)))return null;}}
 for(let i=0,n=Math.ceil(accessL/4);i<=n;i++)for(const u of [-accessHalf,0,accessHalf]){const v=lerp(accessStart,accessEnd,i/n);if(!pavement(u,v,accessY(v)))return null;}
 const roads=[[[0,accessStart],[0,roadV]], [[-apronHalf,roadV],[apronHalf,roadV]],[[-apronHalf,roadV],[-apronHalf,termV],[-termW/2-8,termV]],[[apronHalf,roadV],[apronHalf,termV],[termW/2+8,termV]]];
 const mapPaths=roads.map(l=>l.map(([u,v])=>p(u,v,localHeight(u,v))));
 const runwayPath=[p(-halfR,rv,grade(-halfR)),p(halfR,rv,grade(halfR))];
 const destination={id:spec.id,name:spec.name,...p(0,roadV,grade(0)),regional:true,regionType:'urban',builtAirport:true,arrivalY:grade(0)+6};
 const near=(x,z,r=0)=>{if(!boundsNear(bounds,x,z,r))return false;const{u,v}=uv(x,z);return nearRect(parcel,u,v,r)||v>=accessStart-r&&v<=accessEnd+r&&Math.abs(u)<accessHalf+r;};
 const roadNear=(x,z,r=0)=>{if(!boundsNear(bounds,x,z,r))return false;const{u,v}=uv(x,z);return surfaces.some(a=>nearRect(a,u,v,r))||v>=accessStart-r&&v<=accessEnd+r&&Math.abs(u)<accessHalf+r;};
 const nearestRoad=q=>{if(!roadNear(q.x,q.z,8))return null;const a=uv(q.x,q.z);let best=null;for(const path of mapPaths)for(let i=1;i<path.length;i++){const f=path[i-1],t=path[i],X=t.x-f.x,Z=t.z-f.z,l2=X*X+Z*Z,k=clamp(((q.x-f.x)*X+(q.z-f.z)*Z)/l2,0,1),x=f.x+X*k,z=f.z+Z*k,distance=Math.hypot(q.x-x,q.z-z);if(distance<12&&(!best||distance<best.distance))best={x,z,y:sample(x,z)?.y??grade(a.u),distance,yaw:Math.atan2(-X,-Z),road:spec.id,lane:{road:{kind:'collector'}}};}return best;};
 return {spec,cx,cz,dx,dz,nx,nz,p,uv,grade,parcel,bounds,surfaces,buildings,solid,notes:{primary,rv,taxi,roadV,termV,termW,termD,halfR,halfRW,apronHalf,accessHalf},accessStart,accessEnd,nodes,accessY,earth,sample,near,roadNear,nearestRoad,mapPaths,runwayPath,destination,stats:{probes,groundProbes,minClearance,maxCut,maxAccessGrade,slope,min,max,runway:spec.runway,width:spec.width,accessLength:accessL,roadTie:{...section},choice}};
}
export function planCountryAirfields(base,{west,east,railReserve,solidBounds=[]}={}){
 const sites=[];for(const s of AIRFIELD_SPECS){const route=s.route==='west'?west:east;if(!route?.sections?.length)continue;for(const c of s.choices){const site=makeSite(base,route,s,c,{railReserve,solidBounds:[...solidBounds,...sites.flatMap(q=>q.solid)]});if(site){sites.push(site);break;}}}
 const at=(x,z)=>sites.find(s=>boundsNear(s.bounds,x,z,0)),sample=(x,z)=>at(x,z)?.sample(x,z)||null,heightAt=(x,z)=>{const h=base.heightAt(x,z);return at(x,z)?.earth(x,z,h)??h;},near=(x,z,r=0)=>sites.some(s=>s.near(x,z,r)),roadNear=(x,z,r=0)=>sites.some(s=>s.roadNear(x,z,r));
 const profile={...base,heightAt,continentSample(x,z){const q=base.continentSample(x,z);return{...q,height:at(x,z)?.earth(x,z,q.height)??q.height};},roadAt(x,z,o){return sample(x,z)||base.roadAt?.(x,z,o)||null;},surfaceAt(x,z,o={}){const s=sample(x,z),q=base.surfaceAt(x,z,o);if(s&&(!finite(o.priorY)||Math.abs(s.y-o.priorY)<.75))return s;return q?.kind==='ground'?{...q,y:heightAt(x,z)}:q;},capitalDevelopmentNear:(x,z,r=0)=>near(x,z,r)||base.capitalDevelopmentNear?.(x,z,r),continentalRoadNear:(x,z,r=0)=>roadNear(x,z,r)||base.continentalRoadNear?.(x,z,r),groundMaterialAt:(x,z)=>sample(x,z)?.material||base.groundMaterialAt(x,z),placeFlight(p,c=2.6){const q=base.placeFlight(p,c),floor=Math.max(heightAt(p.x,p.z)+c,(sample(p.x,p.z)?.y??-Infinity)+c);const y=Math.max(q.y,floor);return{...q,y,height:Math.max(q.height??q.y,floor)}}};
 return {sites,profile,sample,near,roadNear,nearestRoad:p=>at(p.x,p.z)?.nearestRoad(p)||null,mapPaths:sites.flatMap(s=>s.mapPaths),runwayPaths:sites.map(s=>s.runwayPath),destinations:sites.map(s=>s.destination),nearObstacles:(x,z,r)=>sites.filter(s=>boundsNear(s.bounds,x,z,r)).flatMap(s=>s.solid.filter(b=>boundsNear(b,x,z,r)))};
}
function renderAirport(site){
 const {spec,p,grade,cx,cz,dx,dz,nx,nz,notes:N}=site,root=new T.Group(),baseY=grade(0);root.name='Physical airport '+spec.id;root.position.set(cx,baseY,cz);root.userData.airfield=site.stats;
 const batches=new Map(),materials=[],textures=[];
 const mat=(c,o={})=>{const a=new T.MeshStandardMaterial({color:c,roughness:.86,...o});materials.push(a);return a;};
 const tex=()=>{const n=128,a=new Uint8Array(n*n*4);let x=925831;for(let i=0;i<a.length;i+=4){x=Math.imul(x,1664525)+1013904223|0;const v=152+(x>>>27);a[i]=a[i+1]=a[i+2]=v;a[i+3]=255;}const t=new T.DataTexture(a,n,n);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;textures.push(t);return t;};
 const asphalt=mat(0x65696c,{map:tex()}),apron=mat(0x9b9c95,{map:tex()}),concrete=mat(0xb6b8b2),walkMat=mat(0xb6b8b2),paint=mat(0xf3edda),yellow=mat(0xfac44c),roof=mat(0x50616c,{metalness:.32}),wall=mat(0xabb8b9),steel=mat(0x73929f,{metalness:.35}),glass=mat(0x355b72,{roughness:.19,metalness:.28}),frame=mat(0x34474e),green=mat(0x4d7b5d),dark=mat(0x30343a),red=mat(0xbd504a),lamp=mat(0xffe5a4,{emissive:0xffe5a4,emissiveIntensity:.4});
 function put(g,m){let l=batches.get(m);if(!l)batches.set(m,l=[]);if(g.index){const n=g.toNonIndexed();g.dispose();g=n;}l.push(g);}
 function plane(u0,v0,u1,v1,m,raise=0,yfn=u=>grade(u)){
  const a=p(u0,v0,yfn(u0,v0)+raise),b=p(u1,v0,yfn(u1,v0)+raise),c=p(u0,v1,yfn(u0,v1)+raise),d=p(u1,v1,yfn(u1,v1)+raise),pos=[],uv=[];
  for(const tri of [[a,c,b],[b,c,d]]){const [q,r,s]=tri,normal=(r.z-q.z)*(s.x-q.x)-(r.x-q.x)*(s.z-q.z);for(const t of normal>=0?tri:[q,s,r]){pos.push(t.x-cx,t.y-baseY,t.z-cz);uv.push((t.x-cx)/4,(t.z-cz)/4);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();put(g,m);
 }
 for(const r of site.surfaces)plane(r.u0,r.v0,r.u1,r.v1,r.kind==='apron'||r.kind==='parking'?apron:r.kind==='walk'?walkMat:asphalt,r.kind==='walk'?.08:0);
 // Exact piecewise access profile between centreline and shoulders.
 for(let i=1;i<site.nodes.length;i++){const a=site.nodes[i-1],b=site.nodes[i];plane(-N.accessHalf,a.v,N.accessHalf,b.v,asphalt,0,(u,v)=>site.accessY(v));}
 const h=N.halfR,w=N.halfRW,v=N.rv;
 const standV=site.surfaces.find(q=>q.kind==='apron').v0+7;for(const k of [-1,1]){plane(9-2,standV+k*2-.10,9+2,standV+k*2+.10,yellow,.028);plane(9+k*2-.10,standV-2,9+k*2+.10,standV+2,yellow,.028);}plane(8.9,standV-1.5,9.1,standV+1.5,yellow,.028);
 for(const side of [-1,1])plane(-h,v+side*(w-.8)-.17,h,v+side*(w-.8)+.17,paint,.028);
 for(let u=-h+64;u<h-64;u+=36)plane(u,v-.24,Math.min(h-64,u+14),v+.24,paint,.027);
 for(const side of [-1,1])for(let i=0;i<(N.primary?8:5);i++){
  const k=(i+.5)/(N.primary?8:5)*(2*w-5)-w+2.5;
  const a=side<0?-h+18:h-37;plane(a,v+k-.7,a+19,v+k+.7,paint,.027);
 }
 for(const side of [-1,1]){const a=side*(h-90);plane(a-16,v-4.1,a+16,v-1.8,paint,.027);plane(a-16,v+1.8,a+16,v+4.1,paint,.027);}
 plane(-h+55,N.taxi-.16,h-55,N.taxi+.16,yellow,.028);
 for(const u of [-h+55,h-55])plane(u-.16,N.taxi,u+.16,v-w,yellow,.028);
 for(let v0=site.accessStart+5;v0<site.accessEnd-5;v0+=8)plane(-.065,v0,.065,Math.min(site.accessEnd,v0+3.4),paint,.024,(u,v)=>site.accessY(v));
 for(let u=-N.apronHalf+10;u<N.apronHalf-10;u+=8)plane(u,N.roadV-.06,u+3.8,N.roadV+.06,paint,.024);
 for(let u=-N.termW/2+1.8;u<=N.termW/2-1;u+=3.1){plane(u-.04,N.roadV+5.2,u+.04,N.roadV+10,paint,.026);}
 // Original terminal, tower & structural hangars. Batched detail layers
 // and bounded model ownership are released on streaming unload.
 const yaw=Math.atan2(-dz,dx),gpos=(u,v,y)=>{const q=p(u,v,y);return[q.x-cx,q.y-baseY,q.z-cz]};
 function box(u,v,y,w,h,d,m,ry=0,rx=0){const g=new T.BoxGeometry(w,h,d);if(rx)g.rotateX(rx);g.rotateY(yaw+ry);g.translate(...gpos(u,v,y));put(g,m);}
 function cylinder(u,v,y,r,h,m,segments=12){const g=new T.CylinderGeometry(r,r,h,segments);g.translate(...gpos(u,v,y));put(g,m);}
 for(const b of site.buildings){const {u,v,y,w,d,h}=b;
  box(u,v,y-.35,w+.3,.7,d+.3,concrete);box(u,v,y+h*.48,w,h*.96,d,b.kind==='hangar'?steel:wall);
  if(b.kind==='terminal'){
   box(u,v,y+h,w+.7,.45,d+.7,roof);box(u,v,y+h+.28,w*.96,.14,d*.9,concrete);
   for(const s of [-1,1]){for(let a=-w/2+2;a<w/2-1;a+=4.6){
    box(u+a,v+s*(d/2+.06),y+h*.52,4.18,h*.57,.11,glass);
    box(u+a-2.24,v+s*(d/2+.15),y+h*.53,.16,h*.67,.18,frame);
    box(u+a,v+s*(d/2+.18),y+h*.54,4.18,.12,.17,frame);
    box(u+a,v+s*(d/2+.12),y+.55,4.1,.32,.16,concrete);
   }for(let a=-d/2+2;a<d/2-1;a+=4.8)box(u+s*(w/2+.08),v+a,y+h*.55,.12,h*.54,4.26,glass);}
   for(const s of [-1,1]){box(u,v+s*(d/2+.12),y+3.2,w*.82,.24,.24,roof);box(u,v+s*(d/2+.15),y+1.53,5.9,2.9,.14,frame);box(u,v+s*(d/2+.24),y+1.58,5.45,2.63,.11,glass);}
   for(const k of [-.3,0,.3]){box(u+w*k,v,y+h+.64,5,1.08,3.1,steel);for(let i=-2;i<=2;i++)box(u+w*k+i*.78,v,y+h+1.21,.1,.08,2.8,frame);}
  }else if(b.kind==='tower'){
   for(const s of [-1,1])for(let k=1.8;k<h-4;k+=3.3){box(u,v+s*(d/2+.08),y+k,1.4,1.8,.15,glass);box(u+s*(w/2+.08),v,y+k,.15,1.8,1.4,glass);}
   box(u,v,y+h-2.5,w+.45,3.1,d+.45,glass);box(u,v,y+h-.8,w+.55,.38,d+.55,roof);
   for(const a of [-w*.43,0,w*.43])for(const s of [-1,1])box(u+a,v+s*(d/2+.3),y+h-2.5,.16,3.1,.15,frame);
   cylinder(u,v,y+h+.55,.13,1.4,frame);cylinder(u,v,y+h+1.35,.23,.23,red);
  }else{
   const rise=1.6,len=Math.hypot(d/2,rise),angle=Math.atan2(rise,d/2);
   for(const s of [-1,1])box(u,v+s*d/4,y+h+rise/2,w+.5,.2,len+.2,roof,0,s*angle*Math.sign(dx*nz-dz*nx));
   for(let a=-w/2+.7;a<w/2;a+=3.7){box(u+a,v+d/2+.11,y+h*.42,.15,h*.77,.14,frame);box(u+a+.9,v-d/2-.09,y+h*.75,2.9,1.3,.12,glass);}
   box(u,v+d/2+.15,y+h*.42,w*.66,h*.73,.13,frame);for(let k=.4;k<h*.73;k+=.4)box(u,v+d/2+.23,y+k,w*.65,.06,.06,steel);
  }
 }
 // Original place name signage, not a branded asset or external imagery.
 if(typeof document!=='undefined'){const cv=document.createElement('canvas');cv.width=1024;cv.height=128;const c=cv.getContext('2d');if(c){c.fillStyle='#203844';c.fillRect(0,0,1024,128);c.fillStyle='#fbf2dc';c.font='bold 64px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(spec.name.toUpperCase(),512,64,970);const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;textures.push(t);const sm=mat(0xffffff,{map:t});const b=site.buildings[0];for(const s of [-1,1]){const g=new T.PlaneGeometry(Math.min(32,b.w*.6),3.2),q=new T.Mesh(g,sm);q.position.set(...gpos(0,b.v+s*(b.d/2+.25),b.y+b.h*.87));q.rotation.y=Math.atan2(s*nx,s*nz);root.add(q);}}}
 for(const [m,geos] of batches){const g=mergeGeometries(geos);geos.forEach(q=>q.dispose());const q=new T.Mesh(g,m);q.receiveShadow=true;q.castShadow=false;q.name=(m===asphalt?'Airport physical paved surface':m===apron?'Airport concrete apron':'Airport detail batch');if(m===asphalt||m===apron)q.userData.trafficRoadSurface=true;if(m===walkMat)q.userData.trafficSidewalkSurface=true;root.add(q);}
 return {root,dispose(){root.removeFromParent();root.traverse(o=>o.geometry?.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}
export function createCountryAirfields(scene,options){
 const plan=planCountryAirfields(options.base,options),root=new T.Group(),mounted=new Map();root.name='AIR surveyed country airports';scene.add(root);root.userData.airfieldSummary=plan.sites.map(s=>({id:s.spec.id,x:s.cx,z:s.cz,destination:s.destination,stats:s.stats,roadPaths:s.mapPaths,runway:s.runwayPath,solid:s.solid}));
 function update(player){for(const s of plan.sites){const d=Math.hypot(player.x-s.cx,player.z-s.cz),live=mounted.get(s.spec.id),alt=Math.max(0,(player.y||0)-s.grade(0)),radius=Math.min(5000,Math.max(1600,s.spec.length*.7+950)+alt*.5);if(!live&&d<radius){const q=renderAirport(s);root.add(q.root);mounted.set(s.spec.id,q);}else if(live&&d>radius+450){live.dispose();mounted.delete(s.spec.id);}}}
 return {...plan,root,update,get mountedCount(){return mounted.size;},dispose(){for(const q of mounted.values())q.dispose();mounted.clear();root.removeFromParent();}};
}
