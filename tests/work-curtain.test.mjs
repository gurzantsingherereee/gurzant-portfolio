import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {clothPoint,curtainProgress} from '../assets/work-curtain.js';

test('unpulled artwork is a flat continuous print and the last pulled edge clears the panel',()=>{
 for(let y=0;y<=12;y++)for(let x=0;x<=24;x++){
  const u=x/24,v=y/12;
  const start=clothPoint(u,v,0),end=clothPoint(u,v,1);
  assert.ok(Math.abs(start[0]-u)<1e-9&&Math.abs(start[1]-v)<1e-9);
  assert.ok(end[0]>=1);
 }
});
test('all desktop and mobile mesh triangles stay attached, finite and positively oriented through the complete pull',()=>{
 for(const [cols,rows] of [[24,13],[11,10]]){
  for(let k=0;k<=100;k++)for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const p=k/100;
   const a=clothPoint(x/cols,y/rows,p),b=clothPoint((x+1)/cols,y/rows,p);
   const c=clothPoint((x+1)/cols,(y+1)/rows,p),d=clothPoint(x/cols,(y+1)/rows,p);
   for(const [P,Q,R] of [[a,b,c],[a,c,d]]){
    const det=(Q[0]-P[0])*(R[1]-P[1])-(Q[1]-P[1])*(R[0]-P[0]);
    assert.ok(Number.isFinite(det)&&det>0,`mesh turned over at ${p}`);
   }
  }
 }
});
test('upper edge moves before lower edge; progress is native-scroll scrubbed, reversible and clipped',()=>{
 assert.ok(clothPoint(0,0,.42)[0] > clothPoint(0,1,.42)[0]+.30);
 for(const [h,head] of [[900,88],[844,70],[667,64]]){
  assert.equal(curtainProgress(h,h,head),0);
  assert.equal(curtainProgress(head,h,head),1);
  const a=curtainProgress(h*.70,h,head),b=curtainProgress(h*.42,h,head);
  assert.ok(b>a);assert.equal(curtainProgress(h*.70,h,head),a);
 }
});
test('approved loader-only homepage has no curtain and existing campaign available',async()=>{
 const home=await fs.readFile(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(!home.includes('src="/assets/entrance-cloth.js"'));
 assert.ok(!home.includes('href="/assets/entrance-cloth.css"'));
 assert.ok(!home.includes('src="/assets/work-curtain.js"'));
 assert.ok(!home.includes('href="/assets/work-curtain.css"'));
 assert.ok(home.includes('src="/assets/motion/wavex-campaign.webp"'));
 for(const p of ['../work/index.html','../about/index.html','../services/index.html']){
  assert.ok(!(await fs.readFile(new URL(p,import.meta.url),'utf8')).includes('entrance-cloth'));
 }
});
