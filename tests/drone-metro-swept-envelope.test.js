import test from 'node:test';
import assert from 'node:assert/strict';
import {METRO_LOOP,METRO_TRACKS,METRO_STATIONS,METRO_SUPPORTS,METRO_ACCESS_PATHS,metroRoutes,metroRide,metroTrain,metroSample,metroWalkSurface} from '../assets/drone/metro-network.js';
import {DISTRICTS,LAUNCH,CONTACT} from '../assets/drone/flight.js';
const dot=(a,b)=>a.x*b.x+a.z*b.z;
const diff=(a,b)=>({x:a.x-b.x,z:a.z-b.z});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const around=p=>[{x:p.dx,z:p.dz},{x:p.dz,z:-p.dx}];
function carGap(a,b){const d=diff(a,b),[u,un]=around(a),[v,vn]=around(b);return Math.max(...[u,un,v,vn].map(axis=>Math.abs(dot(axis,d))-2.025*(Math.abs(dot(axis,u))+Math.abs(dot(axis,v)))-1.25*(Math.abs(dot(axis,un))+Math.abs(dot(axis,vn)))));}
test('8 unique stations; closed route joins and actual platform are straight',()=>{
 const routes=metroRoutes();assert.equal(routes.length,8);assert.equal(new Set(METRO_STATIONS.map(s=>s.zone)).size,8);
 for(let i=0;i<routes.length;i++)assert(dist(routes[i].end,routes[(i+1)%8].start)<.001);
 for(const s of METRO_STATIONS)for(const track of METRO_TRACKS)for(let d=-6.5;d<6.6;d+=.25){const p=metroSample(track.path,track.stops[s.index].along+d); assert(Math.abs(Math.abs((p.x-s.x)*s.dz-(p.z-s.z)*s.dx)-1.68)<.1,s.zone);}
});
test('no opposing train swept carriage collision; full actual box plus margin',()=>{
 const tracks=METRO_TRACKS.map(t=>Array.from({length:Math.ceil(t.path.length/.35)},(_,i)=>metroSample(t.path,i*.35)));
 let min=Infinity;const buckets=new Map(),key=(x,z)=>x+','+z;
 for(const p of tracks[1]){let k=key(Math.floor(p.x/6),Math.floor(p.z/6));if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(p);}
 for(const p of tracks[0]){const x=Math.floor(p.x/6),z=Math.floor(p.z/6);
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const q of buckets.get(key(x+a,z+b))||[])if(dist(p,q)<6)min=Math.min(min,carGap(p,q));}
 console.log('Conservative 4.05×2.50m carriage SAT separation:',min.toFixed(3));
 assert(min>.15);
});
test('all station stairs transition from street to accessible platform and actual footpath',()=>{
 for(const s of METRO_STATIONS){let prior=.08;for(let i=0;i<=34;i++){const along=s.accessDirection*(19-13*i/34),x=s.x+s.dz*s.side*5.15+s.dx*along,z=s.z-s.dx*s.side*5.15+s.dz*along;const q=metroWalkSurface(x,z,{priorY:prior});assert(q,s.zone);assert(q.y-prior<.5);prior=q.y;}
 const fp=METRO_ACCESS_PATHS[s.index];assert(dist(fp.start,s.access)<.001);assert(fp.path.length>0&&fp.path.length<18);}
});
test('84 audited supports, maximum span 27 metres; continuous ride and dwell',()=>{
 assert.equal(METRO_SUPPORTS.length,84);assert(Math.max(...METRO_SUPPORTS.map(s=>s.spanToNext))<27);assert(METRO_SUPPORTS.some(s=>s.kind==='portal'));
 for(const t of METRO_TRACKS)for(let k=0;k<250;k+=.63){const p=metroTrain(t,k);assert(p.y===5.75&&Number.isFinite(p.velocity));if(p.open)assert(p.velocity===0);}
 const all=[LAUNCH,...DISTRICTS,CONTACT];for(const a of all)for(const b of all)for(const t of [0,.5,1])assert(metroRide(a,b,t).position.every(Number.isFinite));
});
