// Original Indian-road-inspired traffic. Same floor, axle spacing and facing
// at both LODs. The first, distant representation uses one indexed mesh with
// baked vertex colours, no textures, no per-vehicle material creation.
import * as T from 'three';
import {wheelContactGeometry} from './vehicle-grounding.js';
export const FLEET_VARIANTS=Object.freeze({
 Compact:{type:'compact',scale:.90,length:3.62,width:1.65,height:1.48,belt:.88,rear:-.448,front:.235,roofRear:-.38,roofFront:.067},
 TallHatch:{type:'compact',scale:.90,length:3.62,width:1.65,height:1.65,belt:.97,rear:-.46,front:.26,roofRear:-.423,roofFront:.122},
 Sedan:{type:'sedan',scale:.86,length:4.52,width:1.83,height:1.44,belt:.90,rear:-.36,front:.22,roofRear:-.26,roofFront:.075},
 CityCab:{type:'sedan',scale:.86,length:4.52,width:1.83,height:1.44,belt:.90,rear:-.36,front:.22,roofRear:-.26,roofFront:.075},
 SUV:{type:'suv',scale:.85,length:4.60,width:1.94,height:1.68,belt:1.15,rear:-.455,front:.225,roofRear:-.412,roofFront:.098},
 PeopleCarrier:{type:'suv',scale:.85,length:4.60,width:1.94,height:1.85,belt:1.15,rear:-.468,front:.286,roofRear:-.44,roofFront:.145},
 GoodsCarrier:{type:'suv',scale:.85,length:4.60,width:1.94,height:2.05,belt:.79},
 Bus:{type:'bus',scale:.76,length:9.6,width:2.47,height:3.22,belt:2.17}
});
// Measured bounds of the mounted GLB in metres (including mirrors), rounded
// outward to one centimetre. Keep the larger route envelopes for AI turns and
// reservations, but use the *visible vehicle* for contact with the player.
export const FLEET_BODY_BOUNDS=Object.freeze(Object.fromEntries(Object.entries({
 Compact:[1.94,3.31,1.34],TallHatch:[1.94,3.31,1.55],Sedan:[2.01,3.94,1.25],CityCab:[2.01,3.94,1.35],
 SUV:[2.08,3.96,1.51],PeopleCarrier:[2.08,3.96,1.64],GoodsCarrier:[1.88,3.99,1.75],Bus:[2.39,7.42,2.45]
}).map(([k,[w,l,h]])=>[k,Object.freeze({w,l,h})])));
const SUVs=['SUV','PeopleCarrier','GoodsCarrier'];
export function trafficVariant(type,slot=0){
 if(type==='bus')return 'Bus';
 if(type==='suv')return SUVs[Math.floor(slot/6)%3];
 if(type==='compact')return Math.floor(slot/3)%2?'TallHatch':'Compact';
 return type==='sedan'&&slot!==0&&(Math.floor(slot/6)+(slot%6===5?1:0))%3===1?'CityCab':'Sedan';
}
const streetPaint={
 Compact:['#315b7f','#955344','#738481'],TallHatch:['#d6d7cd','#667d87','#9d684d'],Sedan:['#b34c36','#8d9897','#3f545e'],CityCab:['#e5dfcf','#d2d5ce','#dfd4bb'],
 SUV:['#596761','#687580','#c9c4af'],PeopleCarrier:['#8a969c','#cdc8b8','#506168'],GoodsCarrier:['#d6a254','#6f8d81','#bc784e'],Bus:['#b36947','#437f78','#b0985b']
};
export function trafficPaint(type,slot){return streetPaint[trafficVariant(type,slot)][Math.floor(slot/18)%3]}
export function fleetDetailWanted(quality,range,alreadyNear=false){
 const threshold=quality==='low'?28:quality==='medium'?43:62;
 return range<threshold+(alreadyNear?8:0);
}
const GLASS='#36505c',TRIM='#292e30',HUB='#93a0a6',TAIL='#b84037',LAMP='#f3e4b6',ROOF='#d1c5a7';
export function makeFleetProxyGeometry(key,colour){
 // Local +Z in authored coordinates (converted below); front of traffic is -Z.
 const a=FLEET_VARIANTS[key],w=a.width/2,l=a.length/2,b=a.belt,h=a.height;
 const positions=[],indices=[],colors=[],palette=new Map();
 const paint=colour||'#81978e';
 function face(col,...pts){
  if(!palette.has(col))palette.set(col,new T.Color(col));const c=palette.get(col),base=positions.length/3;
  for(const [x,y,z] of pts){positions.push(-x*a.scale,y*a.scale,-z*a.scale);colors.push(c.r,c.g,c.b)}
  for(let j=1;j<pts.length-1;j++)indices.push(base,base+j,base+j+1);
 }
 // Convex, bevelled cross sections; different bumper and shoulder stations.
 const ring=(z,ww,lo,top)=>[[-ww*.82,lo,z],[ww*.82,lo,z],[ww,lo+.11,z],[ww,top-.10,z],[ww*.88,top,z],[-ww*.88,top,z],[-ww,top-.10,z],[-ww,lo+.11,z]];
 function loft(rows,col){for(let i=1;i<rows.length;i++)for(let j=0;j<rows[i].length;j++){const k=(j+1)%rows[i].length;face(col,rows[i-1][j],rows[i-1][k],rows[i][k],rows[i][j])}face(col,...rows[0].slice().reverse());face(col,...rows.at(-1))}
 function cuboid(x,y,z,W,H,D,c){const t=W/2,hh=H/2,d=D/2;const p=[[-t,-hh,-d],[t,-hh,-d],[t,hh,-d],[-t,hh,-d],[-t,-hh,d],[t,-hh,d],[t,hh,d],[-t,hh,d]].map(q=>[x+q[0],y+q[1],z+q[2]]);
  for(const ids of [[3,2,1,0],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]])face(c,...ids.map(i=>p[i]));}
 const commercial=key==='GoodsCarrier',bus=key==='Bus';
 loft([ring(-l,w*.86,bus?.47:.28,b-.14),ring(-l*.90,w,bus?.47:.28,b),ring(l*.82,w,bus?.47:.28,b),ring(l,w*.84,bus?.47:.28,b-.14)],paint);
 if(bus){
  cuboid(0,2.64,0,w*1.97,.97,l*1.98,paint);cuboid(0,3.13,0,w*1.92,.16,l*1.95,ROOF);
  for(const side of [-1,1]){
   for(let k=0;k<7;k++)cuboid(side*w*.992,2.56,-3.65+k*1.19,.034,.67,.99,GLASS);
   cuboid(side*w*1.004,1.32,0,.025,.19,l*1.92,'#60796f');
   cuboid(0,2.55,side*(l+.013),w*1.45,.71,.036,GLASS);
  }
 }else if(commercial){
  loft([ring(.28,w*.94,.64,1.98),ring(.48,w*.96,.64,2.05),ring(1.74,w*.94,.64,2.00),ring(2.16,w*.9,.67,1.26),ring(2.28,w*.83,.65,1.14)],paint);
  face(GLASS,[-w*.78,1.32,2.148],[w*.78,1.32,2.148],[w*.78,1.91,1.807],[-w*.78,1.91,1.807]);
  for(const side of [-1,1]){const x=side*w*.96;const points=[[x,1.29,.5],[x,1.86,.5],[x,1.86,1.68],[x,1.31,1.985]];face(GLASS,...(side===1?points:points.reverse()));
   cuboid(side*w*.93,1.29,-.995,.09,.77,2.46,ROOF);cuboid(side*w*.995,1.19,-.995,.024,.043,2.44,HUB);}
  cuboid(0,.875,-.995,w*1.88,.09,2.49,TRIM);for(const z of [-2.22,.218])cuboid(0,1.29,z,w*1.82,.77,.085,ROOF);
 }else{
  const y0=b-.025,y1=h-.10,W=w*.84,W1=W*.84,z0=a.rear*a.length,z1=a.front*a.length,R=a.roofRear*a.length,F=a.roofFront*a.length;
  const base=[[-W,y0,z0],[W,y0,z0],[W,y0,z1],[-W,y0,z1]],roof=[[-W1,y1,R],[W1,y1,R],[W1,y1,F],[-W1,y1,F]];
  for(let i=0;i<4;i++){const j=(i+1)%4;face(GLASS,roof[i],roof[j],base[j],base[i])}
  cuboid(0,y1+.047,(R+F)/2,W1*2.06,.105,F-R,paint);
  for(const side of [-1,1]){const x=side*(W+.006),X=side*(W1+.006),zm=(z0+z1)/2,rm=(R+F)/2;
   const pts=[[x,y0,zm-.041],[X,y1,rm-.041],[X,y1,rm+.041],[x,y0,zm+.041]];face(TRIM,...(side===1?pts:pts.reverse()));}
  if(key==='CityCab')cuboid(0,h+.062,-.14,.35,.12,.20,'#e6aa3b');
 }
 for(const side of [-1,1])for(const sign of [-1,1])cuboid(side*w*.6,bus?1.05:b-.19,sign*(l+.014),w*.46,.12,.036,sign===1?LAMP:TAIL);
 const bodyVertexCount=positions.length/3;
 // Wheel centres match the close GLB exactly. Actual response remains the
 // analytic, pitched four-wheel fit, never snapped onto a different deck.
 const wc=wheelContactGeometry(a.type,true),rx=wc.x/a.scale,r=wc.radius/a.scale,ry=(wc.bottom+wc.radius)/a.scale,N=12;
 for(const x of [-rx,rx])for(const z of [wc.front/a.scale,-wc.rear/a.scale]){
  const width=bus?.31:a.type==='suv'?.25:.20,side=Math.sign(x),inner=x-width*.48,outer=x+width*.48;
  const p=(xx,k,rr)=>[xx,ry+rr*Math.cos(k*2*Math.PI/N),z+rr*Math.sin(k*2*Math.PI/N)];
  for(let k=0;k<N;k++)face(TRIM,p(inner,k,r),p(inner,k+1,r),p(outer,k+1,r),p(outer,k,r));
  const rimPoint=x+side*width*.481;
  for(const rr of [r,r*.54]){const pts=Array.from({length:N},(_,i)=>p(rimPoint+(rr<r?side*.003:0),i,rr));face(rr===r?TRIM:HUB,...(side===1?pts:pts.reverse()));}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();g.userData.bodyVertexCount=bodyVertexCount;g.name='AIR-'+key+'-street-LOD';return g;
}
