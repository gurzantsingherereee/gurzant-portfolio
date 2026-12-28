import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {roadRoutes,districtStreetRoutes,streetWidthAt,samplePath,downtownHighway,HIGHWAY_WIDTH,HIGHWAY_DEPTH} from '../assets/drone/traffic-paths.js';
import {profiledRoadRibbon} from '../assets/drone/road-ribbon.js';
import {streetJunctions,decorationSpans,isDecorationAllowed} from '../assets/drone/street-junctions.js';
import {AVENUE_HOUSES,avenueBounds} from '../assets/drone/avenue/layout.js';
import {OLD_BAZAAR_COLLIDERS} from '../assets/drone/bazaar/layout.js';
const boxes=JSON.parse(fs.readFileSync(new URL('../assets/drone/downtown/layout.json',import.meta.url))).colliders.map(([x,z,w,d,h])=>({minX:113+x-w/2,maxX:113+x+w/2,minZ:-90+z-d/2,maxZ:-90+z+d/2,minY:-.25,maxY:h-.25}));
const villas=AVENUE_HOUSES.map(h=>avenueBounds(h.x,h.z,8.8,8.1,5.3)),bazaar=OLD_BAZAAR_COLLIDERS.filter(b=>b.minY<2).map(b=>({...b,minZ:b.minZ-145,maxZ:b.maxZ-145}));
test('Full cross-section of actual Downtown/Bazaar and Palm road pavement clears every original building envelope',()=>{
 const routes=[...roadRoutes().map(r=>({...r,id:r.a.id+'-'+r.b.id,width:13.5})),...districtStreetRoutes(),{id:'deck',path:downtownHighway,width:HIGHWAY_WIDTH}];
 for(const r of routes)for(let d=0;d<=r.path.length;d+=.35){const p=samplePath(r.path,d),w=streetWidthAt(r,d);
  // Test left edge, right edge and whole paved cross-section instead of only route centerline.
  for(let f=-.5;f<=.501;f+=.1){const x=p.x+p.dz*w*f,z=p.z-p.dx*w*f;for(const b of [...boxes,...villas,...bazaar])assert(!(x>b.minX+.015&&x<b.maxX-.015&&z>b.minZ+.015&&z<b.maxZ-.015&&p.y-HIGHWAY_DEPTH<b.maxY&&p.y+.04>b.minY),r.id+' actual road edge at '+x+','+z)}
 }
});
test('Variable six-metre western choke has exact rendered width, gradual widening, and no painted curb through junction',()=>{
 const r=districtStreetRoutes().find(r=>r.id==='downtown-main-west'),p=r.path,g=profiledRoadRibbon(p,r.width,d=>streetWidthAt(r,d),0,.005,.035);
 for(let i=0;i<p.points.length;i++){const pos=g.attributes.position,w=Math.hypot(pos.getX(i*2)-pos.getX(i*2+1),pos.getZ(i*2)-pos.getZ(i*2+1));assert(Math.abs(w-streetWidthAt(r,p.cumulative[i]))<.001)}
 assert.equal(streetWidthAt(r,p.length),6);assert.equal(streetWidthAt(r,0),10);g.dispose();
 const junctions=streetJunctions();assert(junctions.length>12);assert(junctions.some(j=>Math.hypot(j.x-109,j.z+90)<.1));
 assert(!isDecorationAllowed(r,0,0,.12,true),'center paint stops before real central intersection');
 const base=roadRoutes().find(x=>x.a.id==='tech'&&x.b.id==='studio'),spans=decorationSpans(base,0,base.path.length,8,2.05);assert(spans.length>0);assert(spans.every(([a,b])=>b>a));
});
