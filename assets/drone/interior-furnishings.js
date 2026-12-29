// Original game-fiction architectural and furnishing kit. All textures are
// tiny deterministic in-code patterns; no imported photographs or copied rooms.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const PALETTES={
 gallery:{wall:'#ece8df',trim:'#a8a69a',floor:'#b4aaa0',ceiling:'#e9e5dc',wood:'#706456',accent:'#5c7169',fabric:'#a59c87'},
 studio:{wall:'#b8b4a8',trim:'#5b5c58',floor:'#827e72',ceiling:'#aaa89d',wood:'#7d5942',accent:'#b36b49',fabric:'#7e8984'},
 cafe:{wall:'#b58d6b',trim:'#765d42',floor:'#b9a286',ceiling:'#e4c69f',wood:'#7f4a2c',accent:'#576f4e',fabric:'#c9a478'},
 disco:{wall:'#282936',trim:'#3d3943',floor:'#35323c',ceiling:'#30303d',wood:'#484047',accent:'#51385f',fabric:'#483b56'},
 music:{wall:'#ac9580',trim:'#5b4a3d',floor:'#8f7462',ceiling:'#d7bd97',wood:'#74543d',accent:'#536667',fabric:'#a9a284'},
 office:{wall:'#e1dcd1',trim:'#9f9b92',floor:'#a9a297',ceiling:'#d9d9d1',wood:'#82654b',accent:'#525f66',fabric:'#9d9c91'}
};
function grainTexture(kind,colour){
 const size=96,arr=new Uint8Array(size*size*4);
 const rgb=new T.Color(colour).convertLinearToSRGB();
 // Seamless deterministic value noise: directional grain on wood, isotropic
 // stone clouds/speckle, restrained textile. No conspicuous repeated sine waves.
 function noise(u,v,a,b,seed){
  const X=u*a,Y=v*b,x=Math.floor(X),y=Math.floor(Y),fx=X-x,fy=Y-y,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
  const at=(i,j)=>{let h=Math.imul((i%a+a)%a+seed,374761393)^Math.imul((j%b+b)%b+seed*3,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296-.5};
  return T.MathUtils.lerp(T.MathUtils.lerp(at(x,y),at(x+1,y),sx),T.MathUtils.lerp(at(x,y+1),at(x+1,y+1),sx),sy);
 }
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=i/size,y=j/size,grain=noise(x,y,44,44,71);
  let v=1;
  if(kind==='wood'){
   v+=.115*noise(x+.024*noise(x,y,2,3,73),y,25,3,37)+.065*noise(x,y,48,5,81)+.06*grain;
  }else if(kind==='stone'){
   v+=.075*noise(x,y,5,5,97)+.050*noise(x,y,17,17,131)+.078*grain;
   if(i<1||j<1)v*=.81;
  }else v+=.06*grain+.06*noise(x,y,12,12,41);
  const k=(j*size+i)*4;arr[k]=T.MathUtils.clamp(rgb.r*255*v,0,255);arr[k+1]=T.MathUtils.clamp(rgb.g*255*v,0,255);arr[k+2]=T.MathUtils.clamp(rgb.b*255*v,0,255);arr[k+3]=255;
 }
 const t=new T.DataTexture(arr,size,size,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function furnishInterior({type,scene,mesh,box,cyl,own,theme=null}){
 const p=theme||PALETTES[type]||PALETTES.office,cache=new Map(),ceiling=type==='gallery'?4.3:type==='disco'?4.2:3.65;
 function material(color,roughness=.82,metalness=0){
  const key=[color,roughness,metalness].join(':');
  if(!cache.has(key))cache.set(key,new T.MeshStandardMaterial({color,roughness,metalness}));
  return cache.get(key);
 }
 function textured(kind,color,x=1,y=1){
  const key=[kind,color,x,y].join(':');if(cache.has(key))return cache.get(key);
  const t=grainTexture(kind,color);t.repeat.set(x,y);own.push(t);
  const m=new T.MeshStandardMaterial({map:t,roughness:kind==='stone'?.79:.86});m.userData.roomFinish=true;cache.set(key,m);return m;
 }
 const wood=textured('wood',p.wood,2.4,1.1),trim=material(p.trim),metal=material('#363e3d',.44,.35),brass=material('#af8753',.47,.46),
  cream=material('#dccebc',.84),fabric=textured('fabric',p.fabric,1.8,1.8),leaves=[material('#45704e'),material('#345a46'),material('#708356')];
 function rounded(x,y,z,w,h,d,m,r=.08,yaw=0){
  const o=mesh(new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.25,h*.25,d*.25)),m,x,y,z);o.rotation.y=yaw;return o;
 }
 function cylinder(x,y,z,rt,rb,h,m,n=14){return mesh(new T.CylinderGeometry(rt,rb,h,n),m,x,y,z)}
 function link(a,b,r,m){const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start),length=delta.length(),center=start.add(end).multiplyScalar(.5);
  const o=cylinder(center.x,center.y,center.z,r,r,length,m,8);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o;}
 function plant(x,z,r=.32,height=1.2){
  cylinder(x,.24,z,r*.91,r*.70,.48,material('#b39b7a'),16);cylinder(x,.49,z,r*.86,r*.86,.052,material('#5e4a3b'),16);
  for(let j=0;j<6;j++){
   const a=j*2.399963,y=.53+height*(.38+j%3*.24),dx=Math.cos(a)*r*.85,dz=Math.sin(a)*r*.85;link([x,.48,z],[x+dx,y,z+dz],.013,leaves[j%3]);
   const o=mesh(new T.SphereGeometry(1,8,5),leaves[j%3],x+dx,y,z+dz);o.scale.set(r*.43,height*.22,r*.22);o.rotation.set(Math.cos(a)*.55,a,Math.sin(a)*.6);
  }
 }
 function sofa(x,z,w=2.7,yaw=0,c=fabric){
  // Local furnishing components placed on a measured frame, never underfloor.
  const at=(u,v)=>[x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v];
  const part=(u,y,v,a,b,d,m,r=.08)=>{const [xx,zz]=at(u,v);return rounded(xx,y,zz,a,b,d,m,r,yaw)};
  part(0,.28,0,w,.36,.90,wood,.075);part(0,.47,.02,w-.22,.22,.76,c,.09);part(0,.83,-.38,w-.15,.62,.21,c,.09);
  for(const side of [-1,1]){part(side*(w/2-.11),.66,0,.23,.44,.84,c,.085);for(const d of [-.31,.31])part(side*(w/2-.22),.11,d,.10,.19,.10,metal,.02)}
  const n=Math.max(2,Math.round(w/1.05));for(let i=0;i<n;i++)part(-(w-.48)/2+(i+.5)*(w-.48)/n,.77,-.25,(w-.63)/n,.42,.18,c,.075);
 }
 function chair(x,z,yaw=0,c=fabric){
  const at=(u,v)=>[x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v];
  const [bx,bz]=at(0,-.236);rounded(x,.49,z,.53,.115,.55,c,.045,yaw);rounded(bx,.82,bz,.52,.43,.095,c,.045,yaw);
  for(const a of [-1,1])for(const d of [-1,1]){const [px,pz]=at(a*.207,d*.205),[qx,qz]=at(a*.245,d*.255);link([px,.46,pz],[qx,.025,qz],.022,metal)}
 }
 function table(x,z,r=.7,height=.75){
  cylinder(x,height-.045,z,r,r,.09,wood,24);cylinder(x,height*.44,z,.065,.095,height*.79,metal);cylinder(x,.055,z,r*.55,r*.62,.075,metal,20);
 }
 function mug(x,y,z,color='#d3c7ae'){
  const m=material(color,.54);cylinder(x,y+.063,z,.075,.060,.126,m,16);cylinder(x,y+.128,z,.059,.059,.006,material('#795638'),16);
  mesh(new T.TorusGeometry(.044,.010,5,12),m,x+.061,y+.066,z).rotation.y=Math.PI/2;
 }
 function rug(x,z,w,d,color){box(x,.021,z,w,.02,d,textured('fabric',color,7,8))}
 function emitter(color='#ffe4bc',intensity=.7){
  const key='lamp:'+color+':'+intensity;if(!cache.has(key))cache.set(key,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.55}));return cache.get(key)
 }
 function pendant(x,z,height=ceiling,color='#ffe2b7'){
  const y=height-.58;link([x,height-.02,z],[x,y+.16,z],.015,metal);cylinder(x,y,z,.26,.43,.27,metal,20);cylinder(x,y-.139,z,.36,.36,.028,emitter(color,.9),20);
 }
 const wallMat=material(p.wall,.95),floor=textured('stone',p.floor,12,13);
 scene.background=new T.Color(theme?.background||(type==='disco'?'#25202b':'#292b2a'));
 // Ceiling and tall skirting deliberately remain outside body collisions.
 box(0,-.105,-1.9,16,.21,16.55,floor);box(0,ceiling/2,-9.89,16,ceiling,.23,wallMat);
 for(const side of [-1,1]){
  box(side*7.91,ceiling/2,-1.9,.18,ceiling,16,wallMat);
  box(side*7.76,.11,-1.9,.10,.22,16,trim);box(side*7.76,ceiling-.12,-1.9,.16,.18,16,trim);
 }
 box(0,.11,-9.73,15.65,.22,.08,trim);box(0,ceiling+.045,-1.94,16,.09,16,material(p.ceiling));
 // Actual frame edges around the open entry rather than looking into void.
 for(const side of [-1,1])box(side*5.3,ceiling/2,6.1,5.22,ceiling,.22,wallMat);
 box(0,ceiling-.30,6.1,5.52,.60,.28,wallMat);
 if(type==='disco'){
  for(const x of [-5.9,5.9])box(x,ceiling-.15,-1.9,.13,.04,13,emitter(x<0?'#aa78cf':'#63a1bd',1));
 }else{
  // Slim dark track with low-brightness visible lenses; light sources are
  // capped separately at 2, independent of fixture count.
  for(const x of [-5.25,0,5.25]){
   box(x,ceiling-.09,-1.85,.085,.10,12.3,metal);
   for(const z of [-7.5,-3.8,-.10,3.6]){
    cylinder(x,ceiling-.18,z,.07,.09,.12,metal,8);mesh(new T.SphereGeometry(.072,8,5),emitter(),x,ceiling-.25,z).scale.y=.18;
   }
  }
  if(type==='cafe'||type==='music')for(const x of [-3.6,3.6])for(const z of [-4.7,1.5])pendant(x,z);
 }
 // Grounded ambient and two soft architectural pools; no additional shadow
 // passes or dozens of fragment light loops in the room. The visible fixtures
 // carry the same accent temperatures.
 const night=type==='disco',hemi=new T.HemisphereLight(theme?.hemiSky||(night?'#8c85af':'#f8e9d7'),theme?.hemiGround||(night?'#463348':'#737068'),theme?.hemi??(night?.57:1.24));
 // Downward broad beams illuminate genuine table/art surfaces, not the
 // ceiling immediately above point sources. No cone geometry or shadow pass.
 const key=new T.SpotLight(theme?.light||(night?'#f28d94':'#ffe3c0'),theme?.key??(night?24:38),16,1.05,.82,2),fill=new T.SpotLight(night?'#778edc':'#e8eef4',night?22:29,15,1.05,.78,2);
 key.position.set(-3.8,ceiling-.24,-4.85);key.target.position.set(-3.2,.65,-7.0);
 fill.position.set(4.15,ceiling-.24,1.3);fill.target.position.set(2.8,.65,-1.2);
 if(theme?.oneLight){key.position.set(0,ceiling-.24,-3.5);key.target.position.set(0,.45,-6.2);scene.add(hemi,key,key.target)}else scene.add(hemi,key,key.target,fill,fill.target);
 return{p,ceiling,mat:material,wood,metal,brass,fabric,cream,rounded,cylinder,link,plant,sofa,chair,table,mug,rug,pendant,emitter,textured};
}
