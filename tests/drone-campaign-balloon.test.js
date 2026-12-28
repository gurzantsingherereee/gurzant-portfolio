import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {BALLOON_PROJECT,balloonPose,createCampaignBalloon} from '../assets/drone/campaign-balloon.js';
import {LIMITS} from '../assets/drone/flight.js';
import {CAMPAIGN_PIXELS} from '../assets/drone/campaign-media.js';
test('one authored flyby reuses the actual campaign stream, never starts a decoder or draws pending artwork',()=>{
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.1,3800),tex=new T.Texture({width:410,height:512}),other=new T.Texture({width:10,height:10});
 const balloon=createCampaignBalloon(scene,new Map([[BALLOON_PROJECT,tex],['other',other]])),p=balloonPose(0);cam.position.set(p.x,p.y-66,p.z+115);
 const visibility=(tier,time,weather)=>{balloon.update(cam,0,tier,time,weather);return balloon.root.visible};
 assert(!visibility('high','sunset','clear'));assert.equal(balloon.root.children.length,0,'no allocation for pending image');
 tex.userData.campaignReady=true;assert(!visibility('low','sunset','clear'));assert.equal(balloon.root.children.length,0);
 assert(visibility('medium','sunset','clear'));assert(visibility('high','day','clear'));assert(!visibility('high','night','clear'));assert(!visibility('high','sunset','rain'));assert(!visibility('high','sunset','fog'));
 assert(visibility('high','sunset','clear'));const poster=balloon.root.children[1],body=balloon.root.children[0],g=body.geometry,paint=poster.geometry;
 assert.equal(poster.material.map,tex);assert.equal(poster.material.toneMapped,false);assert.equal(poster.material.fog,true);assert.equal(balloon.root.children.length,2);
 assert.equal(poster.userData.scenicCampaignId,BALLOON_PROJECT);assert(!poster.userData.campaignPoster,'not an extra hunt target');
 assert([body,poster].every(o=>!o.castShadow&&!o.receiveShadow));assert(body.isMesh&&poster.isMesh);
 assert(g.attributes.position.count/3+paint.attributes.position.count/3<=1000);
 paint.computeBoundingBox();const size=paint.boundingBox.getSize(new T.Vector3());
 assert(Math.abs(size.x/size.y-tex.image.width/tex.image.height)<1e-6);assert(Math.abs(size.x/size.y-CAMPAIGN_PIXELS.khoob[0]/CAMPAIGN_PIXELS.khoob[1])<.002);
 const attr=g.attributes.position,version=attr.version;
 for(let i=0;i<193;i++){
  balloon.update(cam,i,'high','sunset','clear');
  if(balloon.root.visible)assert.equal(g.attributes.position.version,version);
 }
 cam.position.set(p.x+400,p.y-4,p.z);assert(!visibility('high','day','clear'));cam.position.set(p.x,p.y-2,p.z);assert(!visibility('high','day','clear'));
 let disposedCount=0;tex.addEventListener('dispose',()=>disposedCount++);balloon.dispose();assert.equal(disposedCount,0,'texture is still owned by shared artwork stream');
 assert.equal(balloon.root.parent,null);assert.equal(balloon.root.children.length,0);assert(!other.userData?.campaignReady);
});
test('separate front and back faces show the campaign right way round and the balloon volume stays above the playable area',()=>{
 const scene=new T.Scene(),texture=new T.Texture({width:410,height:512});texture.userData.campaignReady=true;
 const cam=new T.PerspectiveCamera(52,1,.1,3800),p=balloonPose(0);cam.position.set(p.x,p.y-58,p.z+115);
 const balloon=createCampaignBalloon(scene,new Map([[BALLOON_PROJECT,texture]]));balloon.update(cam,0,'high','sunset','clear');assert(balloon.root.visible);
 const [body,poster]=balloon.root.children;
 cam.lookAt(balloon.root.position.clone().add(new T.Vector3(0,1,0)));cam.updateMatrixWorld(true);balloon.root.updateMatrixWorld(true);
 const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 assert(frustum.intersectsObject(body));assert(frustum.intersectsObject(poster));
 // A small off-center horizontal ray hits the true display, not mirror UV on
 // its opposite side. A bottom beacon is never reachable as a fake landing pad.
 const center=new T.Box3().setFromObject(poster).getCenter(new T.Vector3());
 for(const sign of [-1,1]){
  const ray=new T.Raycaster(new T.Vector3(center.x+sign*2,center.y,center.z+sign*12),new T.Vector3(0,0,-sign));
  const hits=ray.intersectObject(poster);assert.equal(hits.length,1);assert(hits[0].uv.x>.70&&hits[0].uv.x<.85);assert(Math.abs(hits[0].uv.y-.5)<.001);
 }
 const balloonMin=new T.Box3().setFromObject(balloon.root).min.y-balloon.root.position.y;
 for(let i=0;i<=190;i++){const p=balloonPose(i);assert(p.y+balloonMin>LIMITS.high+30);assert(p.z>=LIMITS.far&&p.x>=LIMITS.minX&&p.x<=LIMITS.maxX);}
 const start=balloonPose(0),end=balloonPose(190);for(const k of ['x','y','z'])assert(Math.abs(start[k]-end[k])<1e-10);
 balloon.dispose();texture.dispose();
});
