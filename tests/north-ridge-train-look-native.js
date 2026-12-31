import * as T from 'three';
import {setupWestRail} from './west-foothill-rail-fixture.js';
import {createWestFoothillRail} from '../assets/drone/west-foothill-rail.js';
import {createWestRidgeRail} from '../assets/drone/west-ridge-rail.js';
import {createWestRidgeMarket} from '../assets/drone/west-ridge-market.js';
import {createCountryCorridor} from '../assets/drone/country-corridor.js';
import {combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';
import {createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {withFloatingOrigin} from '../assets/drone/world-origin.js';
import {mountainTrainState} from '../assets/drone/mountain-rail.js';
import {activateNorthRidgeThroughRail} from '../assets/drone/north-ridge-through.js';
import {upgradeRegionalRailcars} from '../assets/drone/regional-railcar-visual.js';
try{
 const f=setupWestRail(),{scene}=f,oldRail=createWestFoothillRail(scene,f.opts),old=combineRegionalShuttles(f.ra,oldRail),road=createCountryCorridor(scene,{plan:f.west}),market=createWestRidgeMarket(scene,{road,tier:'medium'}),profile=market.profile,roadSample=(x,z)=>market.sample(x,z)||f.opts.roadSample(x,z),ridge=createWestRidgeRail(scene,{...f.opts,profile,roadSample,existingShuttle:old,westCorridor:road,westMarket:market});if(!ridge)throw Error('ridge survey rejected');
 const network=combineRegionalShuttles(old,ridge),debug=[];activateNorthRidgeThroughRail(network,{profile,roadSample,solidBounds:[...f.opts.solidBounds,...market.solids],nearObstacles:f.opts.nearObstacles,debug});const rail=network.northRidgeThrough;if(!rail)throw Error('North Ridge rejected '+JSON.stringify(debug));const plan=rail.plan;
 const prior=profile.capitalDevelopmentNear;profile.capitalDevelopmentNear=(x,z,r=0)=>!!prior?.(x,z,r)||network.reserve(x,z,r);
 const legacy=upgradeRegionalRailcars({root:network.root,update:network.update,dispose:()=>{}});let current=legacy,mode='before';
 const terrain=createContinentalTerrain(scene,{profile,tier:'medium'}),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(1100,700);r.setPixelRatio(1);r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;document.body.append(r.domElement);
 scene.background=new T.Color('#b0c8d1');scene.fog=new T.Fog('#b0c8d1',420,1800);scene.add(new T.HemisphereLight('#f5ead2','#6d7b69',2.2));const sun=new T.DirectionalLight('#ffd4a3',3.05);scene.add(sun,sun.target);
 const cam=new T.PerspectiveCamera(52,1100/700,.075,1800);let tick=0;
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 window.sampleTrain=async(next='before',view='exterior')=>{
  if(next==='after'&&mode==='before'){legacy.restore();current=upgradeRegionalRailcars(network);mode='after';}
  const t=view==='platform'?2:80,lane=0,p=mountainTrainState(plan,t,lane),nx=p.dz,nz=-p.dx;
  let pose=view==='side'?[p.x+nx*11,p.y+2.7,p.z+nz*11]:view==='platform'?[p.x-nx*4.8+p.dx*2.8,p.y+1.9,p.z-nz*4.8+p.dz*2.8]:[p.x+p.dx*8.8+nx*9.5,p.y+4.1,p.z+p.dz*8.8+nz*9.5],target=[p.x,p.y+1.43,p.z];
  const eye={x:pose[0],y:pose[1],z:pose[2]};for(let i=0;i<50;i++)terrain.update(eye,{frameToken:++tick});rail.update(t,eye);current.passengers.update(eye);road.update(eye);market.update(eye,t);
  const deadline=performance.now()+9000;while(current.passengers.activeCount<1&&performance.now()<deadline){current.passengers.update(eye);await sleep(40);}cam.position.fromArray(pose);cam.lookAt(...target);sun.position.set(eye.x-55,eye.y+80,eye.z+35);sun.target.position.set(...target);
  withFloatingOrigin(scene,cam,()=>r.render(scene,cam));return{mode,view,length:plan.length,stations:plan.stations.length,visual:current.stats,activePassengers:current.passengers.activeCount,calls:r.info.render.calls,triangles:r.info.render.triangles,gl:r.getContext().getError(),eye:pose,target};
 };
 window.trainLookReady=true;
}catch(e){window.trainLookError=String(e.stack||e);console.error(e);}
