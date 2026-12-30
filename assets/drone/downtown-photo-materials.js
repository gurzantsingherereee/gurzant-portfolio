// Photographic CC0 masonry on existing Downtown surfaces only. These tiles are
// optimized derivatives of verified Poly Haven source photographs (see provenance).
// Background decode never delays entering Drone World, and procedural materials
// remain a working fallback on unsupported devices or missing maps.
import * as T from 'three';
import stoneColor from './downtown/photo-facade/stone-albedo.webp?url';
import stoneNormal from './downtown/photo-facade/stone-normal.webp?url';
import stoneARM from './downtown/photo-facade/stone-arm.webp?url';
import atlasColor from './downtown/photo-facade/boulevard-albedo.webp?url';
import atlasNormal from './downtown/photo-facade/boulevard-normal.webp?url';
import atlasARM from './downtown/photo-facade/boulevard-arm.webp?url';
const entries=[['stoneColor',stoneColor,true,false],['stoneNormal',stoneNormal,false,false],['stoneARM',stoneARM,false,false],['atlasColor',atlasColor,true,true],['atlasNormal',atlasNormal,false,true],['atlasARM',atlasARM,false,true]];
export async function decodeDowntownPhoto(url,srgb,atlas){
 const response=await fetch(url);if(!response.ok)throw Error('Downtown façade photo unavailable');
 const data=await createImageBitmap(await response.blob(),{imageOrientation:atlas?'none':'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none'});
 const expected=atlas?[1024,512]:[512,512];if(data.width!==expected[0]||data.height!==expected[1]){data.close?.();throw Error('Unexpected photo texture dimensions')}
 const tex=new T.Texture(data);tex.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;tex.flipY=false;tex.wrapS=tex.wrapT=atlas?T.ClampToEdgeWrapping:T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.anisotropy=atlas?4:2;tex.needsUpdate=true;
 if(!atlas)tex.repeat.set(.53,.53); // 2.71 m photographic source per tile, authored UV .7/m
 return tex;
}
export function createDowntownPhotoMaterials(host,boulevard,{tier='high',decode=typeof createImageBitmap==='function'?decodeDowntownPhoto:null}={}){
 let closed=false,enabled=true,activeTier=tier,textures=null,activeTextures=new Set();const materials=new Set(),original=new Map(),owned=new Set();
 host.traverse(o=>{if(o.isMesh&&o.geometry.hasAttribute('uv')&&o.material.userData.airFacadeFamily==='stone'&&!/curb|road|roof/i.test(o.material.name)){materials.add(o.material);original.set(o.material,{map:o.material.map,normal:o.material.normalMap,arm:o.material.roughnessMap,ao:o.material.aoMap});}});
 const stats={status:decode?'loading':'unsupported',materials:materials.size,textureCount:0,source:'Poly Haven CC0 concrete and brick photography'};
 function restore(){for(const m of materials){const p=original.get(m);m.map=p.map;m.normalMap=p.normal;m.roughnessMap=p.arm;m.aoMap=p.ao;m.roughness=1;m.normalScale.set(.22,.22);m.aoMapIntensity=.34;m.needsUpdate=true;}boulevard.setPhotoAtlas(null)}
 function apply(){if(closed||!textures||!enabled)return;const high=activeTier==='high',detail=activeTier!=='low';
  for(const m of materials){m.map=textures.stoneColor;m.normalMap=high?textures.stoneNormal:null;m.roughnessMap=detail?textures.stoneARM:null;m.aoMap=detail?textures.stoneARM:null;m.roughness=detail?1:.88;m.normalScale.set(.37,.37);m.aoMapIntensity=.47;m.needsUpdate=true;}
  boulevard.setPhotoAtlas({map:textures.atlasColor,normal:textures.atlasNormal,arm:textures.atlasARM});boulevard.setTier(activeTier);
  const wanted=new Set([textures.stoneColor,textures.atlasColor,textures.atlasARM,...(detail?[textures.stoneARM]:[]),...(high?[textures.stoneNormal,textures.atlasNormal]:[])]);for(const t of activeTextures)if(!wanted.has(t))t.dispose();for(const t of wanted)if(!activeTextures.has(t))t.needsUpdate=true;activeTextures=wanted;stats.status='mounted';stats.tier=activeTier;stats.textureCount=6;stats.boundTextures=wanted.size;
 }
 const ready=decode?Promise.allSettled(entries.map(async([id,url,srgb,atlas])=>{const tex=await decode(url,srgb,atlas);if(!tex?.isTexture)throw Error('Invalid façade photo texture');if(closed){tex.image?.close?.();tex.dispose();return null}owned.add(tex);return[id,tex]})).then(results=>{if(closed)return false;const complete=results.every(r=>r.status==='fulfilled'&&r.value);if(!complete){stats.status='fallback';owned.forEach(t=>{t.image?.close?.();t.dispose()});owned.clear();return false;}textures=Object.fromEntries(results.map(r=>r.value));apply();return true;}):Promise.resolve(false);
 return{ready,stats,setTier(v){activeTier=v;apply()},setEnabled(v){enabled=v;if(v)apply();else restore()},dispose(){closed=true;restore();owned.forEach(tex=>{tex.image?.close?.();tex.dispose()});owned.clear();textures=null}};
}
