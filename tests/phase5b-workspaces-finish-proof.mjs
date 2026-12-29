// Actual scene, same shared campaign sources, repeated room enter/dispose.
// No simulated renderer or device FPS claim. Existing walk/visibility proof
// separately checks every actual original artwork and entire walkable area.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
globalThis.document={createElement(tag){if(tag==='canvas')return{width:640,height:200,getContext:()=>({fillRect(){},fillText(){}})};throw Error('No hidden decoder allowed: '+tag)}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {buildInterior}=await server.ssrLoadModule('/assets/drone/interiors.js');
 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const {CAMPAIGN_PIXELS}=await server.ssrLoadModule('/assets/drone/campaign-media.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:CAMPAIGN_PIXELS[p.id][0],height:CAMPAIGN_PIXELS[p.id][1]})]));
 const external=new Set(textures.values()),logo=new T.Texture({width:193,height:184});external.add(logo);
 let sharedDisposed=0;external.forEach(t=>t.addEventListener('dispose',()=>sharedDisposed++));
 const rows=[];
 for(const [id,floor,art,motion] of [['studio','concrete',9,1],['gallery','terrazzo',15,2],['retail-demo','tile',15,1],['office-bestor','carpet',1,0],['office-shftx','carpet',1,0],['office-loveinstore','carpet',2,0]]){
  const runs=[];
  for(let n=0;n<3;n++){
   const room=buildInterior(id,textures,logo);
   assert.equal(room.scene.userData.workspacePolish.floor,floor);
   assert.equal(room.scene.userData.workspacePolish.newLights,0);
   room.enterWalk();const pos=room.camera.position.clone();room.walkView(0,1.1);assert(room.camera.position.z<pos.z);
   // Preserve the exact approved Phase5A floor-cell count. The merged
   // decorative monitor faces must never make one giant invisible blocker.
   const approved={studio:2959,gallery:3436,'retail-demo':3424,'office-bestor':2806,'office-shftx':2910,'office-loveinstore':2922};
   let walkableCells=0;
   for(let x=0;x<59;x++)for(let z=0;z<62;z++)if(room.walkable(-7.25+x*.25,-9.25+z*.25))walkableCells++;
   assert.equal(walkableCells,approved[id],'approved physical walkable area changed '+id);
   const geometries=new Set(),materials=new Set(),ownTextures=new Set();
   let tris=0,draws=0,lights=0,artworks=0;
   room.scene.traverse(o=>{if(o.isLight)lights++;if(!o.isMesh)return;geometries.add(o.geometry);draws++;tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;
    for(const m of [].concat(o.material)){materials.add(m);if(external.has(m.map))artworks++;else if(m.map)ownTextures.add(m.map);assert(!o.castShadow);}
   });
   assert.equal(artworks,art);assert.equal(room.motionCount,motion);assert(lights===3);assert(tris<21000);assert(draws<=60);
   const bytes=[...ownTextures].reduce((sum,t)=>sum+(t.image?.data?.byteLength||0),0);
   let textureDisposes=0,geoDisposes=0,matDisposes=0;
   ownTextures.forEach(t=>t.addEventListener('dispose',()=>textureDisposes++));geometries.forEach(g=>g.addEventListener('dispose',()=>geoDisposes++));materials.forEach(m=>m.addEventListener('dispose',()=>matDisposes++));
   const count=[ownTextures.size,geometries.size,materials.size];
   room.update(1);room.dispose();
   assert.equal(textureDisposes,count[0],'private mounted textures not fully freed '+id);
   assert.equal(geoDisposes,count[1],'mounted geometry not fully freed '+id);
   assert.equal(matDisposes,count[2],'mounted materials not fully freed '+id);
   assert.equal(sharedDisposed,0,'external original project texture disposed by room '+id);
   runs.push({draws,tris,lights,artworks,motion,walkableCells,bytes,ownedTextures:count[0],geometry:count[1],materials:count[2]});
  }
  assert.deepEqual(runs[0],runs[1]);assert.deepEqual(runs[1],runs[2]);rows.push({id,repeatEntries:3,...runs[0]});
 }
 console.log(JSON.stringify(rows,null,2));console.log('PASS: actual 18 workspace builds and disposals; stable room-owned resource counts and shared campaign source lifetime');
 textures.forEach(t=>t.dispose());logo.dispose();
}finally{await server.close()}
