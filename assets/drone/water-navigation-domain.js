// Navigation uses the same rendered physical water owners as the continuous world.
import {inCapitalTerrain,CONTINENT_BOUNDS} from './planning/continental-terrain.js';
import {createRenderedBedSampler} from './swim-navigation.js';

export function createWaterNavigationDomain(model,layer){
 const ground=model.organicTerrain?.ground,base=model.terrainProfile,profile=layer?.profile;
 const ocean=model.organicTerrain?.root?.getObjectByName('Western sea');
 if(!ground||!base||!profile||!ocean?.geometry)return null;
 ocean.geometry.computeBoundingBox();ocean.updateWorldMatrix(true,false);
 // The retained ocean is a real world-space planar mesh, not a guessed radius.
 const sea=ocean.geometry.boundingBox.clone().applyMatrix4(ocean.matrixWorld);
 if(!Number.isFinite(sea.min.y)||Math.abs(sea.max.y-sea.min.y)>.02)return null;
 const retainedBed=createRenderedBedSampler(ground,model.organicTerrain.stats.grid,profile);
 function sampleAt(x,z){
  const local=inCapitalTerrain(x,z),tile=local?null:layer.physicalTileAt(x,z);
  if(!local&&!tile)return {bed:NaN,water:null};
  const rendered=local?retainedBed(x,z):layer.renderedHeightAt(x,z),analytic=profile.heightAt(x,z);
  if(!Number.isFinite(rendered)||!Number.isFinite(analytic))return {bed:NaN,water:null};
  const bed=Math.max(rendered,analytic),w=profile.waterAt(x,z);
  if(!w||!Number.isFinite(w.level)||bed>=w.level)return {bed,water:null};
  const insideSea=x>=sea.min.x&&x<=sea.max.x&&z>=sea.min.z&&z<=sea.max.z;
  if(insideSea&&w.kind==='sea'&&Math.abs(w.level-sea.max.y)<=.02){
   return {bed,water:bed<sea.max.y?{...w,level:sea.max.y,owner:'capital-sea'}:null};
  }
  if(local)return {bed,water:{...w,owner:'capital-water'}};
  // Regional L1 terrain can be loaded without the water mesh; do not allow
  // swimming/sailing in analytical water that has no rendered owner.
  if(!tile?.hasWater)return {bed,water:null};
  return {bed,water:{...w,owner:'regional-water'}};
 }
 const terrain={...profile,sampleAt,heightAt:(x,z)=>sampleAt(x,z).bed,waterAt:(x,z)=>sampleAt(x,z).water};
 return {terrain,bounds:CONTINENT_BOUNDS,ownerAt:(x,z)=>sampleAt(x,z).water?.owner};
}
