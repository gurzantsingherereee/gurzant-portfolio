// Photographic regional terrain: three verified CC0 original scans in padded
// atlases. The existing heightfield, vertex colours, coastline and snow hooks
// remain authoritative; no displacement, new geometry or extra draw pass.
import * as T from 'three';
const URLS=[new URL('./ground-photo/albedo.webp',import.meta.url).href,new URL('./ground-photo/normal.webp',import.meta.url).href,new URL('./ground-photo/arm.webp',import.meta.url).href];
const CODE=`
vec3 airGroundWeights(){
 float up=abs(inverseTransformDirection(normalize(vNormal),viewMatrix).y);
 float rock=smoothstep(.055,.24,1.-up);
 float grass=.5;
 #ifdef USE_COLOR
 // Keep existing biome hue, favour grass detail on visibly green ground.
 grass=smoothstep(-.015,.065,vColor.g-vColor.r);
 #endif
 return vec3(grass*(1.-rock),rock,(1.-grass)*(1.-rock));
}
vec2 airGroundWarp(vec2 uv){return uv+.13*sin(6.2831853*vec2(uv.y,uv.x)/5.);}
vec4 airGroundCell(sampler2D tex,vec2 q,vec2 cell,vec2 dx,vec2 dy){
 vec2 u=cell*.5+vec2(.0625)+fract(q)*.375;
 return textureGrad(tex,u,dx*.375,dy*.375);
}
vec4 airGroundSample(sampler2D tex,vec2 uv,vec4 neutral){
 vec2 q=airGroundWarp(uv);
 vec2 dx=dFdx(q),dy=dFdy(q);
 float footprint=max(length(dx),length(dy));
 // Distant mip fade avoids neighbouring cell bleed and saves far sampling.
 float visible=1.-smoothstep(.15,.42,footprint);
 if(visible<.002)return neutral;
 vec3 w=airGroundWeights();
 vec4 grass=airGroundCell(tex,q,vec2(0.,0.),dx,dy);
 vec4 rock=airGroundCell(tex,q*1.2+vec2(.31,.67),vec2(1.,0.),dx*1.2,dy*1.2);
 vec4 gravel=airGroundCell(tex,q*1.4+vec2(.71,.13),vec2(0.,1.),dx*1.4,dy*1.4);
 return mix(neutral,grass*w.x+rock*w.y+gravel*w.z,visible);
}
`;
export function decoratePhotographicGround(shader){
 let f=shader.fragmentShader;
 // vNormal is declared in normal_pars_fragment, vColor in color_pars_fragment;
 // inject after both declarations, not before their symbols exist.
 f=f.replace('void main() {',CODE+'\nvoid main() {');
 const replace=(chunk,sampler,uv,neutral)=>{
  f=f.replace('#include <'+chunk+'>',T.ShaderChunk[chunk]);
  f=f.replace(new RegExp('texture2D\\(\\s*'+sampler+'\\s*,\\s*'+uv+'\\s*\\)','g'),'airGroundSample('+sampler+','+uv+','+neutral+')');
 };
 replace('map_fragment','map','vMapUv','vec4(.50,.50,.49,1.)');
 replace('normal_fragment_maps','normalMap','vNormalMapUv','vec4(.5,.5,1.,1.)');
 replace('roughnessmap_fragment','roughnessMap','vRoughnessMapUv','vec4(1.,.88,0.,1.)');
 f=f.replace('#include <aomap_fragment>',T.ShaderChunk.aomap_fragment);
 // AO/roughness are the exact same packed sample and transform.
 f=f.replace(/texture2D\(\s*aoMap\s*,\s*vAoMapUv\s*\)\.r/g,'texelRoughness.r');
 shader.fragmentShader=f;
}
export function createPhotographicGround({repeat=5,notify=()=>{},load=undefined}={}){
 const textures=[],names=['AIR photo terrain albedo','AIR photo terrain GL normal','AIR photo terrain packed ARM'];
 let closed=false,status=typeof document==='undefined'&&!load?'fallback':'loading',material=null;
 const fetchMap=load??(url=>new T.TextureLoader().loadAsync(url));
 const ready=typeof document==='undefined'&&!load?Promise.resolve(false):Promise.allSettled(URLS.map(async(url,i)=>{
  const t=await fetchMap(url);if(closed){t.dispose();throw Error('closed')};
  textures[i]=t;t.name=names[i];t.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.repeat.set(repeat,repeat);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=2;t.needsUpdate=true;
  return t;
 })).then(r=>{
  if(closed)return false;
  if(r.some(x=>x.status==='rejected')){status='fallback';textures.forEach(t=>t.dispose());textures.length=0;notify(false);return false}
  status='ready';notify(true);return true;
 });
 function bind(m){if(material===m)return;material=m;const prev=m.onBeforeCompile,key=m.customProgramCacheKey;
  m.onBeforeCompile=function(s,r){prev?.call(this,s,r);if(status==='ready')decoratePhotographicGround(s)};
  m.customProgramCacheKey=function(){return (key?.call(this)||'')+'|air-ground-photo-v1-'+status};
 }
 return{ready,bind,get status(){return status},get maps(){return status==='ready'?textures:null},dispose(){closed=true;status='closed';textures.forEach(t=>t.dispose());textures.length=0}};
}
