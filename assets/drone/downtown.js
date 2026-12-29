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
import {buildStreetCampaign,DOWNTOWN_CAMPAIGN_MOUNTS,removeBakedCampaignFrames} from './campaign-board.js';
import {createFacadeMaterialKit} from './facade-materials.js';
import {citySurface} from './surface-shaders.js';
import {hdrSunDirection} from './sky-light.js';
import {aabb} from './collision.js';
import {removeLegacyHighway} from './transport.js';
export function downtownColliders(d){return layout.colliders.map(([x,z,w,depth,h])=>aabb(d.x+x,h/2-.25,d.z+z,w,h,depth))}
export function createDowntown(scene,textures,lite,d,waterMaterial,weather={value:0,detail:{value:lite?0:2}}){
 const root=new T.Group();root.name='coastal-downtown-stage1';root.position.set(d.x,-.25,d.z);scene.add(root);
 let closed=false;const materialMaps=[],facadeKit=createFacadeMaterialKit({tier:lite?'low':'high',detail:weather.detail});
 // The baked sign planes were shallow overlays interrupted by the tower's
 // mullions. Replace only their original substrate with a structural,
 // native-aspect frame mounted well beyond the projecting measured trim.
 for(const [id,x,z,y,w,h] of layout.billboards){
  const item=districtProjects.tech.find(p=>p.id===id);if(!item)continue;
  const board=buildStreetCampaign(item,textures.get(id),w,h,{supportDepth:1.8});
  const mount=DOWNTOWN_CAMPAIGN_MOUNTS[id];board.root.position.set(mount.x,y,mount.z);board.root.rotation.y=mount.yaw;root.add(board.root);
  if(typeof Image!=='undefined'&&item.image){const img=new Image();img.decoding='async';img.onload=()=>{if(closed||!img.naturalWidth||!img.naturalHeight)return;const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=lite?2:8;tex.needsUpdate=true;board.replaceTexture(tex);materialMaps.push(tex)};img.src=item.image}
 }
 const ready=(async()=>{
  const response=await fetch(modelUrl);if(!response.ok)throw Error('Downtown GLB unavailable');
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const gltf=await new GLTFLoader().parseAsync(bytes,'');if(closed){gltf.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});return null}
  facadeKit.apply(gltf.scene);let removed=0,bakedFrames=0;gltf.scene.traverse(o=>{if(!o.isMesh)return;bakedFrames+=removeBakedCampaignFrames(o,layout.billboards);
  // Four authored façade glazing materials were nearly mirror-smooth. A
  // modest roughness floor softens concentrated sun/HDR highlights without
  // changing diffuse colour, artist artwork, tone mapping or warm lit panes.
  if(o.material.isMeshStandardMaterial&&/^glass [0-3]$/.test(o.material.name))o.material.roughness=Math.max(.30,o.material.roughness);
  if(waterMaterial)removed+=removeLegacyHighway(o,d);if(o.material.name==='weathered asphalt')o.userData.trafficRoadSurface=true;o.castShadow=!lite;o.receiveShadow=true;{const kind=/asphalt|road/i.test(o.material.name)?'road':/concrete|stone|curb|limestone/i.test(o.material.name)?'concrete':/glass/i.test(o.material.name)?'glass':null;if(kind&&!o.material.userData.airFacadeFamily)citySurface(o.material,kind,weather)}if(waterMaterial){
   // Original baked distant skyline is decorative only; shift it beyond the playable north boundary
   // so the newly connected north frontage is not concealed by noncolliding towers.
   const pos=o.geometry.attributes.position;let changed=false;
   if(pos)for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);if(z<-49){pos.setZ(i,z-135);changed=true}
    else if(o.material.name!=='river water'&&x>25&&x<45&&z>-1&&z<7){pos.setZ(i,z+10);changed=true}}
   if(changed){pos.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere()}
  }if(o.material.name==='river water'&&waterMaterial){o.material.dispose();o.material=waterMaterial;o.castShadow=false;}});
  root.userData.legacyHighwayTrianglesRemoved=removed;root.userData.bakedCampaignFrameTrianglesRemoved=bakedFrames;root.add(gltf.scene);return root
 })();
 return{root,ready,get facadeMaterials(){return facadeKit.stats()},dispose(){closed=true;root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material!==waterMaterial)o.material.dispose()}});materialMaps.forEach(t=>t.dispose());facadeKit.dispose()}};
}
export async function loadDowntownHDR(renderer,preset='sunset',{prepare=()=>true}={}){
 if(!renderer?.capabilities?.isWebGL2||!prepare())return null;
 const source=await new RGBELoader().loadAsync(preset==='night'?moonlightUrl:sunsetUrl);
 // A pending decode must not allocate a float render target after downgrade/Exit.
 if(!prepare()){source.dispose();return null}
 source.mapping=T.EquirectangularReflectionMapping;let gen;
 try{gen=new T.PMREMGenerator(renderer);const target=gen.fromEquirectangular(source);return{target,source,sun:hdrSunDirection(source),dispose(){target.dispose();source.dispose()}}}
 catch(e){source.dispose();throw e}
 finally{gen?.dispose()}
}
