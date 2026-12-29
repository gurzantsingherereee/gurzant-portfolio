// Exact physical meshes, actual shared source-art texture identity, low draw
// budget, disposal ownership and dancer-update cadence. No physical FPS claim.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
globalThis.document={createElement(tag){if(tag==='canvas')return {width:640,height:200,getContext:()=>({fillRect(){},fillText(){}})};throw Error('Unexpected decoder on room entry: '+tag)}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const [{buildInterior},{projects},{CAMPAIGN_PIXELS},{makePerson}]=await Promise.all(['interiors','projects','campaign-media','npc-characters'].map(n=>server.ssrLoadModule('/assets/drone/'+n+'.js')));
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:CAMPAIGN_PIXELS[p.id][0],height:CAMPAIGN_PIXELS[p.id][1]})]));
 const shared=new Set(textures.values()),logo=new T.Texture(),outside=makePerson('performer'),outsideGeo=outside.userData.character.mesh.geometry;
 let sharedReleased=0;outsideGeo.addEventListener('dispose',()=>sharedReleased++);for(const t of shared)t.addEventListener('dispose',()=>sharedReleased++);
 const budget={cafe:[13552,30,2,0],disco:[12918,30,2,2],music:[8162,27,0,0]},results=[];
 for(const type of Object.keys(budget)){
  const runs=[];
  for(let repeat=0;repeat<2;repeat++){
   const m=buildInterior(type,textures,logo);m.enterWalk();m.scene.updateMatrixWorld(true);
   const allG=new Set(),allM=new Set(),ownT=new Set(),faces=[],people=[];
   let meshes=0,triangles=0,lights=0,shadow=0;
   m.scene.traverse(o=>{
    if(o.isLight)lights++;
    if(o.userData.character?.animate){const c=o.userData.character,fn=c.animate.bind(c),a={count:0};c.animate=(...args)=>{a.count++;return fn(...args)};people.push(a)}
    if(o.isMesh){allG.add(o.geometry);for(const v of [].concat(o.material)){allM.add(v);if(shared.has(v.map))faces.push(v.map);else if(v.map)ownT.add(v.map)}meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;if(o.castShadow)shadow++}
   });
   const [triCap,drawCap,artCount,motion]=budget[type];assert(triangles<=triCap&&meshes<=drawCap,`${type} budget ${triangles}/${meshes}`);
   assert.equal(lights,2);assert.equal(shadow,0);assert.equal(faces.length,artCount);assert.equal(m.motionCount,motion);
   if(type==='disco')assert(!allG.has(outsideGeo),'room must never dispose shared outdoor rig');
   const released=new Set();for(const r of [...allG,...allM,...ownT])r.addEventListener('dispose',()=>released.add(r));
   for(let i=0;i<=100;i++)m.update(i*.01);
   const counts=people.map(p=>p.count);
   if(type==='disco'){assert.equal(people.length,3);assert.equal(counts.filter(n=>n===0).length,1);assert(counts.filter(n=>n>0).every(n=>n>=9&&n<=11),JSON.stringify(counts))}
   m.dispose();
   assert.equal(sharedReleased,0,'original map or outdoor source disposed');
   assert.equal(released.size,allG.size+allM.size+ownT.size,`${type} room resources not released`);
   runs.push({meshes,triangles,lights,originalArtworks:faces.length,motion,ownedRelease:released.size,dancerUpdates:counts,ownedMaps:ownT.size});
  }
  assert.deepEqual(runs[0],runs[1],type+' rebuild differs');results.push({type,...runs[0],repeatLoads:2});
 }
 console.log(JSON.stringify({results,sharedReleased,disposal:true,noNewDecoder:true}));
 textures.forEach(t=>t.dispose());logo.dispose();
}finally{await server.close()}
