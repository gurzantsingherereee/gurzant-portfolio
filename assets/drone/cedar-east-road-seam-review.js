// Review-only native road-edge access: physical paved strip on the surveyed verge.
import * as T from 'three';
const must=(ok,m)=>{if(!ok)throw Error(m)},D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,ox:a.ox+(b.ox-a.ox)*t,oz:a.oz+(b.oz-a.oz)*t});
const side=(v,f,h=0)=>({x:v.x+v.ox*f,y:v.y+h,z:v.z+v.oz*f});
export function buildInactiveEastRoadSeam(pilot,native,extension,survey,{profile,roadSample,roadRoot,joinDeck=null,west=false}){
 must(!survey.live&&survey.best&&!extension.live,'specific approved survey candidate required');
 const root=new T.Group();root.name='INACTIVE supported '+(west?'west':'east')+' roadside pedestrian access';pilot.root.add(root);
 const geos=[],mats=[],sourceRows=survey.best.points,rows=sourceRows.filter((p,i)=>i===0||i===sourceRows.length-1||Math.hypot(p.ox,p.oz)>.70||!sourceRows.some((q,j)=>j!==i&&Math.hypot(q.ox,q.oz)>.70&&D(p,q)<.82)),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),stone=new T.MeshStandardMaterial({color:0xb5afa4,side:T.DoubleSide}),steel=new T.MeshStandardMaterial({color:0x44525a,side:T.DoubleSide});mats.push(stone,steel);
 const box=new T.BoxGeometry(1,1,1);geos.push(box);
 function mesh(v,m,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v.flatMap(p=>[p.x,p.y,p.z]),3));g.computeVertexNormals();g.computeBoundingSphere();geos.push(g);const o=new T.Mesh(g,m);o.name=name;root.add(o);return o}
 function beam(a,b,w,m,name){const o=new T.Mesh(box,m),v=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z);o.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());o.scale.set(w,v.length(),w);o.name=name;root.add(o);return o}
 if(west){
  // Native short overlap with the existing ramp's actual toe. The two
  // centerlines differ slightly in bearing, so verify the common mesh floor.
  const a=rows[0],b=rows[1],d=D(a,b),q=mix(a,b,-.16/d);
  const y=native.floor(joinDeck,q.x,q.z,a.y);
  must(y!==null&&Math.abs(y-a.y)<.04,'west overlap lacks existing ramp floor');
  rows.unshift({...q,y});
 }
 const v=[],under=[],rails=[],piers=[],target=rows.at(-1);
 try{
 for(let i=1;i<rows.length;i++){
  const a=rows[i-1],b=rows[i],A=side(a,-1),B=side(a,1),C=side(b,-1),E=side(b,1),f=[A,C,B,B,C,E];v.push(...f);under.push(...f.map(p=>({...p,y:p.y-.10})));
  for(const k of [-1,1]){
   const A=side(a,k),B=side(b,k);mesh([A,{...A,y:A.y-.1},B,B,{...A,y:A.y-.1},{...B,y:B.y-.1}],stone,'Roadside walkway fascia');
   // Leave both low-level arrival mouths clear. Real guards protect the low raised middle segment.
   if(D(a,rows[0])>.85&&D(b,target)>.65&&Math.max(A.y-profile.heightAt(A.x,A.z),B.y-profile.heightAt(B.x,B.z))>.25){
    for(const h of [.5,1.05])rails.push(beam({...A,y:A.y+h},{...B,y:B.y+h},.07,steel,'Roadside handrail'));
   }
  }
 }
 const deck=mesh(v,stone,'Physical east roadside sloped floor'),soffit=mesh(under,stone,'Roadside walking deck underside');
 let along=0,last=-Infinity;for(let i=1;i<rows.length-1;i++){
  const p=rows[i];along+=D(p,rows[i-1]);if(along-last<.65||D(p,target)<.5||D(p,rows[0])<.4)continue;last=along;
  const h=profile.heightAt(p.x,p.z),top=p.y-.1;if(top-h<.06)continue;
  for(const x of [-.12,0,.12])for(const z of [-.12,0,.12])must(!roadSample(p.x+x,p.z+z)&&!profile.waterAt(p.x+x,p.z+z,.25),'pier crosses roadway');
  piers.push(beam({x:p.x,y:h-.08,z:p.z},{x:p.x,y:top,z:p.z},.20,stone,'Roadside grounded pier'));
 }
 root.updateMatrixWorld(true);roadRoot.updateMatrixWorld(true);
 const physical=[];roadRoot.traverse(o=>{if(o.userData?.trafficRoadSurface||west&&o.userData?.trafficSidewalkSurface)physical.push(o)});must(physical.length,'actual streamed road mesh must be loaded');
 let rays=0,roadRays=0,maxError=0,maxRoadError=0,terrainGap=Infinity,maxCenterGrade=0;
 function triY(x,z,a,b,c){const det=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(det)<1e-10)return null;const u=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/det,w=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/det;return u>=-1e-7&&w>=-1e-7&&u+w<=1+1e-7?u*a.y+w*b.y+(1-u-w)*c.y:null}
 for(let i=1;i<rows.length;i++)for(const t of [.15,.5,.85])for(const f of [-.85,-.42,0,.42,.85]){
  const q=side(mix(rows[i-1],rows[i],t),f),y=native.floor(deck,q.x,q.z,q.y);must(y!==null,'walkway native floor missing');const a=rows[i-1],b=rows[i],A=side(a,-1),B=side(a,1),C=side(b,-1),E=side(b,1),expected=[triY(q.x,q.z,A,C,B),triY(q.x,q.z,B,C,E)].filter(Number.isFinite);must(expected.length,'native triangle point outside miter');maxError=Math.max(maxError,Math.min(...expected.map(h=>Math.abs(y-h))));rays++;if(f===0&&(!west||i>1))maxCenterGrade=Math.max(maxCenterGrade,Math.abs(b.y-a.y)/D(a,b));
  const h=profile.heightAt(q.x,q.z),r=roadSample(q.x,q.z);terrainGap=Math.min(terrainGap,y-h);must(y>=h-.02,'native strip buried');
  if(r){const center=mix(rows[i-1],rows[i],t),last=rows.at(-2),d=D(last,target),dx=(target.x-last.x)/d,dz=(target.z-last.z)/d;must(D(center,target)<.34&&!roadSample(q.x-dx*.22,q.z-dz*.22),'walkway crosses road before seam '+JSON.stringify({q,center}));ray.set(new T.Vector3(q.x,r.y+2,q.z),down);const hit=ray.intersectObjects(physical,false)[0];must(hit,'native country asphalt absent');maxRoadError=Math.max(maxRoadError,Math.abs(hit.point.y-y));roadRays++;}
 }
 // Verify actual road and deck overlap near endpoint, not a cloned analytical plane.
 for(const f of [-.4,0,.4]){
  const q=side(mix(rows.at(-2),target,.96),f),r=roadSample(q.x,q.z);if(!r)continue;
  const y=native.floor(deck,q.x,q.z,q.y);ray.set(new T.Vector3(q.x,r.y+2,q.z),down);const hit=ray.intersectObjects(physical,false)[0];must(hit&&y!==null,'native road-to-deck seam absent');maxRoadError=Math.max(maxRoadError,Math.abs(hit.point.y-y));roadRays++;
 }
 must(roadRays>=3&&maxRoadError<.04&&maxError<.01,'road seam mismatch '+JSON.stringify({roadRays,maxRoadError,maxError}));
 // Actual lower landing meets the road approach at the same surveyed point.
 const p=mix(rows[0],rows[1],west?.5:.2),landingY=native.floor(joinDeck||extension.tower.landing,p.x,p.z,p.y),startY=native.floor(deck,p.x,p.z,p.y);
 must(landingY!==null&&startY!==null&&Math.abs(landingY-startY)<.025,'lower landing-to-road strip seam '+JSON.stringify({p,landingY,startY}));
 return{root,deck,soffit,rows,piers,rails,live:false,accessConnected:false,evidence:{length:survey.best.length,maxGrade:survey.best.maxGrade,rays,roadRays,maxError,maxRoadError,terrainGap,maxCenterGrade,piers:piers.length,landingGap:Math.abs(landingY-startY)},dispose(){root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose())}};
 }catch(e){root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());throw e}
}
