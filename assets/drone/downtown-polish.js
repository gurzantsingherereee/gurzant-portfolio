// Downtown-only design polish, derived from the original authored tower layout.
// All added streetfronts live within existing podium colliders; no new roads,
// rooms, entry interaction or campaign imagery are introduced.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const glassPalette=['#506c7b','#567a78','#7c888a','#657383'];
const mullionPalette={'warm limestone':'#9c9482','pale concrete':'#c0bcb1','anthracite':'#394349','brushed bronze':'#8a725b','steel mullions':'#69777e'};
export function polishDowntownMaterial(mesh,layout){
 const m=mesh.material,p=mesh.geometry?.attributes.position;
 if(!m?.isMeshStandardMaterial||!p||m.map&&!m.userData.airFacadeFamily)return false;
 const glass=/^glass ([0-3])$/.exec(m.name),warm=m.name==='occupied warm window';
 if(glass||warm){
  // Existing recessed panes and mullion geometry remain intact. Occupied
  // windows stay warm but no longer become overexposed white checkerboards.
  if(glass){m.color.set(glassPalette[+glass[1]]);m.roughness=.44+[.02,.05,.01,.08][+glass[1]];m.metalness=.015;m.envMapIntensity=.65;}
  else{m.color.set('#818c8a');m.emissive.set('#d8a875');m.emissiveIntensity=.19;m.metalness=0;m.roughness=.51;m.envMapIntensity=.55;}
  const colors=new Float32Array(p.count*3),towers=layout.colliders.filter(b=>b[4]>=17&&b[1]>=-39&&b[1]<=39),tint=new T.Color();
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=towers.find(b=>Math.abs(x-b[0])<=b[2]/2+.16&&Math.abs(z-b[1])<=b[3]/2+.16);
   // Broad tonal variation belongs to whole envelope/storey groups, not
   // arbitrary pixel noise. A subtle darker service band every six floors.
   const floor=t?Math.max(0,Math.floor((y-3)/1.75)):0,style=t?Math.abs(Math.round(t[0]+t[1]))%4:0,band=floor%6===5?.83:1;
   tint.setRGB((.87+style*.036)*band,(.89+style*.028)*band,(.94+style*.018)*band);
   if(warm)tint.multiplyScalar(.88+(floor%3)*.055);
   colors.set(tint.toArray(),i*3);
  }
  mesh.geometry.setAttribute('color',new T.BufferAttribute(colors,3));m.vertexColors=true;m.needsUpdate=true;return true;
 }
 if(mullionPalette[m.name]){m.color.set(mullionPalette[m.name]);if(m.name==='brushed bronze'||m.name==='steel mullions'){m.metalness=.46;m.roughness=.61;}else{m.metalness=0;m.roughness=1;}m.needsUpdate=true;return true;}
 return false;
}
export function createDowntownStreetfront(layout){
 const root=new T.Group();root.name='Downtown architectural podium frontage';
 const materials={
  stone:new T.MeshStandardMaterial({color:'#918d84',roughness:.87}),
  metal:new T.MeshStandardMaterial({color:'#555e61',roughness:.55,metalness:.34}),
  glass:new T.MeshStandardMaterial({color:'#334f5c',roughness:.48,metalness:.015}),
  bronze:new T.MeshStandardMaterial({color:'#977b58',roughness:.61,metalness:.42}),
  warm:new T.MeshStandardMaterial({color:'#9d8a6f',emissive:'#d5b37c',emissiveIntensity:.17,roughness:.68})
 },parts=new Map(),frontages=[];
 function box(kind,x,y,z,w,h,d,yaw){
  const g=new T.BoxGeometry(w,h,d);g.rotateY(yaw);g.translate(x,y,z);
  if(!parts.has(kind))parts.set(kind,[]);parts.get(kind).push(g);
 }
 for(const [idx,b] of layout.colliders.entries()){
  const [x,z,w,d,h]=b;
  if(h<17||z<-39||z>39)continue;
  // The exact source podium is its tower width+1.15; the surveyed collider
  // is tower width+1.8. Outer decorative trim stays within that bound.
  const side=x<-4?1:-1,faceX=x+side*(w/2-.245),yaw=side*Math.PI/2,frontW=d-2.0;
  const kind=idx%3===1?'bronze':'metal';
  const panel=(mat,u,y,depth,width,height,thick)=>box(mat,faceX+side*depth,y,z-u*side,width,height,thick,yaw);
  // Four distinct panels, lower sill, frame and transom. The dark inner
  // glazed panel and inset central twin door are visual closed surfaces.
  panel('glass',0,1.62,0,frontW,2.13,.075);
  panel('stone',0,.50,.016,frontW,.22,.10);
  panel(kind,0,2.72,.04,frontW,.15,.12);
  panel(kind,0,2.19,.047,frontW,.075,.08);
  const bay=frontW/4;
  for(const j of [-2,-1,1,2])panel(kind,j*bay,1.61,.055,.09,2.18,.10);
  panel(kind,0,1.42,.068,.075,1.83,.09);
  for(const u of [-.17,.17])panel('bronze',u,1.26,.12,.045,.42,.066);
  // Recessed soffit and two matte architectural piers give the entrance
  // readable human scale, without projecting over a physical footpath.
  for(const u of [-frontW*.5-.075,frontW*.5+.075])panel('stone',u,1.64,.055,.20,2.28,.15);
  panel('stone',0,2.89,.09,frontW+.22,.17,.23);
  panel('warm',0,2.777,.145,frontW*.76,.024,.09);
  frontages.push({index:idx,x:faceX,z,side,width:frontW,collider:b.slice()});
 }
 for(const [kind,geos] of parts){
  const geo=mergeGeometries(geos,false);geos.forEach(g=>g.dispose());
  const o=new T.Mesh(geo,materials[kind]);o.name='Downtown podium '+kind;o.castShadow=false;o.receiveShadow=true;root.add(o);
 }
 root.userData.frontages=frontages;
 root.userData.triangles=root.children.reduce((sum,o)=>sum+o.geometry.index.count/3,0);
 return root;
}
