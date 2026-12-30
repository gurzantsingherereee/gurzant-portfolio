import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTINENT_BOUNDS as B, CONTINENT_COAST as coast, CONTINENT_RIVERS as rivers, CONTINENT_LAKES as lakes, CONTINENT_DESTINATIONS as sites, continentWater } from '../assets/drone/continent-zoning.js';
const sqDistance=(x,z,[ax,az],[bx,bz])=>{const dx=bx-ax,dz=bz-az,d=dx*dx+dz*dz,t=d?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/d)):0,tx=x-ax-dx*t,tz=z-az-dz*t;return tx*tx+tz*tz;};
function reference(x,z){
  let inside=false,minSq=Infinity;
  for(let i=0;i<coast.length;i++){const a=coast[i],b=coast[(i+1)%coast.length],[ax,az]=a,[bx,bz]=b;if(((az>z)!==(bz>z))&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;minSq=Math.min(minSq,sqDistance(x,z,a,b));}
  const coastDistance=Math.sqrt(minSq)*(inside?1:-1);
  let riverDistance=Infinity,riverShoreDistance=Infinity,rw=0,rid=null,rname=null;
  for(const r of rivers){const n=r.points.length-1;for(let i=0;i<n;i++){const w=r.widthStart+(r.widthEnd-r.widthStart)*(i+.5)/n,d=Math.sqrt(sqDistance(x,z,r.points[i],r.points[i+1])),edge=d-w*.5;riverDistance=Math.min(riverDistance,d);if(edge<riverShoreDistance){riverShoreDistance=edge;rw=w;rid=r.id;rname=r.name;}}}
  let lakeShoreDistance=Infinity,lw=0,lid=null,lname=null;for(const l of lakes){const q=Math.hypot((x-l.x)/l.rx,(z-l.z)/l.rz),edge=(q-1)*Math.min(l.rx,l.rz);if(edge<lakeShoreDistance){lakeShoreDistance=edge;lw=2*Math.min(l.rx,l.rz);lid=l.id;lname=l.name;}}
  const kind=!inside?'ocean':lakeShoreDistance<=0&&lakeShoreDistance<=riverShoreDistance?'lake':riverShoreDistance<=0?'river':null;
  return {kind,distance:Math.min(coastDistance,riverShoreDistance,lakeShoreDistance),width:kind==='lake'?lw:kind==='river'?rw:0,id:kind==='lake'?lid:kind==='river'?rid:null,name:kind==='lake'?lname:kind==='river'?rname:null,coastDistance,riverDistance,riverShoreDistance,lakeShoreDistance};
}
test('bounded water-distance acceleration exactly matches exhaustive original calculations across macro and capital grids, shorelines and sites',()=>{
 const check=(x,z)=>assert.deepEqual(continentWater(x,z),reference(x,z),`at ${x},${z}`);let n=0;const verify=(x,z)=>{check(x,z);n++;};
 const rng=(i)=>{let x=Math.imul(i^0x9e3779b9,0x85ebca6b);return ((x^(x>>>13))>>>0)/2**32;};
 for(let i=0;i<4000;i++)verify(B.minX+B.width*rng(i*2),B.minZ+B.depth*rng(i*2+1));
 for(let x=-2058;x<=2058;x+=28)for(let z=-2058;z<=2058;z+=28)verify(x,z);
 for(const s of sites)verify(s.x,s.z);
 for(const path of [coast,...rivers.map(r=>r.points)])for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];for(let j=0;j<=10;j++){const f=j/10,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;verify(x,z);verify(x+.001,z-.001);verify(x-500,z+500);}}
 assert.ok(n>25000);
});
