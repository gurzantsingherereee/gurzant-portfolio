import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildMetroGallery,metroGalleryProfile} from '../assets/drone/metro-gallery.js';
const TOP=5.96;
test('covered gallery structure and trim have bounded cost and keep train/accessible pedestrian volume clear',()=>{
 for(const lite of [true,false]){
  const station=new T.Group(),solids=[];
  const gallery=buildMetroGallery(station,{top:TOP,lite,collider:(x,y,z,w,h,d)=>solids.push({x,y,z,w,h,d})});
  station.updateMatrixWorld(true);
  // Every actual triangle that crosses track area is far above the largest
  // train body. No decorative or collision intrusion into the walking path.
  let triangles=0,draws=0;
  gallery.traverse(o=>{
   if(!o.isMesh)return;
   draws++;
   const g=o.geometry,idx=g.index?.array,p=g.attributes.position;
   const n=idx?idx.length:p.count;triangles+=n/3;
   for(let i=0;i<n;i+=3){
    const pts=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,idx?idx[i+j]:i+j).applyMatrix4(o.matrixWorld));
    if(Math.min(...pts.map(v=>v.x))>3.1||Math.max(...pts.map(v=>v.x))<-3.1)continue;
    // A vault triangle crossing width of trains must stay above their
    // 5.75+2.51m body, plus at least .30m clearance.
    assert(Math.min(...pts.map(v=>v.y))>8.56,o.name);
   }
  });
  const overlap=(b,lo,hi)=>Math.abs(b.x-(lo+hi)/2)<b.w/2+(hi-lo)/2&&b.y-b.h/2<TOP+1.95&&b.y+b.h/2>TOP;
  for(const b of solids){
   assert(!overlap(b,-5.7,-3.65)&&!overlap(b,3.65,5.7));
   if(Math.abs(b.x)<3.1+b.w/2)assert(b.y-b.h/2>8.56);
   assert(Math.abs(b.z)+b.d/2<=metroGalleryProfile.length/2+.001);
  }
  assert(draws<=50&&triangles<10000);
  console.log({lite,triangles,draws,collisionBoxes:solids.length});
 }
});
