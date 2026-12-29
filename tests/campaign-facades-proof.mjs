// Checks real files and real Three triangles in the integrated city. No screenshots,
// texture decode/colour calibration, production GPU render or frame-rate claim.
// node tests/campaign-facades-proof.mjs [--low|--high] [--evidence=path.json]
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createServer} from 'vite';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {panelTriangles,frontmostHost,gridVisibility} from './campaign-visibility-geometry.mjs';
const root=process.cwd(),args=process.argv.slice(2),tiers=args.includes('--low')?[true]:args.includes('--high')?[false]:[true,false];
const rounded=x=>Math.round(x*100)/100,xyz=p=>[p.x,p.y,p.z].map(rounded);
function nativeWebP(buffer){
 assert.equal(buffer.toString('ascii',0,4),'RIFF');assert.equal(buffer.toString('ascii',8,12),'WEBP');
 for(let pos=12;pos+8<=buffer.length;){const tag=buffer.toString('ascii',pos,pos+4),n=buffer.readUInt32LE(pos+4),p=pos+8;
  if(tag==='VP8X')return[1+buffer.readUIntLE(p+4,3),1+buffer.readUIntLE(p+7,3)];
  if(tag==='VP8 ')return[buffer.readUInt16LE(p+6)&0x3fff,buffer.readUInt16LE(p+8)&0x3fff];
  if(tag==='VP8L'){assert.equal(buffer[p],0x2f);const bits=buffer.readUInt32LE(p+1);return[1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];}
  pos=p+n+(n&1);
 }throw Error('No WebP dimension header');
}
function canvas(){const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(s){return{width:String(s).length*12}}};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}}
installGLTFTestTransport();
globalThis.document={createElement(tag){if(tag==='canvas')return canvas();if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const cache=await fs.mkdtemp(path.join(os.tmpdir(),'air-art-proof-'));
const server=await createServer({root,configFile:false,cacheDir:cache,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
const load=id=>server.ssrLoadModule('/assets/drone/'+id+'.js');
const fileHash=async f=>createHash('sha256').update(await fs.readFile(path.join(root,'assets/drone/planning',f+'.json'))).digest('hex');
const report={inputs:{graphSha256:await fileHash('organic-city-graph'),parcelsSha256:await fileHash('organic-architecture-data')},test:'Native WEBP headers; actual Three mesh/GLB triangle rays toward centre and all four artwork quarters (including parked street objects, tree GLBs and foliage); four reverse bracket rays to the assigned wall at street-eye views, not a browser render or FPS measurement.',catalog:[],portability:null,tiers:[]};
try{
 const [{projects,districtProjects},{createCampaignFacadePlanner,CAMPAIGN_SOURCE_PIXELS},{buildScene},{LAUNCH,DISTRICTS,CONTACT}]=await Promise.all(['projects','city-details','scene','flight'].map(load));
 const real=projects.filter(p=>p.image),missing=projects.filter(p=>!p.image),sizes=new Map();
 for(const item of real){const rel=decodeURIComponent(new URL(item.image,'https://air.test/').pathname);assert(rel.startsWith('/assets/'));const pixels=nativeWebP(await fs.readFile(path.resolve(root,'.'+rel)));assert.deepEqual(pixels,CAMPAIGN_SOURCE_PIXELS[item.id],item.id+' actual native WebP size differs');sizes.set(item.id,pixels);report.catalog.push({id:item.id,file:rel,pixels});}
 assert.equal(real.length,15);assert.deepEqual(missing.map(p=>p.id),['briefvora']);report.noImage=missing.map(p=>p.id);
 // Move and rotate a small measured frontage survey, including V3-style envelope at lot.corners.
 // Both rows get unique worlds; no inherited V2 routes/co-ordinates may enter the answer.
 function portable(tx,tz,rot){
  const c=Math.cos(rot),s=Math.sin(rot),w=(x,z)=>({x:tx+x*c-z*s,z:tz+x*s+z*c});
  const road={id:'survey-street',kind:'local',width:6,path:{points:[{...w(-5,0),y:0},{...w(100,0),y:0}]}};
  const build=(i,extra={})=>{const x=10+15*i,points=[[x-4,6],[x+4,6],[x+4,17],[x-4,17]].map(([x,z])=>w(x,z));
   const building={y:0,h:11,model:'survey-wall'};if(i%2)building.corners=points;
   return{id:'lot-'+i,row:0,zone:'food',road:road.id,frontage:w(x,0),corners:points,building,...extra};};
  const lots=[build(0),build(1),build(2,{row:1}),build(3,{id:'backlot-test'}),build(4,{road:'elevated'})];
  const graph={roads:[road,{...road,id:'elevated',kind:'expressway'}],anchors:[{id:'food',...w(0,0)}]};
  const planner=createCampaignFacadePlanner({graph,lots}),want=[...districtProjects.food.slice(0,2),missing[0]],r=planner.select('food',want);
  assert.deepEqual(r.missing,[]);assert.equal(r.mounts.length,2);assert.deepEqual(r.mounts.map(c=>c.lot),['lot-0','lot-1']);
  const noRoom=planner.select('food',districtProjects.food);assert.deepEqual(noRoom.missing.map(p=>p.id),[districtProjects.food[2].id]);
  const wall={minX:tx-150,maxX:tx+150,minZ:tz-150,maxZ:tz+150,minY:0,maxY:12};
  assert.equal(planner.select('food',want,[wall]).mounts.length,0,'recognize blocking geometry');
  return r.mounts;
 }
 const a=portable(0,0,0),b=portable(340,-175,Math.PI/2);
 for(let i=0;i<a.length;i++){assert(Math.abs(b[i].x-(340-a[i].z))<1e-7&&Math.abs(b[i].z-(-175+a[i].x))<1e-7);assert(Math.abs(b[i].nx+a[i].nz)<1e-7&&Math.abs(b[i].nz-a[i].nx)<1e-7);}
 report.portability='PASS: independent moved and rotated V3-shaped survey; street normals follow host; rear, elevated, occluded, no-image and scarce-parcel cases.';
 const roadPoint=(road,s)=>{const points=road.path?.points??road.points;let total=0;
  for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,k=Math.hypot(dx,dz);if(!k)continue;
   if(s<=total+k||i===points.length-1){const t=Math.max(0,Math.min(1,(s-total)/k));return{x:a.x+t*dx,z:a.z+t*dz,y:(a.y||0)+t*((b.y||0)-(a.y||0)),dx:dx/k,dz:dz/k};}total+=k;}
  throw Error('empty road '+road.id);};
 const staticRoots=(m,fullInfill)=>[
  fullInfill,m.transport?.group,m.organicTerrain?.ground,m.busBays?.root,m.streetDetails?.root,
  m.cityLife?.metroDetail?.repeatRoot?.parent,m.avenue?.root,m.greenery?.city?.root,m.greenery?.avenue?.root,
  ...['generic-tree-fallback-trunk','generic-tree-fallback-crown'].map(n=>m.scene.getObjectByName(n)),...m.cityDetails.chunks.values(),...m.cityLife.groups.values(),
  ...['old-bazaar-original-art','coastal-downtown-stage1'].map(n=>m.scene.getObjectByName(n))
 ].filter((x,i,all)=>x?.isObject3D&&all.indexOf(x)===i);
 for(const lite of tiers){
  const tier=lite?'Low':'High',textures=new Map(real.map(p=>{const t=new T.CanvasTexture(canvas());t.colorSpace=T.SRGBColorSpace;return[p.id,t]})),logo=new T.Texture({width:193,height:184});let m;
  const results=[],fullInfill=new T.Group(),ray=new T.Raycaster(),q=new T.Quaternion(),direction=new T.Vector3(),toward=new T.Vector3(),origin=new T.Vector3();
  try{
   m=buildScene(null,textures,logo,lite,{deferHDR:true});let clock=0;
   for(const zone of [LAUNCH,...DISTRICTS,CONTACT]){const state={x:zone.x,y:10,z:zone.z};m.camera.position.set(zone.x,11,zone.z+5);for(let n=0;n<3;n++)m.update(state,clock+=.15,m.camera);}
   const assets=await Promise.all([m.infill.ready,m.avenue.ready,m.streetDetails.ready,m.greenery.city.ready,m.greenery.avenue.ready]);assert(assets.every(Boolean),'actual building/street GLBs failed to parse');
   m.scene.updateMatrixWorld(true);
   // Re-use all immutable source transforms when runtime buckets are camera-limited.
   // This cannot pass by merely culling an obstructing off-camera facade in the proof.
   if(m.infill.forEachPlacementMesh){m.infill.forEachPlacementMesh((source,indices,matrices)=>{const proxy=new T.InstancedMesh(source.geometry,source.material,indices.length);proxy.name=source.name;proxy.userData.worldIndices=indices;proxy.matrixAutoUpdate=false;proxy.matrix.copy(source.matrixWorld);matrices.forEach((mat,i)=>proxy.setMatrixAt(i,mat));fullInfill.add(proxy);});fullInfill.updateMatrixWorld(true);}
   const roots=staticRoots(m,fullInfill.children.length?fullInfill:m.infill.root);
   const planner=m.cityDetails.campaignPlanner,roads=new Map(planner.graph.roads.map(r=>[r.id,r]));
   const mounts=m.cityDetails.campaignMounts;assert.deepEqual(m.cityDetails.campaignGaps,[],'unlocated original artwork');assert.deepEqual([...mounts.map(c=>c.id)].sort(),[...real.map(c=>c.id)].sort(),'unique native image coverage');
   assert.equal(new Set(mounts.map(c=>c.lot)).size,mounts.length,'same exact host parcel reused');
   for(const c of mounts){
    const face=c.face,world=face.getWorldPosition(new T.Vector3()),normal=new T.Vector3(0,0,1).applyQuaternion(face.getWorldQuaternion(q)),road=roads.get(c.road);assert(road,'mount not on rendered road');
    const [iw,ih]=sizes.get(c.id),ratio=iw/ih;const {width,height}=face.geometry.parameters;assert(Math.abs(width/height-ratio)<1e-7,c.id+' stretched native image');
    assert(face.material.map===textures.get(c.id)&&face.material.toneMapped===false&&face.material.fog===false);assert.equal(face.material.map.colorSpace,T.SRGBColorSpace);
    const uv=face.geometry.getAttribute('uv'),us=[],vs=[];for(let i=0;i<uv.count;i++){us.push(uv.getX(i));vs.push(uv.getY(i));}
    const du=Math.max(...us)-Math.min(...us),dv=Math.max(...vs)-Math.min(...vs);
    assert(Math.abs(du-Math.min(1,ratio))<1e-6&&Math.abs(dv-Math.min(1,1/ratio))<1e-6,c.id+' canvas stream clipped or wrong UV scale');
    // A painted rectangle in empty space is not a facade. Fire four rays back
    // toward the assigned original GLB; at least two attachment areas must hit
    // the intended host, not an anonymous backdrop or the new sign itself.
    const im=m.infillPlacements.findIndex(p=>p.model===c.model&&Math.abs(p.x-c.hostPose.x)<.001&&Math.abs(p.z-c.hostPose.z)<.001);
    assert(im>=0,'assigned GLB host not in active world: '+c.id);
    const geom=fullInfill.children.length?fullInfill:m.infill.root;
    const localList=m.infillPlacements.map((p,i)=>p.model===c.model?i:-1).filter(i=>i>=0);
    const host=panelTriangles(face,[geom],{filter:(o,i)=>o.name==='infill-'+c.model&&(o.userData.worldIndices||o.userData.placementIndices||localList)[i]===im,minZ:-4,maxZ:8,marginX:6,marginY:5});
    const clearance=frontmostHost(host,.025);assert(clearance.front<-.07,c.id+' host geometry pierces artwork: '+JSON.stringify(clearance));
    const eyes=[];for(const off of [-3,0,3]){const p=roadPoint(road,Math.max(.02,c.along+off));for(const y of [1.72,4.1]){const v=host.local(new T.Vector3(p.x,p.y+y,p.z));if(v.z>2&&v.z<22)eyes.push(v);}}
    assert(eyes.length>=3,c.id+' missing measured street viewpoints');
    const detailed=gridVisibility(host,eyes,{samples:17});assert(detailed.every(v=>v.blocked===0),c.id+' adjacent architecture covers actual screen: '+JSON.stringify(detailed));
    const backDistance=[];
    const backing=new T.Raycaster();for(const ux of [-.34,.34])for(const vy of [-.31,.31]){
      const site=face.localToWorld(new T.Vector3(width*ux,height*vy,0));backing.set(site,normal.clone().negate());backing.near=.012;backing.far=3.5;
      const h=backing.intersectObject(geom,true).find(hit=>hit.object.name==='infill-'+c.model&&(hit.object.userData.worldIndices||hit.object.userData.placementIndices||localList)[hit.instanceId]===im);
      backDistance.push(h?rounded(h.distance):null);
    }
    m.greenery.city.update(c.eye);m.greenery.avenue.update(c.eye);m.scene.updateMatrixWorld(true);
    // Refresh the CPU ray bounds for time-varying compacted instance slots.
    for(const group of [m.greenery.city.root,m.greenery.avenue.root,...['generic-tree-fallback-trunk','generic-tree-fallback-crown'].map(n=>m.scene.getObjectByName(n))])group?.traverse(o=>{if(o.isInstancedMesh&&o.count>0)o.computeBoundingSphere();});
    let sight=null,last=null;
    outer:for(const ds of [0,2,-2,4,-4,7,-7,10,-10,14,-14])for(const lateral of [0,1.1,-1.1]){
     const p=roadPoint(road,Math.max(.02,c.along+ds));origin.set(p.x+p.dz*lateral,p.y+1.72,p.z-p.dx*lateral);direction.subVectors(world,origin);const dist=direction.length();if(dist>34||dist<2)continue;direction.normalize();
     const dot=normal.dot(toward.copy(direction).multiplyScalar(-1));if(dot<.54)continue;ray.set(origin,direction);ray.near=.045;ray.far=dist-.14;
     const hit=ray.intersectObjects(roots,true)[0];if(hit){last=hit.object.name||hit.object.parent?.name||hit.object.type;continue;}
     let clearQuarters=0;
     for(const ux of [-.34,.34])for(const vy of [-.31,.31]){
      const target=face.localToWorld(new T.Vector3(ux*width,vy*height,0)),d3=target.sub(origin),len=d3.length();
      ray.set(origin,d3.normalize());ray.near=.045;ray.far=len-.14;
      if(!ray.intersectObjects(roots,true)[0])clearQuarters++;
     }
     if(clearQuarters<4){last='only '+clearQuarters+'/4 interior corners visible';continue;}
     sight={eye:xyz(origin),distance:rounded(dist),facing:rounded(dot),alongOffset:ds,laneOffset:lateral,clearInteriorQuarters:clearQuarters};break outer;
    }
    if(!sight)console.error('OCCLUDED',tier,c.id,c.lot,c.road,xyz(world),last);
    // The exact reported Night street must show both actual designs on the near
    // side of the foreground buildings, not exclusively from the old landing pad.
    // Sample complete source image rectangles at a common street, low flight and
    // mid-height follow-camera view through the real integrated scene.
    let nightApproaches=null;
    if(c.zone==='drinks'){
     assert.equal(c.road,'v3-local-023-025');assert(c.nz>.9&&c.z<7,c.id+' remains on the wrong (rear) frontage');
     assert(c.id==='28-black'?c.x<-139:c.x>-139,c.id+' unexpected left/right street composition');
     const full=panelTriangles(face,roots,{maxZ:16,minZ:-1,marginX:14,marginY:10,filter:o=>o!==face&&o.parent!==face.parent&&!o.material?.transparent&&!o.userData.campaignPoster});
     const approachWorld=[[c.eye.x,c.eye.y,c.eye.z],[-139,6.0,13.2],[-139,9.1,13.2]].map(a=>new T.Vector3(...a));
     nightApproaches=gridVisibility(full,approachWorld.map(v=>full.local(v)),{samples:11});
     for(const view of nightApproaches)assert(view.blocked/view.total<.06,c.id+' blocked creative in reported approach: '+JSON.stringify(view));
    }
    results.push({id:c.id,zone:c.zone,host:c.lot,road:c.road,displayMetres:[rounded(width),rounded(height)],target:xyz(world),hostClearance:rounded(-clearance.front),denseHostRays:detailed.reduce((n,v)=>n+v.total,0),backingDepths:backDistance,cantileverReach:rounded(c.mountDepth+.096),sight,nightApproaches});
    assert(backDistance.every(d=>d!==null&&d<=c.mountDepth+.096+.01),c.id+' cantilever fails to reach its actual assigned host: '+backDistance+' vs '+c.mountDepth);
   }
   const failures=results.filter(c=>!c.sight).map(c=>c.id);report.tiers.push({tier,existingImages:real.length,mounts:results.length,unobstructedStaticStreetSightlines:results.length-failures.length,results});
   console.log(tier,JSON.stringify({realImages:real.length,unobstructed:results.length-failures.length,failures}));assert.deepEqual(failures,[],tier+' faces hidden from the measured street');
  }finally{for(const child of fullInfill.children)child.dispose?.();fullInfill.clear();m?.dispose();logo.dispose();for(const t of textures.values())t.dispose();}
 }
 const save=args.find(a=>a.startsWith('--evidence='))?.slice(11);
 if(save){await fs.mkdir(path.dirname(path.resolve(save)),{recursive:true});await fs.writeFile(save,JSON.stringify(report,null,2)+'\n');console.log('Evidence written:',save);}
 console.log('PASS: original content and source dimensions, portable frontage survey, integrated geometry, native host bearing, static street sightlines and dense Night street/low-flight/mid-flight rectangles.');
}finally{await server.close();await fs.rm(cache,{recursive:true,force:true});}
