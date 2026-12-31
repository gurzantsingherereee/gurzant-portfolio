// Survey candidate ONLY. Not a live line: current rail terminal buffers and
// east station's pedestrian ramp conflict with the continuation. A through
// service must rebuild access and connect all consecutive rail rows first.
const W=5.8,STEP=2.5,DECK=89.3,END_X=-29180,MAX_GRADE=.045;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const xyz=(x,z,y)=>({x,y,z}),within=(b,x,z,m=0)=>x>=b.minX-m&&x<=b.maxX+m&&z>=b.minZ-m&&z<=b.maxZ+m,
 overlap=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minY<b.maxY&&a.maxY>b.minY&&a.minZ<b.maxZ&&a.maxZ>b.minZ;
function box(x,y,z,w,h,l,kind){return{kind,minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-l/2,maxZ:z+l/2}}
export function surveySylvanRailBridge({eastPlan,sylvanRoad,profile,roadSample,solidBounds=[],railReserve=()=>false}={}){
 const e=eastPlan?.rows?.at(-1),bridge=sylvanRoad?.bridge;
 if(!e||!bridge?.towerCentres?.length||!profile?.heightAt||!profile?.waterAt||!roadSample||Math.abs(e.dx+1)>1e-6||Math.abs(e.dz)>1e-6)return null;
 if(e.x<=END_X||Math.abs(e.z-bridge.rows[0].z)<2*W+4)return null;
 const z=e.z,eastStart=e.x-20,eastEnd=-24075,westStart=-28375,westEnd=END_X;
 const offsets=[-W,-3.92,0,3.92,W],floor=x=>Math.max(...offsets.map(o=>profile.heightAt(x,z+o))),endY=floor(END_X)+1.4;
 const deckAt=x=>x<westStart?DECK+(endY-DECK)*smooth((westStart-x)/(westStart-westEnd)):e.y+(DECK-e.y)*smooth((eastStart-x)/(eastStart-eastEnd));
 const rows=[],N=Math.ceil((e.x-END_X)/STEP),roads=[...bridge.rails,...bridge.supports,...bridge.structureSolids];
 let minGround=Infinity,minWater=Infinity,wetMin=Infinity,wetMax=-Infinity,waterProbes=0,widthProbes=0,maxGrade=0,maxSupport=0,minimumRoadLateralSeparation=Infinity;
 for(let i=0;i<=N;i++){
  const x=e.x+(END_X-e.x)*i/N,d=e.x-x,y=deckAt(x),floorH=floor(x);
  if(!Number.isFinite(y)||!Number.isFinite(floorH)||y-floorH<.95)return null;
  minGround=Math.min(minGround,y-floorH);
  const p={x,y,z,d,dx:-1,dz:0,floor:floorH};if(i)maxGrade=Math.max(maxGrade,Math.abs(p.y-rows.at(-1).y)/(p.d-rows.at(-1).d));rows.push(p);
  maxSupport=Math.max(maxSupport,y-profile.heightAt(x,z));
  for(const o of offsets){
   const zz=z+o,w=profile.waterAt(x,zz);
   if(w){if(w.kind!=='river'||!Number.isFinite(w.level))return null;wetMin=Math.min(wetMin,x);wetMax=Math.max(wetMax,x);minWater=Math.min(minWater,y-1.5-w.level);waterProbes++}
   // Reject existing road or occupied plots, no hidden reserve crossing.
   // First 28m allowed only for the east station ramp conflict, reported
   // separately below; the candidate cannot be mounted until it is rebuilt.
   if(roadSample(x,zz)||solidBounds.some(b=>within(b,x,zz,.4))||(d>28&&railReserve(x,zz,.3)))return null;
   widthProbes++;
  }
  const near=sylvanRoad.nearest(x,bridge.rows[0].z,80);
  if(near)minimumRoadLateralSeparation=Math.min(minimumRoadLateralSeparation,Math.hypot(near.x-x,near.z-z)-W-4);
 }
 if(maxGrade>MAX_GRADE||!Number.isFinite(minWater)||minWater<20||maxSupport>48||wetMax-wetMin<1000)return null;
 const navCentres=[...bridge.towerCentres].sort((a,b)=>a-b);
 if(navCentres.length!==2)return null;
 const roadPiers=bridge.supports.map(b=>(b.minX+b.maxX)/2);
 // Same navigation x window as road: piers never intrude between center
 // supports. The rail crossing's long center span needs cable portals.
 const xs=[...roadPiers];
 for(let x=e.x-28;x>Math.max(...roadPiers)+15;x-=24)xs.push(x);
 for(let x=Math.min(...roadPiers)-24;x>END_X+8;x-=24)xs.push(x);
 xs.sort((a,b)=>b-a);
 const supports=[],structures=[],stays=[],navWidth=3.2,roadObstacles=(x)=>roads.filter(b=>b.minX<=x+112&&b.maxX>=x-112);
 for(const x of xs){
  let ground=Infinity;
  for(const dx of [-1.6,0,1.6])for(const dz of [-1.9,0,1.9])ground=Math.min(ground,profile.heightAt(x+dx,z+dz));
  const y=deckAt(x),top=y-.64,h=top-ground+.4;
  if(h<.2||h>48)return null;
  const b=box(x,ground-.4+h/2,z,navWidth,h,3.8,'survey rail pier');
  if(roadObstacles(x).some(c=>overlap(b,c)))return null;
  supports.push(b);
 }
 for(const x of navCentres){
  const y=deckAt(x);
  const cap=box(x,y-.91,z,5.2,1.18,15.1,'survey rail pylon cap');
  structures.push(cap);
  // Towers and anchor/stay cable segments outside rail formation. Existing
  // railway rail center offsets ±3.2, gauge ±.72; no tower enters ±5.8.
  for(const s of [-1,1]){
   const zz=z+s*6.9,tower=box(x,y+13.15,zz,2.8,26.9,1.75,'survey rail pylon');structures.push(tower);
   for(const sign of [-1,1]){
    const inward=Math.sign((navCentres[0]+navCentres[1])/2-x)===sign,ds=inward?[18,36,54,72,90,105]:[15,30,45,60];
    for(const d of ds){
     const ax=x+sign*d,ay=deckAt(ax),az=z+s*6.25,a=xyz(x,zz,y+24.4),b=xyz(ax,az,ay+.14),pad=.055;
     const anchor=box(ax,ay-.13,az,.74,.52,.70,'survey rail stay anchor');
     structures.push(anchor);
     const len=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),n=Math.ceil(len/4);
     for(let i=0;i<n;i++){let t=i/n,u=(i+1)/n,at=k=>xyz(a.x+(b.x-a.x)*k,a.z+(b.z-a.z)*k,a.y+(b.y-a.y)*k),p=at(t),q=at(u);structures.push({kind:'survey rail stay',minX:Math.min(p.x,q.x)-pad,maxX:Math.max(p.x,q.x)+pad,minY:Math.min(p.y,q.y)-pad,maxY:Math.max(p.y,q.y)+pad,minZ:Math.min(p.z,q.z)-pad,maxZ:Math.max(p.z,q.z)+pad})}
     stays.push({a,b});
    }
   }
  }
  structures.push(box(x,y+25.8,z,2.0,1.5,15.1,'survey pylon crosshead'));
 }
 if(structures.some(b=>roadObstacles((b.minX+b.maxX)/2).some(c=>overlap(b,c))))return null;
 if(structures.some(b=>['survey rail pylon','survey rail stay anchor','survey rail stay'].includes(b.kind)&&b.minZ<z+W&&b.maxZ>z-W))return null;
 const roadLeft=bridge.supports.filter(b=>b.maxX<(navCentres[0]+navCentres[1])/2).sort((a,b)=>b.maxX-a.maxX)[0],
 roadRight=bridge.supports.filter(b=>b.minX>(navCentres[0]+navCentres[1])/2).sort((a,b)=>a.minX-b.minX)[0],
 left=supports.find(b=>Math.abs((b.minX+b.maxX)/2-navCentres[0])<1e-5),
 right=supports.find(b=>Math.abs((b.minX+b.maxX)/2-navCentres[1])<1e-5);
 if(!roadLeft||!roadRight||!left||!right)return null;
 const navStart=Math.max(roadLeft.maxX,left.maxX),navEnd=Math.min(roadRight.minX,right.minX),navSpan=navEnd-navStart;
 if(navSpan<175)return null;
 let navigationProbes=0;
 for(let x=navStart+12;x<navEnd-12;x+=25)for(let zz=bridge.rows[0].z-10;zz<=z+10;zz+=2){
  const water=profile.waterAt(x,zz);
  if(!water||water.kind!=='river')return null;
  const boat=box(x,water.level+1,zz,4,6,12,'survey boat envelope');
  if([...roads,...supports,...structures].some(b=>overlap(b,boat)))return null;
  navigationProbes++;
 }
 const eastAccess=eastPlan.approaches.at(-1),approachConflicts=eastAccess?.points.filter(p=>p.x<e.x-2&&Math.abs(p.z-z)<W).map(p=>({...p}))||[];
 return{scope:'plan-only continuous bridge extension candidate, not a live train service',liveReady:false,reason:'Existing eastern terminal buffer/approach must be rebuilt for through trains; West Ridge–Sylvan and onward Westbank links must be physically connected.',
  rows,supports,structures,stays,approachConflicts,eastEndpoint:{x:e.x,y:e.y,z:e.z},endEndpoint:rows.at(-1),navStart,navEnd,stats:{length:rows.at(-1).d,centerOffset:Math.abs(e.z-bridge.rows[0].z),deck:DECK,widthProbes,waterProbes,minGroundClearance:minGround,minWaterClearance:minWater,maxGrade,maxSupport,riverWidth:wetMax-wetMin,pylonCount:navCentres.length,cableStays:stays.length,piers:supports.length,structureObstacles:structures.length,navigationProbes,navSpan,minimumRoadLateralSeparation}};
}
