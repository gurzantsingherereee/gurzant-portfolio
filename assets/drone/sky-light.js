import * as T from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import pureSkyUrl from './downtown/sky-clear-1k.hdr?url';
// The asset is Poly Haven Qwantani Sunset (Pure Sky) CC0, independent of the quarry/golf environment maps.
export const SKY_CREDIT={name:'Qwantani Sunset (Pure Sky)',source:'https://polyhaven.com/a/qwantani_sunset_puresky',license:'CC0 / Poly Haven'};
export function hdrSunDirection(texture){
 const {data,width,height}=texture.image;let peak=-1,bx=width/2,by=height/2;
 const unpack=texture.type===T.HalfFloatType?T.DataUtils.fromHalfFloat:x=>x;
 // Find luminous direction in upper hemisphere, taking the file row orientation into account.
 for(let y=0;y<height;y++){const v=texture.flipY?1-(y+.5)/height:(y+.5)/height;if(v<.50||v>.87)continue;
  for(let x=0;x<width;x++){const k=(y*width+x)*4,l=unpack(data[k])*.2126+unpack(data[k+1])*.7152+unpack(data[k+2])*.0722;if(l>peak){peak=l;bx=x;by=y}}
 }
 const u=(bx+.5)/width,v=texture.flipY?1-(by+.5)/height:(by+.5)/height,theta=(v-.5)*Math.PI,phi=(u-.5)*Math.PI*2;
 return{azimuth:phi,elevation:theta,peak};
}
export async function loadPureSky(renderer){
 // Browser renderer only; CPU/mock/game fallback continues with analytic sky.
 if(!renderer?.capabilities?.isWebGL2)return null;
 const source=await new HDRLoader().loadAsync(pureSkyUrl);
 source.mapping=T.EquirectangularReflectionMapping;const sun=hdrSunDirection(source);
 return{source,sun,dispose(){source.dispose()}};
}
