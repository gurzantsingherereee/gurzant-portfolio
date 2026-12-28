import * as T from 'three';
import { DISTRICTS,CONTACT,LAUNCH,ROAD_LINKS,distanceToPad,nearestPad } from './flight.js';
export const characters=[
 {id:'chai',name:'Chai seller',line:'Welcome to the bazaar. Explore the food boards beside the sweet shop.',district:'food'},
 {id:'shop',name:'Shopkeeper',line:'Try the Lakefront landing pad for beauty projects.',district:'beauty'},
 {id:'photo',name:'Photographer',line:'Use Photo in your HUD to capture the city. The gallery has labelled placeholders until real photographs are supplied.',district:'tech'},
 {id:'post',name:'Postman',line:'The Hill Viewpoint is a scenic route to the contact page.',district:'village'},
 {id:'performer',name:'Street performer',line:'The Night District has identity and motion work. Take a look around.',district:'drinks'}
];
export function createCityLife(scene,lite,textures=new Map()){
 const mats=new Map(),groups=new Map(),vehicles=[],npcs=[],dogs=[],birds=[],trains=[],signals=[];
 const m=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));return mats.get(c)};
 const box=(g,x,y,z,w,h,d,c)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m(c));o.position.set(x,y,z);g.add(o);return o};
 const sphere=(g,x,y,z,r,c)=>{const o=new T.Mesh(new T.SphereGeometry(r,8,6),m(c));o.position.set(x,y,z);g.add(o);return o};
 const wheel=(g,x,y,z,r)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,.19,10),m('#202827'));o.rotation.z=Math.PI/2;o.position.set(x,y,z);g.add(o);return o};
 function person(g,x,z,color){const p=new T.Group();p.position.set(x,0,z);g.add(p);sphere(p,0,1.55,0,.21,'#b27b54');box(p,0,1.09,0,.38,.71,.28,color);box(p,-.13,.42,0,.14,.74,.18,'#33414a');box(p,.13,.42,0,.14,.74,.18,'#33414a');for(let s of [-1,1])box(p,s*.29,1.02,0,.12,.55,.15,'#b27b54');return p}
 function vehicle(g,type,col){const v=new T.Group();g.add(v);const d=type==='bus'?6:type==='cycle'?2.3:3.4,w=type==='cycle'?.35:1.65;box(v,0,.63,0,w,.56,d,col);if(type!=='cycle'){box(v,0,1.12,-.15,w*.88,.65,d*.55,'#91bac3');box(v,0,1.52,-.15,w,.16,d*.6,col);for(let s of [-1,1])for(let z of [-d*.32,d*.32])wheel(v,s*w*.51,.39,z,.38)}else{wheel(v,0,.4,-.85,.4);wheel(v,0,.4,.85,.4);person(v,0,0,col)}return v}
 function buildZone(d){const g=new T.Group();g.position.set(d.x,0,d.z);scene.add(g);groups.set(d.id,g);
  const c=characters.find(p=>p.district===d.id);if(c){const obj=person(g,-10,8,'#f09c37');npcs.push({...c,obj,d,baseX:-10,baseZ:8});if(c.id==='chai'){box(g,-12,.65,8,2.2,1.3,1.2,'#b46d36');sphere(g,-12,1.53,8,.29,'#c9cacc')}}
  for(let i=0;i<(lite?3:6);i++){const obj=person(g,-18+i*6,15,i%2?'#b94d58':'#38867b');npcs.push({obj,d,baseX:-18+i*6,baseZ:15,ambient:true})}
  const dog=new T.Group();g.add(dog);box(dog,0,.52,0,.42,.38,.76,'#ac7e49');sphere(dog,0,.76,.49,.25,'#b38f5b');for(let s of [-1,1])for(let z of [-.22,.22])box(dog,s*.15,.22,z,.09,.41,.1,'#98673e');dogs.push({obj:dog,d});
  for(let i=0;i<4;i++){const bird=new T.Group();g.add(bird);box(bird,-.22,0,0,.44,.06,.12,'#384453');box(bird,.22,0,0,.44,.06,.12,'#384453');birds.push({obj:bird,d,i})}
  // Station and elevated platforms; coastal lines share the road corridor.
  box(g,22,1,-18,11,2,5,'#4c6c76');box(g,22,2.55,-18,12,.2,6,'#eca65f');for(let s of [-1,1])box(g,22+s*4.6,1.8,-18,.15,1.7,4,'#f4e5cb');
  const c1=new T.Mesh(new T.SphereGeometry(.22,8,6),new T.MeshBasicMaterial({color:'#68e17f'}));c1.position.set(13,3,12);g.add(c1);box(g,13,1.4,12,.12,2.8,.12,'#425958');signals.push(c1);
  if(d.id==='village'){box(g,26,2.8,-4,9,5.6,6,'#cfb18b');box(g,26,5.7,-4,10,.3,7,'#b45539');box(g,26,1.75,-.92,2.5,3.5,.15,'#513c2d');box(g,26,3.75,-.78,4.5,.8,.1,'#ba7f48')}
  return g;
 }
 const roadG=new T.Group();scene.add(roadG);const artwork=[...textures.values()];
 for(let i=0;i<ROAD_LINKS.length;i++){const [a,b]=ROAD_LINKS[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);
  const line=new T.Group();line.position.set((a.x+b.x)/2,2.8,(a.z+b.z)/2);line.rotation.y=angle;roadG.add(line);
  for(let s of [-1,1])box(line,10+s*.65,0,0,.14,.15,l-67,'#71838a');for(let j=0;j<l-100;j+=62)box(line,10,-1.4,-l/2+50+j,.65,2.8,.65,'#a4aaa1');
  for(let k=0;k<(lite?2:4);k++){const type=['car','bus','rickshaw','cycle'][k%4],v=vehicle(scene,type,['#a64432','#ebc367','#3f8a65','#b4b2a2'][k%4]);if(type==='bus'&&artwork.length){const t=artwork[(i+k)%artwork.length];for(let side of [-1,1]){const ad=new T.Mesh(new T.PlaneGeometry(3.4,.70),new T.MeshBasicMaterial({map:t}));ad.rotation.y=side*Math.PI/2;ad.position.set(side*.84,.87,0);v.add(ad)}}vehicles.push({v,a,b,l,offset:k*.27+i*.1,dir:k%2?-1:1,type})}
  const train=new T.Group(),doors=[];scene.add(train);for(let k=0;k<3;k++){box(train,0,.85,k*4.1,2.35,1.7,3.9,'#dfc9a0');box(train,0,1.74,k*4.1,2.3,.14,3.9,'#ed6b32');for(let s of [-1,1])box(train,s*1.185,1.08,k*4.1,.05,.63,2.9,'#467a8b');box(train,0,1.06,k*4.1+2.0,1.2,.84,.06,'#5d8a97');for(let side of [-1,1])for(let leaf of [-1,1]){const door=box(train,side*1.21,.93,k*4.1+leaf*.24,.065,1.5,.46,'#dfb58d');doors.push({door,z:door.position.z,leaf})}};trains.push({train,a,b,l,offset:i*.16,doors});
 }
 function update(s,t){
  const pending=[LAUNCH,...DISTRICTS,CONTACT].filter(d=>!groups.has(d.id)&&distanceToPad(s,d)<320).sort((a,b)=>distanceToPad(s,a)-distanceToPad(s,b))[0];if(pending)buildZone(pending);for(const d of [LAUNCH,...DISTRICTS,CONTACT]){const distance=distanceToPad(s,d);const g=groups.get(d.id);if(g)g.visible=distance<400}
  for(const n of npcs){if(!n.obj.parent.visible)continue;n.obj.position.x=n.baseX+Math.sin(t*.19+n.baseZ)*2;n.obj.position.z=n.baseZ+Math.cos(t*.16+n.baseX)*2;n.obj.rotation.y=t*.13+n.baseX}
  for(const d of dogs){if(!d.obj.parent.visible)continue;const x=s.x-d.d.x,z=s.z-d.d.z,dist=Math.hypot(x,z);let chase=dist<25;d.obj.position.x=chase?x*.65:Math.sin(t*.3)*8;d.obj.position.z=chase?z*.65:Math.cos(t*.25)*8;d.obj.rotation.y=Math.atan2(x-d.obj.position.x,z-d.obj.position.z)}
  for(const b of birds){if(!b.obj.parent.visible)continue;const scatter=distanceToPad(s,b.d)<20?5:1;b.obj.position.set(Math.sin(t*.3+b.i)*13*scatter,7+b.i*.9+Math.sin(t+b.i),Math.cos(t*.3+b.i)*13*scatter);b.obj.rotation.y=t*.5+b.i;b.obj.children[0].rotation.z=Math.sin(t*9+b.i)*.5;b.obj.children[1].rotation.z=-Math.sin(t*9+b.i)*.5}
  for(const v of vehicles){let f=((t*(v.type==='cycle'?3:8)/v.l+v.offset)%1);if(v.dir<0)f=1-f;const x=T.MathUtils.lerp(v.a.x,v.b.x,f),z=T.MathUtils.lerp(v.a.z,v.b.z,f);v.v.visible=Math.hypot(s.x-x,s.z-z)<340;v.v.position.set(x+v.dir*2.2,0,z);v.v.rotation.y=Math.atan2(v.b.x-v.a.x,v.b.z-v.a.z)+(v.dir<0?Math.PI:0)}
  for(const v of trains){const p=(t*18/v.l+v.offset)%1,f=Math.max(0,Math.min(1,(p-.04)/.92)),open=p<.04||p>.96;for(const d of v.doors)d.door.position.z=d.z+(open?d.leaf*.4:0);const x=T.MathUtils.lerp(v.a.x,v.b.x,f),z=T.MathUtils.lerp(v.a.z,v.b.z,f);v.train.visible=Math.hypot(s.x-x,s.z-z)<440;v.train.position.set(x+10,3.1,z);v.train.rotation.y=Math.atan2(v.b.x-v.a.x,v.b.z-v.a.z)}
  signals.forEach((sig,i)=>sig.material.color.set(Math.floor(t/8+i)%2?'#ff5c42':'#64e484'));
 }
 function nearest(s){return npcs.filter(n=>!n.ambient).map(n=>({...n,distance:Math.hypot(s.x-n.d.x-n.obj.position.x,s.z-n.d.z-n.obj.position.z)})).sort((a,b)=>a.distance-b.distance)[0]||null}
 return{update,nearest,groups};
}
export function ridePose(a,b,progress){const t=Math.max(0,Math.min(1,progress)),x=T.MathUtils.lerp(a.x,b.x,t),z=T.MathUtils.lerp(a.z,b.z,t),dx=b.x-a.x,dz=b.z-a.z,near=t<.15||t>.85;return {position:[x+8,near?3.1:6.1,z],target:[x+dx*.1,5,z+dz*.1],underground:t<.15,station:near}}
