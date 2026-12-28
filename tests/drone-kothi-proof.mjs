import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
import {Window} from 'happy-dom';
const win=new Window();globalThis.document=win.document;
win.HTMLCanvasElement.prototype.getContext=function(){return {fillRect(){},fillText(){}}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const {buildInterior}=await server.ssrLoadModule('/assets/drone/interiors.js');
 const {CAMPAIGN_PIXELS}=await server.ssrLoadModule('/assets/drone/campaign-media.js');
 const {KOTHI_ROOMS,KOTHI_DOORS}=await server.ssrLoadModule('/assets/drone/kothi-interior.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:CAMPAIGN_PIXELS[p.id]?.[0]||640,height:CAMPAIGN_PIXELS[p.id]?.[1]||640})]));
 const logo=new T.Texture({width:193,height:184});
 const home=buildInterior('house',textures,logo);home.enterWalk();
 assert.equal(home.rooms.length,5);assert.equal(home.motionCount,1);
 assert(home.walkable(home.camera.position.x,home.camera.position.z),'spawn on floor');
 // Check actual physical doorway clearance at each jamb opening and that adjacent
 // partition does block motion rather than a fake portal across a solid wall.
 for(const d of KOTHI_DOORS){assert(home.walkable(d.x,d.z),d.room+' doorway obstructed');assert(!home.walkable(d.x,d.z+1.39),d.room+' partition is missing');}
 const grid=.15,xmin=-7.35,zmin=-9.3,nx=Math.floor(14.7/grid)+1,nz=Math.floor(15.45/grid)+1;
 const at=(x,z)=>[Math.round((x-xmin)/grid),Math.round((z-zmin)/grid)];
 const good=(i,j)=>i>=0&&i<nx&&j>=0&&j<nz&&home.walkable(xmin+i*grid,zmin+j*grid);
 const start=at(home.camera.position.x,home.camera.position.z),queue=[start],seen=new Set([start.join(',')]);let head=0;
 while(head<queue.length){const [i,j]=queue[head++];for(const [a,b] of [[i-1,j],[i+1,j],[i,j-1],[i,j+1]]){const k=a+','+b;if(!seen.has(k)&&good(a,b)){seen.add(k);queue.push([a,b])}}}
 for(const room of KOTHI_ROOMS){const q=at(room.x,room.z);assert(seen.has(q.join(',')),room.name+' unreachable');console.log('Walk route reachable:',room.name)}
 // Exercise actual movement: enter both sides from hall, return to hall, avoid partition.
 home.walkView(0,7.8);const hall=home.camera.position.clone();assert(hall.z<-1.4&&hall.z>-2.5);home.walkView(-Math.PI/2,2.9);assert(home.camera.position.x<-2.7,'walk through kitchen doorway');home.walkView(Math.PI/2,2.9);assert(Math.abs(home.camera.position.x)<.2,'walk back into hall');home.walkView(Math.PI/2,2.9);assert(home.camera.position.x>2.7,'walk into independent studio');home.walkView(-Math.PI/2,2.9);
 home.walkView(0,4.7);assert(home.camera.position.z<-6.4&&home.camera.position.z>-7.1);home.walkView(-Math.PI/2,2.9);assert(home.camera.position.x<-2.7,'bedroom access');home.walkView(Math.PI/2,2.9);home.walkView(Math.PI/2,2.9);assert(home.camera.position.x>2.7,'guest bedroom access');
 const dog=home.scene.children.filter(o=>o.name==='Goldie · illustrative home figure');assert.equal(dog.length,1);
 assert(home.scene.children.some(o=>o.isMesh&&o.material.map===textures.get('bestor')),'real studio work shown');
 // Distinct original polished room assets, not image mockups or plain proxies.
 const floors=home.scene.children.filter(o=>o.name.startsWith('Kothi ')&&o.name.endsWith(' floor'));
 assert.equal(floors.length,6);assert(floors.every(o=>o.material.map?.isCanvasTexture&&o.material.bumpMap?.isCanvasTexture),'textured stone, ceramic and wood under actual feet');
 assert.equal(home.scene.children.filter(o=>o.isPointLight&&o.name==='House warm room illumination').length,4,'bounded local lights');
 assert(home.scene.children.filter(o=>o.name==='Original woven phulkari-inspired rug').length>=4);
 const frontNames=['Living display · actual Haldiram campaign','Desk monitor · original campaign still','Studio framed original work · khoob','Studio framed original work · bestor','Studio framed original work · newatoms'];
 home.scene.updateMatrixWorld(true);const ray=new T.Raycaster(),target=new T.Vector3(),normal=new T.Vector3(),direction=new T.Vector3();
 for(const [i,name] of frontNames.entries()){
  const face=home.scene.getObjectByName(name);assert(face?.isMesh,name);assert(face.material.map,name+' original source missing');
  const item=textures.get(i===0?'haldirams':i===1?'haldirams-motion':['khoob','bestor','newatoms'][i-2]);assert.equal(face.material.map,item);
  normal.set(0,0,1).transformDirection(face.matrixWorld);const center=face.getWorldPosition(new T.Vector3()),q=face.geometry.parameters;
  let sight=false;const candidates=i===0?[[3.2,3.7],[5.6,3.15],[4.2,4.2]]:[[3.0,-1.7],[3.4,-2.05],[4.5,-1.15],[4.0,-3.3],[5.9,-1.13]];
  for(const [x,z] of candidates){if(!home.walkable(x,z))continue;const eye=new T.Vector3(x,1.65,z);if(direction.subVectors(eye,center).dot(normal)<.3)continue;let clear=0;
   for(const a of [-.37,0,.37])for(const b of [-.37,0,.37]){target.set(a*q.width,b*q.height,0);face.localToWorld(target);direction.subVectors(target,eye);const d=direction.length();ray.set(eye,direction.normalize());ray.near=.025;ray.far=d-.009;
    if(!ray.intersectObjects(home.scene.children,true).some(h=>h.object.visible&&h.object!==face&&h.object.material?.transparent!==true))clear++}
   if(clear===9){sight=true;break}
  }
  assert(sight,name+' lacks unobstructed legitimate walking view');
 }
 let draws=0;home.scene.traverseVisible(o=>{if(o.isMesh)draws++});assert(draws<105,'original furniture batching draw budget');console.log('House actual textured rooms, four lights and five complete original artwork views verified; visible mesh draws:',draws);

 assert(!home.walkable(8.1,0)&&!home.walkable(0,-10),'cannot walk outside modeled floor');
 const draft=home.scene.children.length;home.dispose();logo.dispose();for(const m of textures.values())m.dispose();
 console.log('PASS: original kothi, five walkable rooms, four physical doorways, single decorative Goldie, source art, bounded collision; scene root objects:',draft);
}finally{await server.close();win.happyDOM.cancelAsync()}
