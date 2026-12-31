import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
 CONTINENT_BOUNDS as B, CONTINENT_DESTINATIONS as sites, CONTINENT_ROADS as roads,
 CONTINENT_RAIL as rail, CONTINENT_RIVERS as rivers, CONTINENT_LAKES as lakes,
 CONTINENT_BRIDGE_SITES as bridges, CONTINENT_PALETTE, CONTINENT_CENSUS,
 continentBoundsContains,continentGeography,continentWater,continentDestination
} from '../assets/drone/continent-zoning.js';
test('2,720 × 2,800km planning envelope, capital origin, finite coordinates and census is net not sum',()=>{
 assert.ok(Math.abs(B.maxX-B.minX-2720000)<1e-6);
 assert.ok(Math.abs(B.maxZ-B.minZ-2800000)<1e-6);
 assert.equal(sites.length,25);
 assert.equal(CONTINENT_CENSUS,44500000);
 assert.ok(sites.reduce((n,s)=>n+(s.population||0),0)>CONTINENT_CENSUS);
 assert.deepEqual([sites[0].x,sites[0].z],[0,0]);
 assert.equal(sites[0].state,'existing-capital');
 assert.ok(sites.slice(1,-1).every(s=>s.state==='planned-geography'));
 assert.equal(sites.at(-1).state,'local-hamlet');
 assert.ok(continentBoundsContains(B.minX,B.minZ));
 assert.ok(continentBoundsContains(B.maxX,B.maxZ));
 assert.ok(!continentBoundsContains(B.maxX+1,B.maxZ));
 assert.ok(!continentBoundsContains(NaN,0));
});
test('all 25 unique destinations have valid dry arrival locations and matching region ids',()=>{
 assert.equal(new Set(sites.map(s=>s.id)).size,sites.length);
 for(const s of sites){
  assert.ok(continentBoundsContains(s.x,s.z),s.id);
  assert.equal(continentDestination(s.id),s);
  const g=continentGeography(s.x,s.z);
  assert.equal(g.regionId,s.id);
  assert.equal(g.isLand,true,s.id);
  assert.ok(g.waterDistance>0,s.id);
  assert.ok(g.color===CONTINENT_PALETTE[g.biome],s.id);
 }
 for(const s of sites.filter(s=>s.regionType==='coast')){
  assert.equal(continentGeography(s.x,s.z).biome,'coast');
  assert.ok(continentGeography(s.x,s.z).coastDistance<3600);
  assert.ok(Math.hypot(s.x-s.atlasX,s.z-s.atlasZ)>0);
 }
 assert.equal(continentDestination('missing'),null);
});
test('macro water uses consistent signed shore distance and tapered river widths',()=>{
 const outside=continentWater(B.maxX+50000,B.maxZ+50000);
 assert.equal(outside.kind,'ocean');assert.ok(outside.distance<0);
 const capital=continentWater(0,0);assert.equal(capital.kind,null);assert.ok(capital.distance>0);
 for(const l of lakes){
  const w=continentWater(l.x,l.z);
  assert.equal(w.kind,'lake');assert.ok(w.distance<0);assert.equal(w.id,l.id);
 }
 for(const r of rivers){
  const i=Math.floor(r.points.length/2),[x,z]=r.points[i],w=continentWater(x,z);
  assert.ok(w.kind==='river'||w.kind==='ocean',r.id);
  assert.ok(w.distance<=0,r.id);
  assert.ok(r.widthEnd>=r.widthStart,r.id);
 }
 assert.throws(()=>continentWater(NaN,0),TypeError);
});
test('roads form connected loops across all 25 places, every endpoint snaps exactly',()=>{
 assert.equal(roads.length,37);
 const adj=new Map(sites.map(s=>[s.id,new Set()]));
 for(const r of roads){
  assert.equal(r.state,'planned-corridor');
  const from=continentDestination(r.from),to=continentDestination(r.to);
  assert.ok(from&&to);assert.deepEqual(r.points[0],[from.x,from.z]);
  assert.deepEqual(r.points.at(-1),[to.x,to.z]);assert.ok(r.lengthMeters>0);
  adj.get(r.from).add(r.to);adj.get(r.to).add(r.from);
 }
 const seen=new Set(['capital']),q=['capital'];
 while(q.length)for(const id of adj.get(q.pop()))if(!seen.has(id)){seen.add(id);q.push(id);}
 assert.equal(seen.size,25);
 assert.ok([...adj.values()].every(s=>s.size>=2));
});
test('road/rail paths stay on land or cross rivers, no ocean/lake segment at 1km station spacing',()=>{
 let n=0;
 for(const r of [...roads,...rail]){
  for(let i=1;i<r.points.length;i++){
   const [ax,az]=r.points[i-1],[bx,bz]=r.points[i];
   const count=Math.ceil(Math.hypot(bx-ax,bz-az)/1000);
   for(let j=0;j<=count;j++){
    const x=ax+(bx-ax)*j/count,z=az+(bz-az)*j/count;
    const k=continentWater(x,z).kind;
    assert.notEqual(k,'ocean',r.id);assert.notEqual(k,'lake',r.id);n++;
   }
  }
 }
 assert.ok(n>10000);
 const main=rail[0];
 assert.equal(main.kind,'dual-track');
 for(const branch of rail.slice(1))assert.ok(main.points.some(p=>p[0]===branch.points[0][0]&&p[1]===branch.points[0][1]));
 assert.equal(bridges.length,24);
 assert.ok(bridges.every(b=>b.state==='planned-crossing'&&continentWater(b.x,b.z).kind==='river'));
});
test('deterministic classification and palette across representative map sample',()=>{
 const seen=new Set();
 for(let x=B.minX+10000;x<B.maxX;x+=25000)for(let z=B.minZ+10000;z<B.maxZ;z+=25000){
  const first=continentGeography(x,z),second=continentGeography(x,z);
  assert.deepEqual(first,second);
  assert.equal(first.isLand,!first.isWater);
  assert.equal(first.color,CONTINENT_PALETTE[first.biome]);
  seen.add(first.biome);
 }
 for(const t of ['forest','farmland','grassland','mountain','ocean','urban'])assert.ok(seen.has(t),t);
});
