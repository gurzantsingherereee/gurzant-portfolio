import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {loadCumulusPanorama,MOBILE_CLOUD_PANORAMA_SIZE} from '../assets/drone/environment-vista.js';
test('Low cloudy sky uses compact original panorama and no HDR or mip chain',async()=>{
  const file=fs.readFileSync(new URL('../assets/drone/environment/cumulus-mobile.webp',import.meta.url));
  assert.equal(file.toString('ascii',0,4),'RIFF');
  assert.equal(file.toString('ascii',8,12),'WEBP');
  assert(file.length<24*1024);
  assert.equal(MOBILE_CLOUD_PANORAMA_SIZE.bytes,512*256*4);
  const old=T.TextureLoader.prototype.loadAsync;const calls=[];
  try{
    T.TextureLoader.prototype.loadAsync=async url=>{calls.push(url);return new T.Texture()};
    assert.equal(await loadCumulusPanorama(null,{lite:true}),null);assert.equal(calls.length,0);
    const mobile=await loadCumulusPanorama({capabilities:{isWebGL2:true}},{lite:true});
    assert(calls[0].endsWith('cumulus-mobile.webp'));assert.equal(mobile.colorSpace,T.NoColorSpace);assert.equal(mobile.wrapS,T.RepeatWrapping);
    assert.equal(mobile.generateMipmaps,false);assert.equal(mobile.minFilter,T.LinearFilter);mobile.dispose();
    const desktop=await loadCumulusPanorama({capabilities:{isWebGL2:true}});assert(calls[1].endsWith('/cumulus.webp'));desktop.dispose();
  }finally{T.TextureLoader.prototype.loadAsync=old}
});
