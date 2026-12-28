// Original procedural scenery. No external model/texture dependencies or invented clients.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import { DISTRICTS, CONTACT, LAUNCH, distanceToPad } from './flight.js';
import { districtProjects } from './projects.js';
import {createBazaarFrontage} from './old-bazaar.js';
import {aabb} from './collision.js';
import {distanceToRoadNetwork,distanceToRailNetwork,distanceToMetroAccess} from './traffic-paths.js';
export function createCityDetails(scene,textures,logo,lite,colliders=[]){
 const mats=new Map(),textTex=[],chunks=new Map(),moving=[],lanterns=[],fireworks=[],events=[],frontages=[],interactionPoints=[],genericSites=[],placementRegistry=new Map();let night=false,wet=false,starCount=0;
 const mat=(color,emit=false)=>{const k=color+emit;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,roughness:.77,metalness:.03,emissive:emit?color:'#000000',emissiveIntensity:emit?.7:0}));return mats.get(k)};
 const palette=['#bc5434','#e6bc67','#3b847d','#663f64','#f0dace','#a65686'];
 const mesh=(g,m,p,x,y,z)=>{const o=new T.Mesh(g,typeof m==='string'?mat(m):m);o.position.set(x,y,z);o.castShadow=!lite;o.receiveShadow=!lite;p.add(o);return o};
 const box=(p,x,y,z,w,h,d,c)=>mesh(new T.BoxGeometry(w,h,d),c,p,x,y,z);
 const cyl=(p,x,y,z,r1,r2,h,c,n=12)=>mesh(new T.CylinderGeometry(r1,r2,h,n),c,p,x,y,z);
 const ball=(p,x,y,z,r,c,n=10)=>mesh(new T.SphereGeometry(r,n,7),c,p,x,y,z);
 const sign=(p,text,x,y,z,w,h,bg='#173331',fg='#fff1cf')=>{
  const c=document.createElement('canvas');c.width=768;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,256);ctx.strokeStyle='#f4ca76';ctx.lineWidth=11;ctx.strokeRect(15,15,738,226);ctx.font='bold 68px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg;ctx.fillText(text,384,127,708);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textTex.push(tex);return mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),p,x,y,z+.03);
 };
 function billboard(p,item,x,y,z,w=12,h=8){colliders.push(aabb(p.position.x+x,y,p.position.z+z,w+.5,h+.5,.55));const tex=textures.get(item?.id);box(p,x,y,z,w+.5,h+.5,.45,'#263c3e');if(tex){const ratio=(tex.image.width||1)/(tex.image.height||1),aw=Math.min(w,h*ratio);mesh(new T.PlaneGeometry(aw,aw/ratio),new T.MeshBasicMaterial({map:tex}),p,x,y,z+.26)}else sign(p,item?.name||'Artwork placeholder',x,y,z+.24,w,h,'#373247','#fff');box(p,x,y-h/2-.9,z,.4,1.8,.4,'#526c6b')}
 function shop(p,x,z,name,c,i=0){
  const placements=placementRegistry.get(p)||[];const model=['House_2','House_3','House_4'][i%3];placements.push({model,x,y:0,z,yaw:0,scale:1});placementRegistry.set(p,placements);
  colliders.push(aabb(p.position.x+x,5.1,p.position.z+z,8.95,10.2,8.4));
  sign(p,name,x,2.9,z+3.4,6.9,.55,i%2?'#854937':'#2e5254');interactionPoints.push({name,zone:p.name.replace('streamed-',''),x:p.position.x+x,z:p.position.z+z+4.8,y:0});
 }
 // Freestanding city objects may never be placed across a vehicle lane or metro corridor.
 function roadsidePlacement(p,x,z,w,d,y0=0,y1=3){
  const radius=Math.hypot(w,d)/2,offsets=[[0,0]];
  for(const r of [2,4,6,8,10,13,16,20])for(let i=0;i<12;i++){const a=i*Math.PI/6;offsets.push([Math.cos(a)*r,Math.sin(a)*r])}
  for(const [dx,dz] of offsets){const q={x:p.position.x+x+dx,z:p.position.z+z+dz};if(Math.abs(x+dx)>45||Math.abs(z+dz)>45)continue;
   if(distanceToRoadNetwork(q)<8+radius||distanceToRailNetwork(q)<5+radius||distanceToMetroAccess(q)<1.6+radius)continue;
   if(colliders.some(b=>q.x+w/2+.3>b.minX&&q.x-w/2-.3<b.maxX&&q.z+d/2+.3>b.minZ&&q.z-d/2-.3<b.maxZ&&b.minY<y1&&b.maxY>y0))continue;
   return{x:x+dx,z:z+dz};}
  return null;
 }
 function streetBillboard(p,item,x,y,z,w,h){const q=roadsidePlacement(p,x,z,w+.5,.6,y-h/2,y+h/2+.3);if(q)billboard(p,item,q.x,y,q.z,w,h);}
 function streetProp(p,model,x,z,yaw=0){const sizes={Rickshaw:[1.45,1.65,2.6],ScooterRed:[.8,1.25,1.9],TeaCart:[1.7,1.8,1.05],MarketStall:[1.9,2.25,1.4]},d=sizes[model];if(d){const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw)),q=roadsidePlacement(p,x,z,d[0]*c+d[2]*s,d[2]*c+d[0]*s,0,d[1]);if(!q)return;x=q.x;z=q.z;const placements=placementRegistry.get(p)||[];placements.push({model,x,y:.04,z,yaw,scale:1});placementRegistry.set(p,placements);colliders.push(aabb(p.position.x+x,d[1]/2+.04,p.position.z+z,d[0]*c+d[2]*s,d[1],d[2]*c+d[0]*s));interactionPoints.push({name:{Rickshaw:'Rickshaw',ScooterRed:'Scooter',TeaCart:'Chai cart',MarketStall:'Market stall'}[model]||model,zone:p.name.replace('streamed-',''),x:p.position.x+x,z:p.position.z+z,y:0})}}
 function lights(p,a,b){for(let i=0;i<12;i++){const t=i/11,x=T.MathUtils.lerp(a[0],b[0],t),z=T.MathUtils.lerp(a[1],b[1],t);ball(p,x,6.2-Math.sin(Math.PI*t)*.7,z,.115,mat(i%3?'#ffd796':'#ff9d66',true),8)}}
 function truck(p,x,z,c='#c24a36'){const g=new T.Group();p.add(g);g.position.set(x,0,z);box(g,0,1.1,0,2.2,2.1,5,c);box(g,0,1.8,1.35,2.2,1.1,2,'#f1c96e');box(g,0,1.9,2.38,1.7,.65,.12,'#274750');for(let i=-1;i<=1;i++)box(g,i*.65,1.65,-2.54,.45,.7,.13,palette[(i+3)%palette.length]);for(let s of [-1,1])for(let dz of [-1.55,1.5]){let o=cyl(g,s*1.09,.5,dz,.49,.49,.23,'#252827');o.rotation.z=Math.PI/2}return g}
 function boat(p,x,z){const g=new T.Group();p.add(g);g.position.set(x,.16,z);box(g,0,0,0,2.7,.55,6.3,'#b16d38');box(g,0,.3,0,2.35,.16,5.7,'#f5d49b');box(g,0,1.1,0,.12,1.8,.12,'#e7c995');mesh(new T.ConeGeometry(1.65,2.7,3), '#f2e8ce',g,0,1.4,0);moving.push({g,baseX:x,baseZ:z,boat:true});return g}
 function tower(p,x,z,w,h,d,c){colliders.push(aabb(p.position.x+x,h/2,p.position.z+z,w+.3,h+.3,d+.3));box(p,x,h/2,z,w,h,d,c);for(let k=1;k<h;k+=2.8){box(p,x,k,z+d/2+.05,w*.74,.86,.12,'#4b929c');box(p,x+w/2+.05,k,z,.12,.86,d*.75,'#4b929c')}box(p,x,h+.18,z,w+.3,.36,d+.3,'#d7d2b3')}
 function batchChunk(p){
   const skip=new Set([...moving.map(m=>m.g),...lanterns.map(m=>m.o),...fireworks.map(m=>m.g),...events.map(m=>m.g)]);
   const groups=new Map(),removes=[];p.updateMatrixWorld(true);const inv=p.matrixWorld.clone().invert();
   p.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o.material.map||!o.geometry.attributes.uv)return;let n=o;while(n&&n!==p){if(skip.has(n))return;n=n.parent}const key=o.material.uuid;const entry=groups.get(key)||{material:o.material,geoms:[],cast:o.castShadow,receive:o.receiveShadow};const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));entry.geoms.push(g);groups.set(key,entry);removes.push(o)});
   for(const o of removes){o.removeFromParent();o.geometry.dispose()}
   for(const entry of groups.values()){const merged=mergeGeometries(entry.geoms,false);entry.geoms.forEach(g=>g.dispose());if(merged){const m=new T.Mesh(merged,entry.material);m.castShadow=entry.cast;m.receiveShadow=entry.receive;p.add(m)}}
 }
 function build(d){
  const p=new T.Group();p.name='streamed-'+d.id;p.position.set(d.x,0,d.z);scene.add(p);chunks.set(d.id,p);if(d.id==='food'||d.id==='tech')return p;
  if(d.id==='launch'){for(let i=-2;i<=2;i++){box(p,i*15,1,-23,12,2,6,'#6c8792');sign(p,'AIR',i*15,2.5,-19.8,5,1.6)}batchChunk(p);return p}
  // Repeated architecture is deliberately shared and sparse in Low.
  const reserved={drinks:[[32,7]],studio:[[5,-40],[-1,23]],village:[[22,12]],contact:[[-24,12]]}[d.id]||[];
  const generic=[];for(let i=0;i<(lite?5:8);i++){
   const a=(i+.45)*Math.PI*2/(lite?5:8);let location=null;
   // Nearby generic facades are selected from the same district ring, not permitted on a curved road or rail corridor.
   for(const radius of [33,37,28,40]){if(location)break;for(const shift of [0,.17,-.17,.34,-.34,.52,-.52]){
    const x=Math.sin(a+shift)*radius,z=Math.cos(a+shift)*radius,w={x:d.x+x,z:d.z+z};
    if(distanceToRoadNetwork(w)<15||distanceToRailNetwork(w)<12.0||distanceToMetroAccess(w)<7.5||reserved.some(([rx,rz])=>Math.hypot(x-rx,z-rz)<11.5)||generic.some(g=>Math.hypot(g.x-x,g.z-z)<11.5))continue;
    location={x,z};break;
   }}
   if(location){generic.push(location);genericSites.push({x:d.x+location.x,z:d.z+location.z});shop(p,location.x,location.z,['CHAAT','STREET ART','CHAI','CRAFT','BAZAAR','KIRANA','STUDIO','DESI'][i%8],palette[i%6],i)}
  }
  lights(p,[-23,-25],[23,-25]);lights(p,[-23,25],[23,25]);streetProp(p,'Rickshaw',-16,12);streetProp(p,'ScooterRed',17,15);streetProp(p,'TeaCart',-18,10,.3);streetProp(p,'MarketStall',18,8,-.3);
  const items=districtProjects[d.id]||[];items.forEach((item,i)=>streetBillboard(p,item,(i-(items.length-1)/2)*13,5,-21,11,7.8));
  if(d.id==='food'){
   shop(p,-26,-8,'MITHAI', '#bc5434');shop(p,26,-8,'POPCORN','#e3b15c');
   box(p,0,9,-39,10,18,4,'#efb85a');billboard(p,items[0],0,10,-36.8,8,11);
   sign(p,'BHUJIA',0,20,-36,9,2);box(p,-23,1.8,9,3,3.6,3,'#cc6c41');box(p,-23,2.7,10.55,2.6,1.8,.12,'#8ebfcb');sign(p,'CLAW',-23,4,10.6,3,1);
   const cart=truck(p,26,8,'#ffe496');box(cart,0,2.2,-1,2.6,1.6,2.6,'#fcf2d4');sign(cart,'POPCORN',0,3.5,1.4,3.8,.85);
  }
  if(d.id==='beauty'){cyl(p,0,10,-39,3.3,3.7,20,'#24252d',24);cyl(p,0,20.5,-39,3.2,3.2,1.2,'#d7ab54',24);billboard(p,items[0],0,12,-35.6,5,8);sign(p,'KAJAL',0,23,-35,5,1.3);for(let s of [-1,1]){cyl(p,s*49,-.2,-10,8,9,1.4,'#d5c9b5');cyl(p,s*49,5,-10,2.5,3.4,10,'#fff2ce');boat(p,-29+s*8,21)}}
  if(d.id==='tech'){for(let i=0;i<3;i++){box(p,-16+i*12,9,-39,7,18,6,i%2?'#819aaf':'#bac2be');box(p,-16+i*12,9,-35.88,.24,15,.13,'#303b45');billboard(p,items[i],-16+i*12,12,-35.7,6,8)}cyl(p,29,6,-23,.35,.45,12,'#b48d53');cyl(p,29,12.4,-23,1.4,5,2.5,'#f1cc7e',24);ball(p,29,11.2,-23,1.1,mat('#ffe293',true));tower(p,-37,-11,6,20,6,'#c7ad8e');sign(p,'CLOCK / AIR',-37,17,-7.85,5,1.6);box(p,36,4,18,5,8,3,'#263137');for(let y of [2,5.5]){const o=cyl(p,36,y,19.55,1.4,1.4,.2,'#728694',24);o.rotation.x=Math.PI/2}}
  if(d.id==='drinks'){shop(p,32,7,'DISCO / AIR','#643e73');shop(p,-22,0,'CHAI CAFE','#a86642');for(let i=0;i<2;i++){cyl(p,-9+i*18,9,-39,4,4.4,18,i?'#452d5c':'#282335',24);cyl(p,-9+i*18,18.2,-39,4,4,.45,'#bec6c8',24);billboard(p,items[i],-9+i*18,10,-34.6,6.5,9)}const pole=box(p,0,3,16,10,6,.5,'#242536');mesh(new T.PlaneGeometry(4,4),new T.MeshBasicMaterial({map:logo,transparent:true}),p,0,4,16.3);lights(p,[-34,12],[34,12]);sign(p,'NEON PLAZA',0,7,16.5,8,1.3)}
  if(d.id==='studio'){shop(p,5,-40,'CREATIVE STUDIO','#566f6c');for(let i=0;i<4;i++){const tx=i===1?-1:-32+i*21,tz=i===1?23:18;tower(p,tx,tz,7,7+i*2,8,palette[i]);sign(p,['MOTION','3D','DESIGN','LAB'][i],tx,8+i*2,tz+4.1,6,1.3)}}
  if(d.id==='village'){
   const cols=lite?4:7,count=5*8*cols,stems=new T.InstancedMesh(new T.BoxGeometry(.095,.76,.10),mat('#708641'),count),flowers=new T.InstancedMesh(new T.SphereGeometry(.19,5,4),mat('#f2d53c'),count),mx=new T.Matrix4();let fi=0;
   for(let k=0;k<5;k++){box(p,-22+k*11,.08,-29,10,.14,16,'#77943e');for(let j=0;j<8;j++)for(let i=0;i<cols;i++){const x=-26+k*11+i*1.25,z=-35+j*1.75;stems.setMatrixAt(fi,mx.makeTranslation(x,.44,z));flowers.setMatrixAt(fi,mx.makeTranslation(x,.86,z));fi++}}p.add(stems,flowers);
   shop(p,22,12,'PUNJABI DHABA','#b86b37');for(let i=0;i<3;i++){box(p,14+i*5,.68,13,3,.12,1.6,'#cd9d62');for(let s of [-1,1])for(let j of [-1,1])box(p,14+i*5+s*1.3,.32,13+j*.65,.17,.64,.17,'#66422c')}
   const tractor=truck(p,-27,8,'#bc3827');cyl(tractor,0,1,-1.5,.74,.74,.8,'#cbc47b');cyl(p,25,.9,-28,.4,.5,1.8,'#6da6a3');box(p,27,.2,-28,4,.22,.5,'#487e83');sign(p,'TUBEWELL',26,2.2,-27.6,4,1.1);
   for(let i=0;i<4;i++){const k=new T.Mesh(new T.PlaneGeometry(1.8,1.8),new T.MeshBasicMaterial({color:palette[i],side:T.DoubleSide}));k.rotation.z=Math.PI/4;k.position.set(-12+i*9,10+i%2*2,-10);p.add(k);moving.push({g:k,baseX:k.position.x,baseZ:k.position.z,kite:true})}
  }
  if(d.id==='contact'){shop(p,-24,12,'ROOFTOP CAFE','#b98355');cyl(p,0,-1,-26,28,34,3.6,'#8b9271',20);box(p,0,.65,-25,19,1.3,12,'#b9976f');for(let i=-3;i<=3;i++)box(p,i*3,.9,-19, .12,1.8,.15,'#eee0c8');box(p,0,1.8,-19,19,.12,.14,'#eee0c8');sign(p,"LET'S TALK",0,3,-20,9,1.5)}
  // Original landmarks outside the central district: stadium, funfair, airport respectively.
  if(d.id==='tech'){cyl(p,45,.2,-30,12,12,.42,'#567b4d',32);const stand=mesh(new T.TorusGeometry(11,.8,6,40),'#e7d9c1',p,45,.8,-30);stand.rotation.x=Math.PI/2;sign(p,'STADIUM',45,2,-18,7,1.3)}
  if(d.id==='drinks'){const ring=mesh(new T.TorusGeometry(7,.13,8,40),'#e9ad68',p,39,8,-21);moving.push({g:ring,wheel:true});for(let i=0;i<12;i++){const a=i*Math.PI/6;box(p,39+Math.cos(a)*7,8+Math.sin(a)*7,-21,1.1,.85,1.2,palette[i%6])}box(p,39,3,-21,.35,6,.35,'#dde2d5');sign(p,'FUNFAIR',39,2,-18,6,1.3)}
  if(d.id==='studio'){box(p,-43,.6,0,12,.4,40,'#364449');for(let i=-3;i<=3;i++)box(p,-43,.83,i*5,.3,.025,2.5,'#f6dcb0');tower(p,-51,-17,3,8,3,'#b7bfc0');sign(p,'AIRPORT',-43,2,21,7,1.2)}
  // Seasonal lanterns; slow glow rather than flashes. A small scenic concert stage.
  if(d.id==='village'){const g=new T.Group();p.add(g);g.position.set(-12,0,10);const t=truck(g,0,1,'#c48737');for(let i=0;i<8;i++){const a=box(g,-5+(i%4)*2,.75,4+Math.floor(i/4)*2,.44,1.5,.37,palette[i%6]);ball(g,a.position.x,1.72,a.position.z,.25,'#b9855b')}sign(g,'BARAAT / FESTIVAL',0,3,4,9,1.2);events.push({g,kind:'baraat',stars:2});for(let i=0;i<5;i++){const kite=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({color:palette[i],side:T.DoubleSide}));kite.rotation.z=Math.PI/4;kite.position.set(-10+i*4,13+i%2*2,9);g.add(kite)}}
  if(d.id==='drinks'){const g=new T.Group();p.add(g);g.position.set(15,0,25);box(g,0,.65,0,11,1.3,7,'#5a486b');sign(g,'STREET CONCERT',0,3,3.6,8,1.6);for(let j=0;j<5;j++){box(g,-4+j*2,1.3,-1,.45,1.15,.35,palette[j]);ball(g,-4+j*2,2.15,-1,.25,'#b27b54')}events.push({g,kind:'concert',stars:3})}
  if(d.id==='village'||d.id==='contact'){for(let i=0;i<12;i++){const o=ball(p,-26+(i%6)*10,7+Math.floor(i/6)*2,-18+(i%3)*3,.31,mat('#ffc77d',true));lanterns.push({o,y:o.position.y,i})}}
  if(d.id==='contact'){box(p,23,1,-21,12,2,8,'#4c454f');sign(p,'OPEN AIR STAGE',23,4,-16.8,9,1.5);for(let j=0;j<3;j++){const o=ball(p,22+j*2,3,-20,.3,'#d5a97c');moving.push({g:o,baseX:o.position.x,baseZ:o.position.z,kite:true})}
    for(let j=0;j<3;j++){const g=new T.Group();g.position.set(-18+j*17,24+j*3,-31);p.add(g);for(let k=0;k<42;k++){const phi=k*2.399963,the=Math.acos(1-2*(k+.5)/42),r=2;ball(g,Math.cos(phi)*Math.sin(the)*r,Math.cos(the)*r,Math.sin(phi)*Math.sin(the)*r,.07,mat(j%2?'#ff905c':'#ffe09f',true),6)}fireworks.push({g,j})}}
  const props=placementRegistry.get(p);if(props?.length){const inst=createBazaarFrontage(p,props,lite);frontages.push(inst);inst.ready.catch(e=>console.warn('District frontage load',e?.message))}batchChunk(p);return p;
 }
 function environment(time,weather){night=time==='night';wet=weather==='rain';}
 function setStars(count){starCount=count}
 function update(s,t){const pending=[LAUNCH,...DISTRICTS,CONTACT].filter(d=>!chunks.has(d.id)&&distanceToPad(s,d)<380).sort((a,b)=>distanceToPad(s,a)-distanceToPad(s,b))[0];if(pending)build(pending);for(const d of [LAUNCH,...DISTRICTS,CONTACT]){const dist=distanceToPad(s,d);const p=chunks.get(d.id);if(p)p.visible=dist<460}for(const e of events){e.g.visible=starCount>=e.stars;e.g.position.x=e.kind==='baraat'?-12+Math.sin(t*.11)*10:15}for(const l of lanterns){l.o.visible=night&&starCount>=1;l.o.position.y=l.y+Math.sin(t*.4+l.i)*.5}for(const f of fireworks){const cycle=(t*.115+f.j*.27)%1;f.g.visible=night&&starCount>=5&&cycle>.12&&cycle<.88;f.g.scale.setScalar(.15+cycle*2.8)}for(const m of moving){if(!m.g.parent?.visible)continue;if(m.boat){m.g.position.x=m.baseX+Math.sin(t*.2)*3;m.g.position.z=m.baseZ+Math.cos(t*.16)*2}else if(m.kite){m.g.position.x=m.baseX+Math.sin(t*.5)*1.4;m.g.rotation.y=Math.sin(t*.9)*.7}else if(m.wheel)m.g.rotation.z=t*.16}}
 return {update,environment,setStars,chunks,interactionPoints,genericSites,dispose(){frontages.forEach(f=>f.dispose());textTex.forEach(t=>t.dispose())}};
}
