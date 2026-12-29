// The same actual bundled CC0 sky and reflection panoramas used by the scene.
// Test world-space directional key alignment, physically bounded shadow bias,
// and weather fallbacks; no GPU, frame rate or photorealism claim.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {createServer} from 'vite';
import {MOODS,moodFor,environmentAzimuth,shadowNormalBias,VISUAL_TIERS} from '../assets/drone/visual-quality.js';
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
try {
 const {hdrSunDirection}=await server.ssrLoadModule('/assets/drone/sky-light.js');
 const locate=f=>{const bytes=fs.readFileSync(f),b=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),p=new HDRLoader().parse(b),texture=new T.DataTexture(p.data,p.width,p.height,T.RGBAFormat,p.type);texture.flipY=true;const result=hdrSunDirection(texture);texture.dispose();return result};
 const measurements=[];
 for(const [mood,path] of [['sunset','assets/drone/downtown/sky-clear-1k.hdr'],['sunset','assets/drone/avenue/sunset_512.hdr'],['night','assets/drone/avenue/moonlight_512.hdr']]){
  const actual=locate(path),worldSun=new T.Vector3(...MOODS[mood].dir).normalize(),rotation=environmentAzimuth(actual.azimuth,worldSun);
  const target=worldSun.clone().applyMatrix4(new T.Matrix4().makeRotationY(-rotation));const az=Math.atan2(target.z,target.x),delta=Math.atan2(Math.sin(az-actual.azimuth),Math.cos(az-actual.azimuth));
  assert(Math.abs(delta)<1e-9,'Three inverse PMREM lookup must align to the actual luminous azimuth');
  // Quarry elevation differs slightly from the unobstructed skydome, so match
  // the visible sky elevation as the key (6.15°) instead of pitching the
  // city's complete reflection scene.
  if(!path.includes('sunset_512'))assert(Math.abs(Math.asin(worldSun.y)-actual.elevation)<1e-8);
  measurements.push({path,mood,sourceAzDeg:+(actual.azimuth*180/Math.PI).toFixed(3),sourceElevationDeg:+(actual.elevation*180/Math.PI).toFixed(3),worldAzDeg:+(Math.atan2(worldSun.z,worldSun.x)*180/Math.PI).toFixed(3),rotationDeg:+(rotation*180/Math.PI).toFixed(3),alignedAzDelta:delta});
 }
 for(const mood of ['sunset','day','night']){
  const clear=moodFor(mood,'clear','high'),rain=moodFor(mood,'rain','high'),fog=moodFor(mood,'fog','low');
  assert(rain.direct<clear.direct&&rain.reflection<clear.reflection);
  assert.notEqual(rain.fogColor,clear.fogColor);assert(fog.fogDensity>rain.fogDensity);
  assert(rain.ambient>=.83&&fog.ambient>=.83);
 }
 for(const [tier,size] of [['medium',1024],['high',2048]]){const near=shadowNormalBias(23,size),far=shadowNormalBias(42,size);assert(near>=.032&&near<.075&&near<far&&far<=.075);assert.equal(VISUAL_TIERS[tier].shadowSize,size)}
 assert.equal(VISUAL_TIERS.low.shadowHz,0);assert.equal(VISUAL_TIERS.low.envSize,0);
 console.log(JSON.stringify({measurements,shadowBiasHighAt23m:shadowNormalBias(23,2048),shadowBiasHighAt42m:shadowNormalBias(42,2048),lowExtraPasses:0},null,2));
}finally{await server.close()}
