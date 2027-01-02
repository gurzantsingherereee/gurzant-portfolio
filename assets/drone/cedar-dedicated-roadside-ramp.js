// Isolated physical proof of the only successful roadside reconnaissance.
// No gameplay registration, train activation, or public map change.
import * as T from 'three';
const must=(v,m)=>{if(!v)throw Error(m)};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function buildInactiveRoadsideRamp(pilot,platforms,survey,{profile,roadSample,network,originMesh,eastMesh,revised,localSolids,airports}){
 const r=survey.results.find(q=>q.lane===0&&q.end==='west'),b=r?.best;
 must(b&&b.length>120&&b.length<122,'expected surveyed west roadside route');
 const p=platforms.platforms.find(q=>q.lane===0&&q.s.mid<500),pts=b.points,root=new T.Group(),geos=[],mats=[];
 root.name='INACTIVE supported west roadside access pilot';pilot.root.add(root);
 const mk=(c)=>{const m=new T.MeshStandardMaterial({color:c,side:T.DoubleSide});mats.push(m);return m};
 const stone=mk(0xa9a69b),steel=mk(0x37424a);
 const unit=new T.BoxGeometry(1,1,1);geos.push(unit);
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),rail=pilot.lanes.flatMap(l=>l.rows);
 const moving=o=>/passenger train|carriage coupler/i.test(o.kind||'');
 function blockers(x,z){return [...network.nearObstacles(x,z,2),...originMesh.nearObstacles(x,z,2),...eastMesh.nearObstacles(x,z,2),...revised.line.nearObstacles(x,z,2),...localSolids].filter(o=>o&&Number.isFinite(o.minX)&&!moving(o)&&x>o.minX-.12&&x<o.maxX+.12&&z>o.minZ-.12&&z<o.maxZ+.12)}
 const norm=(a,b)=>{const d=dist(a,b);must(d>0,'duplicate path vertex');return{x:(b.z-a.z)/d,z:-(b.x-a.x)/d}};
 const half=.68,rows=pts.map((v,i)=>{const a=norm(pts[Math.max(0,i-1)],pts[Math.max(1,i)]),q=norm(pts[Math.min(pts.length-2,i)],pts[Math.min(pts.length-1,i+1)]),dot=a.x*q.x+a.z*q.z,f=half/(1+dot);return{...v,ox:(a.x+q.x)*f,oz:(a.z+q.z)*f}});
 const side=(v,f,h=0)=>({x:v.x+v.ox*f,y:v.y+h,z:v.z+v.oz*f});
 const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,ox:a.ox+(b.ox-a.ox)*t,oz:a.oz+(b.oz-a.oz)*t});
 function mesh(v,m,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v.flatMap(a=>[a.x,a.y,a.z]),3));g.computeVertexNormals();g.computeBoundingSphere();geos.push(g);const o=new T.Mesh(g,m);o.name=name;root.add(o);return o}
 function band(lo,hi,h,name){const v=[];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],A=side(a,lo,h),B=side(a,hi,h),C=side(b,lo,h),D=side(b,hi,h);v.push(A,C,B,B,C,D)}return mesh(v,stone,name)}
 function wall(f,top,bottom,name,m=stone,accept=()=>true){const v=[];for(let i=1;i<rows.length;i++){if(!accept(i))continue;const a=rows[i-1],b=rows[i],A=side(a,f,top),B=side(a,f,bottom),C=side(b,f,top),D=side(b,f,bottom);v.push(A,B,C,C,B,D)}if(v.length)return mesh(v,m,name)}
 const box=(v,w,h,l,m,name)=>{const o=new T.Mesh(unit,m);o.name=name;o.position.set(v.x,v.y,v.z);o.scale.set(w,h,l);root.add(o);return o};
 try{
 let probes=0,minTerrainGap=Infinity,maxGrade=0,minRail=Infinity;
 for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],L=dist(a,b);maxGrade=Math.max(maxGrade,Math.abs(b.y-a.y)/L);for(let j=0;j<=2;j++)for(const f of [-1,-.5,0,.5,1]){const v=side(mix(a,b,j/2),f),h=profile.heightAt(v.x,v.z),nearStart=dist(v,pts[0])<2.25,nearEnd=dist(v,pts.at(-1))<2.25;
 must(!roadSample(v.x,v.z)&&!profile.waterAt(v.x,v.z,.25),'road or water intrusion '+JSON.stringify(v));
 must(!airports.some(a=>dist(a,v)<a.radius+8),'airport intrusion');must(nearStart||nearEnd||!network.reserve(v.x,v.z,.1),'existing reservation intrusion');
 const gap=rail.reduce((d,q)=>Math.min(d,dist(q,v)),Infinity);minRail=Math.min(minRail,gap);must(gap>=1.95,'dedicated track intrusion '+JSON.stringify({v,gap}));
 must(!blockers(v.x,v.z).some(o=>o.maxY>v.y+.06&&o.minY<v.y+2.2),'walk headroom conflict '+JSON.stringify(v));
 minTerrainGap=Math.min(minTerrainGap,v.y-h);must(v.y>=h-.012,'ramp surface below terrain '+JSON.stringify({v,h}));probes++;
 }}
 must(maxGrade<=.080001,'ramp grade');const deck=band(-1,1,0,'Physical sloping walking deck');band(-1,1,-.14,'Sloping slab underside');wall(-1,0,-.14,'Ramp fascia');wall(1,0,-.14,'Ramp fascia');
 const elevated=i=>dist(rows[i],pts[0])>3&&dist(rows[i-1],pts[0])>3&&Math.min(rows[i].y-profile.heightAt(rows[i].x,rows[i].z),rows[i-1].y-profile.heightAt(rows[i-1].x,rows[i-1].z))>.28;
 for(const f of [-.96,.96]){wall(f,1,.91,'Guard handrail',steel,elevated);wall(f,.55,.46,'Guard intermediate rail',steel,elevated)}
 let pierCount=0,footProbes=0,maxSupport=0,last=-Infinity,arc=0;const supports=[];
 for(let i=1;i<rows.length;i++){const v=rows[i];arc+=dist(v,rows[i-1]);if(arc-last<1.5||dist(v,pts[0])<3)continue;last=arc;
 const ground=profile.heightAt(v.x,v.z),top=v.y-.14,base=ground-.09,h=top-base;
 if(elevated(i))for(const f of [-.96,.96]){const u=side(v,f,.5);box(u,.07,1,.07,steel,'Guard post')}
 if(h<.08)continue;
 for(const dx of [-.16,0,.16])for(const dz of [-.16,0,.16]){const x=v.x+dx,z=v.z+dz;must(!roadSample(x,z)&&!profile.waterAt(x,z,.25)&&!network.reserve(x,z,.1),'footing reserve conflict');must(!blockers(x,z).some(o=>o.maxY>base&&o.minY<top),'footing solid conflict');footProbes++}
 must(h<3,'ramp pier too tall');const baseLow=Math.min(...[-.16,0,.16].flatMap(x=>[-.16,0,.16].map(z=>profile.heightAt(v.x+x,v.z+z))))-.09,ht=top-baseLow;
 const o=box({x:v.x,y:(top+baseLow)/2,z:v.z},.32,ht,.32,stone,'Ramp pier');supports.push({o,v,top});maxSupport=Math.max(maxSupport,ht);pierCount++;
 }
 root.updateMatrixWorld(true);let hits=0,maxError=0;
 function floor(x,z,y){ray.set(new T.Vector3(x,y+5,z),down);return ray.intersectObject(deck,false)[0]?.point.y??null}
 for(let i=1;i<rows.length;i++){const q=mix(rows[i-1],rows[i],.5);for(const f of [-.75,0,.75]){const v=side(q,f),y=floor(v.x,v.z,v.y);must(y!==null,'native ramp ray missed');maxError=Math.max(maxError,Math.abs(y-v.y));hits++}}
 must(maxError<.018,'native ramp mesh mismatch');
 for(const {o,v,top} of supports){ray.set(new T.Vector3(v.x,top+1,v.z),down);const hit=ray.intersectObject(o,false)[0];must(hit&&Math.abs(hit.point.y-top)<.004,'native support mismatch')}
 const start=pts[0],end=pts.at(-1);let joinPlatform=p.walkSurface(start.x,start.z),joinRamp=floor(start.x,start.z,start.y);must(joinPlatform!==null&&joinRamp!==null&&Math.abs(joinPlatform-joinRamp)<.015,'native platform/ramp seam absent '+JSON.stringify({joinPlatform,joinRamp}));
 const endGround=profile.heightAt(end.x,end.z),endWalk=floor(end.x,end.z,end.y);must(endWalk!==null&&Math.abs(endWalk-endGround)<.08,'terrain endpoint discontinuity');
 return {root,deck,floor,live:false,accessConnected:false,evidence:{length:b.length,probes,minTerrainGap,maxGrade,minRail,pierCount,footProbes,maxSupport,hits,maxError,joinPlatform,joinRamp,endGround,endWalk,notInterchange:true},dispose(){root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose())}};
 }catch(e){root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());throw e}
}
