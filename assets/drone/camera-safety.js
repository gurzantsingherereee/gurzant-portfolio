import {cameraProfile} from './camera-profiles.js';
// Follow-camera safety for *virtual* flight. Keep the near-plane volume outside
// actual collision bounds, including ground slopes, and avoid rendering the
// player's own drone/car from inside its model during a shortened follow shot.
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const mix=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
const finitePoint=p=>p?.length===3&&Array.from(p).every(Number.isFinite);
function inside(p,b,r){return p[0]>b.minX-r&&p[0]<b.maxX+r&&p[1]>b.minY-r&&p[1]<b.maxY+r&&p[2]>b.minZ-r&&p[2]<b.maxZ+r}
// Camera clearance is an OPEN padded volume, matching inside(). A ray
// touching an edge while moving away or sliding along it is clear. The
// game's general segmentHit deliberately treats touching as a collision;
// reusing it here falsely pins every camera ray at t=0 on an exact face.
export function cameraSegmentHit(a,b,box,pad=.4){
 let lo=0,hi=1;
 const tolerance=1e-8;
 for(const [axis,min,max] of [[0,'minX','maxX'],[1,'minY','maxY'],[2,'minZ','maxZ']]){
  // Numerical noise at the exact padded surface is not penetration.
  const lower=box[min]-pad+tolerance,upper=box[max]+pad-tolerance,d=b[axis]-a[axis];
  if(lower>=upper)return null;
  if(Math.abs(d)<1e-9){if(a[axis]<=lower||a[axis]>=upper)return null;continue}
  const t1=(lower-a[axis])/d,t2=(upper-a[axis])/d;
  lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));
  if(hi<=lo)return null;
 }
 return lo;
}
const reach={drone:2.05,car:3.05,jeep:3.2,dirtbike:2.2,bike:2.2,cycle:2.2,walk:1.4};
export function nearbyCameraBoxes(origin,wanted,all,pad=1.2){
 const lo=origin.map((x,i)=>Math.min(x,wanted[i])-pad),hi=origin.map((x,i)=>Math.max(x,wanted[i])+pad);
 return all.filter(b=>b.minX<=hi[0]&&b.maxX>=lo[0]&&b.minY<=hi[1]&&b.maxY>=lo[1]&&b.minZ<=hi[2]&&b.maxZ>=lo[2]);
}
// A street-level view must not snap above a bridge it is driving under. Only
// consider a road layer at or below the current grounded vehicle's level.
export function cameraRoadFloor(terrainY,layers,playerY,margin=.45){
 let y=terrainY;for(const q of layers||[])if(Number.isFinite(q.y)&&q.y<=playerY+margin)y=Math.max(y,q.y);return y;
}
export function protectFlightCamera({state,wanted,target,boxes=[],floorAt=null,mode='drone',firstPerson=false,previous=null,previousTarget=null,smooth=1,manualLook=null,transitioning=false,allowBelowGround=false}){
 if(![state.x,state.y,state.z].every(Number.isFinite)){
  const eye=finitePoint(previous)?previous.slice():[0,6,12];
  const aim=finitePoint(previousTarget)&&dist(eye,previousTarget)>=.7?previousTarget.slice():[eye[0],eye[1],eye[2]-5];
  return {position:eye,target:aim,hideOwn:true,shortened:true};
 }
 const yaw=Number.isFinite(state.yaw)?state.yaw:0;
 const origin=[state.x,state.y+(mode==='walk'?1.65:mode==='drone'?.48:1.65),state.z],player=[state.x,state.y+(mode==='walk'?.9:mode==='drone'?.15:.85),state.z];
 const walkingFollow=mode==='walk'&&!firstPerson,near=.40,ground=(p)=>{const y=floorAt?.(p[0],p[2]);return Number.isFinite(y)?Math.max(allowBelowGround?-Infinity:.68,y+near+.08):.68};
 previous=finitePoint(previous)?previous:null;previousTarget=finitePoint(previousTarget)?previousTarget:null;smooth=Number.isFinite(smooth)?Math.max(0,Math.min(1,smooth)):1;
 target=finitePoint(target)?target:[state.x-Math.sin(yaw)*5,state.y+(walkingFollow?1.15:.5),state.z-Math.cos(yaw)*5];
 // walkCameraPose encodes explicit pitch in target elevation. Keep deliberate
 // look input distinct from an emergency overhead fallback at neutral pitch.
 const profile=cameraProfile(mode);
 const expectedAim=state.y+(mode==='walk'?(firstPerson?profile.eye[1]:1.15):mode==='drone'?(firstPerson?0:.22):firstPerson?profile.eye[1]:1);
 // The explicit input flag (when supplied by the controller) wins. Keep
 // compatibility with pose callers that encode pitch in target elevation.
 // Close/follow height differs by mode now and is not a pitch signal.
 const intentionalPitch=manualLook??(Math.abs(target[1]-expectedAim)>.08);
 const horizontal=p=>Math.hypot(p[0]-state.x,p[2]-state.z);
 let goal=finitePoint(wanted)?wanted.slice():[state.x+Math.sin(yaw)*3.2,state.y+2.7,state.z+Math.cos(yaw)*3.2];goal[1]=Math.max(goal[1],ground(goal));
 let candidates=nearbyCameraBoxes(origin,goal,boxes,4.6);if(previous)candidates=[...new Set([...candidates,...nearbyCameraBoxes(origin,previous,boxes,4.6)])];
 const free=p=>finitePoint(p)&&p[1]>=ground(p)-.001&&!candidates.some(b=>inside(p,b,near));
 function safeSegment(a,b){
  if(!free(a)||!finitePoint(b))return null;
  let maxT=1;for(const obstacle of candidates){const h=cameraSegmentHit(a,b,obstacle,near);if(h!==null)maxT=Math.min(maxT,Math.max(0,h-.012));}
  const steps=Math.max(1,Math.ceil(dist(a,b)*maxT/.65));
  for(let i=1;i<=steps;i++){const t=maxT*i/steps,p=mix(a,b,t);if(!free(p))return mix(a,b,maxT*(i-1)/steps)}
  return mix(a,b,maxT);
 }
 let anchor=origin.slice();anchor[1]=Math.max(anchor[1],ground(anchor));
 // If the previous camera and the new player origin straddle a structure,
 // prefer a nearby verified camera anchor, not .03 of a segment starting inside it.
 if(!free(anchor)){let found=null;
  if(mode==='walk'){
   // A walker's physical body can fit under a stair or low ceiling while
   // the larger camera safety sphere at head height does not. Search the
   // same storey at shoulder/chest height before lifting through a slab.
   outer:for(const h of [1.25,1.05,1.55])for(const radius of [0,.45,.85])for(const a of radius?[yaw,yaw+Math.PI/2,yaw-Math.PI/2,yaw+Math.PI]:[0]){
    const test=[state.x+Math.sin(a)*radius,state.y+h,state.z+Math.cos(a)*radius];
    if(free(test)&&!candidates.some(b=>cameraSegmentHit(player,test,b,.06)!==null)){found=test;break outer}
   }
  }
  if(!found)for(const y of [.45,.9,1.35,1.9,2.7,3.5]){const test=[anchor[0],anchor[1]+y,anchor[2]];if(free(test)){found=test;break}}
  if(!found){const top=Math.max(anchor[1],...candidates.filter(b=>anchor[0]>=b.minX-near&&anchor[0]<=b.maxX+near&&anchor[2]>=b.minZ-near&&anchor[2]<=b.maxZ+near).map(b=>b.maxY+near+.10));const test=[anchor[0],Math.max(top,ground(anchor)),anchor[2]];if(free(test))found=test}
  if(found)anchor=found;
 }
 let safe=safeSegment(anchor,goal);
 if(safe&&previous&&smooth<1){const blended=mix(previous,safe,smooth);blended[1]=Math.max(blended[1],ground(blended));safe=safeSegment(anchor,blended)||safe}
 // Keep a usable wide view when the wall would otherwise squeeze through
 // the player's model. Test alternate overhead and forward-ish clear anchors.
 // During an explicit local camera transition, allow a safe close eye to
 // ease out gradually: hideOwn below still conceals the intersecting model.
 // An unsafe eye always takes the emergency geometry fallback.
 let fallback=!safe||(!transitioning&&!firstPerson&&(dist(safe,player)<(reach[mode]||2)||(walkingFollow&&horizontal(safe)<1.15)));
 if(fallback&&walkingFollow){
  // The avatar can cross a doorway that does not fit the normal camera
  // boom. Pull the camera to a same-storey shoulder/eye, never choose the
  // overhead slot merely because its *vertical* distance clears the body.
  const bearing=Math.atan2(goal[2]-state.z,goal[0]-state.x),offsets=[0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,3*Math.PI/4,-3*Math.PI/4,Math.PI];
  let best=null,bestScore=-Infinity;
  search:for(const r of [2.25,1.55,.95,.45])for(const delta of offsets)for(const h of [1.65,1.35,1.90]){
   const a=bearing+delta,q=[state.x+Math.cos(a)*r,state.y+h,state.z+Math.sin(a)*r];q[1]=Math.max(q[1],ground(q));
   if(q[1]>state.y+2.35)continue;
   const p=safeSegment(anchor,q);
   if(!p||!free(p)||p[1]>state.y+2.35)continue;
   const range=horizontal(p),score=Math.min(2.25,range)-Math.abs(delta)*.24-Math.abs(p[1]-(state.y+1.65))*.42;
   if(range>=.30&&score>bestScore){best=p;bestScore=score;}
   if(delta===0&&range>=1.4&&Math.abs(p[1]-(state.y+1.65))<.16)break search;
  }
  // A truly narrow opening may only fit the player's own eye. In this
  // case conceal the avatar and use its safe eye instead of showing it
  // from the ceiling. Existing roof fallback still protects an exceptional
  // position with no valid same-storey camera volume.
  if(best){safe=best;fallback=false;}
  else if(free(anchor)&&anchor[1]<=state.y+2.35){safe=anchor;fallback=false;}
 }

 if(fallback){
  const alts=[[state.x+Math.sin(yaw)*3.2,state.y+3.4,state.z+Math.cos(yaw)*3.2],[state.x,state.y+3.5,state.z],
   [state.x-Math.sin(yaw)*.7,state.y+(mode==='walk'?1.7:mode==='drone'?1.35:2.4),state.z-Math.cos(yaw)*.7],anchor];
  for(const alt of alts){alt[1]=Math.max(alt[1],ground(alt));const p=safeSegment(anchor,alt);if(p&&free(p)&&dist(p,player)>=Math.min(2.2,reach[mode]||2)){safe=p;fallback=false;break}}
  if(!safe||!free(safe))safe=free(anchor)?anchor:alts.find(free);
  if(!safe){const roof=Math.max(...boxes.filter(b=>origin[0]>=b.minX-near&&origin[0]<=b.maxX+near&&origin[2]>=b.minZ-near&&origin[2]<=b.maxZ+near).map(b=>b.maxY).filter(Number.isFinite),ground(origin));safe=[origin[0],roof+near+.25,origin[2]];fallback=true}
 }
 const hideOwn=firstPerson||dist(safe,player)<(reach[mode]||2)||(walkingFollow&&horizontal(safe)<1.4)||fallback;
 // Protect the actual smoothed direction rather than just the desired eye.
 // A shortened eye can end up facing a surface centimeters away while the
 // old target still interpolates through it, blanking most of the view.
 let aim=previousTarget&&smooth<1?mix(previousTarget,target,smooth):target.slice();
 if(!finitePoint(aim)||dist(safe,aim)<.7){aim=[safe[0]-Math.sin(yaw)*5,safe[1],safe[2]-Math.cos(yaw)*5]}
 if(['car','bike','cycle','jeep','dirtbike','walk','drone','boat'].includes(mode)){
  // A third-person emergency target must retain a usable level view. The
  // previous upward-only fallback could point directly at the sky when the
  // camera shortened inside a furnished room or against a coastal fence.
  const usable=a=>{
   if(!finitePoint(a)||dist(safe,a)<.7)return false;
   if(intentionalPitch)return true;
   const span=Math.hypot(a[0]-safe[0],a[2]-safe[2]),dy=a[1]-safe[1];
   return dy<=Math.max(.45,.90*span)&&dy>=-Math.max(.28,.72*span);
  };
  const clearView=a=>{if(!usable(a))return false;const length=dist(safe,a),probe=firstPerson&&intentionalPitch?.18:1.25,end=mix(safe,a,Math.min(1,probe/length));const visible=safeSegment(safe,end);return visible&&dist(visible,end)<.08};
  if(!clearView(aim)){
   const desired=Math.hypot(target[0]-safe[0],target[2]-safe[2])>.2?Math.atan2(target[2]-safe[2],target[0]-safe[0]):Math.atan2(-Math.cos(yaw),-Math.sin(yaw));
   const horizontal=[0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,3*Math.PI/4,-3*Math.PI/4,Math.PI].map(d=>[safe[0]+Math.cos(desired+d)*4,safe[1],safe[2]+Math.sin(desired+d)*4]);
   // Prefer the desired view and a view of the visitor before looking aside.
   const direction=finitePoint(wanted)?target.map((v,i)=>safe[i]+v-wanted[i]):target;
   const alternatives=firstPerson?[direction,...horizontal]:walkingFollow&&hideOwn?[target,...horizontal]:[target,player,anchor,...horizontal],clear=alternatives.find(clearView);
   if(clear)aim=clear.slice();
   else{
    // Tight corners may have no completely clear 1.25 metre ray. Keep the
    // level bearing with the greatest genuine clearance, never an empty sky.
    let best=horizontal[0],score=-1;
    for(const a of horizontal){const end=mix(safe,a,1.25/4),p=safeSegment(safe,end),d=p?dist(safe,p):0;if(d>score){score=d;best=a}}
    aim=best;
   }
  }
 }
 if(!finitePoint(aim)||dist(safe,aim)<.7)aim=[safe[0]-Math.sin(yaw)*5,safe[1],safe[2]-Math.cos(yaw)*5];
 return{position:safe,target:aim,hideOwn,shortened:dist(safe,goal)>.1};
}


// Cinematics are not follow rays to the player: keep their own authored framing,
// but lift the *actual smoothed eye* above an intersected roof or steep terrain.
export function protectCinematicEye(position,boxes=[],floorAt=null){
 const p=position.slice(),floor=floorAt?.(p[0],p[2]);if(Number.isFinite(floor))p[1]=Math.max(p[1],floor+.50);
 const near=.4;for(let n=0;n<4;n++){const hits=boxes.filter(b=>inside(p,b,near));if(!hits.length)break;p[1]=Math.max(p[1],...hits.map(b=>b.maxY+near+.12))}
 return p;
}
