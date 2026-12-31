// Isolated through-station grade-separated access candidate. Existing east
// terminal approach must be superseded, not retained under the new walkway.
const mix=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),within=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
export function surveySylvanThroughAccess({bridgePlan,eastPlan,roadSample,profile,solidBounds=[]}={}){
 const station=eastPlan?.stations?.at(-1),end=eastPlan?.rows?.at(-1);if(!bridgePlan||!station||!end)return null;
 const rows=bridgePlan.rows,railY=x=>{if(x>=end.x)return end.y;let lo=0,hi=rows.length-1;while(lo+1<hi){const m=(lo+hi)>>1;if(rows[m].x>=x)lo=m;else hi=m}const a=rows[lo],b=rows[hi],t=(x-a.x)/(b.x-a.x);return mix(a.y,b.y,t)};
 const z=end.z,access={x:-23825,z:-8016.35},floor=roadSample(access.x,access.z);if(!floor)return null;
 // External rising ramp runs east parallel to road, away from carriageway,
 // then crosses one lane HIGH ABOVE its train envelope. Center island's
 // longitudinal descent meets the existing platform beyond its canopy.
 const controls=[{...access,y:floor.y+.003},{x:-23825,z:-8009,y:91.7},{x:-23762,z:-8009,y:99.9},{x:-23750,z:-7998,y:100.1},{x:-23750,z,y:100.1},{x:-23712,z,y:station.platformY},{x:-23710.06040609137,z,y:station.platformY}],parts=[],samples=[];let maxGrade=0,minGround=Infinity,minTrainClearance=Infinity,crossTrackProbes=0,roadContacts=0;
 let d0=0;
 for(let i=1;i<controls.length;i++){
  const a=controls[i-1],b=controls[i],len=dist(a,b),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len,n=Math.ceil(len/.8),d1=d0+len,grade=Math.abs(b.y-a.y)/len;maxGrade=Math.max(maxGrade,grade);
  const section=[],point=(p,o)=>({...p,x:p.x+dz*o,z:p.z-dx*o});
  for(let j=0;j<=n;j++){
   const t=j/n,p={x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t),d:d0+len*t,dx,dz};
   if(!samples.length||j>0)samples.push(p);
   for(const o of [-1.1,0,1.1]){const q=point(p,o);if(profile.waterAt(q.x,q.z,.15)||solidBounds.some(b=>within(b,q.x,q.z,.15)))return null;
    const g=profile.heightAt(q.x,q.z);if(p.d>3){minGround=Math.min(minGround,q.y-g);if(q.y-g<.10)return null;if(roadSample(q.x,q.z)){roadContacts++;return null;}}
    for(const lane of [-3.2,3.2])if(Math.abs(q.z-z-lane)<1.4){const clear=q.y-.25-railY(q.x)-2.65;minTrainClearance=Math.min(minTrainClearance,clear);crossTrackProbes++;if(clear<.8)return null;}
   }
   section.push(p);
  }
  const triangles=[];
  for(let j=1;j<section.length;j++){const a=section[j-1],b=section[j],l=point(a,-1.1),r=point(a,1.1),u=point(b,-1.1),v=point(b,1.1);triangles.push([l,u,r],[r,u,v]);}
  parts.push({section,triangles,kind:'regional rail approach',start:section[0],end:section.at(-1),length:len});d0=d1;
 }
 // Level landing squares bridge joins; tiny transition areas are outside
 // running tracks except last centerline joint, which is wholly in island.
 const landings=[];
 for(let i=1;i<controls.length-1;i++){const p=controls[i],a={x:p.x-1.1,z:p.z-1.1,y:p.y},b={x:p.x+1.1,z:p.z-1.1,y:p.y},c={x:p.x-1.1,z:p.z+1.1,y:p.y},d={x:p.x+1.1,z:p.z+1.1,y:p.y};landings.push({triangles:[[a,c,b],[b,c,d]],kind:'regional rail approach'});}
 if(maxGrade>.19||minTrainClearance<.8||!Number.isFinite(minTrainClearance)||roadContacts)return null;
 return{scope:'plan-only rebuilt grade-separated east-bank station access',liveReady:false,controls,parts,landings,samples,stats:{length:d0,maxGrade,minGroundClearance:minGround,crossTrackProbes,minTrainClearance,roadContacts}};
}
