// The actual live capital scene passes its complete survey (traffic lanes,
// parcels, real railway, terraces, roads, campaign protections) to this audit.
// The optional audit is disabled in production. Native software Chromium is
// not a measurement of phone or laptop FPS.
import * as T from 'three';
import {buildScene} from '../assets/drone/scene.js';
import {createArtworkStream} from '../assets/drone/artwork-stream.js';
import {freshFlight} from '../assets/drone/flight.js';
import {planOrganicStreetDetails} from '../assets/drone/organic-street-details-layout.js';
import laneCacheURL from '../assets/drone/planning/organic-lane-cache-data.json.gz?url';
try{
 const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,alpha:false,powerPreference:'low-power'});
 renderer.setPixelRatio(.75);renderer.setSize(390,844);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=false;document.body.append(renderer.domElement);
 const bytes=new Uint8Array(await(await fetch(laneCacheURL)).arrayBuffer()),laneCache=bytes[0]===31&&bytes[1]===139?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json():JSON.parse(new TextDecoder().decode(bytes));
 const artwork=createArtworkStream({limit:1,radius:100,size:384});let audit;
 const model=buildScene(renderer,artwork.textures,artwork.logo,true,{deferHDR:true,laneCache,streetPlanAudit:(graph,opts,current)=>{
   const canonical=JSON.stringify(current),times={baseline:[],indexed:[]};
   // Alternate within one browser and one unchanged terrain/traffic survey.
   for(let i=0;i<3;i++)for(const indexedCorridors of i%2?[true,false]:[false,true]){
    const t=performance.now(),p=planOrganicStreetDetails(graph,{...opts,indexedCorridors}),ms=performance.now()-t;
    if(JSON.stringify(p)!==canonical)throw Error('Planner changed physical placements or rejection order');times[indexedCorridors?'indexed':'baseline'].push(ms);
   }
   audit={times,placements:current.placements.length,signals:current.counts.TrafficSignal,counts:current.counts,exactPlanEquality:true,lanes:opts.lanePaths.length};
 }});
 await model.streetDetails.ready;
 // Actual unchanged launch scene; native renderer shows the same surveyed
 // street props while the simulation selects nearby physical instances.
 const s={...freshFlight(),x:0,y:4.4,z:5};model.camera.aspect=390/844;model.camera.position.set(0,6.9,10.2);model.camera.lookAt(0,4.4,-10);model.camera.updateProjectionMatrix();model.update(s,2,model.camera);renderer.render(model.scene,model.camera);
 audit={...audit,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,glError:renderer.getContext().getError(),physicalStreetKit:!!model.scene.getObjectByName('Organic street details')};
 window.streetBench=audit;window.streetReady=true;
}catch(e){window.streetError=String(e.stack||e);console.error(e)}
