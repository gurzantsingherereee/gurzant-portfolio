import {METRO_LOOP,METRO_TRACKS,METRO_STATIONS,metroSample,metroTrain,METRO_SURFACE,TRACK_GAUGE} from './metro-network.js';
import {roadRibbon} from './road-ribbon.js';
import * as T from 'three';
import {mountSportsCar,mountFleetVehicle} from './vehicle-assets.js';
import {trafficRoutes,railRoutes,vehicleMotion,trainMotion,nearestRailRide,RAIL_SURFACE,tickFleet,vehicleFootprint,distanceToRoadNetwork,stationPedestrianLinks,ROAD_WIDTH} from './traffic-paths.js';
import {aabb} from './collision.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DISTRICTS,CONTACT,LAUNCH,ROAD_LINKS,distanceToPad,nearestPad } from './flight.js';
export const characters=[
 {id:'chai',name:'Chai seller',line:'Welcome to the bazaar. Explore the food boards beside the sweet shop.',district:'food'},
 {id:'shop',name:'Shopkeeper',line:'Try the Lakefront landing pad for beauty projects.',district:'beauty'},
 {id:'photo',name:'Photographer',line:'Use Photo in your HUD to capture the city. The gallery has labelled placeholders until real photographs are supplied.',district:'tech'},
 {id:'post',name:'Postman',line:'The Hill Viewpoint is a scenic route to the contact page.',district:'village'},
 {id:'performer',name:'Street performer',line:'The Night District has identity and motion work. Take a look around.',district:'drinks'}
];
export function createCityLife(scene,lite,textures=new Map(),colliders=[]){
 const mats=new Map(),groups=new Map(),vehicles=[],npcs=[],dogs=[],birds=[],trains=[],signals=[],railPillars=[],metroSigns=[];
 const m=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));return mats.get(c)};
 const box=(g,x,y,z,w,h,d,c)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m(c));o.position.set(x,y,z);g.add(o);return o};
 const sphere=(g,x,y,z,r,c)=>{const o=new T.Mesh(new T.SphereGeometry(r,8,6),m(c));o.position.set(x,y,z);g.add(o);return o};
 const wheel=(g,x,y,z,r)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,.19,10),m('#202827'));o.rotation.z=Math.PI/2;o.position.set(x,y,z);g.add(o);return o};
 function person(g,x,z,color){const p=new T.Group();p.position.set(x,0,z);g.add(p);sphere(p,0,1.55,0,.21,'#b27b54');box(p,0,1.09,0,.38,.71,.28,color);box(p,-.13,.42,0,.14,.74,.18,'#33414a');box(p,.13,.42,0,.14,.74,.18,'#33414a');for(let s of [-1,1])box(p,s*.29,1.02,0,.12,.55,.15,'#b27b54');return p}
 function vehicle(g,type,col){
  const v=new T.Group();g.add(v);const bus=type==='bus',suv=type==='suv',cycle=type==='cycle',sport=type==='sport',d=bus?6.5:cycle?2.3:sport?4.55:4.1,w=cycle?.35:bus?2.15:sport?1.95:1.78;
  const wheels=[];const body=(x,y,z,w,h,d,color,metal=.15,rough=.32)=>{const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(.16,h*.27)),new T.MeshStandardMaterial({color,metalness:metal,roughness:rough}));o.position.set(x,y,z);v.add(o);o.castShadow=!lite;o.receiveShadow=!lite;return o};
  if(cycle){wheel(v,0,.4,-.85,.4);wheel(v,0,.4,.85,.4);person(v,0,0,col)}
  else{
   body(0,.52,0,w,.63,d,col);let height=bus?1.6:suv?.86:sport?.49:.66;
   body(0,.82+height*.5,bus?0:.15,w*.88,height,d*(bus?.90:suv?.64:sport?.48:.55),'#344d59',.5,.2);
   body(0,.85+height,bus?0:.15,w*.91,.13,d*(bus?.93:suv?.68:sport?.49:.58),col);
   if(bus){for(let k=-2;k<=2;k++)for(const side of [-1,1])body(side*w*.45,1.55,k*.99,.035,.82,.78,'#9fb2ba',.4,.24);}
   else{body(0,.71,-d*.32,w*.9,.18,d*.30,col);body(0,.7,d*.34,w*.9,.18,d*.22,col);}
   for(const side of [-1,1])for(const zz of [-d*.31,d*.32]){const pivot=new T.Group();pivot.position.set(side*w*.49,.36,zz);v.add(pivot);const tire=wheel(pivot,0,0,0,.36);const hub=new T.Mesh(new T.CylinderGeometry(.20,.20,.205,10),m('#b9c2c5'));hub.rotation.z=Math.PI/2;pivot.add(hub);wheels.push(pivot)}
   for(const sign of [-1,1]){body(sign*w*.32,.60,-d*.5,.34,.17,.05,'#f4f5d9',.12,.31);body(sign*w*.32,.58,d*.5,.28,.16,.05,'#c43b27',.12,.3)}
   body(0,.40,-d*.5,w*.56,.20,.05,'#202827');body(0,.32,d*.5,w*.4,.12,.05,'#1f2526');
  }
  v.userData.wheels=wheels;v.userData.type=type;return v;
 }
  function buildZone(d){const g=new T.Group();g.position.set(d.x,0,d.z);scene.add(g);groups.set(d.id,g);
  const c=characters.find(p=>p.district===d.id);if(c){const obj=person(g,-10,8,'#f09c37');npcs.push({...c,obj,d,baseX:-10,baseZ:8});if(c.id==='chai'){box(g,-12,.65,8,2.2,1.3,1.2,'#b46d36');sphere(g,-12,1.53,8,.29,'#c9cacc')}}
  for(let i=0;i<(lite?3:6);i++){const obj=person(g,-18+i*6,15,i%2?'#b94d58':'#38867b');npcs.push({obj,d,baseX:-18+i*6,baseZ:15,ambient:true})}
  const dog=new T.Group();g.add(dog);box(dog,0,.52,0,.42,.38,.76,'#ac7e49');sphere(dog,0,.76,.49,.25,'#b38f5b');for(let s of [-1,1])for(let z of [-.22,.22])box(dog,s*.15,.22,z,.09,.41,.1,'#98673e');dogs.push({obj:dog,d});
  for(let i=0;i<4;i++){const bird=new T.Group();g.add(bird);box(bird,-.22,0,0,.44,.06,.12,'#384453');box(bird,.22,0,0,.44,.06,.12,'#384453');birds.push({obj:bird,d,i})}
  // Station and elevated platforms; coastal lines share the road corridor.

  const c1=new T.Mesh(new T.SphereGeometry(.22,8,6),new T.MeshBasicMaterial({color:'#68e17f'}));c1.position.set(13,3,12);g.add(c1);box(g,13,1.4,12,.12,2.8,.12,'#425958');signals.push(c1);
  if(d.id==='village'){box(g,26,2.8,-4,9,5.6,6,'#cfb18b');box(g,26,5.7,-4,10,.3,7,'#b45539');box(g,26,1.75,-.92,2.5,3.5,.15,'#513c2d');box(g,26,3.75,-.78,4.5,.8,.1,'#ba7f48')}
  return g;
 }
 const roadG=new T.Group();scene.add(roadG);const artwork=[...textures.values()];
 const types=['sedan','suv','bus','sport','compact','cycle'],colors=['#b34c36','#315b7f','#e9bd64','#f38a2c','#d6d7cd','#54966a'];
 for(const [i,route] of trafficRoutes().entries())for(let k=0;k<(lite?Math.min(2,route.count):route.count);k++){
  const special=route.id==='downtown-flyover-1'&&k===0,type=special?'sport':route.highway?(route.outer&&k===0?'bus':['sedan','suv','compact'][(i+k)%3]):route.local?(i%3===0?'cycle':'compact'):types[(i+k)%types.length],v=vehicle(scene,type,colors[(i+k)%colors.length]);
  if(type==='bus'&&artwork.length){const t=artwork[(i+k)%artwork.length];for(let side of [-1,1]){const ad=new T.Mesh(new T.PlaneGeometry(3.8,.5),new T.MeshBasicMaterial({map:t}));ad.rotation.y=side*Math.PI/2;ad.position.set(side*1.083,.53,0);v.add(ad)}}
  vehicles.push({v,route,index:k,count:lite?Math.min(2,route.count):route.count,type,special,colour:colors[(i+k)%colors.length],fallback:v.children.slice()});
 }
 // Continuous elevated twin-track line, with curved rails, linked station platforms and access stairs.
 const concrete='#a0a6a0',steel='#59686e',height=METRO_SURFACE;
 const ribbon=(route,width,offset,y,depth,color)=>{const o=new T.Mesh(roadRibbon(route,width,offset,y,depth),m(color));roadG.add(o);return o};
 ribbon(METRO_LOOP,7.4,0,height-.16,.62,concrete);
 for(const side of [-1,1])ribbon(METRO_LOOP,.16,side*3.55,height+.3,.24,steel);
 for(const track of METRO_TRACKS){
  for(const side of [-1,1])ribbon(track.path,.13,side*TRACK_GAUGE,height,.12,steel);
  for(let d=0;d<track.path.length;d+=lite?2.5:1.65){const p=metroSample(track.path,d),b=box(roadG,p.x,height-.10,p.z,2.1,.13,.24,'#4c4541');b.rotation.y=p.yaw;}
 }
 for(let d=7;d<METRO_LOOP.length;d+=17){
  const p=metroSample(METRO_LOOP,d);
  if(distanceToRoadNetwork(p)<ROAD_WIDTH/2+2.05+.9||colliders.some(b=>p.x>b.minX-1&&p.x<b.maxX+1&&p.z>b.minZ-1&&p.z<b.maxZ+1))continue;
  box(roadG,p.x,(height-.7)/2,p.z,1.08,height-.7,1.08,concrete);const cross=box(roadG,p.x,height-.82,p.z,6.9,.32,1.3,concrete);cross.rotation.y=p.yaw;
  railPillars.push(aabb(p.x,(height-.7)/2,p.z,1.08,height-.7,1.08));
 }
 // Ground-level paths with paved, connected station approaches; separate from vehicle lane geometry.
 for(const link of stationPedestrianLinks())if(link.path.length>.15)ribbon(link.path,link.width,0,.12,.05,'#b6b7a8');
 for(const s of METRO_STATIONS){
  const station=new T.Group();station.position.set(s.x,0,s.z);station.rotation.y=Math.atan2(s.dx,s.dz);roadG.add(station);
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=144;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#193b49';ctx.fillRect(0,0,640,144);ctx.fillStyle='#82e0e7';ctx.font='bold 32px sans-serif';ctx.textAlign='center';ctx.fillText('AIR METRO  ·  '+String(s.index+1).padStart(2,'0'),320,45);ctx.fillStyle='#ffffff';ctx.font='bold 49px sans-serif';ctx.fillText(s.name.toUpperCase(),320,108);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;metroSigns.push(tex);
  const signMat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
  for(const side of [-1,1]){const sign=new T.Mesh(new T.PlaneGeometry(4,.9),signMat);sign.rotation.y=Math.PI/2;sign.position.set(side*6.13,height+2.04,0);station.add(sign);}
  for(const side of [-1,1]){
   box(station,side*4.65,height+.06,0,2.7,.30,14,concrete);box(station,side*3.43,height+.24,0,.12,.04,14,'#edc357');
   box(station,side*4.65,height+2.55,0,2.9,.19,14.3,'#6d929b');
   for(const z of [-5.7,0,5.7])box(station,side*5.82,height+1.4,z,.17,2.35,.17,steel);
   for(const z of [-3,3])box(station,side*5.45,height+.55,z,.45,.48,1.8,'#42626b');
  }
  for(let i=0;i<34;i++){const top=.08+(i+1)/34*(height+.21-.08);box(station,s.side*5.15,top/2,s.accessDirection*(19-(i+.5)*13/34),1.5,top,13/34+.02,concrete);}
  for(const side of [-1,1])for(let i=0;i<7;i++){const f=i/6,top=.08+f*(height+.21-.08);box(station,s.side*5.15+side*.76,top+.50,s.accessDirection*(19-f*13),.09,.99,.09,steel);}
 }
 for(const [i,track] of METRO_TRACKS.entries()){
  const train=new T.Group(),cars=[],doors=[];scene.add(train);
  for(let k=-1;k<=1;k++){const car=new T.Group();train.add(car);cars.push({car,k});box(car,0,.99,0,2.35,1.62,3.85,'#e5d6ac');box(car,0,1.85,0,2.27,.15,3.78,'#ed6b32');for(let side of [-1,1]){box(car,side*1.185,1.28,0,.045,.57,2.92,'#467a8b');for(let leaf of [-1,1]){const door=box(car,side*1.21,.97,leaf*.24,.065,1.44,.46,'#dfb58d');doors.push({door,z:door.position.z,leaf})}for(const q of [-1.23,1.23])wheel(car,side*.72,.31,q,.30)}box(car,0,1.16,-1.95,1.2,.84,.06,'#5d8a97');}
  trains.push({train,track,offset:i*25,doors,cars});
 }
  // Batch static rail pieces by material (ties, decks, pillars, platforms); no per-sleeper draw calls.
 roadG.updateMatrixWorld(true);const staticParts=new Map();roadG.traverse(o=>{if(!o.isMesh)return;const k=o.material.uuid,g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(!staticParts.has(k))staticParts.set(k,{material:o.material,geometry:[]});staticParts.get(k).geometry.push(g);});
 roadG.clear();for(const {material,geometry} of staticParts.values()){const merged=mergeGeometries(geometry,false);geometry.forEach(g=>g.dispose());if(merged){const mesh=new T.Mesh(merged,material);mesh.castShadow=!lite;mesh.receiveShadow=!lite;roadG.add(mesh)}}
 let active=true,lastTrafficTime=null;function update(s,t){
  const pending=[LAUNCH,...DISTRICTS,CONTACT].filter(d=>!groups.has(d.id)&&distanceToPad(s,d)<320).sort((a,b)=>distanceToPad(s,a)-distanceToPad(s,b))[0];if(pending)buildZone(pending);for(const d of [LAUNCH,...DISTRICTS,CONTACT]){const distance=distanceToPad(s,d);const g=groups.get(d.id);if(g)g.visible=distance<400}
  for(const n of npcs){if(!n.obj.parent.visible)continue;n.obj.position.x=n.baseX+Math.sin(t*.19+n.baseZ)*2;n.obj.position.z=n.baseZ+Math.cos(t*.16+n.baseX)*2;n.obj.rotation.y=t*.13+n.baseX}
  for(const d of dogs){if(!d.obj.parent.visible)continue;const x=s.x-d.d.x,z=s.z-d.d.z,dist=Math.hypot(x,z);let chase=dist<25;d.obj.position.x=chase?x*.65:Math.sin(t*.3)*8;d.obj.position.z=chase?z*.65:Math.cos(t*.25)*8;d.obj.rotation.y=Math.atan2(x-d.obj.position.x,z-d.obj.position.z)}
  for(const b of birds){if(!b.obj.parent.visible)continue;const scatter=distanceToPad(s,b.d)<20?5:1;b.obj.position.set(Math.sin(t*.3+b.i)*13*scatter,7+b.i*.9+Math.sin(t+b.i),Math.cos(t*.3+b.i)*13*scatter);b.obj.rotation.y=t*.5+b.i;b.obj.children[0].rotation.z=Math.sin(t*9+b.i)*.5;b.obj.children[1].rotation.z=-Math.sin(t*9+b.i)*.5}
  const dt=lastTrafficTime===null?0:Math.min(.13,Math.max(0,t-lastTrafficTime));lastTrafficTime=t;tickFleet(vehicles,dt,t,s.walking?s:null);
  for(const v of vehicles){const p=v.pose;v.v.visible=p.visible&&Math.hypot(s.x-p.x,s.z-p.z)<290;v.v.position.set(p.x,p.y,p.z);v.v.rotation.y=p.yaw;if(!v.special&&v.type!=='cycle'&&!v.fleet&&!v.fleetLoading&&Math.hypot(s.x-p.x,s.z-p.z)<160){v.fleetLoading=true;mountFleetVehicle(v.v,v.type,lite,v.colour).then(model=>{if(!model)return;if(!active){model.root.removeFromParent();return;}v.fleet=model;v.fallback.forEach(o=>o.visible=false);v.v.userData.wheels=model.wheels}).catch(e=>console.warn('Original fleet fallback:',e?.message))}if(v.special&&!v.licensed&&!v.loading&&!lite&&Math.hypot(s.x-p.x,s.z-p.z)<65){v.loading=true;mountSportsCar(v.v,lite).then(model=>{if(!active){model.root.removeFromParent();return;}v.licensed=model;v.fallback.forEach(o=>o.visible=false);v.v.userData.wheels=model.wheels}).catch(e=>console.warn('Traffic sports car fallback:',e?.message))}for(const pivot of v.v.userData.wheels||[])pivot.rotation.x=-p.distance/.36}
  for(const v of trains){const p=metroTrain(v.track,t,v.offset);for(const d of v.doors)d.door.position.z=d.z+(p.open?d.leaf*.4:0);v.train.visible=Math.hypot(s.x-p.x,s.z-p.z)<400;for(const {car,k} of v.cars){const q=metroSample(v.track.path,p.along+k*4.05*v.track.direction);car.position.set(q.x,RAIL_SURFACE,q.z);car.rotation.y=q.yaw+(v.track.direction<0?Math.PI:0)}}

   signals.forEach((sig,i)=>sig.material.color.set(Math.floor(t/8+i)%2?'#ff5c42':'#64e484'));
 }
 function nearest(s){return npcs.filter(n=>!n.ambient).map(n=>({...n,distance:Math.hypot(s.x-n.d.x-n.obj.position.x,s.z-n.d.z-n.obj.position.z)})).sort((a,b)=>a.distance-b.distance)[0]||null}
 function movingObstacles(s){return vehicles.filter(v=>v.pose?.visible&&Math.hypot(s.x-v.pose.x,s.z-v.pose.z)<24).map(v=>{const p=v.pose,f=vehicleFootprint(v.type),c=Math.abs(Math.cos(p.yaw)),q=Math.abs(Math.sin(p.yaw)),h=v.type==='bus'?2.5:1.6;return aabb(p.x,p.y+h/2,p.z,c*f.w+q*f.l,h,q*f.w+c*f.l)})}
 function pedestrianObstacles(s){return [...movingObstacles(s),...npcs.filter(n=>n.obj.parent.visible&&Math.hypot(s.x-n.d.x-n.obj.position.x,s.z-n.d.z-n.obj.position.z)<18).map(n=>aabb(n.d.x+n.obj.position.x,.85,n.d.z+n.obj.position.z,.45,1.7,.4))]}
 return{update,nearest,groups,vehicles,trains,movingObstacles,pedestrianObstacles,railPillars,dispose(){active=false;metroSigns.forEach(t=>t.dispose());roadG.removeFromParent();for(const v of vehicles)v.v.removeFromParent();for(const v of trains)v.train.removeFromParent()}};
}
export function ridePose(a,b,progress){return nearestRailRide(a,b,progress)}
