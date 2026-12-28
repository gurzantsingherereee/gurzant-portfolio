import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {METRO_DETAIL,metroMaterials,buildMetroInfrastructure,buildMetroTrain} from '../assets/drone/metro-detail.js';
import {METRO_SURFACE,METRO_STATIONS,METRO_TRACKS,metroSample,metroWalkSurface} from '../assets/drone/metro-network.js';
import {pedestrianClear} from '../assets/drone/pedestrian.js';
import {nearestPathPoint} from '../assets/drone/traffic-paths.js';
globalThis.document={createElement(){return {width:640,height:160,getContext:()=>({fillStyle:'',font:'',textAlign:'',fillRect(){},fillText(){}})}}};
test('Modular infrastructure has exact rail/platform heights, real tread count, repeated rail hardware and clear passenger walkway',()=>{
 const scene=new T.Scene(),root=new T.Group();scene.add(root);const mats=metroMaterials(),colliders=[],piers=[],signs=[];
 const d=buildMetroInfrastructure({scene,root,lite:true,materials:mats,colliders,railPillars:piers,signTextures:signs});
 assert.equal(d.stats.stations,8);assert.equal(d.stats.canopies,16);assert.equal(d.stats.steps,8*34);assert.equal(signs.length,8);assert(d.stats.trusses>=48&&d.stats.sleepers>1000&&d.stats.piers>15);assert(d.repeatRoot.children.every(o=>o.isInstancedMesh));assert.equal(METRO_DETAIL.deckTop-METRO_DETAIL.deckDepth,4.97);assert(METRO_DETAIL.canopyUnderside-METRO_DETAIL.platformTop>2.2);
 for(const s of METRO_STATIONS){
  for(let i=0;i<=34;i++){
   const z=s.accessDirection*(19-13*i/34),x=s.x+s.dz*s.side*5.15+s.dx*z,zz=s.z-s.dx*s.side*5.15+s.dz*z,floor=metroWalkSurface(x,zz);
   assert(floor,s.zone+' stair '+i);assert(pedestrianClear({x,z:zz,y:floor.y+.025},colliders),s.zone+' stair blocked '+i)
  }
  for(let i=-5.5;i<=5.5;i+=.5){const x=s.x+s.dz*s.side*4.45+s.dx*i,z=s.z-s.dx*s.side*4.45+s.dz*i;
   assert(pedestrianClear({x,z,y:METRO_DETAIL.platformTop+.025},colliders),s.zone+' platform lane blocked '+i)
  }
 }
 d.dispose();signs.forEach(t=>t.dispose());Object.values(mats).forEach(m=>m.dispose());
});
test('Detailed body and sliding leaves fit actual car pitch, track separation and station platform edge',()=>{
 const scene=new T.Scene(),mats=metroMaterials(),vehicles=METRO_TRACKS.map((t,i)=>buildMetroTrain(scene,t,true,mats,i));
 for(const v of vehicles){assert.equal(v.cars.length,3);assert.equal(v.doors.length,12);
  for(const c of v.cars){c.car.updateMatrixWorld(true);const b=new T.Box3().setFromObject(c.car),size=b.getSize(new T.Vector3());
   assert(size.x<=2.50,'car width '+size.x);assert(size.z<=4.049,'car pitch '+size.z);assert(b.min.y>=-.02&&b.max.y<2.53,'rail to roof '+b.min.y+' '+b.max.y);
   // The exact rendered envelope, including door pockets, remains inside the existing platform clear zone.
   for(const s of METRO_STATIONS){const stop=v.track.stops[s.index];const pose=metroSample(v.track.path,stop.along+c.k*4.05*v.track.direction),yaw=pose.yaw+(v.track.direction<0?Math.PI:0),cos=Math.cos(yaw),sin=Math.sin(yaw);
    for(const x of [b.min.x,b.max.x])for(const z of [b.min.z,b.max.z]){const px=pose.x+cos*x+sin*z,pz=pose.z-sin*x+cos*z,across=Math.abs((px-s.x)*s.dz-(pz-s.z)*s.dx);
     assert(across<METRO_DETAIL.platformInner+.025,s.zone+' actual car edge '+across)}
   }
  }
  for(const d of v.doors)d.door.position.z=d.z+d.leaf*.4;
  for(const c of v.cars){c.car.updateMatrixWorld(true);const size=new T.Box3().setFromObject(c.car).getSize(new T.Vector3());assert(size.z<4.05&&size.x<2.50)}
 }
 // Same two authoritative rails and carriage positions, not a decorative dummy route.
 for(let d=0;d<METRO_TRACKS[0].path.length;d+=5)assert(nearestPathPoint(metroSample(METRO_TRACKS[0].path,d),METRO_TRACKS[1].path).distance>3.1);
});
