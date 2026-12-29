// Optional visual layer for the actual road race. No new models/textures,
// global traffic replacement, collision bodies, cameras or render passes.
// Caller owns the existing player car and camera: only 3 AI opponents mount.
import * as T from 'three';
import {createFleetVisuals} from './vehicle-assets.js';
import {wheelContactGeometry} from './vehicle-grounding.js';
import {renderVehicleDamage,clearVehicleDamage} from './vehicle-damage.js';
import {createVehicleLampController} from './vehicle-lighting.js';
import {STREET_RACE_CARS} from './street-race.js';

const active=s=>s?.phase==='countdown'||s?.phase==='racing'||s?.phase==='finished';
const finite=(n)=>Number.isFinite(n);
const radius=wheelContactGeometry('sedan',true,'SportCoupe').radius;

export function createStreetRacePresentation(scene,{course:defaultCourse,quality='low',onError=()=>{},fleetFactory=createFleetVisuals,lampFactory=createVehicleLampController}={}){
 if(!scene?.isObject3D)throw TypeError('Street race presentation requires an existing city scene');
 const group=new T.Group(),fleet=fleetFactory(),lamps=lampFactory(),entries=new Map();group.name='AIR Ring Circuit · race-only visuals';group.visible=false;scene.add(group);
 let disposed=false,lastGate=-1;
 for(let i=1;i<STREET_RACE_CARS.length;i++){
  const c=STREET_RACE_CARS[i],g=new T.Group(),proxy=fleet.proxy('sport',i,c.colour,quality==='low');
  g.name=c.id;g.visible=false;g.add(proxy);group.add(g);
  entries.set(c.id,{g,proxy,detail:null,request:null,retryAt:-Infinity,colour:c.colour,visible:false,detailVisible:false,roll:0,lastX:null,lastZ:null});
 }
 // Translucent navigational guide, not a collidable gantry. It occupies the
 // actual ordered checkpoint's existing lane span, with depth testing so it
 // cannot shine through a building. Only the current gate is submitted.
 const guide=new T.Group(),mat=new T.MeshBasicMaterial({color:0xffa15a,transparent:true,opacity:.72,depthWrite:false,toneMapped:false});
 const pegGeo=new T.BoxGeometry(.10,2.4,.10),barGeo=new T.BoxGeometry(1,.12,.10),left=new T.Mesh(pegGeo,mat),right=new T.Mesh(pegGeo,mat),bar=new T.Mesh(barGeo,mat);
 guide.name='Current surveyed checkpoint (visual only)';left.position.y=right.position.y=1.2;bar.position.y=2.4;guide.add(left,right,bar);guide.visible=false;group.add(guide);
 function hide(){group.visible=false;guide.visible=false;lastGate=-1;for(const e of entries.values()){e.g.visible=false;e.lastX=e.lastZ=null;}}
 function update(snap,elapsed=0,{course=defaultCourse,quality:tier=quality,time='sunset',weather='clear'}={}){
  if(disposed)return;
  if(!active(snap)||!snap.player){hide();return}
  group.visible=true;const player=snap.player;
  for(const c of snap.cars||[]){
   const e=entries.get(c.id);if(!e)continue;const p=c.state;
   if(!p||![p.x,p.y,p.z,p.yaw].every(finite)){e.g.visible=false;continue}
   const range=Math.hypot(p.x-player.x,p.z-player.z,p.y-player.y),draw=range<200,effective=draw&&range<(tier==='low'?42:tier==='medium'?68:95);
   e.g.visible=draw;
   if(e.lastX!==null&&Math.hypot(p.x-e.lastX,p.z-e.lastZ)<9)e.roll+=Math.hypot(p.x-e.lastX,p.z-e.lastZ)*Math.sign(p.groundSpeed||1)/Math.max(.1,radius);
   e.lastX=p.x;e.lastZ=p.z;e.g.position.set(p.x,p.y-.1,p.z);e.g.rotation.set(p.pitch||0,p.yaw,p.roll||0,'YXZ');
   if(!draw)continue;
   if(effective&&!e.detail&&!e.request&&elapsed>=e.retryAt){
    e.request=fleet.closeModel(e.g,'SportCoupe',tier==='low',e.colour).then(model=>{
     if(!model)return;if(disposed){model.root.removeFromParent();return}
     model.root.visible=false;e.detail=model;
    }).catch(error=>{e.retryAt=elapsed+20;onError(error);}).finally(()=>e.request=null);
   }
   const wantDetail=!!e.detail&&effective;
   if(wantDetail!==e.detailVisible){clearVehicleDamage(e.g);e.detailVisible=wantDetail;e.proxy.visible=!wantDetail;if(e.detail)e.detail.root.visible=wantDetail;}
   if(!wantDetail){const lod=range<(tier==='low'?40:70)?'medium':'far';if(e.proxy.userData.lod!==lod){clearVehicleDamage(e.g);fleet.setProxyLOD(e.proxy,e.colour,lod);}}
   if(wantDetail){e.detail.setShadows(tier!=='low');for(const wheel of e.detail.wheels)wheel.rotation.x=e.roll;}
   renderVehicleDamage(e.g,p.rideDamage);
   lamps.update(e.g,{speed:snap.phase==='finished'?0:p.groundSpeed,time,weather,brake:snap.phase==='finished'||p.groundSpeed<.08},elapsed);
  }
  const pl=snap.cars?.find(c=>c.id===STREET_RACE_CARS[0].id),gate=course?.gates?.[pl?.nextGate];
  guide.visible=snap.phase!=='finished'&&!!gate;
  if(guide.visible&&gate.id!==lastGate){lastGate=gate.id;guide.position.set(gate.x,gate.y+.04,gate.z);guide.rotation.y=Math.atan2(-gate.dx,-gate.dz);left.position.x=-gate.halfWidth;right.position.x=gate.halfWidth;bar.scale.x=gate.halfWidth*2;}
 }
 function dispose(){if(disposed)return;disposed=true;for(const e of entries.values())clearVehicleDamage(e.g);lamps.dispose();fleet.dispose();pegGeo.dispose();barGeo.dispose();mat.dispose();group.removeFromParent();group.clear();entries.clear();}
 return{group,update,hide,dispose,async ready(){await Promise.all([...entries.values()].map(e=>e.request));return [...entries.values()].filter(e=>!!e.detail).length}};
}

// Pure render-ready data keeps the main world HUD out of the controller and
// supports a compact mobile/desktop presentation. Existing player controls
// remain unchanged; only a user-confirmed start enables any race objects.
export function streetRaceHud(snap,course){
 if(!active(snap)||!snap.player)return null;
 const me=snap.ranking.find(c=>c.id===STREET_RACE_CARS[0].id);
 const next=course.gates[me?.checkpoint]??null;
 return {phase:snap.phase,name:course.name,position:snap.playerPosition,total:snap.ranking.length,lap:Math.min(snap.laps,(me?.lap??0)+1),laps:snap.laps,checkpoints:course.gates.length,checkpoint:me?.checkpoint??0,next,distance:next?Math.round(Math.hypot(next.x-snap.player.x,next.z-snap.player.z)):null,countdown:snap.countdown,elapsed:snap.elapsed,damage:Math.round((me?.damage||0)*100),ranking:snap.ranking,failure:snap.failure};
}
