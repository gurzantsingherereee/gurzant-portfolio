// Continuous indexed road cross-sections shared by pavement and all lane geometry.
// Generated from the exact sampled route used for vehicle steering, pedestrian floor and minimap.
import * as T from 'three';
import {offsetPath,slicePath} from './traffic-paths.js';
export function roadRibbon(route,width,offset=0,y=.058,depth=.035){
 if(route.points.length<2||route.length<.001||width<=0)return null;
 const left=offsetPath(route.points,offset-width/2),right=offsetPath(route.points,offset+width/2);
 const positions=[],uv=[],idx=[];const n=left.length;
 for(let i=0;i<n;i++){positions.push(left[i].x,y,left[i].z,right[i].x,y,right[i].z);const v=route.cumulative[i]/route.length;uv.push(0,v,1,v)}
 for(let i=0;i<n-1;i++){const j=2*i;idx.push(j,j+2,j+1,j+1,j+2,j+3)}
 if(depth>0){
  // Separate edge vertices retain hard, clean kerbs. The top surface remains one seamless ribbon.
  for(const [edge,reverse] of [[left,false],[right,true]]){
   const base=positions.length/3;
   for(let i=0;i<n;i++){positions.push(edge[i].x,y,edge[i].z,edge[i].x,y-depth,edge[i].z);const v=route.cumulative[i]/route.length;uv.push(0,v,1,v)}
   for(let i=0;i<n-1;i++){const j=base+2*i;if(reverse)idx.push(j,j+2,j+1,j+1,j+2,j+3);else idx.push(j,j+1,j+2,j+1,j+3,j+2)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();return g;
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
