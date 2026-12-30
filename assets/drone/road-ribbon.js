// Continuous indexed road cross-sections shared by pavement and all lane geometry.
// Generated from the exact sampled route used for vehicle steering, pedestrian floor and minimap.
import * as T from 'three';
import {slicePath} from './traffic-paths.js';
export function roadRibbon(route,width,offset=0,y=.058,depth=.035){
 if(route.points.length<2||route.length<.001||width<=0)return null;
 const points=route.points,left=offset-width/2,right=offset+width/2;
 // Preallocate the exact final attribute lengths. Previously growing JS
 // arrays were pushed into and then copied to typed GPU storage, often
 // repeatedly for the same full-length metro path. Preserve vertex order,
 // Float32 rounding, index type, original edge winding and all normals.
 const n=points.length,last=n-1,closed=n>3&&Math.hypot(points[0].x-points[last].x,points[0].z-points[last].z)<.001,edges=depth>0,vertices=n*(edges?6:2),count=(n-1)*(edges?18:6);
 const position=new T.Float32BufferAttribute(vertices*3,3),texcoord=new T.Float32BufferAttribute(vertices*2,2);
 // Three's default setIndex(array) switches at 65535 (restart sentinel).
 const index=new (vertices-1>=65535?T.Uint32BufferAttribute:T.Uint16BufferAttribute)(count,1);
 const positions=position.array,uv=texcoord.array,idx=index.array;
 let pi=0,ui=0,ii=0;
 const insert=(x,y,z)=>{positions[pi++]=x;positions[pi++]=y;positions[pi++]=z;};
 const pairUV=v=>{uv[ui++]=0;uv[ui++]=v;uv[ui++]=1;uv[ui++]=v;};
 const faces=(a,b,c,d,e,f)=>{idx[ii++]=a;idx[ii++]=b;idx[ii++]=c;idx[ii++]=d;idx[ii++]=e;idx[ii++]=f;};
 for(let i=0;i<n;i++){
  // Same closed-route tangent and normal as offsetPath. Calculate once
  // per source point instead of two complete offset object arrays.
  const p=points[i],a=points[closed&&(i===0||i===last)?last-1:Math.max(0,i-1)],b=points[closed&&(i===0||i===last)?1:Math.min(last,i+1)];
  const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,nx=dz/l,nz=-dx/l;
  insert(p.x+nx*left,y,p.z+nz*left);insert(p.x+nx*right,y,p.z+nz*right);pairUV(route.cumulative[i]/route.length);
 }
 for(let i=0;i<n-1;i++){const j=2*i;faces(j,j+2,j+1,j+1,j+2,j+3)}
 if(edges){
  // Separate edge vertices retain hard, clean kerbs. The top surface remains one seamless ribbon.
  for(const reverse of [false,true]){
   const base=pi/3;
   for(let i=0;i<n;i++){
    // The side-wall XZ values round to exactly their already-written top
    // cross-section. No off-by-one edge discontinuity or recomputation.
    const j=6*i+(reverse?3:0),x=positions[j],z=positions[j+2];
    insert(x,y,z);insert(x,y-depth,z);pairUV(route.cumulative[i]/route.length);
   }
   for(let i=0;i<n-1;i++){const j=base+2*i;if(reverse)faces(j,j+2,j+1,j+1,j+2,j+3);else faces(j,j+1,j+2,j+1,j+3,j+2)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',position);g.setAttribute('uv',texcoord);g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();return g;
}
export function roadStrip(route,from,to,width,offset,y,depth=0){
 if(to-from<=.01)return null;return roadRibbon(slicePath(route,from,to),width,offset,y,depth);
}

// Continuous graded deck, used by real ramp/bridge links. Width and UVs match road ribbons.
export function gradedRoadRibbon(route,width,offset=0,raise=0,depth=.035){
 const g=roadRibbon(route,width,offset,0,depth);if(!g)return null;const pos=g.attributes.position,n=route.points.length;
 for(let i=0;i<pos.count;i++){const row=Math.floor((i%(n*2))/2);pos.setY(i,pos.getY(i)+route.points[row].y+raise)}
 pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();return g;
}

// Apply a source-defined width profile to each cross-section; keeps top and edge vertices aligned.
export function profiledRoadRibbon(route,width,widthAt,offset=0,raise=0,depth=.035){
 const g=gradedRoadRibbon(route,width,offset,raise,depth);if(!g)return null;
 const pos=g.attributes.position,n=route.points.length;
 for(let i=0;i<pos.count;i++){const j=Math.floor((i%(n*2))/2),c=route.points[j],ratio=widthAt(route.cumulative[j])/width;pos.setX(i,c.x+(pos.getX(i)-c.x)*ratio);pos.setZ(i,c.z+(pos.getZ(i)-c.z)*ratio)}
 pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();return g;
}
