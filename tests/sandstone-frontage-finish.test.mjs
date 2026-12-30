import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {createSandstoneStreet,sandstoneFrontageFinish} from '../assets/drone/sandstone-street.js';
test('all five original desert architectural styles fit their real surveyed lot envelope',()=>{
 const root=new T.Group(),styles=['dome','terrace','canopy','gable','arcade'];let checked=0;
 for(let i=0;i<styles.length;i++)for(const yaw of [0,Math.PI/2,-Math.PI/2,Math.PI]){const w=7.2,d=6.1,h=4.7,x=20010,z=20020,y=83,style=styles[i],c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw)),rx=(w/2+.36)*c+(d/2+1)*s,rz=(w/2+.36)*s+(d/2+1)*c,bounds={minX:x-rx,maxX:x+rx,minZ:z-rz,maxZ:z+rz,minY:y-.05,maxY:y+h+1.8},b={x,y,z,w,d,h,yaw,sign:'',style,bounds};
 const k=createSandstoneStreet(root,{profile:{},anchor:{x,z},maps:null,lite:true,core:false,customPlan:{buildings:[b],props:[],palms:[],solids:[bounds],probes:0}});
 k.root.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(let j=0;j<p.count;j++){const X=p.getX(j)+x,Z=p.getZ(j)+z,Y=p.getY(j);assert(X>=bounds.minX-.001&&X<=bounds.maxX+.001&&Z>=bounds.minZ-.001&&Z<=bounds.maxZ+.001,'out of horizontal envelope '+style+' '+X+','+Z);assert(Y>=bounds.minY-.07&&Y<=bounds.maxY+.001,'out of vertical envelope '+style+' '+Y);checked++;}});
 assert(k.stats.draws<=3);k.dispose();
 }
 assert(checked>100000);
 const colors=styles.map((s,i)=>sandstoneFrontageFinish(s,i));assert.equal(new Set(colors.map(c=>c.accent)).size,5);
});
