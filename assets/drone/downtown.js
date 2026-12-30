/* Stage 1 original coastal Downtown. The existing Downtown pad and panels remain authoritative.
 * Compressed binary GLB is fetched only inside Drone Mode; one asset per sample block. */
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {fetchGLB} from './asset-transport.js';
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
import {removeBakedHelipads} from './helipad-cleanup.js';
import {polishDowntownMaterial,createDowntownStreetfront} from './downtown-polish.js';
import {createStaticTriangleStream} from './static-triangle-stream.js';
import {createDowntownBoulevard} from './downtown-boulevard.js';
import {mountDowntownStreetFurniture,mountDowntownCurbTrees} from './downtown-street-furniture.js';
import {createDowntownCrossStreet} from './downtown-cross-street.js';
import {createDowntownPhotoMaterials} from './downtown-photo-materials.js';
import {projectWorldUV} from './road-materials.js';
// The original offline render contained 15 disconnected backdrop towers
// north of local z=-49. They are not valid playable lots. Remove their actual
// faces, rather than translate ghost buildings into another playable district.
export function stripBakedSkyline(geometry){
 const pos=geometry.attributes.position;if(!pos)return 0;
 const idx=geometry.index?.array||Array.from({length:pos.count},(_,i)=>i),keep=[];let removed=0;
 for(let i=0;i<idx.length;i+=3){const a=idx[i],b=idx[i+1],c=idx[i+2];if(pos.getZ(a)<-49&&pos.getZ(b)<-49&&pos.getZ(c)<-49)removed++;else keep.push(a,b,c);}
 if(removed){geometry.setIndex(keep);geometry.computeBoundingBox();geometry.computeBoundingSphere();}
 return removed;
}
export function downtownColliders(d){return layout.colliders.map(([x,z,w,depth,h])=>aabb(d.x+x,h/2-.25,d.z+z,w,h,depth))}
export function createDowntown(scene,textures,lite,d,waterMaterial,weather={value:0,detail:{value:lite?0:2}},{furniturePlan=null,registerFurniture=()=>{},sharedRoad=null,sharedPaving=null,greeneryAssets=null}={}){
 const root=new T.Group();root.name='coastal-downtown-stage1';root.position.set(d.x,-.25,d.z);scene.add(root);
 let closed=false,renderTier=lite?'low':'high',boulevard=null,streetFurniture=null,photoFacade=null,curbTrees=null,crossStreet=null;const renderStreams=[],materialMaps=[],campaignTextures=new Map(),facadeKit=createFacadeMaterialKit({tier:lite?'low':'high',detail:weather.detail});
 // The baked sign planes were shallow overlays interrupted by the tower's
 // mullions. Replace only their original substrate with a structural,
 // native-aspect frame mounted well beyond the projecting measured trim.
 for(const [id,x,z,y,w,h] of layout.billboards){
  const item=districtProjects.tech.find(p=>p.id===id);if(!item)continue;
  const board=buildStreetCampaign(item,textures.get(id),w,h,{supportDepth:1.8});
  const mount=DOWNTOWN_CAMPAIGN_MOUNTS[id];board.root.position.set(mount.x,y,mount.z);board.root.rotation.y=mount.yaw;root.add(board.root);
  if(typeof Image!=='undefined'&&item.image){const img=new Image();img.decoding='async';img.onload=()=>{if(closed||!img.naturalWidth||!img.naturalHeight)return;const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=lite?2:8;tex.needsUpdate=true;board.replaceTexture(tex);campaignTextures.set(id,tex);crossStreet?.replaceTexture(id,tex);materialMaps.push(tex)};img.src=item.image}
 }
 const ready=(async()=>{
  const bytes=await fetchGLB(modelUrl);
  const gltf=await new GLTFLoader().parseAsync(bytes,'');if(closed){gltf.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});return null}
  facadeKit.apply(gltf.scene);let removed=0,bakedFrames=0,skylineFaces=0,helipads=0;gltf.scene.traverse(o=>{if(!o.isMesh)return;helipads+=removeBakedHelipads(o);bakedFrames+=removeBakedCampaignFrames(o,layout.billboards);
  // Four authored façade glazing materials were nearly mirror-smooth. A
  // modest roughness floor softens concentrated sun/HDR highlights without
  // changing diffuse colour, artist artwork, tone mapping or warm lit panes.
  polishDowntownMaterial(o,layout);
  if(waterMaterial)removed+=removeLegacyHighway(o,d);if(o.material.name==='weathered asphalt')o.userData.trafficRoadSurface=true;o.castShadow=!lite;o.receiveShadow=true;{const kind=/asphalt|road/i.test(o.material.name)?'road':/concrete|stone|curb|limestone/i.test(o.material.name)?'concrete':/glass/i.test(o.material.name)?'glass':null;if(kind&&!o.material.userData.airFacadeFamily)citySurface(o.material,kind,weather)}if(waterMaterial){
   skylineFaces+=stripBakedSkyline(o.geometry);
   const pos=o.geometry.attributes.position;let changed=false;
   if(pos)for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);
    if(o.material.name!=='river water'&&x>25&&x<45&&z>-1&&z<7){pos.setZ(i,z+10);changed=true}}
   if(changed){pos.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere()}
  }
  if(o.material.name==='river water'&&waterMaterial){o.material.dispose();o.material=waterMaterial;o.castShadow=false;}
  else if((o.material.name==='weathered asphalt'&&sharedRoad)||(o.material.name==='curb'&&sharedPaving)){
   // Same verified CC0 asphalt and existing detailed paver textures as the
   // actual adjoining roadway. Keep original measured mesh and triangle
   // tags. Project by global metre coordinates so the city stays seamless.
   const isRoad=o.material.name==='weathered asphalt',tile=isRoad?4:2.4,src=o.material;
   projectWorldUV(o.geometry,tile);const uv=o.geometry.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+d.x/tile,uv.getY(i)+d.z/tile);
   uv.needsUpdate=true;o.material=isRoad?sharedRoad:sharedPaving;o.userData.downtownSharedSurface=isRoad?'road':'paving';src.dispose();
  }});
  root.userData.bakedSkylineTrianglesRemoved=skylineFaces;root.userData.roofHelipadTrianglesRemoved=helipads;root.userData.legacyHighwayTrianglesRemoved=removed;root.userData.bakedCampaignFrameTrianglesRemoved=bakedFrames;gltf.scene.name='original-downtown-glb-host';root.add(gltf.scene);root.add(createDowntownStreetfront(layout));
  boulevard=createDowntownBoulevard(layout,{tier:renderTier});root.add(boulevard.root);photoFacade=createDowntownPhotoMaterials(gltf.scene,boulevard,{tier:renderTier});root.userData.photographicFacade=photoFacade.stats;
  crossStreet=createDowntownCrossStreet(layout,boulevard,districtProjects.tech,textures,{tier:renderTier});root.add(crossStreet.root);for(const [id,tex] of campaignTextures)crossStreet.replaceTexture(id,tex);root.userData.crossStreet=crossStreet.stats;
  if(furniturePlan)try{streetFurniture=await mountDowntownStreetFurniture(root,gltf.scene,furniturePlan,{tier:renderTier,closed:()=>closed,register:registerFurniture});if(closed){streetFurniture?.dispose();return null}streetFurniture?.setTier(renderTier);root.userData.streetFurniture=streetFurniture?.stats??{sites:[],draws:0,triangles:0};}catch(error){root.userData.streetFurniture={error:String(error),sites:[],draws:0,triangles:0};}
  if(furniturePlan?.trees?.length&&greeneryAssets)try{curbTrees=await mountDowntownCurbTrees(root,gltf.scene,furniturePlan.trees,greeneryAssets,{tier:renderTier,closed:()=>closed,register:registerFurniture});if(closed){curbTrees?.dispose();return null}root.userData.curbTrees=curbTrees?.stats??{trees:0};}catch(error){root.userData.curbTrees={error:String(error),trees:0};}
  // Exact authored material and UV triangles; static partitions are built only
  // after all physical/geometry corrections, and never for transparent water.
  root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||(o.parent===boulevard.root||o.parent===crossStreet.root)||o.material===waterMaterial||o.material.transparent||o.material.alphaTest>0)return;const stream=createStaticTriangleStream(o,{tier:renderTier,size:16,minTriangles:1200});if(stream)renderStreams.push(stream);});return root
 })();
 return{root,ready,renderStreams,setRenderTier(tier){renderTier=tier;boulevard?.setTier(tier);photoFacade?.setTier(tier);streetFurniture?.setTier(tier);curbTrees?.setTier(tier);for(const s of renderStreams)s.setTier(tier)},restoreRenderStreams(){for(const s of renderStreams)s.restore()},get facadeMaterials(){return facadeKit.stats()},get photographicFacade(){return photoFacade},dispose(){closed=true;streetFurniture?.dispose();curbTrees?.dispose();crossStreet?.dispose();photoFacade?.dispose();boulevard?.dispose();root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material!==waterMaterial&&o.material!==sharedRoad&&o.material!==sharedPaving)o.material.dispose()}});materialMaps.forEach(t=>t.dispose());facadeKit.dispose()}};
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
