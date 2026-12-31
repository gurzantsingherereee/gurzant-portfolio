// Next-phase AIR navigation foundation. Pure virtual-game geometry checks; not
// mounted by the live entry. The real scene, dock and transport data are inputs.
export const SMALL_LAUNCH=Object.freeze({length:4.2,width:1.65,draft:.32,airHeight:1.45,margin:.14});
export const PROPOSED_WATER_BOUNDS=Object.freeze({minX:-345,maxX:345,minZ:-280,maxZ:390});
const finite=(...a)=>a.every(Number.isFinite);
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const forward=yaw=>({x:-Math.sin(yaw),z:-Math.cos(yaw)}),right=yaw=>({x:Math.cos(yaw),z:-Math.sin(yaw)});

function hullShape(h){
 if(!h||!finite(h.length,h.width,h.draft,h.airHeight,h.margin)||h.length<=0||h.width<=0||h.draft<=0||h.airHeight<=0||h.margin<0)throw new TypeError('Invalid virtual boat dimensions');
 return{halfL:h.length/2+h.margin,halfW:h.width/2+h.margin,draft:h.draft+h.margin,air:h.airHeight+h.margin};
}
const footprintSamples=new Map();
function hullSamples({halfL:l,halfW:w}){
 const k=w+','+l;if(footprintSamples.has(k))return footprintSamples.get(k);
 // Full conservative rectangle, including interior, and a bounded gap between
 // terrain probes. A narrow obstruction between probes also remains blocked
 // by registered scene-mesh volumes checked below.
 const nx=Math.max(2,Math.ceil(w*2/.45)),nz=Math.max(2,Math.ceil(l*2/.45)),out=[[0,0]];
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)out.push([-w+2*w*i/nx,-l+2*l*j/nz]);
 footprintSamples.set(k,out);return out;
}
function footprintHitsBox(p,b,f,r,{halfL:l,halfW:w}){
 const bx=(b.minX+b.maxX)/2,bz=(b.minZ+b.maxZ)/2,bw=(b.maxX-b.minX)/2,bl=(b.maxZ-b.minZ)/2,x=bx-p.x,z=bz-p.z;
 // SAT: virtual oriented hull rectangle vs registered AABB. The latter is
 // deliberately conservative around posts, solid terrain decorations and deck.
 return Math.abs(x)<=Math.abs(r.x)*w+Math.abs(f.x)*l+bw
  &&Math.abs(z)<=Math.abs(r.z)*w+Math.abs(f.z)*l+bl
  &&Math.abs(x*r.x+z*r.z)<=w+Math.abs(r.x)*bw+Math.abs(r.z)*bl
  &&Math.abs(x*f.x+z*f.z)<=l+Math.abs(f.x)*bw+Math.abs(f.z)*bl;
}
export function createBoatWaterQuery({terrain,bounds=PROPOSED_WATER_BOUNDS,queryBoxes=()=>[],ceilingAt=null}={}){
 if(typeof terrain?.waterAt!=='function'||typeof terrain?.heightAt!=='function')throw new TypeError('Boat navigation needs shared terrain/water profile');
 function inspect(p,hull=SMALL_LAUNCH){
  if(!p||!finite(p.x,p.z,p.yaw))return{ok:false,why:'invalid'};
  const h=hullShape(hull),f=forward(p.yaw),r=right(p.yaw);
  const halfX=Math.abs(f.x)*h.halfL+Math.abs(r.x)*h.halfW,halfZ=Math.abs(f.z)*h.halfL+Math.abs(r.z)*h.halfW;
  const rect={minX:p.x-halfX,maxX:p.x+halfX,minZ:p.z-halfZ,maxZ:p.z+halfZ};
  if(bounds&&(rect.minX<bounds.minX||rect.maxX>bounds.maxX||rect.minZ<bounds.minZ||rect.maxZ>bounds.maxZ))return{ok:false,why:'boundary'};
  let minLevel=Infinity,maxLevel=-Infinity,minDepth=Infinity,minHeadroom=Infinity,center=null;
  for(const [u,v] of hullSamples(h)){
   const x=p.x+r.x*u+f.x*v,z=p.z+r.z*u+f.z*v,sample=terrain.sampleAt?.(x,z),w=sample?sample.water:terrain.waterAt(x,z),bed=sample?sample.bed:terrain.heightAt(x,z);
   if(!w||!finite(w.level,bed))return{ok:false,why:'land',at:{x,z}};
   if(u===0&&v===0)center=w;
   const depth=w.level-bed;minDepth=Math.min(minDepth,depth);minLevel=Math.min(minLevel,w.level);maxLevel=Math.max(maxLevel,w.level);
   if(depth<h.draft)return{ok:false,why:'shoal',at:{x,z},depth,need:h.draft};
   // Caller can supply measured/rendered physical ceiling, not arbitrary
   // road-centre heights. Do not treat elevated roads as either a water floor
   // or a blanket barrier. The true underside decides pass/stop.
   if(ceilingAt){const roof=ceilingAt(x,z,w.level);if(Number.isFinite(roof)){const space=roof-w.level;minHeadroom=Math.min(minHeadroom,space);if(space<h.air)return{ok:false,why:'overhead',at:{x,z},space,need:h.air};}}
  }
  if(maxLevel-minLevel>.34)return{ok:false,why:'water-level-discontinuity',rise:maxLevel-minLevel};
  const minY=minLevel-h.draft,maxY=maxLevel+h.air;
  for(const b of queryBoxes(rect)||[]){
   if(!b||!finite(b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ)||b.maxY<minY||b.minY>maxY||!footprintHitsBox(p,b,f,r,h))continue;
   return{ok:false,why:b.minY>maxLevel?'overhead':'solid',obstacle:b.id||b.kind||'scene obstacle'};
  }
  return{ok:true,level:center.level,kind:center.kind,minDepth,minHeadroom,waterSpan:maxLevel-minLevel};
 }
 function sweep(from,to,hull=SMALL_LAUNCH){
  if(!from||!to||!finite(from.x,from.z,from.yaw,to.x,to.z,to.yaw))return{ok:false,pose:from&&{...from},blocked:{why:'invalid'},steps:0};
  const h=hullShape(hull),a=angleDelta(from.yaw,to.yaw),d=Math.hypot(to.x-from.x,to.z-from.z),n=Math.max(1,Math.ceil((d+Math.abs(a)*Math.hypot(h.halfL,h.halfW))/.22));
  let last={...from},lastCheck=inspect(last,hull);
  if(!lastCheck.ok)return{ok:false,pose:last,blocked:lastCheck,steps:0};
  let minDepth=lastCheck.minDepth,minHeadroom=lastCheck.minHeadroom;
  for(let i=1;i<=n;i++){const f=i/n,pose={x:from.x+(to.x-from.x)*f,z:from.z+(to.z-from.z)*f,yaw:from.yaw+a*f},check=inspect(pose,hull);if(!check.ok)return{ok:false,pose:last,blocked:check,steps:i};last=pose;lastCheck=check;minDepth=Math.min(minDepth,check.minDepth);minHeadroom=Math.min(minHeadroom,check.minHeadroom)}
  return{ok:true,pose:last,surface:lastCheck,minDepth,minHeadroom,steps:n};
 }
 return{inspect,sweep};
}

// Marina mesh geometry in organic-terrain.js defines a continuous .28m slab
// from dry shore to the water. Boat collision must include it; walkers still
// use the existing independent top surface, not a water floor.
export function marinaBoatObstacles(decks,seaLevel){
 return decks.map((d,i)=>({id:'marina-pontoon-'+i,minX:d.minX,maxX:d.maxX,minZ:d.z-d.width/2,maxZ:d.z+d.width/2,minY:seaLevel+.15,maxY:seaLevel+.43}));
}
