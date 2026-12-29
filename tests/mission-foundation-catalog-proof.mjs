// Uses the actual Vite-resolved real portfolio and poster catalogs, and the
// existing mission/review helpers; does not launch a renderer or invent art.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'}),load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
try{
 const [{projects,districtProjects},{makePosters,readProgress,photograph,startRace,raceStep,RINGS,deliveryStep},{DISTRICTS},{missionFor,reviewMission},{createMissionFoundation,validateMissionFoundation}]=await Promise.all(['projects','games','flight','cinematic','mission-foundation'].map(load));
 const targets=makePosters(districtProjects),projectIds=projects.map(p=>p.id),posterIds=targets.map(p=>p.id),opts={projectIds,posterIds};
 assert.equal(targets.length,10);assert(targets.every(t=>projectIds.includes(t.id)));
 const f=createMissionFoundation(opts),progress=readProgress({getItem:()=>null});
 let s=f.start('poster',{progress});assert(s.ok);
 for(const p of targets){assert(photograph(progress,targets,p.id));assert.equal(photograph(progress,targets,p.id),null)}
 assert(f.complete(s.runId,{progress}).ok);assert.equal(f.economy(progress).legacyAIRPoints,250);assert.equal(f.economy(progress).fictionalWallet.balance,0);
 const race=startRace(0);s=f.start('race',{race,progress});assert(s.ok);for(let i=0;i<RINGS.length;i++)raceStep(race,RINGS[i],1000*(i+1),progress);assert(f.complete(s.runId,{race,progress}).ok);
 for(const target of DISTRICTS.filter(d=>districtProjects[d.id]?.some(p=>p.image))){
  const item=districtProjects[target.id].find(p=>p.image),delivery={item,target,done:false};s=f.start('delivery',{delivery,progress});assert(s.ok);assert(deliveryStep(delivery,target,progress));assert(f.complete(s.runId,{delivery,progress}).ok);
 }
 for(const p of projects){const m=missionFor(p,districtProjects);assert.equal(m.id,p.id);s=f.start('case-review',{target:p.id,progress});assert(s.ok);reviewMission(progress,p.id);assert(f.complete(s.runId,{progress}).ok)}
 assert(validateMissionFoundation(f.snapshot(),opts));assert.equal(f.snapshot().ledger.length,0);
 console.log(JSON.stringify({actualProjects:projectIds.length,actualPosterTargets:posterIds.length,realDeliveryTrips:progress.deliveries,realCaseReviews:progress.reviewed.length,existingAIRPoints:f.economy(progress).legacyAIRPoints,fictitiousWallet:f.economy(progress).fictionalWallet,completedAttempts:f.snapshot().completed.length}));
}finally{await server.close()}
