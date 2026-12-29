// One optional fingerprinted lossless transport for the existing original
// model. Source bytes, normal raw URL, and raw fallback remain unchanged.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
export function airLosslessAssets(){
 let build=false;
 return {name:'air-lossless-infill',enforce:'pre',configResolved(config){build=config.command==='build';},
  transform(_code,id){
   if(!build||!id.replaceAll('\\','/').endsWith('/assets/drone/infill-transport-url.js'))return null;
   const path=fileURLToPath(new URL('../assets/drone/infill/infill.glb',import.meta.url)),raw=readFileSync(path),zipped=gzipSync(raw,{level:6,mtime:0});
   // Do not emit variants when measured stored-size saving is insignificant.
   if(zipped.length>raw.length*.60)return null;
   this.addWatchFile(path);
   const ref=this.emitFile({type:'asset',name:'infill.glb.gz',source:zipped});
   return {code:'export default import.meta.ROLLUP_FILE_URL_'+ref+';',map:null};
  }};
}
