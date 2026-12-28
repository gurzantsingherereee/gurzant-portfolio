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
// The supplied 1024×512 CC0 derivative has its measured sun at this
// texel. Verify its radiance before using the shortcut; a replaced/custom
// file falls back to full detection. Both paths obey the texture's row order.
export function pureSkySun(texture){
 const {width:w,height:h,data}=texture.image;
 if(w===1024&&h===512&&texture.flipY&&texture.type===T.HalfFloatType){
  const x=614,y=238,k=4*(y*w+x),u=T.DataUtils.fromHalfFloat;
  const peak=.2126*u(data[k])+.7152*u(data[k+1])+.0722*u(data[k+2]);
  if(Math.abs(peak-41300.7476)<.01)return {azimuth:((x+.5)/w-.5)*2*Math.PI,elevation:(.5-(y+.5)/h)*Math.PI,peak};
 }
 return hdrSunDirection(texture);
}
export async function loadPureSky(renderer){
 // Browser renderer only; CPU/mock/game fallback continues with analytic sky.
 if(!renderer?.capabilities?.isWebGL2)return null;
 const source=await new HDRLoader().loadAsync(pureSkyUrl);
 source.mapping=T.EquirectangularReflectionMapping;const sun=pureSkySun(source);
 return{source,sun,dispose(){source.dispose()}};
}
