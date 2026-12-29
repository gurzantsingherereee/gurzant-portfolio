import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createRegionalGrass,regionalGrassSites} from '../assets/drone/regional-grass.js';
const origin={x:900000,z:-400000,y:22},profile={heightAt:(x,z)=>21+(x-origin.x)*.006+(z-origin.z)*.008,waterAt:(x,z)=>x>origin.x+3&&x<origin.x+4,continentalRoadNear:(x,z,p)=>Math.abs(z-origin.z)<1+p,continentSample:()=>({biome:'forest'})};
test('deterministic real surface grass candidates avoid road, water, and solid bounds',()=>{
 const box={minX:origin.x-4,maxX:origin.x-2,minZ:origin.z+2,maxZ:origin.z+4},a=regionalGrassSites(origin,{profile,nearby:[box],radius:14,count:620}),b=regionalGrassSites(origin,{profile,nearby:[box],radius:14,count:620});assert.deepEqual(a,b);assert(a.length>270&&a.length<=620);
 for(const p of a){assert(!profile.waterAt(p.x,p.z));assert(!profile.continentalRoadNear(p.x,p.z,.42));assert(!(p.x>box.minX-.15&&p.x<box.maxX+.15&&p.z>box.minZ-.15&&p.z<box.maxZ+.15));assert(Math.abs(p.y-profile.heightAt(p.x,p.z)-.012)<1e-9);}
});
test('one anchored instanced grass draw; Low, old capital, high flight unload and idle frames avoid uploads',()=>{
 const scene=new T.Scene(),layer=createRegionalGrass(scene,{profile,tier:'low'});layer.update(origin,0,{heightAboveGround:1});assert.equal(layer.stats.draws,0);assert.equal(layer.root.children.length,0);
 layer.setTier('high');layer.update(origin,1,{heightAboveGround:1});assert.equal(layer.stats.draws,1);assert(layer.stats.count<=620);assert(layer.stats.triangles<=18600);
 const mesh=layer.root.children[0],m=new T.Matrix4();mesh.getMatrixAt(0,m);assert(Math.abs(m.elements[12])<80&&Math.abs(m.elements[14])<80);
 for(let i=0;i<20;i++)layer.update(origin,1+i/60,{heightAboveGround:1});assert.equal(layer.stats.uploads,1);
 layer.update(origin,3,{heightAboveGround:50});assert.equal(layer.stats.draws,0);layer.update({x:0,z:0,y:4},4,{heightAboveGround:1});assert.equal(layer.stats.count,0);
 layer.dispose();assert.equal(scene.children.length,0);
});
