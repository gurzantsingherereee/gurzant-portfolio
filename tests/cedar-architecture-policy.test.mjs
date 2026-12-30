import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';

test('Cedar architecture only enriches valid approved parcels: explicit roles, original IDs, uniform scale and one landmark', async()=>{
 const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
 try{
  const {prepareCedarArchitecturePlots}=await server.ssrLoadModule('/assets/drone/cedar-architecture.js');
  const fixture=[];
  for(let row=0;row<4;row++)for(let col=0;col<9;col++){
   const x=650+20*col,z=-1225+40*row,yaw=row%2===0?Math.PI:0,kind=['residential','retail','office'][col%3];
   fixture.push({id:'cedar-junction-policy-fixture-'+row+'-'+col,x,z,kind,yaw,bounds:{minX:x-8,maxX:x+8,minZ:z-9,maxZ:z+9}});
  }
  fixture.push({id:'reserved-park',x:680,z:-1200,kind:'park',yaw:0,bounds:{minX:660,maxX:700,minZ:-1220,maxZ:-1180}});
  const exact=structuredClone(fixture),out=prepareCedarArchitecturePlots(fixture);
  assert.deepEqual(fixture,exact,'authoritative road parcel objects untouched');
  assert.deepEqual(prepareCedarArchitecturePlots(fixture),out,'deterministic source enrichment');
  assert.equal(out.length,36);assert.equal(out.filter(p=>p.architectureModel==='EastBankCrown').length,1);
  assert.ok(new Set(out.map(p=>p.architectureModel)).size>=11,'distinct real named GLB variants');
  assert.ok(out.every(p=>p.architectureDistrict==='cedar-junction'&&p.civicLandscapeOwned&&p.architectureScale>.55&&p.architectureScale<=1.35));
  for(const p of out){const s=fixture.find(q=>q.id===p.id);assert.equal(s.kind,p.kind);assert.equal(s.x,p.x);assert.equal(s.z,p.z);assert.equal(s.yaw,p.yaw);assert.equal(s.bounds,p.bounds);}
 }finally{await server.close();}
});
