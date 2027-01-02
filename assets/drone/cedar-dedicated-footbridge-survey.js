// Review-only grade-separated connections between opposite directional platforms.
// The previous at-grade approach search remains unchanged. No new public service.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),lerp=(a,b,t)=>a+(b-a)*t;
const contained=(b,x,z,p=0)=>x>=b.minX-p&&x<=b.maxX+p&&z>=b.minZ-p&&z<=b.maxZ+p;
const moving=b=>/passenger train|carriage coupler/i.test(b.kind||'');
export function surveyDedicatedFootbridges(pilot,platforms,{profile,roadSample,network,originMesh,eastMesh,revised,localSolids,airports}){
 const output=[],tracks=pilot.lanes.flatMap(l=>l.rows),oldTracks=(network.mapPaths||[]).flat(),oldWalks=(network.mapWalks||[]).flat();
 for(const end of ['west','east']){
  const pair=platforms.platforms.filter(p=>(p.s.mid<500?'west':'east')===end);const centre=pair[0].outer;
  const nearTrack=tracks.filter(q=>dist(q,centre)<190),nearOld=oldTracks.filter(q=>dist(q,centre)<190),nearWalk=oldWalks.filter(q=>dist(q,centre)<190),nearSolids=localSolids.filter(q=>contained(q,centre.x,centre.z,190));
  const obs=(x,z)=>[...network.nearObstacles(x,z,3),...originMesh.nearObstacles(x,z,3),...eastMesh.nearObstacles(x,z,3),...revised.line.nearObstacles(x,z,3),...nearSolids].filter(b=>b&&Number.isFinite(b.minX)&&!moving(b)&&contained(b,x,z,.15));
  const blocked=(x,z)=>profile.waterAt(x,z,.25)||airports.some(a=>dist(a,{x,z})<a.radius+8);
  let checks=0;
  const choices=pair.map(p=>{
   const l=pilot.lanes.find(q=>q.lane===p.lane),sites=[];
   for(const arc of [4,8,12,16,20,24,28,32].map(v=>p.s.lo+v)){
    const q=l.atArc(arc),out={x:q.dz*p.sign,z:-q.dx*p.sign},side={x:q.dx,z:q.dz},base={x:q.x+out.x*3.8,z:q.z+out.z*3.8,y:q.y+.91};
    // 3x3m lift/stair tower sits outside the platform, connected by a short level landing;
    // clearances include the complete support envelope, not only the centre.
    for(const offset of [2.2,3.2,4.2,5.2,6.2]){
     const anchor={x:base.x+out.x*offset,z:base.z+out.z*offset},reason=new Set();let groundMin=Infinity,groundMax=-Infinity;
     for(let u=-1.5;u<=1.51;u+=.5)for(let v=-1.5;v<=1.51;v+=.5){
      const x=anchor.x+out.x*u+side.x*v,z=anchor.z+out.z*u+side.z*v,h=profile.heightAt(x,z);checks++;groundMin=Math.min(groundMin,h);groundMax=Math.max(groundMax,h);
      if(!Number.isFinite(h)||blocked(x,z)||roadSample(x,z)||network.reserve(x,z,.2))reason.add('ground reserve');
      if(nearTrack.some(q=>dist(q,{x,z})<2.05)||nearOld.some(q=>dist(q,{x,z})<2.05))reason.add('rail footprint');
      if(obs(x,z).some(b=>b.maxY>h+.05))reason.add('existing solid');
     }
     for(let d=.12;d<=offset-1.3;d+=.35)for(const w of [-.72,0,.72]){
      const x=base.x+out.x*d+side.x*w,z=base.z+out.z*d+side.z*w,h=profile.heightAt(x,z);checks++;
      if(blocked(x,z)||roadSample(x,z)||network.reserve(x,z,.1)||h>base.y-.02||obs(x,z).some(b=>b.maxY>base.y+.04&&b.minY<base.y+2.2)||nearTrack.some(q=>dist(q,{x,z})<1.95))reason.add('entry landing');
     }
     if(!reason.size&&groundMax-groundMin<=1.0&&base.y-groundMin<8.5)sites.push({lane:p.lane,arc,base,anchor,out,side,offset,groundMin,groundMax});
    }
   }return sites;
  });
  let best=null,spanChecks=0,failedSpans=0;
  const pairs=choices[0].flatMap(a=>choices[1].map(b=>({a,b,L:dist(a.anchor,b.anchor)}))).filter(q=>q.L>=8&&q.L<=115).sort((a,b)=>a.L-b.L).slice(0,24);
  console.log('FOOTBRIDGE ANCHOR CANDIDATES',JSON.stringify({end,choices:choices.map(q=>q.length),pairs:pairs.length,checks}));
  for(const {a,b} of pairs){
   const L=dist(a.anchor,b.anchor);if(L>115||L<8)continue;
   const dx=(b.anchor.x-a.anchor.x)/L,dz=(b.anchor.z-a.anchor.z)/L;
   let y=Math.max(a.base.y,b.base.y)+3.8,obstruction=false,minRoad=-Infinity,minTrack=-Infinity,maxSolid=-Infinity,water=0;
   for(let i=0;i<=Math.ceil(L/.5);i++)for(const w of [-1.5,-.75,0,.75,1.5]){
    const t=i/Math.ceil(L/.5),x=lerp(a.anchor.x,b.anchor.x,t)+dz*w,z=lerp(a.anchor.z,b.anchor.z,t)-dx*w,h=profile.heightAt(x,z);spanChecks++;
    if(!Number.isFinite(h)||airports.some(s=>dist(s,{x,z})<s.radius+8)){obstruction=true;break}
    if(profile.waterAt(x,z,.25))water++;
    y=Math.max(y,h+1.2);
    const r=roadSample(x,z);if(r)minRoad=Math.max(minRoad,r.y+5.4);
    for(const q of [...nearTrack,...nearOld])if(Number.isFinite(q.y)&&dist(q,{x,z})<2.75)minTrack=Math.max(minTrack,q.y+4.5);
    for(const q of nearWalk)if(Number.isFinite(q.y)&&dist(q,{x,z})<1.7)maxSolid=Math.max(maxSolid,q.y+2.8);
    for(const s of obs(x,z))maxSolid=Math.max(maxSolid,s.maxY+.7);
   }
   y=Math.max(y,minRoad+.5,minTrack+.5,maxSolid+.5);
   if(obstruction||!Number.isFinite(y)||y-a.groundMin>16||y-b.groundMin>16||y-a.base.y>12||y-b.base.y>12){failedSpans++;continue}
   const score=L+4*(y-a.base.y+y-b.base.y);if(!best||score<best.score)best={a,b,L,dx,dz,y,score,water,minRoad: Number.isFinite(minRoad)?y-.5-(minRoad-5.4):null,minTrack:Number.isFinite(minTrack)?y-.5-(minTrack-4.5):null,maxSolid:Number.isFinite(maxSolid)?y-.5-(maxSolid-.7):null};
  }
  output.push({end,candidates:choices.map(q=>q.length),checks,spanChecks,failedSpans,best});
 }
 return {candidate:true,live:false,accessConnected:false,results:output};
}
