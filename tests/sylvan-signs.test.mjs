import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {SYLVAN_SIGN_ATLAS as a,SYLVAN_SIGN_COPY as data,signUv,paintSylvanSignAtlas,createSylvanSignage} from '../assets/drone/sylvan-signage.js';
const labels=Object.keys(data);
function canvasFixture(){const log=[];const ctx=new Proxy({fillText:(value,x,y,w)=>log.push({value,x,y,w})},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>(o[k]=v,true)});return{width:0,height:0,log,getContext:()=>ctx};}
test('12 original bilingual fictional signs, bounded one atlas and correct Punjabi text coverage',()=>{
 assert.equal(labels.length,12);for(const d of Object.values(data))assert.match(d.pa,/[\u0a00-\u0a7f]/);
 const c=canvasFixture();assert(paintSylvanSignAtlas(c,labels,false));assert.equal(c.log.length,12);
 c.log.length=0;assert(paintSylvanSignAtlas(c,labels,true));assert.equal(c.log.length,24);
 assert.equal(c.width*a.height,a.width*a.height);assert.equal(c.height,a.height);assert(a.width*a.height<1024*512);
 for(const [i,label] of labels.entries()){assert.equal(c.log[i*2].value,label);assert.equal(c.log[i*2+1].value,data[label].pa);}
 assert(fs.statSync(new URL('../assets/drone/regional-signs/air-gurmukhi.ttf',import.meta.url)).size<32*1024);
 assert(fs.readFileSync(new URL('../public/licenses/noto-gurmukhi-ofl.txt',import.meta.url),'utf8').includes('SIL Open Font License'));
});
test('UV rectangles do not bleed, exact measured face aspect ratio',()=>{
 const boxes=[];for(let i=0;i<labels.length;i++){const lo=signUv(i,0,0),hi=signUv(i,1,1);assert(lo[0]>=0&&lo[1]>=0&&hi[0]<=1&&hi[1]<=1);assert(Math.abs((hi[0]-lo[0])*a.width/((hi[1]-lo[1])*a.height)-3.5/.6)<1e-12);boxes.push([lo,hi]);}
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)assert(boxes[i][1][0]<boxes[j][0][0]||boxes[j][1][0]<boxes[i][0][0]||boxes[i][1][1]<boxes[j][0][1]||boxes[j][1][1]<boxes[i][0][1]);
 assert.throws(()=>signUv(12,0,0));
});
test('actual sign mesh is one batch; uses the original front facing planes and disposes',async()=>{
 const prev=globalThis.document;globalThis.document={createElement:()=>canvasFixture()};
 try{
 const parent=new T.Group(),site={x:-23100,z:-8090},homes=labels.map((label,i)=>({label,kind:'shop',x:site.x+i*6,y:93,z:site.z+(i%2?8:-8),front:4,face:i%2?-1:1,yaw:i%2?Math.PI:0}));
 const s=createSylvanSignage(parent,homes,site);assert(s);assert.equal(parent.children.length,1);assert.equal(s.mesh.geometry.attributes.position.count,72);assert.equal(s.mesh.material.side,T.FrontSide);
 assert.equal(await s.ready,false,'no FontFace in node → English fallback');
 let pos=s.mesh.geometry.attributes.position;for(let i=0;i<12;i++){const z=homes[i].z+homes[i].face*(homes[i].front+.07)-site.z;for(let j=0;j<6;j++)assert(Math.abs(pos.getZ(i*6+j)-z)<1e-5);assert(pos.getY(i*6)>=homes[i].y+2.45-1e-5&&pos.getY(i*6)<=homes[i].y+3.05+1e-5);}
 s.dispose();assert.equal(parent.children.length,0);s.dispose();
 }finally{if(prev===undefined)delete globalThis.document;else globalThis.document=prev}
});
