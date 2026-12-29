// All distances here are local metres. The road itself belongs to the shared
// mountain graph, so the pedestrian, road and flight queries see the same cut.
import * as T from 'three';
import {projects} from './projects.js';
export function makeAircraft(){
 const root=new T.Group(),white=new T.MeshStandardMaterial({color:0xf2f0df}),ink=new T.MeshStandardMaterial({color:0x163448}),orange=new T.MeshStandardMaterial({color:0xf75b29});
 function part(geo,mat,x,y,z,w,h,d){const o=new T.Mesh(geo,mat);o.scale.set(w,h,d);o.position.set(x,y,z);root.add(o);return o}
 const ball=new T.SphereGeometry(1,18,12),cube=new T.BoxGeometry();
 part(ball,white,0,0,0,.87,.92,6.6);
 part(ball,ink,0,.42,-4.5,.68,.48,1.4);
 part(cube,orange,0,1.12,5,.16,2.4,1.6).rotation.x=.36;
 for(const s of [-1,1]){
  part(cube,white,3.45*s,-.14,.48,6.9,.18,1.47).rotation.y=-s*.24;
  part(cube,orange,6.68*s,.12,1.27,.12,.69,1.27).rotation.z=-s*.2;
  part(cube,ink,1.57*s,.3,5.2,3.12,.15,.97).rotation.y=-s*.32;
  part(ball,ink,2.74*s,-.69,-.31,.52,.5,1.49);
  for(let i=0;i<10;i++)part(ball,ink,s*.81*Math.sqrt(1-((i*.64-3)/6.6)**2),.26,i*.64-3,.075,.12,.16)
 }
 return root
}
export function createSkyPark(scene,colliders,terrain,beach){
 const root=new T.Group();root.name='North ridge / airport and recreation';scene.add(root);
 const B=7.12,stone=0xe8dbbc,ink=0x173744,orange=0xe9642c,teal=0x21b4b4,gold=0xffbc45;
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,8,6),cyl=new T.CylinderGeometry(1,1,1,12),mat=new T.MeshStandardMaterial({roughness:.8});
 const cache=new Map(),batches=[],loaded=[],screens=[],animated=[],geometry=new Set([cube,ball,cyl]),materials=new Set([mat]);
 const tmp=new T.Object3D();
 function group(x,y,z,range){
  const g=new T.Group();g.position.set(x,y,z);g.userData.range=range;root.add(g);return g
 }
 function mesh(g,geo,m,x,y,z){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);materials.add(m);geometry.add(geo);return o
 }
 function shape(g,type,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const key=g.uuid+type.uuid;if(!cache.has(key))cache.set(key,{g,type,parts:[]});
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();
  cache.get(key).parts.push([tmp.matrix.clone(),new T.Color(c)])
 }
 function block(g,c,x,y,z,w,h,d,solid=false){
  shape(g,cube,c,x,y,z,w,h,d);
  if(solid)obstacle(g,x,y,z,w,h,d)
 }
 function obstacle(g,x,y,z,w,h,d){
  const a=g.position.x+x,b=g.position.y+y,c=g.position.z+z;
  colliders.push({minX:a-w/2,maxX:a+w/2,minY:b-h/2,maxY:b+h/2,minZ:c-d/2,maxZ:c+d/2,id:'skypark-'+colliders.length})
 }
 function beam(g,a,b,r,color){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a)),mid=new T.Vector3(...a).addScaledVector(v,.5);
  tmp.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());
  shape(g,cyl,color,mid.x,mid.y,mid.z,r,v.length(),r,tmp.rotation.x,tmp.rotation.y,tmp.rotation.z)
 }
 function sign(g,title,x,y,z,w,h){
  const c=document.createElement('canvas');c.width=768;c.height=128;const ctx=c.getContext('2d');
  ctx.fillStyle='#112d3c';ctx.fillRect(0,0,768,128);ctx.fillStyle='#ff6837';ctx.fillRect(0,0,18,128);
  ctx.fillStyle='#fff8df';ctx.font='bold 65px Arial';ctx.textAlign='center';ctx.fillText(title,392,86,710);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;loaded.push(map);
  mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
 }
 function board(g,x,z,id,back=false){
  const item=projects.find(p=>p.id===id);if(!item?.image)return;
  const w=item.video?4.8:5.6,h=item.video?4.8:3.8,sgn=back?-1:1;
  block(g,ink,x,1.25,z,.45,2.5,.4,true);block(g,ink,x,4,z,w+.27,h+.27,.24,true);
  const face=mesh(g,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({toneMapped:false}),x,4,z+sgn*.14);
  face.rotation.y=back?Math.PI:0;face.visible=false;
  const reverse=face.clone();reverse.rotation.y+=Math.PI;reverse.position.z=z-sgn*.14;g.add(reverse);
  block(g,orange,x,4+h/2+.16,z,w+.27,.07,.3);
  screens.push({g,item,face,reverse,w,h,x:g.position.x+x,z:g.position.z+z})
 }
 let dead=false,playing=null;
 // Share one decoder across both sides of the nearest video board.
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function display(s,tex,r){
  for(const face of [s.face,s.reverse]){
   face.scale.set(Math.min(s.w,s.h*r),Math.min(s.h,s.w/r),1);
   face.material.map=tex;face.material.needsUpdate=true;face.visible=true
  }
 }
 function stopFilm(){
  if(!playing)return;
  const {s,v,tex}=playing;playing=null;
  v.onplaying=v.onerror=null;v.pause();v.removeAttribute('src');v.load();
  display(s,s.cover,s.ratio);tex.dispose()
 }
 function screenMotion(p){
  let near=null,d=46;
  if(!document.hidden&&!reduce.matches&&!navigator.connection?.saveData){
   for(const s of screens)if(s.g.visible&&s.cover&&s.item.video&&!s.blocked){
    const dist=Math.hypot(p.x-s.x,p.z-s.z);
    if(dist<d){d=dist;near=s}
   }
  }
  if(near===playing?.s||(!near&&!playing))return;
  stopFilm();if(!near)return;
  const v=document.createElement('video');v.playsInline=v.muted=v.defaultMuted=v.loop=true;
  v.src=near.item.video;
  const tex=new T.VideoTexture(v);tex.colorSpace=T.SRGBColorSpace;
  playing={s:near,v,tex};
  v.onplaying=()=>{if(playing?.v===v)display(near,tex,v.videoWidth/v.videoHeight)};
  const blocked=()=>{if(playing?.v===v){near.blocked=true;stopFilm()}};
  v.onerror=blocked;v.play().catch(blocked)
 }
 document.addEventListener('visibilitychange',stopFilm);
 function requestScreen(s){
  s.requested=true;
  new T.TextureLoader().load(s.item.image,t=>{
   if(dead){t.dispose();return}
   const r=t.image.width/t.image.height;t.colorSpace=T.SRGBColorSpace;loaded.push(t);
   s.cover=t;s.ratio=r;display(s,t,r)
  },undefined,()=>{s.face.visible=false})
 }
 const airport=group(206,B,-390,215);
 block(airport,0x34444c,0,.03,0,172,.07,15);
 for(let i=-76;i<=76;i+=8)block(airport,stone,i,.084,0,4,.015,.23);
 for(const s of [-1,1]){
  block(airport,stone,0,.08,s*6.95,170,.02,.14);
  for(let i=-82;i<84;i+=6)shape(airport,ball,0xffd481,i,.13,s*7.4,.11,.14,.11);
  for(let i=-5;i<=5;i++)block(airport,stone,s*80,.08,i*1.1,5,.02,.65)
 }
 block(airport,0x809096,14,.041,13,82,.055,12);
 block(airport,ink,19,2.7,23,39,5.5,10,true);
 for(let x=1;x<=37;x+=2){
  block(airport,0x72a6ae,x,2.65,28.04,1.84,4.45,.08);
  block(airport,stone,x-1,2.65,28.13,.085,5.2,.28)
 }
 block(airport,stone,19,5.65,23,42,.45,14);
 sign(airport,'AIR   /   Ridge Terminal',19,4.35,28.36,15,2.05);
 block(airport,stone,-13,6,23,3.2,12,3.2,true);
 shape(airport,cyl,ink,-13,12,23,3.7,2.3,3.7);shape(airport,cyl,0x86c7cf,-13,13.5,23,3.4,1.7,3.4);shape(airport,cyl,stone,-13,14.5,23,3.9,.32,3.9);
 block(airport,orange,-13,16,23,.15,3,.15);
 board(airport,-24,29,'bestor');board(airport,46,29,'lloyd');
 const airliner=makeAircraft();scene.add(airliner);airliner.rotation.y=-Math.PI/2;
 const park=group(151,B,-334,147),wheel=new T.Group();wheel.position.set(0,11,0);park.add(wheel);
 for(const s of [-1,1])for(const end of [-1,1])beam(park,[end*5,0,s*2.5],[0,11,s*.85],.21,ink);
 for(const s of [-1,1])mesh(wheel,new T.TorusGeometry(9,.12,6,56),new T.MeshStandardMaterial({color:orange}),0,0,s*.76);
 const cabins=[];
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,x=9*Math.cos(a),y=9*Math.sin(a);
  beam(wheel,[0,0,0],[x,y,0],.065,stone);
  const pod=mesh(wheel,cube,new T.MeshStandardMaterial({color:[teal,orange,gold][i%3]}),x,y,0);pod.scale.set(1.62,1.44,2.25);cabins.push(pod)
 }
 obstacle(park,0,10,0,19,20,2.5);
 for(const s of [-1,1])for(const k of [-1,1])obstacle(park,s*5,1,k*2.5,.75,2,.75);
 board(park,-15,-9,'haldirams',true);board(park,14,-9,'khoob',true);
 const splash=group(203,B,-333,142);
 block(splash,0xe4d7ad,0,.055,0,43,.11,22);block(splash,0x22bfc8,-3,.14,0,30,.12,17);
 block(splash,ink,15,4,0,5,8,5,true);
 for(let i=0;i<2;i++){
  const h=i?7:9,c=i?gold:0xed643c;
  const path=new T.CatmullRomCurve3([[15,h,i?2:-2],[9,h-.7,i?4:-4],[4,h*.64,i?6:-6],[-2,2.7,i?3:-3],[-9,.68,i?4:-4]].map(a=>new T.Vector3(...a)));
  mesh(splash,new T.TubeGeometry(path,40,.84,10,false),new T.MeshStandardMaterial({color:c}),0,0,0);
  for(const t of [.2,.4,.61]){const v=path.getPoint(t);block(splash,stone,v.x,v.y/2,v.z,.24,v.y,.24,true)}
 }
 obstacle(splash,-3,1,0,30,2,17);
 for(let i=0;i<7;i++){const ring=mesh(splash,new T.TorusGeometry(.67,.17,6,18),new T.MeshStandardMaterial({color:i%2?gold:orange}),-15+i%2*2,.39,i*2-6);ring.rotation.x=Math.PI/2}
 const lake=group(-81,6.93,-382,125);
 block(lake,0x855432,0,1.66,0,8,3.8,5.7,true);
 for(const s of [-1,1]){
  shape(lake,cube,ink,0,4.28,1.58*s,9.4,.28,4.1,s*.51);
  for(let i=-3;i<=3;i+=2)block(lake,0x94c8ca,i,1.87,s*2.88,1.68,2.25,.08)
 }
 block(lake,0x452f29,0,1.11,2.98,1.32,2.24,.18);block(lake,0x857263,2.52,4,0,.82,3.6,.85);
 for(let x of [-3.9,3.9])for(let z of [-3.35,3.35])block(lake,stone,x,1.75,z,.19,3.6,.19,true);
 function tree(g,x,z){
  const y=terrain.heightAt(g.position.x+x,g.position.z+z)-g.position.y;
  shape(g,cyl,0x6c4b32,x,y+1.8,z,.19,3.85,.19);obstacle(g,x,y+1.6,z,.36,3.3,.36);
  for(let j=0;j<3;j++)shape(g,ball,[0x2d6442,0x528345,0x75a555][j],x+Math.sin(j*4)*.76,y+3.4+j*.74,z+Math.cos(j*4)*.5,1.88,2.1,1.6)
 }
 for(let x=-26;x<=24;x+=5)tree(park,x,11);
 for(let x=-21;x<=20;x+=5)tree(splash,x,13);
 for(let i=0;i<4;i++){
  const x=-22+i*3;
  block(park,0x9d6036,x,.56,4,2,.18,.6,true);block(park,0x865134,x,.93,4.34,2,.8,.14);
  for(let s of [-1,1])block(park,ink,x+.8*s,.25,4,.13,.5,.44)
 }
 function play(g,x,z){
  for(let i of [-1,1]){
   const a=new T.Group();a.position.set(x,0,z+i*1.93);g.add(a);
   const scale=i===1?.75:.87;a.scale.setScalar(scale);
   shape(a,ball,0xa7653e,0,1.53,0,.175,.21,.18);shape(a,ball,0x302523,0,1.66,0,.189,.125,.19);
   shape(a,ball,i===1?orange:teal,0,1.05,0,.27,.38,.19);
   for(let s of [-1,1]){
    beam(a,[s*.19,1.24,0],[s*.31,.95,-i*.34],.074,0xa7653e);
    beam(a,[s*.115,.82,0],[s*.15,.39,i*.05*s],.11,ink);
    beam(a,[s*.15,.39,i*.05*s],[s*.15,.08,0],.085,0x965937);
    shape(a,ball,stone,s*.15,.07,-i*.06,.11,.08,.17)
   }
  }
  const toy=mesh(g,new T.SphereGeometry(.19,12,8),new T.MeshStandardMaterial({color:gold}),x,.5,z);animated.push({g,toy,z})
 }
 play(park,11,3);
 for(let a of beach.play||[]){
  const g=group(a.x,terrain.heightAt(a.x,a.z),a.z,65);play(g,0,0)
 }
 for(const {g,type,parts} of cache.values()){
  const m=new T.InstancedMesh(type,mat,parts.length);m.castShadow=m.receiveShadow=true;
  parts.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c)});g.add(m);batches.push(m)
 }
 cache.clear();
 return {
  update(p,t){
   for(const g of root.children)g.visible=(p.x-g.position.x)**2+(p.z-g.position.z)**2<g.userData.range**2;
   if(park.visible){wheel.rotation.z=t*.21;for(let c of cabins)c.rotation.z=-wheel.rotation.z}
   for(const {g,toy,z} of animated)if(g.visible){toy.position.z=z+1.48*Math.sin(t*2);toy.position.y=.9+1.7*Math.cos(t*2)**2}
   for(let s of screens)if(s.g.visible&&!s.requested&&Math.hypot(p.x-s.x,p.z-s.z)<72)requestScreen(s);
   screenMotion(p);
   const dx=(t*12)%720-360,dy=Math.max(0,Math.abs(dx)-52);
   airliner.position.set(205+dx,8.46+dy*.48,-390);
   airliner.rotation.order='YXZ';airliner.rotation.x=Math.sign(dx)*Math.min(.39,dy*.024);
   airliner.visible=Math.hypot(p.x-airliner.position.x,p.z+390)<215;
  },
  dispose(){dead=true;document.removeEventListener('visibilitychange',stopFilm);stopFilm();for(let m of batches)m.dispose();for(let x of [...geometry,...materials,...loaded])x.dispose();
   airliner.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});root.removeFromParent();airliner.removeFromParent()}
 }
}
