// Native diagnostic: actual water/sky shader strings, same physical terrain
// geometry and camera for before/after; isolated swatches prove pixel colors.
// Not a full production GPU benchmark or physical iPhone test.
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {createWaterSurface,WATER_FRAGMENT} from '../assets/drone/water-surface.js';
import sceneSource from '../assets/drone/scene.js?raw';
import {moodFor} from '../assets/drone/visual-quality.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile,createOrganicTerrain} from '../assets/drone/planning/organic-terrain.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate as geography} from '../assets/drone/southeast-geography-candidate.js';
import {createDistantVista} from '../assets/drone/environment-vista.js';
import {cameraPose,freshFlight} from '../assets/drone/flight.js';
import {cameraFov} from '../assets/drone/camera-profiles.js';

const W=393,H=722,renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,alpha:false});renderer.setPixelRatio(1);renderer.setSize(W,H,false);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;document.body.appendChild(renderer.domElement);
const gl=renderer.getContext();if(!renderer.capabilities.isWebGL2&&!(gl instanceof WebGL2RenderingContext))throw Error('No WebGL2');
let shaderErrors=[];renderer.debug.onShaderError=(g,p,v,f)=>{const e=[g.getProgramInfoLog(p),g.getShaderInfoLog(v),g.getShaderInfoLog(f)].join('\n');shaderErrors.push(e);throw Error(e)};
const highMarker='const sky=new T.Mesh',shaderMarker='fragmentShader:\x60',start=sceneSource.indexOf(shaderMarker,sceneSource.indexOf(highMarker))+shaderMarker.length,end=sceneSource.indexOf('\x60}));',start);
if(start<shaderMarker.length||end<start)throw Error('source sky extraction');
const candidateSky=sceneSource.slice(start,end),oldWater=WATER_FRAGMENT.replace(" // Match Three's standard fog stage in the current render target's colour\n // space. Direct sRGB output must not tone-map the terminal haze a second\n // time; linear composer/reflection targets retain the original blend.\n float dist=length(cameraPosition-p),airHazeAmount=smoothstep(105.,800.-weather*370.,dist);\n gl_FragColor=vec4(col,1.);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n if(airHazeAmount>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(haze,1.)).rgb,airHazeAmount);\n}"," float dist=length(cameraPosition-p);col=mix(col,haze,smoothstep(105.,800.-weather*370.,dist));\n gl_FragColor=vec4(col,1.);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n}"),oldSky=candidateSky.replace(" c=mix(c,haze,weather*.52);\n float airHorizonVisibility=smoothstep(-.025,.075,d.y);\n float stars=0.;if(detail>1.5&&night>.5&&d.y>.1)stars=step(.997,hash(floor(d.xz/(.04+d.y)*330.)));c+=stars*night*(1.-weather)*smoothstep(.1,.8,d.y)*.3;\n gl_FragColor=vec4(c,1.);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n // Standard meshes blend fog after tone mapping/colour conversion. Match\n // only the existing horizon band; high sky, clouds, HDR and sun stay intact.\n if(airHorizonVisibility<1.)gl_FragColor.rgb=mix(linearToOutputTexel(vec4(haze,1.)).rgb,gl_FragColor.rgb,airHorizonVisibility);\n }"," c=mix(c,haze,weather*.52);c=mix(haze,c,smoothstep(-.025,.075,d.y));\n float stars=0.;if(detail>1.5&&night>.5&&d.y>.1)stars=step(.997,hash(floor(d.xz/(.04+d.y)*330.)));c+=stars*night*(1.-weather)*smoothstep(.1,.8,d.y)*.3;\n gl_FragColor=vec4(c,1.);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }");
if(oldWater===WATER_FRAGMENT||oldSky===candidateSky)throw Error('exact source old/candidate reversal missing');
const color=()=>({value:new T.Color()}),number=(v=0)=>({value:v});
function createEnvironment(scene){
 const u={top:color(),horizon:color(),haze:color(),sun:{value:new T.Vector3(0,1,0)},night:number(),warm:number(1),weather:number(),clock:number(),hdrSky:{value:null},hdrMix:number(),hdrRotation:number(),hdrExposure:number(.72),cumulusMap:{value:null},cumulusReady:number(),detail:number(0)};
 const sky=new T.Mesh(new T.SphereGeometry(3100,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:candidateSky}));scene.add(sky);
 const water=createWaterSurface(u,true);
 function mood(time,weather,clock,exposure){const p=moodFor(time,weather,'low');u.top.value.set(p.sky);u.horizon.value.set(p.horizon);u.haze.value.set(p.fogColor);u.sun.value.fromArray(p.dir).normalize();u.night.value=time==='night'?1:0;u.warm.value=time==='sunset'?1:0;u.weather.value=p.storm;u.clock.value=clock;
 const a=water.uniforms;a.sun.value.copy(u.sun.value);a.base.value.set(p.ocean);a.horizon.value.set(p.horizon);a.weather.value=p.storm;a.night.value=u.night.value;a.rain.value=weather==='rain'?1:0;a.time.value=clock;
 scene.fog=new T.FogExp2(p.fogColor,p.fogDensity);scene.background=new T.Color(p.horizon);renderer.toneMappingExposure=exposure;return p}
 function variant(v){const w=v==='before'?oldWater:WATER_FRAGMENT,k=v==='before'?oldSky:candidateSky;if(water.material.fragmentShader!==w){water.material.fragmentShader=w;water.material.needsUpdate=true;}if(sky.material.fragmentShader!==k){sky.material.fragmentShader=k;sky.material.needsUpdate=true;}}
 return {sky,water,mood,variant,u};
}
const swatchScene=new T.Scene(),env=createEnvironment(swatchScene),plane=new T.Mesh(new T.PlaneGeometry(5200,5200),env.water.material);plane.rotation.x=-Math.PI/2;plane.position.y=-.35;swatchScene.add(plane);
// Standard Three material fog reference at a known view-space depth.
const refPlane=new T.Mesh(new T.PlaneGeometry(2000,2000),new T.MeshBasicMaterial({color:0xffffff,fog:true}));refPlane.position.set(0,0,-3000);swatchScene.add(refPlane);
const camera=new T.PerspectiveCamera(72,W/H,1,3800);
function setCamera(c,eye,target,near=1){c.position.fromArray(eye);c.near=near;c.lookAt(...target);c.updateProjectionMatrix();c.updateMatrixWorld(true);}
let composer=null,pass=null;function render(scene,c,mode){if(mode==='composer'){if(!composer){composer=new EffectComposer(renderer);composer.setSize(W,H);pass=new RenderPass(scene,c);composer.addPass(pass);composer.addPass(new OutputPass());}pass.scene=scene;pass.camera=c;composer.render();}else renderer.render(scene,c);const err=gl.getError();if(err)throw Error('native GL error '+err);if(shaderErrors.length)throw Error(shaderErrors.join('\n'));}
function pixels(){const a=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);if(gl.getError())throw Error('pixel read error');return a;}
function center(a){const x=Math.floor(W/2),y=Math.floor(H/2),i=(y*W+x)*4;return Array.from(a.subarray(i,i+4));}
function patch(a){const out=[];for(let y=Math.floor(H/2)-6;y<=Math.floor(H/2)+6;y++)for(let x=Math.floor(W/2)-6;x<=Math.floor(W/2)+6;x++){const i=(y*W+x)*4;out.push(...a.subarray(i,i+3))}return out;}
function pixelStats(a,b){let n=0,max=0,sum=0;for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));if(d)n++;max=Math.max(max,d);sum+=d}return {different:n,max,mean:sum/(a.length/4)}}
window.fogSwatch=(kind,variant,mode,time='sunset',weather='clear',exposure=1.08,clock=1.2)=>{
 const p=env.mood(time,weather,clock,exposure);env.variant(variant);
 plane.visible=kind==='far-water'||kind==='near-water';env.sky.visible=kind==='horizon'||kind==='upper-sky';refPlane.visible=kind==='standard';
 if(kind==='far-water')setCamera(camera,[0,120,0],[-1600,-.35,0]);
 else if(kind==='near-water')setCamera(camera,[-280,8,84],[-309,-.35,84],.075);
 else if(kind==='horizon')setCamera(camera,[0,0,0],[0,-.06,-1]);
 else if(kind==='upper-sky')setCamera(camera,[0,0,0],[0,.55,-1]);
 else setCamera(camera,[0,0,0],[0,0,-3000]);
 env.sky.position.copy(camera.position);render(swatchScene,camera,mode);const a=pixels(),expected=new T.Color(p.fogColor).getRGB(new T.Color(),T.SRGBColorSpace).toArray().map(v=>Math.round(v*255));
 return {kind,variant,mode,time,weather,exposure,clock,center:center(a),patch:patch(a),expected,shaderErrors:shaderErrors.length,glError:gl.getError()};
};
let world=null;
function fullScene(){
 const scene=new T.Scene(),e=createEnvironment(scene),sun=new T.DirectionalLight(0xffdfb5,2.7);sun.position.set(-400,600,350);scene.add(sun,new T.HemisphereLight(0xc1d5ed,0x697b44,2.2));
 const base=createOrganicTerrainProfile(ORGANIC_CITY),city=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true,waterMaterial:e.water.material,reservoirVisuals:false}),vista=createDistantVista(scene,base,{lite:true});
 const profile=createContinentalProfile(base,{capitalGround:city.ground,capitalGrid:city.stats.grid,geography}),tiles=createContinentalTerrain(scene,{profile,tier:'low',photoFoliage:false});
 const state={...freshFlight(),x:-2000,z:1500,y:120,yaw:Math.PI,rideMode:'drone'};for(let i=0;i<75;i++){tiles.prepare(state,{frameToken:i+1});tiles.update(state,{frameToken:i+1});}
 const pose=cameraPose(state,0),c=new T.PerspectiveCamera(cameraFov('drone',0,{portrait:true,speed:0}),W/H,1,3800);setCamera(c,pose.position,pose.target);
 e.sky.position.copy(c.position);scene.updateMatrixWorld(true);
 function geometryStamp(){let o=0,tri=0,verts=0,id=0;scene.traverse(x=>{if(x.isMesh&&x.geometry){o++;const g=x.geometry;tri+=(g.index?.count??g.attributes.position.count)/3;verts+=g.attributes.position.count;id+=g.id}});return[o,tri,verts,id]}
 return{scene,e,c,city,vista,tiles,geometryStamp};
}
window.fogCoast=(variant,mode,time='sunset',weather='clear',exposure=1.08)=>{
 if(!world)world=fullScene();world.e.mood(time,weather,1.2,exposure);world.e.variant(variant);render(world.scene,world.c,mode);
 const a=pixels(),result={variant,mode,time,weather,exposure,geometry:world.geometryStamp(),draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,shaderErrors:shaderErrors.length,glError:gl.getError(),center:center(a)};
 if(!world.before)world.before={};const key=mode+'-'+time+'-'+weather+'-'+exposure;if(variant==='before')world.before[key]=a;else if(world.before[key])result.difference=pixelStats(world.before[key],a);
 return result;
};
const debug=gl.getExtension('WEBGL_debug_renderer_info');window.fogMetadata={version:gl.getParameter(gl.VERSION),renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),width:W,height:H};
window.fogReady=true;
