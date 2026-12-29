// Follow-camera safety for *virtual* flight. Keep the near-plane volume outside
// actual collision bounds, including ground slopes, and avoid rendering the
// player's own drone/car from inside its model during a shortened follow shot.
import {segmentHit} from './collision.js';
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const mix=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
function inside(p,b,r){return p[0]>b.minX-r&&p[0]<b.maxX+r&&p[1]>b.minY-r&&p[1]<b.maxY+r&&p[2]>b.minZ-r&&p[2]<b.maxZ+r}
const reach={drone:2.05,car:3.05,bike:2.2,cycle:2.2,walk:1.4};
export function nearbyCameraBoxes(origin,wanted,all,pad=1.2){
 const lo=origin.map((x,i)=>Math.min(x,wanted[i])-pad),hi=origin.map((x,i)=>Math.max(x,wanted[i])+pad);
 return all.filter(b=>b.minX<=hi[0]&&b.maxX>=lo[0]&&b.minY<=hi[1]&&b.maxY>=lo[1]&&b.minZ<=hi[2]&&b.maxZ>=lo[2]);
}
// A street-level view must not snap above a bridge it is driving under. Only
// consider a road layer at or below the current grounded vehicle's level.
export function cameraRoadFloor(terrainY,layers,playerY){
 return Math.max(terrainY,...(layers||[]).filter(q=>Number.isFinite(q.y)&&q.y<=playerY+.45).map(q=>q.y));
}
export function protectFlightCamera({state,wanted,target,boxes=[],floorAt=null,mode='drone',firstPerson=false,previous=null,previousTarget=null,smooth=1}){
 const origin=[state.x,state.y+(mode==='walk'?1.65:mode==='drone'?.48:1.65),state.z],player=[state.x,state.y+(mode==='walk'?.9:mode==='drone'?.15:.85),state.z];
 const near=.40,ground=(p)=>{const y=floorAt?.(p[0],p[2]);return Number.isFinite(y)?Math.max(.68,y+near+.08):.68};
 let goal=wanted.slice();goal[1]=Math.max(goal[1],ground(goal));
 let candidates=nearbyCameraBoxes(origin,goal,boxes,4.6);if(previous)candidates=[...new Set([...candidates,...nearbyCameraBoxes(origin,previous,boxes,4.6)])];
 const free=p=>p[1]>=ground(p)-.001&&!candidates.some(b=>inside(p,b,near));
 function safeSegment(a,b){
  if(!free(a))return null;
  let maxT=1;for(const obstacle of candidates){const h=segmentHit(a,b,obstacle,near);if(h!==null)maxT=Math.min(maxT,Math.max(0,h-.012));}
  const steps=Math.max(1,Math.ceil(dist(a,b)*maxT/.65));
  for(let i=1;i<=steps;i++){const t=maxT*i/steps,p=mix(a,b,t);if(!free(p))return mix(a,b,maxT*(i-1)/steps)}
  return mix(a,b,maxT);
 }
 let anchor=origin.slice();anchor[1]=Math.max(anchor[1],ground(anchor));
 // If the previous camera and the new player origin straddle a structure,
 // prefer a nearby verified camera anchor, not .03 of a segment starting inside it.
 if(!free(anchor)){let found=null;for(const y of [.45,.9,1.35,1.9,2.7,3.5]){const test=[anchor[0],anchor[1]+y,anchor[2]];if(free(test)){found=test;break}}
  if(!found){const top=Math.max(anchor[1],...candidates.filter(b=>anchor[0]>=b.minX-near&&anchor[0]<=b.maxX+near&&anchor[2]>=b.minZ-near&&anchor[2]<=b.maxZ+near).map(b=>b.maxY+near+.10));const test=[anchor[0],Math.max(top,ground(anchor)),anchor[2]];if(free(test))found=test}
  if(found)anchor=found;
 }
 let safe=safeSegment(anchor,goal);
 if(safe&&previous&&smooth<1){const blended=mix(previous,safe,smooth);blended[1]=Math.max(blended[1],ground(blended));safe=safeSegment(anchor,blended)||safe}
 // Keep a usable wide view when the wall would otherwise squeeze through
 // the player's model. Test alternate overhead and forward-ish clear anchors.
 let fallback=!safe||(!firstPerson&&dist(safe,player)<(reach[mode]||2));
 if(fallback){
  const yaw=state.yaw||0,alts=[[state.x+Math.sin(yaw)*3.2,state.y+3.4,state.z+Math.cos(yaw)*3.2],[state.x,state.y+3.5,state.z],
   [state.x-Math.sin(yaw)*.7,state.y+(mode==='walk'?1.7:mode==='drone'?1.35:2.4),state.z-Math.cos(yaw)*.7],anchor];
  for(const alt of alts){alt[1]=Math.max(alt[1],ground(alt));const p=safeSegment(anchor,alt);if(p&&free(p)&&dist(p,player)>=Math.min(2.2,reach[mode]||2)){safe=p;fallback=false;break}}
  if(!safe||!free(safe))safe=free(anchor)?anchor:alts.find(free);
  if(!safe){const roof=Math.max(...boxes.filter(b=>origin[0]>=b.minX-near&&origin[0]<=b.maxX+near&&origin[2]>=b.minZ-near&&origin[2]<=b.maxZ+near).map(b=>b.maxY),ground(origin));safe=[origin[0],roof+near+.25,origin[2]];fallback=true}
 }
 const hideOwn=firstPerson||dist(safe,player)<(reach[mode]||2)||fallback;
 // Protect the actual smoothed direction rather than just the desired eye.
 // A shortened eye can end up facing a surface centimeters away while the
 // old target still interpolates through it, blanking most of the view.
 let aim=previousTarget&&smooth<1?mix(previousTarget,target,smooth):target.slice();
 if(dist(safe,aim)<.7){aim=[state.x-Math.sin(state.yaw||0)*5,state.y+.5,state.z-Math.cos(state.yaw||0)*5]}
 if(['car','bike','cycle','walk'].includes(mode)){
  const clearView=a=>{const length=dist(safe,a);if(length<.7)return false;const end=mix(safe,a,Math.min(1,1.25/length));const visible=safeSegment(safe,end);return visible&&dist(visible,end)<.08};
  if(!clearView(aim)){const alternatives=[target,anchor,[safe[0],safe[1]+3,safe[2]-.25],[safe[0]+Math.cos(state.yaw||0)*3,safe[1],safe[2]-Math.sin(state.yaw||0)*3]];const clear=alternatives.find(clearView);if(clear)aim=clear.slice()}
 }
 return{position:safe,target:aim,hideOwn,shortened:dist(safe,goal)>.1};
}


// Cinematics are not follow rays to the player: keep their own authored framing,
// but lift the *actual smoothed eye* above an intersected roof or steep terrain.
export function protectCinematicEye(position,boxes=[],floorAt=null){
 const p=position.slice(),floor=floorAt?.(p[0],p[2]);if(Number.isFinite(floor))p[1]=Math.max(p[1],floor+.50);
 const near=.4;for(let n=0;n<4;n++){const hits=boxes.filter(b=>inside(p,b,near));if(!hits.length)break;p[1]=Math.max(p[1],...hits.map(b=>b.maxY+near+.12))}
 return p;
}
