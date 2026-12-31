// Local bounded first-person water exploration. All movement is surveyed
// against the existing terrain, visible seabed, solids and bridge underside.
const finite=(...v)=>v.every(Number.isFinite);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const SWIM_RADIUS=.34, SWIM_CLEARANCE=.45;
const offsets=[[0,0],[SWIM_RADIUS,0],[-SWIM_RADIUS,0],[0,SWIM_RADIUS],[0,-SWIM_RADIUS],[.24,.24],[-.24,.24],[.24,-.24],[-.24,-.24]];
export function createRenderedBedSampler(mesh,grid,profile){
 const a=mesh?.geometry?.attributes?.position;if(!a||!grid)return(x,z)=>profile.heightAt(x,z);
 const [nx,nz]=grid,xs=Array.from({length:nx},(_,i)=>a.getX(i)),zs=Array.from({length:nz},(_,i)=>a.getZ(i*nx));
 const cell=(axis,v)=>{let lo=0,hi=axis.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(axis[mid]<=v)lo=mid;else hi=mid}return lo};
 return(x,z)=>{const analytic=profile.heightAt(x,z);if(x<xs[0]||x>xs.at(-1)||z<zs[0]||z>zs.at(-1))return analytic;
 const i=cell(xs,x),j=cell(zs,z),adapted=mesh.userData.adaptiveHeightAt?.(x,z,i,j);
 if(Number.isFinite(adapted))return Math.max(analytic,adapted);
 const u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j]),id=j*nx+i,y=a.getY(id),b=a.getY(id+1),c=a.getY(id+nx),d=a.getY(id+nx+1);
 return Math.max(analytic,u+v<=1?y+(b-y)*u+(c-y)*v:d+(c-d)*(1-u)+(b-d)*(1-v))};
}
export function createSwimNavigation({terrain,bounds,bedAt=terrain.heightAt,boxes=()=>[],ceilingAt=()=>Infinity,walkFloor=()=>null,minWetDepth=.25}){
 const inside=(x,z)=>x>=bounds.minX+SWIM_RADIUS&&x<=bounds.maxX-SWIM_RADIUS&&z>=bounds.minZ+SWIM_RADIUS&&z<=bounds.maxZ-SWIM_RADIUS;
 function solid(p,r=SWIM_RADIUS,below=SWIM_CLEARANCE,above=.24){
  return (boxes(p,r)||[]).some(b=>finite(b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ)&&p.x+r>b.minX&&p.x-r<b.maxX&&p.z+r>b.minZ&&p.z-r<b.maxZ&&p.y+above>b.minY&&p.y-below<b.maxY);
 }
 function column(x,z){
  if(!finite(x,z)||!inside(x,z))return null;
  const w=terrain.waterAt(x,z);if(!w||!Number.isFinite(w.level))return null;
  let bed=-Infinity,ceiling=Infinity;
  for(const [dx,dz] of offsets){const sample=terrain.sampleAt?.(x+dx,z+dz),q=sample?sample.water:terrain.waterAt(x+dx,z+dz),b=sample?sample.bed:bedAt(x+dx,z+dz);if(!q||!finite(b,q.level)||Math.abs(q.level-w.level)>.16)return null;bed=Math.max(bed,b);ceiling=Math.min(ceiling,ceilingAt(x+dx,z+dz));}
  if(w.level-bed<(typeof minWetDepth==='function'?minWetDepth(w):minWetDepth))return null;
  const minY=bed+SWIM_CLEARANCE,maxY=Math.min(Math.max(w.level+.13,minY),ceiling-.25);
  if(maxY<minY)return null;
  return {...w,bed,minY,maxY,depth:w.level-bed,canDive:minY<w.level-.25};
 }
 function inspect(p){const c=column(p.x,p.z);return c&&finite(p.y)&&p.y>=c.minY-.00001&&p.y<=c.maxY+.00001&&!solid(p)?c:null}
 function path(from,to,{exit=false}={}){
  // Entry/exit from a shore or pier is short and checked through every
  // intermediate cross-section, including the above-water waist/eye volume.
  const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)/.12));
  for(let i=1;i<=n;i++){const t=i/n,x=from.x+(to.x-from.x)*t,z=from.z+(to.z-from.z)*t,y=from.y+(to.y-from.y)*t,p={x,y,z};if(!inside(x,z)||solid(p,.30,.30,.20))return false;
   for(const [dx,dz] of offsets){const xx=x+dx,zz=z+dz,b=bedAt(xx,zz);if(!Number.isFinite(b)||y<b+.18||y>ceilingAt(xx,zz)-.12)return false;}
  }return true;
 }
 function entry(walker){if(!finite(walker.x,walker.y,walker.z)||!inside(walker.x,walker.z))return null;
  for(let r=.65;r<=3.41;r+=.35)for(let i=0;i<20;i++){const a=walker.yaw+i*Math.PI/10,x=walker.x-Math.sin(a)*r,z=walker.z-Math.cos(a)*r,c=column(x,z);if(!c)continue;
   if(walker.y>c.level+.85||walker.y<c.level-.8)continue;const p={x,z,y:c.maxY,yaw:a};
   if(inspect(p)&&path({...walker,y:walker.y+1.5},p))return {...p,waterline:c.level,waterKind:c.kind,vx:0,vz:0,vy:0,swimBlocked:false};
  }return null;
 }
 function exit(s){const present=inspect(s);if(!present||s.y<present.level-.12)return null;
  for(let r=.45;r<=3.41;r+=.30)for(let i=0;i<20;i++){const a=s.yaw+i*Math.PI/10,x=s.x-Math.sin(a)*r,z=s.z-Math.cos(a)*r;if(!inside(x,z))continue;const f=walkFloor(x,z,{spawnFromY:present.level+.85});if(!f||!Number.isFinite(f.y)||Math.abs(f.y-present.level)>.85)continue;
   const p={x,z,y:f.y+.025,yaw:a};
   if(solid({...p,y:p.y+1},.34,1,.65)||!path(s,{...p,y:p.y+1.50},{exit:true}))continue;
   return {...p,kind:f.kind};
  }return null;
 }
 function step(s,input,dt){
  dt=clamp(Number(dt)||0,0,.10);if(!dt)return false;
  const now=inspect(s);if(!now){s.vx=s.vz=s.vy=0;return false}
  const turn=clamp(input.turn||0,-1,1)*dt*1.8+(input.swipeYaw||0);s.yaw=Math.atan2(Math.sin(s.yaw+turn),Math.cos(s.yaw+turn));
  const f=clamp(input.forward||0,-1,1),r=clamp(input.strafe||0,-1,1),norm=Math.max(1,Math.hypot(f,r)),speed=input.boost?2.2:1.45;
  const dx=(-Math.sin(s.yaw)*f+Math.cos(s.yaw)*r)*speed*dt/norm,dz=(-Math.cos(s.yaw)*f-Math.sin(s.yaw)*r)*speed*dt/norm,dy=clamp(input.vertical||0,-1,1)*.95*dt;
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz,dy)/.10)),old={x:s.x,y:s.y,z:s.z};let blocked=false,last=now;
  for(let i=0;i<n;i++){
   const x=s.x+dx/n,z=s.z+dz/n,c=column(x,z);
   if(!c){blocked=true;break}
   const targetY=s.y+dy/n, y=clamp(targetY,c.minY,c.maxY);
   // A rising bed may nudge the swimmer up gradually but never snap above
   // a bank or wall; solid and vertical movement are checked together.
   if(Math.abs(y-s.y)>.15){blocked=true;break}
   const p={x,y,z};if(!inspect(p)){blocked=true;break}
   Object.assign(s,p);last=c;
  }
  s.waterline=last.level;s.waterKind=last.kind;s.vx=(s.x-old.x)/dt;s.vz=(s.z-old.z)/dt;s.vy=(s.y-old.y)/dt;s.swimBlocked=blocked;return !blocked;
 }
 return{column,inspect,entry,exit,step,bedAt,solid};
}
