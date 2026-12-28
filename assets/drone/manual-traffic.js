// Ground vehicle controller: actual drivable surfaces, bounded acceleration,
// curb crawl, swept oriented body collisions. Pure JS, no renderer or UI.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dot=(a,b)=>a.x*b.x+a.z*b.z;
const forward=yaw=>({x:-Math.sin(yaw),z:-Math.cos(yaw)}),right=yaw=>({x:Math.cos(yaw),z:-Math.sin(yaw)});
export const RIDE_SHAPES={car:{w:2.15,l:4.65,h:1.55,axleX:.84,front:1.35,rear:1.35,accel:4.1,brake:8.2,max:16,reverse:3.5},bike:{w:.85,l:2.25,h:2.08,axleX:0,front:.91,rear:.91,accel:3.4,brake:7,max:13,reverse:1.8},cycle:{w:.65,l:2.15,h:2.05,axleX:0,front:.93,rear:.93,accel:2.4,brake:5,max:6,reverse:1.1}};
export const groundShape=mode=>RIDE_SHAPES[mode]||RIDE_SHAPES.car;
export function damageDirection(p,other){const f=forward(p.yaw),r=right(p.yaw),d={x:other.x-p.x,z:other.z-p.z},along=dot(d,f),side=dot(d,r);return Math.abs(along)>=Math.abs(side)?along>=0?'front':'rear':side>=0?'right':'left'}
export function applyRideDamage(old,side,impact){const d={front:0,rear:0,left:0,right:0,...old},amount=clamp((impact-.65)/11,0,.62);if(amount>0){d[side]=clamp(d[side]+amount,0,1);}d.total=Math.min(1,(d.front+d.rear+d.left+d.right)/1.55);return d}
function obb(a,b,fa,fb){
 if(a.y+fa.h<=b.y+.025||b.y+fb.h<=a.y+.025)return false;
 const aa=[right(a.yaw),forward(a.yaw)],bb=[right(b.yaw),forward(b.yaw)],d={x:b.x-a.x,z:b.z-a.z};
 for(const n of [...aa,...bb]){const r=(Math.abs(dot(n,aa[0]))*fa.w+Math.abs(dot(n,aa[1]))*fa.l+Math.abs(dot(n,bb[0]))*fb.w+Math.abs(dot(n,bb[1]))*fb.l)/2;if(Math.abs(dot(n,d))>=r-.015)return false;}return true
}
export function makeGroundColliderIndex(cell=12){
 const grid=new Map();let source=null,count=0;
 function sync(boxes){if(boxes!==source||boxes.length<count){source=boxes;count=0;grid.clear()}for(;count<boxes.length;count++){const b=boxes[count];if(!b||![b.minX,b.maxX,b.minZ,b.maxZ,b.minY,b.maxY].every(Number.isFinite))continue;
  for(let x=Math.floor(b.minX/cell);x<=Math.floor(b.maxX/cell);x++)for(let z=Math.floor(b.minZ/cell);z<=Math.floor(b.maxZ/cell);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b);}
 }}
 function nearby(p,r=8){const out=new Set();for(let x=Math.floor((p.x-r)/cell);x<=Math.floor((p.x+r)/cell);x++)for(let z=Math.floor((p.z-r)/cell);z<=Math.floor((p.z+r)/cell);z++)for(const b of grid.get(x+','+z)||[])out.add(b);return out}
 return{sync,nearby,get count(){return count}}
}
function staticCollision(p,shape,boxes){
 for(const b of boxes||[]){if(b.kind==='transport-deck'&&p.y>=b.maxY-.18)continue;if(b.maxY-p.y<.075||b.minY>p.y+shape.h)continue;
  const obstacle={x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2,y:b.minY,yaw:0},f={w:b.maxX-b.minX,l:b.maxZ-b.minZ,h:b.maxY-b.minY};
  if(obb(p,obstacle,shape,f))return obstacle;
 }return null;
}
function physicalSurface(p,shape,query,previous,speed,mode){
 const f=forward(p.yaw),r=right(p.yaw),points=[];
 for(const a of shape.axleX?[-shape.axleX,shape.axleX]:[0])for(const b of [shape.front,-shape.rear]){
  const xx=p.x+r.x*a+f.x*b,zz=p.z+r.z*a+f.z*b,expected=previous.y-.1+b*Math.sin(previous.pitch||0)+a*Math.sin(previous.roll||0),q=query(xx,zz,expected);
  if(!q||!Number.isFinite(q.y)||!['road','sidewalk','flyover','bridge','raised road'].includes(q.kind)||Math.abs(q.y-expected)>.36)return{blocked:'surface'};
  points.push({a,b,y:q.y,kind:q.kind});
 }
 const center=query(p.x,p.z,previous.y-.1);if(!center||!Number.isFinite(center.y))return{blocked:'surface'};
 const sidewalk=points.some(q=>q.kind==='sidewalk')||center.kind==='sidewalk';
 const oldSide=previous.groundKind==='sidewalk';
 // A mountable physical kerb at walking pace, not an instant climb onto stairs.
 if(sidewalk&&!oldSide&&Math.abs(speed)>2.8)return{blocked:'kerb'};
 const avg=f=>{const a=points.filter(f);return a.reduce((x,v)=>x+v.y,0)/a.length};
 const front=avg(q=>q.b>0),rear=avg(q=>q.b<0),pitch=Math.atan2(front-rear,shape.front+shape.rear),roll=shape.axleX?Math.atan2(avg(q=>q.a>0)-avg(q=>q.a<0),shape.axleX*2):0;
 if(Math.abs(pitch)>.26||Math.abs(roll)>.25)return{blocked:'step'};
 const ground=(front*shape.rear+rear*shape.front)/(shape.front+shape.rear);
 if(Math.abs(ground-(previous.y-.1))>.19)return{blocked:'step'};
 return{y:ground+.1,pitch,roll,groundKind:sidewalk?'sidewalk':'road',groundHeight:ground};
}
function speedLimit(mode,road,kind,damage){const shape=groundShape(mode),r=road?.lane?.road??road?.lane;const limit=kind==='sidewalk'?2.8:r?.kind==='expressway'?13.5:r?.kind==='arterial'?9:r?.kind==='collector'?7:5.5;return Math.min(shape.max,limit)*(1-.30*Math.min(1,damage?.total||0))}
export function advanceGroundRide(s,input,dt,{mode='car',surfaceAt,nearestRoad,staticBoxes=[],traffic=[],onImpact=()=>{},onRule=()=>{},signalAllows=()=>true,now=0}={}){
 const shape=groundShape(mode);dt=clamp(dt,0,.13);if(!dt||typeof surfaceAt!=='function')return s;
 let speed=Number.isFinite(s.groundSpeed)?s.groundSpeed:dot({x:s.vx||0,z:s.vz||0},forward(s.yaw||0));
 const road=nearestRoad?.(s),limit=speedLimit(mode,road,s.groundKind,s.rideDamage),throttle=clamp(input.forward||0,-1,1),steer=clamp((input.turn||0)+(input.strafe||0),-1,1);
 if(input.boost&&limit<shape.max-.1)onRule('speed-limit');
 const wrongWay=road&&road.distance<1.6&&Math.cos((s.yaw||0)-road.yaw)<-.55&&Math.abs(speed)>1.5;
 if(wrongWay)onRule('keep-left');
 const wanted=throttle>0?limit*throttle:throttle<0?-shape.reverse*Math.abs(throttle):0;
 const effective=wrongWay?Math.sign(wanted)*Math.min(3,Math.abs(wanted)):wanted;
 const rate=Math.sign(effective)!==Math.sign(speed)||Math.abs(effective)<Math.abs(speed)?shape.brake:shape.accel;
 speed+=clamp(effective-speed,-rate*dt,rate*dt);if(Math.abs(speed)<.03)speed=0;
 const pieces=Math.max(1,Math.ceil(Math.max(Math.abs(speed)*dt/.25,Math.abs(steer)*dt/.08))),step=dt/pieces;
 const origin={x:s.x,z:s.z};let hit=false;
 for(let i=0;i<pieces;i++){
  const prev={...s},steering=steer+(i===0?clamp(input.swipeYaw||0,-.16,.16)/Math.max(step,.015):0);
  const turnRate=(mode==='car'?1.05:1.55)*Math.min(1,Math.abs(speed)/2.5)*Math.sign(speed||1);
  const yaw=(s.yaw||0)+clamp(steering,-1,1)*turnRate*step,f=forward(yaw),candidate={x:s.x+f.x*speed*step,z:s.z+f.z*speed*step,y:s.y,yaw};
  if(!signalAllows(candidate,prev)){speed=0;onRule('yield');break}
  const ground=physicalSurface(candidate,shape,surfaceAt,prev,speed,mode);
  if(ground.blocked){speed=0;onRule(ground.blocked==='kerb'?'slow-kerb':'surface');break}
  Object.assign(candidate,ground);
  const body={...candidate,y:candidate.y-.1};
  const wall=staticCollision(body,shape,staticBoxes);
  let other=null;for(const v of traffic){if(!v?.pose?.visible)continue;const p=v.pose;if(Math.hypot(p.x-body.x,p.z-body.z)>9)continue;if(obb(body,p,shape,v.shape)){other=v;break}}
  if(wall||other){const target=other?.pose||wall,relative=other?Math.abs(speed)+Math.max(0,(other.pose.velocity||0)*-Math.cos(yaw-(other.pose.yaw||0))):Math.abs(speed);const side=damageDirection(body,target);
   if(mode==='car'&&relative>.75&&(s.lastImpactAt===undefined||now-s.lastImpactAt>.45)){s.rideDamage=applyRideDamage(s.rideDamage,side,relative);s.lastImpactAt=now;onImpact({other,side,impact:relative,player:body,npcSide:other?damageDirection(other.pose,body):null});}
   // Stay at previous non-overlapping pose. No object tunneling/repeated impacts.
   speed=0;hit=true;break;
  }
  Object.assign(s,candidate);if(s.groundKind==='sidewalk'){speed=clamp(speed,-2,2.8);onRule('sidewalk');}
 }
 s.groundSpeed=speed;s.vx=(s.x-origin.x)/dt;s.vz=(s.z-origin.z)/dt;s.height=4.4;s.rideMode=mode;s.walking=false;s.rideSpeedLimit=limit;s.rideCollision=hit;return s;
}
export function safeGroundSpawn(road,mode,{surfaceAt,staticBoxes=[],traffic=[]}={}){
 if(!road||typeof surfaceAt!=='function')return null;const shape=groundShape(mode),f=forward(road.yaw||0);
 for(const offset of [0,3,-3,6,-6,10,-10]){const p={x:road.x+f.x*offset,z:road.z+f.z*offset,y:road.y+.1,yaw:road.yaw||0,pitch:0,roll:0,groundKind:'road'};const ground=physicalSurface(p,shape,surfaceAt,p,0,mode);if(ground.blocked||ground.groundKind==='sidewalk')continue;Object.assign(p,ground);const clear={...p,y:p.y-.1};if(staticCollision(clear,shape,staticBoxes)||traffic.some(v=>v.pose?.visible&&obb(clear,v.pose,shape,v.shape)))continue;return{...p,groundSpeed:0,vx:0,vz:0,rideMode:mode};}
 return null
}
