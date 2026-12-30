import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Window} from 'happy-dom';
import {METRO_TRACKS,METRO_STATIONS,metroSample,metroTrain} from '../assets/drone/metro-network.js';
import {buildMetroTrain,metroMaterials} from '../assets/drone/metro-detail.js';
import {scenicMetroPose,scenicRailPose,createScenicTransitView,SCENIC_VIEWS} from '../assets/drone/scenic-transit.js';
function nearCorners(p,aspect=2,near=.075){
 const eye=new T.Vector3(...p.position),f=new T.Vector3(...p.target).sub(eye).normalize(),r=new T.Vector3().crossVectors(f,new T.Vector3(0,1,0)).normalize(),u=new T.Vector3().crossVectors(r,f).normalize(),h=near*Math.tan(T.MathUtils.degToRad(p.fov/2));
 return [[0,0],[-1,-1],[-1,1],[1,-1],[1,1],[0,-1],[0,1],[-1,0],[1,0]].map(([x,y])=>eye.clone().addScaledVector(f,near).addScaledVector(r,x*h*aspect).addScaledVector(u,y*h));
}
function moveTrain(vehicle,p){
 for(const {car,k} of vehicle.cars){const q=metroSample(vehicle.track.path,p.along+k*4.05*vehicle.track.direction);car.position.set(q.x,q.y,q.z);car.rotation.y=q.yaw+(vehicle.track.direction<0?Math.PI:0)}
 for(const d of vehicle.doors)d.door.position.z=d.z+(p.open?d.leaf*.4:0);
 vehicle.train.updateMatrixWorld(true);
}
function localBounds(car){
 const pos=car.position.clone(),rot=car.rotation.clone();
 car.position.set(0,0,0);car.rotation.set(0,0,0);car.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(car);car.position.copy(pos);car.rotation.copy(rot);car.updateMatrixWorld(true);return b;
}
test('scenic camera follows actual leading train geometry, in both directions, without own-body near-plane clipping',()=>{
 const scene=new T.Scene(),mats=metroMaterials(),trains=METRO_TRACKS.map((t,i)=>buildMetroTrain(scene,t,true,mats,i));
 let probes=0,minClearance=Infinity,maxForwardChange=0;const otherBounds=new Map(trains.map(u=>[u,u.cars.map(({car})=>localBounds(car))]));
 for(const v of trains){
  const bounds=v.cars.map(({car})=>localBounds(car)),period=metroTrain(v.track,0,v.offset).period;
  let previous=null;
  for(let t=0;t<period;t+=.22){
   const p=metroTrain(v.track,t,v.offset);for(const u of trains)moveTrain(u,metroTrain(u.track,t,u.offset));
   const leading=metroSample(v.track.path,p.along+v.track.direction*4.05);
   const desired=[leading.dx*v.track.direction,leading.dz*v.track.direction];
   for(const view of SCENIC_VIEWS){
    const c=scenicMetroPose({track:v.track,train:p,view});assert(c.position.every(Number.isFinite)&&c.target.every(Number.isFinite));
    assert.equal(c.station,p.open);assert.equal(c.fov,60);
    const delta=[c.target[0]-c.position[0],c.target[2]-c.position[2]];
    assert(delta[0]*desired[0]+delta[1]*desired[1]>15.8,'always looking ahead through windshield');
    const points=[new T.Vector3(...c.position),...nearCorners(c,390/844),...nearCorners(c,16/9)];
    for(const u of trains)for(let i=0;i<u.cars.length;i++)for(const point of points){const box=u===v?bounds[i]:otherBounds.get(u)[i],l=u.cars[i].car.worldToLocal(point.clone());assert(!box.containsPoint(l), 'scenic eye/near plane clipped at '+v.track.id+' '+t);minClearance=Math.min(minClearance,box.distanceToPoint(l));probes++}
    if(view==='forward'){
     if(previous)maxForwardChange=Math.max(maxForwardChange,Math.acos(T.MathUtils.clamp(previous.dot(new T.Vector3(...delta,0).normalize()),-1,1)));
     previous=new T.Vector3(...delta,0).normalize();
    }
   }
  }
 }
 // The forward eye is held outside actual opaque carriage geometry, not
 // arbitrarily hidden for a loose ray test. Both loops include all 8 stops.
 assert(probes>180000);assert(minClearance>.155);assert(maxForwardChange<.9);
 console.log(JSON.stringify({probes,minClearance,maxForwardChangeRadians:maxForwardChange}));
 for(const {train} of trains)train.traverse(o=>{if(o.geometry)o.geometry.dispose()});Object.values(mats).forEach(m=>m.dispose());
});
test('actual 60Hz scheduled camera target remains smooth through both entire rail loops',()=>{
 let maxTurn=0,maxStep=0,samples=0;
 for(const track of METRO_TRACKS){let prev=null;const period=metroTrain(track,0).period;
  for(let t=0;t<period;t+=1/60){const p=scenicMetroPose({track,train:metroTrain(track,t)}),a=Math.atan2(p.target[0]-p.position[0],p.target[2]-p.position[2]);
   if(prev){maxTurn=Math.max(maxTurn,Math.abs(Math.atan2(Math.sin(a-prev.a),Math.cos(a-prev.a))));maxStep=Math.max(maxStep,Math.hypot(p.position[0]-prev.p[0],p.position[2]-prev.p[2]));}prev={a,p:p.position};samples++}
 }
 assert(maxTurn<.07);assert(maxStep<.37);console.log(JSON.stringify({samples,maxTurn,maxStep}));
});
test('each actual station cab and door open/closed state yields the same safe eye',()=>{
 for(const track of METRO_TRACKS)for(const s of METRO_STATIONS){
  const a=scenicMetroPose({track,train:{along:track.stops[s.index].along,open:true}}),b=scenicMetroPose({track,train:{along:track.stops[s.index].along,open:false}});
  assert.deepEqual(a.position,b.position);assert.deepEqual(a.target,b.target);assert(a.station&&!b.station);
 }
});
test('pan has correct left/right orientation and smooth bounded transitions; regional camera accepts real body pose',()=>{
 const train={x:20,y:8,z:40,tangent:[0,0,-1],open:true};
 const left=scenicRailPose({train,view:'left'}),right=scenicRailPose({train,view:'right'}),center=scenicRailPose({train});
 assert.deepEqual(center.position,[20,9.77,32.28]);assert(left.target[0]<20&&right.target[0]>20);
 assert.deepEqual(left.position,right.position);assert(scenicRailPose({train:{...train,tangent:undefined,yaw:0}}).target.every(Number.isFinite));
 assert.equal(scenicRailPose({train:{...train,tangent:[0,0,0]}}),null);
 const win=new Window(),container=win.document.createElement('div'),view=createScenicTransitView(container);
 assert.equal(container.querySelectorAll('button').length,3);
 container.querySelector('[data-train-view=left]').click();assert.equal(view.view,'left');
 let last=0;for(let i=0;i<100;i++){const a=view.step(.016);assert(a<=last&&a>-.385);last=a;}assert(last<-.37);
 assert.equal(container.querySelector('[data-train-view=left]').getAttribute('aria-pressed'),'true');
 view.reset();assert.equal(view.step(.1),0);assert.equal(view.view,'forward');view.dispose();assert.equal(container.querySelectorAll('button').length,0);assert(!('scenicTransit'in container.dataset));
 win.close();
});
