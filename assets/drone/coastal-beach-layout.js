// Original shoreline recreation pockets. They use the physical city survey,
// never change the road graph, marina pier, water boundary or landing pads.
import {orientedPlacementBox} from './organic-placement.js';
import {MARINA} from './planning/organic-geography-v3.js';
const zones=[{id:'north',z:-228},{id:'sunset',z:34},{id:'marina-south',z:119},{id:'south',z:205}];
const fitHeight=(terrain,b)=>{const hs=[b.minX,(b.minX+b.maxX)/2,b.maxX].flatMap(x=>[b.minZ,(b.minZ+b.maxZ)/2,b.maxZ].map(z=>terrain.heightAt(x,z)));return Math.max(...hs)-Math.min(...hs)<.22};
const seed=n=>{const x=Math.sin(n*19.19+8.71)*43758.5453;return x-Math.floor(x)};
export function planCoastalBeach(survey,terrain){
 const sites=[],palms=[],loungers=[],reserves=[],solid=[],play=[];
 function place(kind,zone,i,shape,offsets,zOffsets){
  for(const dz of zOffsets)for(const d of offsets){
   const z=zone.z+dz,x=terrain.coastX(z)+d,y=terrain.heightAt(x,z);
   if(z>MARINA.minZ-3&&z<MARINA.maxZ+3)continue;
   const b=orientedPlacementBox(x,z,shape.w,shape.d,0,y,shape.h||2);
   if(survey.fit(b,{margin:.25,waterMargin:.5})||!fitHeight(terrain,b))continue;
   // Real sand/beach strip, not a parking lot: the entire footprint remains dry.
   if([b.minX,b.maxX].some(xx=>[b.minZ,b.maxZ].some(zz=>terrain.waterAt(xx,zz,.5))))continue;
   if(kind==='tall-palm'){
    let shoreClearance=Infinity;
    for(let j=0;j<=Math.ceil(b.maxZ-b.minZ);j++)shoreClearance=Math.min(shoreClearance,terrain.seaSigned(b.minX,Math.min(b.maxZ,b.minZ+j)),terrain.seaSigned(b.maxX,Math.min(b.maxZ,b.minZ+j)));
    if(shoreClearance<12)continue;
   }
   const id='beach-'+zone.id+'-'+kind+'-'+i,reserve={...b,id};
   survey.add(reserve);reserves.push(reserve);return{id,x,y,z,bounds:reserve};
  }
  return null;
 }
 for(const zone of zones){
  const residents=[];
  for(let i=0;i<4;i++){
   const pet=i===0,p=place('walker',zone,i,{w:pet?5.5:2.6,d:7.5,h:2},[5.1,7.5,9.2],[i===0?0:i===1?-11:i===2?11:19,...[-18,-14,-8,-4,4,8,14,18,22,-22]]);
   if(!p)continue;
   const tone=['#d29d67','#447b81','#efddbd','#a14e57'][i],variant=i%2?'gallery':'ambient';
   residents.push({...p,variant,tone,pet,petSize:.83+seed(zone.z)*.17,petTint:(zone.id==='north'||zone.id==='marina-south')?'#efd6ba':'#d0ad76'});
  }
  for(let i=0;i<3;i++){
   const scale=.47+seed(zone.z+i)*.11,r=5.45*scale,p=place('palm',zone,i,{w:r*2,d:r*2,h:8.4*scale},[10.7,13.7,8.8,16.5],[-17,16,0,-24,24,-9,9,-28,28]);
   if(!p)continue;
   palms.push({...p,name:i%2?'PalmRoyal':'PalmCoconut',kind:'palm',scale,radius:r,yaw:seed(zone.z+i*173)*Math.PI*2});
   solid.push({...orientedPlacementBox(p.x,p.z,.42,.42,0,p.y,3),id:p.id});
  }
  for(let i=0;i<2;i++){
   const p=place('lounger',zone,i,{w:4.5,d:4.0,h:2.5},[6.4,10.2,13.5],[i?-13:13,-17,17,-22,22,-27,27,4,-4]);
   if(!p)continue;
   loungers.push({...p,tone:(i+zones.indexOf(zone))%3,zone:zone.id});
   // Collision is conservative at occupied chairs and the pole; canopy is
   // overhead and never makes an inexplicable invisible wall around sand.
   solid.push({...orientedPlacementBox(p.x,p.z,.16,.16,0,p.y,2.3),id:p.id+'-pole'});
   for(const sign of [-1,1])solid.push({...orientedPlacementBox(p.x-.22,p.z+sign*.96,1.86,.68,0,p.y,.82),id:p.id+'-chair-'+sign});
  }
  if(residents.length){const x=residents.reduce((v,p)=>v+p.x,0)/residents.length,z=residents.reduce((v,p)=>v+p.z,0)/residents.length;sites.push({id:'beach-'+zone.id,name:'West coast recreation',x,z,residents});}
 }
 for(const zone of zones){
  const spot=place('ball-court',zone,0,{w:2.9,d:5.8,h:2.8},[4.1,8,11.5],[24,-25,32,-31,38,-37]);
  if(spot)play.push(spot);
 }
 // Restore the garden buffer behind the clear 12m sand strip. Each tall palm
 // reserves its full crown on real dry land; only the trunk is solid.
 // Irregular groups preserve circulation and the sunset sightline. Stay
 // away from the separately planned southern private villa and marina piers.
 const groveCentres=[-218,-187,-160,-121,-87,-49,-12,12,39,110,137,158,194,211];
 for(const [j,z] of groveCentres.entries()){
  const zone={id:'grove-'+j,z};
  for(let i=0;i<2;i++){
   const scale=.66+seed(z+i*83)*.13,r=5.45*scale;
   const p=place('tall-palm',zone,i,{w:r*2,d:r*2,h:8.4*scale},[17.6,19.1,21.5,16.5],[i?5:-5,0,-9,9,-13,13]);
   if(!p)continue;
   // All tall-palm reserve corners are behind the sand, not a tree barrier
   // across the actual beach.
   palms.push({...p,name:i?'PalmRoyal':'PalmCoconut',kind:'palm',scale,radius:r,yaw:seed(z+i*197)*Math.PI*2});
   solid.push({...orientedPlacementBox(p.x,p.z,.40,.40,0,p.y,3.8),id:p.id});
  }
 }
 return {sites,palms,loungers,reserves,solid,play};
}
export const beachPetBudget=(tier)=>tier==='low'?1:tier==='medium'?2:3;
