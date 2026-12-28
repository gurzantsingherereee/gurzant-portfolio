// Existing real campaign catalog, controlled image decode completion. The
// campus priority must reorder the same queue, never add a decoder.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const context={fillRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},drawImage(){}};
globalThis.document={createElement(){return{width:1,height:1,getContext(){return context}}}};
const requests=[],cancelled=[];
globalThis.Image=class{constructor(){this.naturalWidth=1200;this.naturalHeight=800;}set src(v){this._src=v;if(v)requests.push(this);else cancelled.push(this)}get src(){return this._src}};
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
try{
 const [{createArtworkStream,prioritizeCampusArt},{projects}]=await Promise.all(['artwork-stream','projects'].map(load));
 const url=id=>projects.find(p=>p.id===id).image,site={site:{x:186.92,z:-137}},campus={entrances:[{art:'bestor'},{art:'newatoms'},{art:'haldirams'}]};
 const stream=createArtworkStream({limit:1,radius:125});
 assert(!prioritizeCampusArt(stream,{x:0,z:5},campus,site));assert(!prioritizeCampusArt(stream,{x:186,z:-137},null,site));
 assert(!prioritizeCampusArt(stream,{x:271.93,z:-137},campus,site),'beyond 85m actual threshold');
 stream.prioritize(['act-ii','zydus','newatoms','bestor']);assert.equal(requests.length,0,'no startup decode before existing delayed start');
 stream.start();assert.equal(requests.length,1);assert.equal(requests[0].src,url('act-ii'));
 assert(prioritizeCampusArt(stream,{x:271.9,z:-137},campus,site));assert.equal(requests.length,1,'one decoder, no interruption/extra decode');
 requests[0].onload();assert.equal(requests.length,2);assert.equal(requests[1].src,url('bestor'),'promote already pending campus image');
 prioritizeCampusArt(stream,{x:186,z:-137},campus,site);assert.equal(requests.length,2);
 requests[1].onload();assert.equal(requests[2].src,url('newatoms'));requests[2].onload();assert.equal(requests[3].src,url('haldirams'));
 assert.equal(stream.textures.get('bestor').userData.campaignReady,true);assert.equal(stream.textures.get('newatoms').userData.campaignReady,true);
 const pending=requests[3];stream.dispose();assert.equal(pending.onload,null);assert.equal(pending.src,'');assert(cancelled.includes(pending));assert.equal(requests.length,4,'do not start distant work after release');
 console.log('PASS: actual existing campus IDs, 85m radius, no eager/disabled requests, active mobile decoder retained, queued original works promoted, pending load released.');
}finally{await server.close()}
