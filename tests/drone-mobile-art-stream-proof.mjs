// Real campaign catalogue/URLs and texture canvases; image decode double only.
// Verify a mobile session does not eagerly queue every distant creative asset.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const requests=[],ctx={fillRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},drawImage(){}};
globalThis.document={createElement(){return{width:0,height:0,getContext(){return ctx}}}};
globalThis.Image=class{constructor(){this.naturalWidth=1200;this.naturalHeight=800;}set src(v){if(!v)return;requests.push(v);queueMicrotask(()=>this.onload?.())}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const [{createArtworkStream},{projects,districtProjects},{LAUNCH,DISTRICTS}]=await Promise.all(['artwork-stream','projects','flight'].map(id=>server.ssrLoadModule('/assets/drone/'+id+'.js')));
 const notices=[],selected=DISTRICTS.find(d=>d.id==='food'),beauty=DISTRICTS.find(d=>d.id==='beauty'),stream=createArtworkStream({limit:1,radius:125,size:384,onStatus:s=>notices.push(s)});
 const real=projects.filter(p=>p.image);assert.equal(stream.textures.size,real.length);assert([...stream.textures.values()].every(t=>Math.max(t.image.width,t.image.height)===384));
 stream.near(LAUNCH,selected);stream.start();await new Promise(r=>setTimeout(r,15));
 const initial=[...new Set(requests)],food=districtProjects.food.filter(p=>p.image).map(p=>p.image);
 assert(food.every(url=>initial.includes(url)));assert(initial.length<real.length,'mobile startup must not eagerly decode every original image');assert(initial.every(url=>real.some(p=>p.image===url)));
 stream.near(beauty,beauty);await new Promise(r=>setTimeout(r,15));assert(districtProjects.beauty.filter(p=>p.image).every(p=>requests.includes(p.image)));
 const settled=notices.length,fetched=requests.length;for(let i=0;i<500;i++)stream.near(beauty,beauty);assert.equal(notices.length,settled,'idle artwork must not rewrite the mobile HUD');assert.equal(requests.length,fetched);assert.equal(notices.at(-1).ready,new Set(requests).size);
 console.log(JSON.stringify({originalImageSlots:real.length,initialMobileImageRequests:initial.length,loadedWhenVisitingBeauty:districtProjects.beauty.filter(p=>p.image).length,canvasSize:384,sameNativeURLs:true,decodeSimulation:true}));
 stream.dispose();
}finally{await server.close();}
