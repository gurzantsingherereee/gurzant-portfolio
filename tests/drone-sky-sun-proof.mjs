// The fast path is only for the measured CC0 asset; a different sky is scanned.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {hdrSunDirection,pureSkySun}=await server.ssrLoadModule('/assets/drone/sky-light.js');
 const bytes=readFileSync(new URL('../assets/drone/downtown/sky-clear-1k.hdr',import.meta.url));
 const parsed=new HDRLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 const texture=new T.DataTexture(parsed.data,parsed.width,parsed.height,T.RGBAFormat,parsed.type);texture.flipY=true;
 const ref=hdrSunDirection(texture),fast=pureSkySun(texture);
 for(const k of ['azimuth','elevation','peak'])assert(Math.abs(ref[k]-fast[k])<1.e-8);
 const i=4*(238*parsed.width+614);
 parsed.data.fill(0,i,i+3);assert.notEqual(pureSkySun(texture).peak,fast.peak);
 assert.deepEqual(pureSkySun(texture),hdrSunDirection(texture));
 console.log('CC0 sky actual 1024×512: one texel matches full scan; modified asset fallback passes.');texture.dispose();
}finally{await server.close()}
