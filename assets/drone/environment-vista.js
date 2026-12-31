// Original cinematic vista art: bounded panorama, exact coast spline and
// geometry beyond the playable city. No copied game assets or additional draw passes.
import * as T from 'three';
import {coastX,coastZ,NORTH_REACH_BOUNDS} from './planning/organic-geography-v3.js';
import {MOUNTAIN_PLAY_BOUNDS} from './planning/mountain-geography.js';
const cumulusUrl=new URL('./environment/cumulus.webp',import.meta.url).href;
const mobileCumulusUrl=new URL('./environment/cumulus-mobile.webp',import.meta.url).href;
export const CLOUD_PANORAMA_SIZE=Object.freeze({width:1024,height:512});
export const MOBILE_CLOUD_PANORAMA_SIZE=Object.freeze({width:512,height:256,bytes:512*256*4});
export function loadCumulusPanorama(renderer,{lite=false}={}){
 if(!renderer?.capabilities?.isWebGL2)return Promise.resolve(null);
 return new T.TextureLoader().loadAsync(lite?mobileCumulusUrl:cumulusUrl).then(t=>{
  // RGB stores linear cloud illumination (not sRGB); alpha is coverage.
  t.name=lite?'AIR low-memory original cumulus panorama':'AIR original offline volumetric cumulus panorama';t.colorSpace=T.NoColorSpace;t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;
  // Avoid seam derivatives selecting a blurred atlas row.
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;
 });
}
export const COAST_LOOKUP=Object.freeze({lo:-450,span:900,valueLo:-400,valueSpan:920,size:1024});
export function createCoastLookup(){
 const {lo,span,valueLo,valueSpan,size}=COAST_LOOKUP,data=new Uint8Array(size*4);
 const quant=v=>Math.round(T.MathUtils.clamp((v-valueLo)/valueSpan,0,1)*65535);
 for(let i=0;i<size;i++){
  const at=lo+i/(size-1)*span,x=quant(coastX(at)),z=quant(coastZ(at));
  data.set([x>>8,x&255,z>>8,z&255],i*4);
 }
 const tex=new T.DataTexture(data,size,1,T.RGBAFormat,T.UnsignedByteType);tex.name='AIR exact spline coast location table';tex.colorSpace=T.NoColorSpace;tex.magFilter=tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.needsUpdate=true;
 return{texture:tex,bytes:data.byteLength};
}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const bump=(x,z,cx,cz,rx,rz,h)=>{const u=((x-cx)/rx)**2+((z-cz)/rz)**2;return h*Math.exp(-u*1.9)*(1-smooth((u-.72)/.9));};
const ridges=[
 // Two valley banks. World coords beyond playable upper x and lower z.
 [516,-163,148,148,119],[624,-66,180,125,98],[738,-185,144,148,138],
 [446,-55,102,120,74],[-39,-475,142,134,90],[93,-557,137,162,136],[185,-710,130,125,96],
 [455,-520,155,120,124],[608,-564,143,152,146],[747,-463,153,108,110]
];
import {tributaryDistance} from './planning/north-tributary-geography.js';
export function vistaElevation(profile,x,z){
 // The city remains physically unchanged. No mountain within gameplay region,
 // and no mountain over sea or river. Feather away from water and playable edge.
 const farNorth=profile.mountain?MOUNTAIN_PLAY_BOUNDS.minZ-32:-305;
 const distanceFromCity=Math.max(x-350,farNorth-z);
 if(distanceFromCity<=0||profile.waterAt(x,z))return 0;
 const dry=Math.min(profile.seaSigned(x,z),profile.riverSigned(x,z));if(dry<3)return 0;
 // The previous image-only mountains surrounded the old cutoff; they
 // lack collision and would occlude the newly playable river banks.
 // Retire their height only in the actual exploration corridor and blend
 // back to the original distant ridge outside. Real terrain is untouched.
 const rb=NORTH_REACH_BOUNDS;
 const reachDistance=Math.hypot(Math.max(rb.minX-55-x,0,x-rb.maxX-59),Math.max(rb.minZ-54-z,0,z-rb.maxZ-53));
 const reachFade=profile.inlet?Math.min(smooth(reachDistance/85),smooth((tributaryDistance(x,z)-16)/22)):1;
 const fade=smooth(distanceFromCity/50)*smooth((dry-3)/24)*reachFade;
 const extended=profile.mountain?ridges.map(v=>v[0]<350&&v[1]<-305?[v[0],v[1]-200,v[2],v[3],v[4]]:v):ridges;
 const broad=Math.pow(extended.reduce((acc,v)=>acc+Math.pow(bump(x,z,...v),5),0),.2);
 const gully=(.84+.09*Math.sin(x*.057+z*.027)+.07*Math.cos(z*.061-x*.031));
 return broad*fade*gully*(.82+.18*fade);
}
// Single merged, static far landscape mesh with subtle color variation along
// ridgeline and gullies, no extra shadow cost. All vertices start at the real
// terrain grade; water masking prevents visual mountains in navigable water.
export function createDistantVista(scene,profile,{lite=false}={}){
 const stride=lite?14:10,patches=profile.mountain?
  [{minX:350,maxX:820,minZ:-607,maxZ:145},{minX:-225,maxX:350,minZ:-820,maxZ:-607},{minX:350,maxX:820,minZ:-820,maxZ:-607}]:
  [{minX:350,maxX:820,minZ:-290,maxZ:145},{minX:-225,maxX:820,minZ:-820,maxZ:-305}];
 const pos=[],colors=[],indices=[],uv=[];
 const grass=new T.Color('#65774d'),forest=new T.Color('#3f634c'),rock=new T.Color('#89928a');
 let maxElevation=0;
 for(const q of patches){
  const nx=Math.ceil((q.maxX-q.minX)/stride),nz=Math.ceil((q.maxZ-q.minZ)/stride),offset=pos.length/3,heights=[];
  for(let iz=0;iz<=nz;iz++)for(let ix=0;ix<=nx;ix++){
   const x=q.minX+(q.maxX-q.minX)*ix/nx,z=q.minZ+(q.maxZ-q.minZ)*iz/nz,h=vistaElevation(profile,x,z),y=profile.heightAt(x,z)+h;
   heights.push(h);maxElevation=Math.max(h,maxElevation);pos.push(x,y-.06,z);uv.push(x/82,z/82);
   const n=.5+.5*Math.sin(x*.066+z*.031)*Math.cos(z*.072-x*.018),n2=.5+.5*Math.sin(z*.137+x*.106);
   const c=grass.clone().lerp(forest,smooth(n)*.79).lerp(rock,smooth((h-58)/70)*(.42+.35*n2));c.multiplyScalar(.89+.16*n2);colors.push(c.r,c.g,c.b);
  }
  for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){
   const a=iz*(nx+1)+ix,b=a+nx+1,k=[a,b,a+1,a+1,b,b+1];
   if(Math.max(...k.map(i=>heights[i]))<.22)continue;
   indices.push(...k.map(i=>offset+i));
  }
 }
 const size=128,pixels=new Uint8Array(size*size*4),hash=(x,y)=>{const a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a);};
 const band=(x,y,n)=>{const u=x/size*n,v=y/size*n,i=Math.floor(u),j=Math.floor(v),f=smooth(u-i),g=smooth(v-j),a=hash(i%n,j%n),b=hash((i+1)%n,j%n),c=hash(i%n,(j+1)%n),d=hash((i+1)%n,(j+1)%n);return (a+(b-a)*f)*(1-g)+(c+(d-c)*f)*g;};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const k=4*(y*size+x),n=.43*band(x,y,5)+.30*band(x,y,11)+.17*band(x,y,27)+.10*band(x,y,53),b=Math.round(177+78*n);
  pixels.set([b,Math.min(255,b+5),Math.max(0,b-8),255],k);
 }
 const map=new T.DataTexture(pixels,size,size,T.RGBAFormat,T.UnsignedByteType);map.name='Original distant forest and rock mottling';map.colorSpace=T.NoColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 const geo=new T.BufferGeometry();geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
 const mat=new T.MeshStandardMaterial({vertexColors:true,map,roughness:1,metalness:0});
 const mesh=new T.Mesh(geo,mat);mesh.name='AIR distant valley ridge panorama';mesh.castShadow=false;mesh.receiveShadow=false;scene.add(mesh);
 return{mesh,stats:{triangles:indices.length/3,vertices:pos.length/3,maxElevation},dispose(){mesh.removeFromParent();geo.dispose();mat.dispose();map.dispose()}};
}
