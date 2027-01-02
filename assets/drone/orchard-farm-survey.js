// Review-only survey of genuine agricultural land adjoining the existing
// Sylvan / Orchard Lane highway. Never modify road, terrain, rail or village.
export function surveyOrchardFarms(base,road,{railReserve,airfieldReserve,oldSolids,otherDevelopment,centres=[-21015,-21185,-21355,-21525,-21695,-21865,-22035]}){
 const sites=[],inside=(b,x,z,r)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
 const blocked=(x,z,r)=>base.waterAt(x,z,r)||railReserve(x,z,r)||airfieldReserve(x,z,r)||oldSolids.some(b=>inside(b,x,z,r));
 for(const centre of centres){
  const minX=centre-65,maxX=centre+65,minZ=-8190,maxZ=-8056,fields=[
   {minX:minX+4,maxX:centre-5,minZ:minZ+4,maxZ:-8127,kind:'gold'},
   {minX:centre+5,maxX:maxX-4,minZ:minZ+4,maxZ:-8127,kind:'green'},
   {minX:minX+4,maxX:centre-5,minZ:-8119,maxZ:maxZ-4,kind:'green'},
   {minX:centre+5,maxX:maxX-4,minZ:-8119,maxZ:maxZ-4,kind:'stubble'}
  ];
  let checked=0,conflicts=0,hmin=Infinity,hmax=-Infinity,maxSlope=0;
  for(let x=minX-4;x<=maxX+4;x+=2)for(let z=minZ-4;z<=maxZ+4;z+=2){checked++;let y=base.heightAt(x,z);hmin=Math.min(hmin,y);hmax=Math.max(hmax,y);maxSlope=Math.max(maxSlope,Math.abs(base.heightAt(x+2,z)-y)/2,Math.abs(base.heightAt(x,z+2)-y)/2);if(!Number.isFinite(y)||blocked(x,z,.6)||road.roadNear(x,z,3)||base.capitalDevelopmentNear?.(x,z,1)||base.continentalRoadNear?.(x,z,1))conflicts++}
  const edge=-8023.98,at=road.sample(centre,edge),approach=[],approachLength=Math.abs(maxZ-edge);let maxGrade=0,bad=0,approachChecks=0;const rejection={blocked:0,otherDevelopment:0,unexpectedReserve:0,belowGround:0,missingEdge:0};const permitted=[];
  // Taper from the exact existing highway edge into the site centre access lane.
  if(!at){bad++;rejection.missingEdge++;}else for(let i=0;i<=Math.ceil(approachLength/.5);i++){let t=i/Math.ceil(approachLength/.5),z=edge+(maxZ-edge)*t;const blend=t*t*(3-2*t),y=at.y+(base.heightAt(centre,z)+.3-at.y)*blend;
   approach.push({x:centre,z,y});let row=[];
   for(let k=-3;k<=3;k+=.5){const x=centre+k,old=road.sample(x,edge),floor=base.heightAt(x,z);approachChecks++;
    if(!old){bad++;rejection.missingEdge++;continue;}
    const sy=old.y+(floor+.3-old.y)*blend;
    row.push({x,z,y:sy});const previous=permitted.at(-1)?.find(q=>Math.abs(q.x-x)<1e-7);if(previous)maxGrade=Math.max(maxGrade,Math.abs(sy-previous.y)/Math.abs(z-previous.z));
    const physical=blocked(x,z,.5),foreign=otherDevelopment(x,z,.5);
    // The corridor explicitly reserves 9 m beyond its asphalt. It is
    // intentional that a surveyed driveway intersects that shoulder, not
    // any other development. Never exempt water, solid bounds or rail.
    const reservation=!!base.capitalDevelopmentNear?.(x,z,.5);
    const legitimateTie=road.roadNear(x,z,9.5);
    const unexpected=reservation&&!legitimateTie;
    const below=!road.roadNear(x,z,.2)&&sy<floor+.045;
    if(physical||foreign||unexpected||below)bad++;
    if(physical)rejection.blocked++;
    if(foreign)rejection.otherDevelopment++;
    if(unexpected)rejection.unexpectedReserve++;
    if(below)rejection.belowGround++;
   }permitted.push(row);
  }
  let accepted=conflicts===0&&bad===0&&maxGrade<=.08&&maxSlope<=.11&&hmax-hmin<10;
  sites.push({centre,bounds:{minX,maxX,minZ,maxZ},fields,checked,conflicts,terrainRelief:hmax-hmin,maxSlope,approachCount:approachChecks,approachBad:bad,maxGrade,rejection,accepted,approach:accepted?approach:[]});
 }
 return {candidate:true,live:false,built:false,sites};
}
