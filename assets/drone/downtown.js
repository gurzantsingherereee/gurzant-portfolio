/* Stage 1 original coastal Downtown. The existing Downtown pad and panels remain authoritative.
 * Compressed binary GLB is fetched only inside Drone Mode; one asset per sample block. */
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import modelUrl from './downtown/downtown.glb.bin?url';
import sunsetUrl from './avenue/sunset_512.hdr?url';
import moonlightUrl from './avenue/moonlight_512.hdr?url';
import layout from './downtown/layout.json';
import {districtProjects} from './projects.js';
import {citySurface} from './surface-shaders.js';
import {aabb} from './collision.js';
import {removeLegacyHighway} from './transport.js';
export function downtownColliders(d){return layout.colliders.map(([x,z,w,depth,h])=>aabb(d.x+x,h/2-.25,d.z+z,w,h,depth))}
export function createDowntown(scene,textures,lite,d,waterMaterial,weather={value:0}){
 const root=new T.Group();root.name='coastal-downtown-stage1';root.position.set(d.x,-.25,d.z);scene.add(root);
 let closed=false;const owned=[],signs=[],materialMaps=[];
 // Keep the existing art safe and accurately fitted; higher-resolution source replaces the square stream when ready.
 for(const [id,x,z,y,w,h] of layout.billboards){
  const item=districtProjects.tech.find(p=>p.id===id),fallback=textures.get(id);
  const m=new T.MeshBasicMaterial({map:fallback||null,color:fallback?0xffffff:0x20292e,toneMapped:false,side:T.DoubleSide});
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m);mesh.position.set(x,y,z-.21);mesh.rotation.y=Math.PI;root.add(mesh);owned.push(mesh);signs.push(mesh);
  if(typeof Image!=='undefined'&&item?.image){const img=new Image();img.decoding='async';img.onload=()=>{if(closed)return;const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=lite?2:8;tex.needsUpdate=true;const a=img.naturalWidth/img.naturalHeight,aw=Math.min(w,h*a),ah=aw/a;mesh.geometry.dispose();mesh.geometry=new T.PlaneGeometry(aw,ah);m.map=tex;m.needsUpdate=true;materialMaps.push(tex)};img.src=item.image}
 }
 const ready=(async()=>{
  const response=await fetch(modelUrl);if(!response.ok)throw Error('Downtown GLB unavailable');
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const gltf=await new GLTFLoader().parseAsync(bytes,'');if(closed){gltf.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});return null}
  let removed=0;gltf.scene.traverse(o=>{if(!o.isMesh)return;if(waterMaterial)removed+=removeLegacyHighway(o,d);if(o.material.name==='weathered asphalt')o.userData.trafficRoadSurface=true;o.castShadow=!lite;o.receiveShadow=true;if(!lite){const kind=/asphalt|road/i.test(o.material.name)?'road':/concrete|stone|curb|limestone/i.test(o.material.name)?'concrete':/glass/i.test(o.material.name)?'glass':null;if(kind)citySurface(o.material,kind,weather)}if(waterMaterial){
   // Original baked distant skyline is decorative only; shift it beyond the playable north boundary
   // so the newly connected north frontage is not concealed by noncolliding towers.
   const pos=o.geometry.attributes.position;let changed=false;
   if(pos)for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);if(z<-49){pos.setZ(i,z-135);changed=true}
    else if(o.material.name!=='river water'&&x>25&&x<45&&z>-1&&z<7){pos.setZ(i,z+10);changed=true}}
   if(changed){pos.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere()}
  }if(o.material.name==='river water'&&waterMaterial){o.material.dispose();o.material=waterMaterial;o.castShadow=false;}});
  root.userData.legacyHighwayTrianglesRemoved=removed;root.add(gltf.scene);return root
 })();
 return{root,ready,dispose(){closed=true;root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material!==waterMaterial)o.material.dispose()}});materialMaps.forEach(t=>t.dispose())}};
}
export async function loadDowntownHDR(renderer,preset='sunset',{prepare=()=>true}={}){
 if(!renderer?.capabilities?.isWebGL2||!prepare())return null;
 const source=await new RGBELoader().loadAsync(preset==='night'?moonlightUrl:sunsetUrl);
 // A pending decode must not allocate a float render target after downgrade/Exit.
 if(!prepare()){source.dispose();return null}
 source.mapping=T.EquirectangularReflectionMapping;let gen;
 try{gen=new T.PMREMGenerator(renderer);const target=gen.fromEquirectangular(source);return{target,source,dispose(){target.dispose();source.dispose()}}}
 catch(e){source.dispose();throw e}
 finally{gen?.dispose()}
}
