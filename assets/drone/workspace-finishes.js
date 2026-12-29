// Original, procedural architectural finish pass for the existing fictional
// workspace rooms. No external material, copied floorplan, stock image or
// invented client work. All maps are bounded and created only on room entry.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const looks=Object.freeze({
 studio:{floor:'concrete',floorColor:'#8f8980',wall:'#c2bfb6',warm:'#ac704b',wood:'#80553a',fabric:'#717e78',trim:'#444b4b'},
 gallery:{floor:'terrazzo',floorColor:'#d4cbbb',wall:'#f0ebe3',warm:'#bb9870',wood:'#8e7962',fabric:'#b4a48b',trim:'#665e54'},
 'retail-demo':{floor:'tile',floorColor:'#ded5c8',wall:'#eaded0',warm:'#bd975e',wood:'#896749',fabric:'#a69f8e',trim:'#777064'},
 'office-bestor':{floor:'carpet',floorColor:'#88867c',wall:'#ddd9d0',warm:'#875c48',wood:'#927353',fabric:'#939e90',trim:'#445659'},
 'office-shftx':{floor:'carpet',floorColor:'#83898b',wall:'#dfe4e0',warm:'#6a7b80',wood:'#80674e',fabric:'#7a9496',trim:'#40545f'},
 'office-loveinstore':{floor:'carpet',floorColor:'#a39e8d',wall:'#eee6d7',warm:'#86764c',wood:'#9b7855',fabric:'#a29d8a',trim:'#565e4f'}
});
function hash(x,y,s=0){let h=Math.imul(x+s*73,374761393)^Math.imul(y+s*137,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function periodic(x,y,cx,cy,seed){
 const q=x*cx,r=y*cy,i=Math.floor(q),j=Math.floor(r),f=q-i,g=r-j,s=f*f*(3-2*f),t=g*g*(3-2*g);
 const at=(a,b)=>hash((a%cx+cx)%cx,(b%cy+cy)%cy,seed);
 return T.MathUtils.lerp(T.MathUtils.lerp(at(i,j),at(i+1,j),s),T.MathUtils.lerp(at(i,j+1),at(i+1,j+1),s),t)-.5;
}
function originalFinish(kind,hex){
 const size=192,data=new Uint8Array(size*size*4),base=new T.Color(hex).convertLinearToSRGB();
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=i/size,y=j/size,a=periodic(x,y,4,4,19),b=periodic(x,y,18,18,23),n=hash(i,j,41)-.5;
  let k=1+a*.09+b*.035+n*.026,warm=0;
  if(kind==='wood'){
   const u=x+.018*periodic(x,y,4,3,43),v=y;
   k=1+periodic(u,v,36,2,11)*.105+periodic(u,v,72,4,97)*.075+n*.045;
   const plank=Math.min(i%64,64-i%64);if(plank<2)k*=.94+plank*.025;
   warm=periodic(x,y,3,2,67)*.022;
  }else if(kind==='carpet'){
   const weave=(Math.sin(i*Math.PI*.5)*Math.sin(j*Math.PI*.5))*.026;
   k=1+b*.08+a*.07+weave+n*.055;
   // square modular carpet seams; texture repeats in world-space metres.
   if(i<2||j<2)k*=.96;
  }else if(kind==='terrazzo'){
   k=1+a*.08+n*.037;
   // Original deterministic sparse marble chips. Use bounded neighbourhood
   // lookup rather than a new geometry or 3D material per chip.
   const cx=Math.floor(i/9),cy=Math.floor(j/9);
   const dx=i-(cx*9+hash(cx,cy,81)*7+1),dy=j-(cy*9+hash(cx,cy,89)*7+1);
   const radius=1.2+hash(cx,cy,151)*1.7;
   if(Math.abs(dx)+Math.abs(dy)*.77<radius){k*=.65+hash(cx,cy,51)*.56;warm=(hash(cx,cy,71)-.5)*.055;}
  }else if(kind==='tile'){
   k=1+a*.09+b*.045+n*.018;
   const seam=Math.min(i,j,size-1-i,size-1-j);
   if(seam<2)k*=.82+seam*.08;
  }else if(kind==='cloth'){
   const weave=(Math.sin(i*Math.PI*.5)+Math.cos(j*Math.PI*.5))*.019;k=1+a*.08+weave+n*.036;
  }else if(kind==='acoustic'){
   k=1+a*.018+b*.022+n*.023;const dot=(i%12-5.5)**2+(j%12-5.5)**2;if(dot<1.5)k*=.82;
   if(i<2||j<2)k*=.86;
  }else if(kind==='plaster'){
   k=1+a*.045+b*.045+n*.024;
  }
  const q=(j*size+i)*4;data[q]=T.MathUtils.clamp(Math.round(base.r*255*k+warm*255),0,255);
  data[q+1]=T.MathUtils.clamp(Math.round(base.g*255*k+warm*95),0,255);
  data[q+2]=T.MathUtils.clamp(Math.round(base.b*255*k-warm*90),0,255);data[q+3]=255;
 }
 const tex=new T.DataTexture(data,size,size,T.RGBAFormat);tex.name='AIR original '+kind+' finish';tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=2;tex.needsUpdate=true;return tex;
}
function projectUv(mesh,period){
 mesh.updateMatrixWorld(true);
 const a=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal,uv=mesh.geometry.attributes.uv;
 const q=new T.Vector3(),normal=new T.Vector3(),mat=new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
 for(let i=0;i<a.count;i++){
  q.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
  normal.fromBufferAttribute(n,i).applyMatrix3(mat);
  const x=Math.abs(normal.x),y=Math.abs(normal.y),z=Math.abs(normal.z);
  if(y>=x&&y>=z)uv.setXY(i,q.x/period,q.z/period);
  else if(x>=z)uv.setXY(i,q.z/period,q.y/period);
  else uv.setXY(i,q.x/period,q.y/period);
 }
 uv.needsUpdate=true;
}
function swapMap(m,map,own){
 const old=m.map; if(old){const i=own.indexOf(old);if(i!==-1){own.splice(i,1);old.dispose();}}
 m.map=map;m.color.set('#ffffff');m.needsUpdate=true;own.push(map);
}
// Plain original design-workbench graphic. This is not a brand or a product
// screenshot: the real case work stays on the explicitly labelled wall art.
function workMonitor(own,accent){
 const w=160,h=96,data=new Uint8Array(w*h*4);
 const c=new T.Color(accent).convertLinearToSRGB();
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let r=47,g=50,b=51;
  if(y>86){r=35;g=39;b=40}
  else if(x<18||x>138){r=54;g=57;b=58;if((y%12===5||y%12===6)&&x%11>2){r=91;g=99;b=99}}
  else if(x>=27&&x<131&&y>=11&&y<78){
   r=225;g=222;b=211;
   if((x>33&&x<83&&y>20&&y<69)){const u=(x-33)/50,v=(y-20)/49;const inShape=(u-.50)**2+(v-.48)**2<.125;r=inShape?Math.round(c.r*208):194;g=inShape?Math.round(c.g*208):194;b=inShape?Math.round(c.b*208):179}
   if(x>91&&x<124&&y>60&&y<68){r=48;g=49;b=45}
   else if(x>91&&x<121&&y>48&&y<51){r=116;g=112;b=103}
   else if(x>91&&x<124&&y>41&&y<43){r=145;g=140;b=127}
   else if(x>91&&x<124&&y>25&&y<33){const i=Math.floor((x-92)/8);r=[58,170,203,129,70][i]??181;g=[83,123,175,145,97][i]??181;b=[78,87,131,128,104][i]??181}
  }
  const i=(y*w+x)*4;data[i]=r;data[i+1]=g;data[i+2]=b;data[i+3]=255;
 }
 const tex=new T.DataTexture(data,w,h);tex.name='Original fictional design-study screens';tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;own.push(tex);return new T.MeshBasicMaterial({map:tex,toneMapped:false});
}
export function polishWorkspace({type,scene,kit,own,box,mesh}){
 const p=looks[type];if(!p||!kit)return;
 const office=type.startsWith('office-'),ceiling=kit.ceiling;
 const oldMeshes=scene.children.filter(o=>o.isMesh);
 // Reuse existing proven physical shell and all collision-bearing furniture.
 const floor=oldMeshes.find(o=>Math.abs(o.position.y+.105)<.001&&o.geometry.parameters?.width===16);
 if(!floor)throw Error('Workspace shell floor missing');
 // The shell floor material is unique to this mesh. Reuse the object, avoid
 // an additional draw, and remove the old small pattern from owned resources.
 const fMap=originalFinish(p.floor,p.floorColor);swapMap(floor.material,fMap,own);floor.material.roughness=p.floor==='carpet'?.97:.82;
 projectUv(floor,p.floor==='tile'?1.2:p.floor==='carpet'?.62:1.35);
 // Shared shell paint: detailed subtle plaster, no normal map sampling.
 const shell=oldMeshes.find(o=>o.position.z===-9.89&&o.geometry.parameters?.width===16);
 if(shell){const m=shell.material;swapMap(m,originalFinish('plaster',p.wall),own);m.roughness=.96;m.userData.roomFinish=true;for(const o of oldMeshes)if(o.material===m)projectUv(o,2.1)}
 swapMap(kit.wood,originalFinish('wood',p.wood),own);kit.wood.roughness=.74;kit.wood.map.repeat.set(1.4,1);
 swapMap(kit.fabric,originalFinish('cloth',p.fabric),own);kit.fabric.roughness=.95;
 // The unlit ceiling previously rendered almost black. Use a low-energy
 // diffuse bounce approximation in the actual ceiling material, not a new
 // point light, post-process pass, or a screen-space brightening hack.
 const ceil=oldMeshes.find(o=>Math.abs(o.position.y-ceiling-.045)<.001&&o.geometry.parameters?.width===16);
 if(ceil){swapMap(ceil.material,originalFinish(office?'acoustic':'plaster',office?'#d3d5d0':'#e6e2d9'),own);ceil.material.roughness=.97;ceil.material.emissive.set('#bbb9aa');ceil.material.emissiveIntensity=.19;ceil.material.userData.roomFinish=true;projectUv(ceil,office?.61:2.2)}
 // World-scaled wood on the real tables and curved upholstery base avoids
 // the long stretched grain visible on the previous little boxes.
 for(const o of oldMeshes)if(o.material===kit.wood)projectUv(o,1.1);

 // Make light, metal and wall finishes harmonious. Existing two lights and
 // hemisphere retain their exact positions; no new shadow passes or loops.
 scene.traverse(o=>{
  if(o.isHemisphereLight){o.intensity=type==='gallery'||type==='retail-demo'?1.48:1.38;o.color.set('#f8f3e9');o.groundColor.set('#8b8881')}
  else if(o.isSpotLight){o.intensity*=.95;o.penumbra=.86}
 });
 const trim=kit.mat(p.trim,.62,.12),warm=kit.mat(p.warm,.60,.18);
 const strip=kit.emitter('#fff1d5',.7);
 // Architectural ceiling joins and uninterrupted indirect light strips.
 // All above head height or flush on existing walls, so no new floor islands.
 for(const side of [-1,1]){
  box(side*7.66,ceiling-.35,-1.95,.18,.14,15.30,trim);
  box(side*7.55,ceiling-.31,-1.95,.045,.048,15.23,strip);
  for(const z of [-7.95,-4.15,-.35,3.45]){
   // Thin vertical trim rhythm behind the existing side wall frames.
   box(side*7.79,ceiling*.50,z,.035,ceiling-.54,.05,warm);
  }
 }
 // A back-wall slatted frame, outside the actual art rectangle.
 for(const side of [-1,1]){
  for(let i=0;i<7;i++)box(side*(6.84+.12*i),ceiling/2,-9.70,.045,ceiling-.72,.035,warm);
 }
 // Suspended linear light fixtures, with the existing two real spotlights
 // retained. The emissive diffusers are actual pieces of geometry; all
 // are above the camera and use a single batched material.
 if(office||type==='studio'){
  for(const x of [-3.20,3.2])for(const z of [-6.55,-1.7,3.12]){
   box(x,ceiling-.15,z,1.98,.11,.24,trim);
   box(x,ceiling-.214,z,1.88,.022,.17,strip);
  }
 }else{
  for(const x of [-3.15,3.15])for(const z of [-5.35,.70]){
   box(x,ceiling-.10,z,2.70,.075,.20,trim);box(x,ceiling-.145,z,2.57,.014,.15,strip);
  }
 }
 if(type==='studio'||office){
  // Existing monitor faces are simple screens. Overwrite only their visible
  // surface with shared, fictional design diagrams; real campaigns unchanged.
  const screens=oldMeshes.filter(o=>{
   const g=o.geometry.parameters||{};
   return o.material?.isMeshStandardMaterial&&g.depth<.035&&g.width>.95&&g.width<1.09&&g.height>.45&&g.height<.61&&o.position.y<1.5&&o.position.y>1.1;
  });
  if(screens.length){
   const material=workMonitor(own,p.warm),geometries=[];
   for(const o of screens){const g=o.geometry.parameters,plane=new T.PlaneGeometry(g.width*.986,g.height*.986);plane.rotateY(o.rotation.y||0);plane.translate(o.position.x,o.position.y,o.position.z+g.depth/2+.004);geometries.push(plane)}
   const merged=mergeGeometries(geometries,false);geometries.forEach(g=>g.dispose());const m=new T.Mesh(merged,material);m.name='Original neutral workspace screen illustration';m.userData.visualOverlayOnly=true;scene.add(m);
  }
 }
 scene.userData.workspacePolish={version:'5B',floor:p.floor,source:'original procedural finish and architectural trim',newLights:0};
}
