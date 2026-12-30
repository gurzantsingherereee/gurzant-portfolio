import * as T from 'three';

// Small original, permanent ground detail rather than a vehicle/deck prop.
// The unraised court retains the existing physical terrain and arrival anchor.
export const HARVEST_COURTYARD = Object.freeze({x:-63,z:131,width:10,depth:10});
export function createHarvestCourtyard(scene, groundAt) {
 const {x,z,width,depth}=HARVEST_COURTYARD;
 const group=new T.Group();group.name='Heritage Quarter courtyard';
 const position=[],colors=[],earth=new T.Color('#a28765');
 const colorset=['#a98461','#bb9673','#bd9979','#967255','#b38767','#aa7e60'].map(c=>new T.Color(c));
 const minX=x-width/2,maxX=x+width/2,minZ=z-depth/2,maxZ=z+depth/2;
 function tile(x0,z0,x1,z1,raise,color) {
  const q=[[x0,z0],[x0,z1],[x1,z0],[x1,z1]];
  const heights=q.map(([px,pz])=>groundAt(px,pz));
  if(heights.some(h=>!Number.isFinite(h)))return;
  for(const i of [0,1,2,2,1,3]) {position.push(q[i][0],heights[i]+raise,q[i][1]);colors.push(color.r,color.g,color.b);}
 }
 // Gridded underlying soil adheres to the same rendered terrain as the bricks.
 for(let j=0;j<20;j++)for(let i=0;i<20;i++)tile(minX+i*.5,minZ+j*.5,minX+(i+1)*.5,minZ+(j+1)*.5,.008,earth);
 // Alternating offset hand-laid clay pavers with narrow sandy mortar seams.
 const inset=.24,brickX=.65,brickZ=.34,grout=.022;
 for(let row=0;row<29;row++){
  const z0=minZ+inset+row*brickZ,z1=Math.min(z0+brickZ-grout,maxZ-inset);
  if(z1<=z0)break;
  for(let col=-1;col<15;col++){
   const a=minX+inset+(col+(row%2)*.5)*brickX;
   const x0=Math.max(a,minX+inset),x1=Math.min(a+brickX-grout,maxX-inset);
   if(x1<=x0)continue;
   tile(x0,z0,x1,z1,.018,colorset[Math.abs(row*13+col*17)%colorset.length]);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(position,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const mesh=new T.Mesh(g,mat);mesh.name='Hand-laid heritage courtyard paving';mesh.receiveShadow=true;
 group.add(mesh);scene.add(group);return group;
}
