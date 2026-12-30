// Original architectural cross-street refinement. Reuses the verified photo
// atlas/relief materials of the existing Downtown and only touches measured
// tower envelopes. No duplicate project, gameplay pickup, road prop or new lot.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fitMedia,mediaAspect} from './campaign-media.js';
const TILE=128,COLS=8,ROWS=4,GUTTER=8,W=TILE*COLS,H=TILE*ROWS;
const entries=[
 {index:2,style:2,profile:'brick arcade',columns:.28},
 {index:3,style:0,profile:'limestone colonnade',columns:.34,id:'havells'},
 {index:5,style:1,profile:'glass lobby',columns:.10,id:'lloyd'},
 {index:6,style:3,profile:'bronze commercial',columns:.22},
 {index:7,style:2,profile:'masonry pilaster',columns:.26,id:'mutantishere'},
 {index:10,style:0,profile:'stone gallery',columns:.30,id:'bestor'}
];
const colors=[['#a99f8e','#525b59','#b8ad95'],['#687a7e','#293a44','#697e83'],['#925f4b','#493d38','#a4826c'],['#91755f','#594a3c','#a99a7e']];
const hash=(x,y,z)=>{let n=Math.imul(x+1,374761393)^Math.imul(y+13,668265263)^Math.imul(z+31,1442695041);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295};

export function createDowntownCrossStreet(layout,boulevard,projects,textures,{tier='high'}={}){
 const root=new T.Group();root.name='Downtown cross-street inhabited facade';
 const facadeMaterial=boulevard.root.children[0].material,trimMaterial=boulevard.root.children[1].material;
 const pos=[],norm=[],uv=[],indices=[],relief=[],records=[],displays=new Map(),displayMats=[],artRoot=new T.Group();artRoot.name='Downtown eye-level portfolio windows';let bays=0;
 function quad(z,x,y0,y1,width,side,row,col){
  const k=pos.length/3,x0=x-side*width/2,x1=x+side*width/2;
  pos.push(x0,y0,z,x1,y0,z,x1,y1,z,x0,y1,z);for(let i=0;i<4;i++)norm.push(0,0,side);
  uv.push((col*TILE+GUTTER+.5)/W,(row*TILE+GUTTER+.5)/H,((col+1)*TILE-GUTTER-.5)/W,(row*TILE+GUTTER+.5)/H,((col+1)*TILE-GUTTER-.5)/W,((row+1)*TILE-GUTTER-.5)/H,(col*TILE+GUTTER+.5)/W,((row+1)*TILE-GUTTER-.5)/H);indices.push(k,k+1,k+2,k,k+2,k+3);bays++;
 }
 function colored(g,c){const color=new T.Color(c),p=g.attributes.position,v=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)color.toArray(v,i*3);g.setAttribute('color',new T.BufferAttribute(v,3));relief.push(g)}
 function box(x,y,z,w,h,d,c){const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);colored(g,c)}
 function slope(x,w,zInner,zOuter,yInner,yOuter,col){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([x-w/2,yInner,zInner,x+w/2,yInner,zInner,x+w/2,yOuter,zOuter,x-w/2,yOuter,zOuter],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();colored(g,col);
 }
 function display(item,x,edge,side,y,maxW,maxH,record){
  const dims=fitMedia(maxW,maxH,mediaAspect(item.id)),z=edge-side*.028;
  // Full thin backplate extends behind the face into the real podium plane.
  // Neither the frame, its supports, nor the artwork crosses the collider.
  box(x,y,edge-side*.188,dims.w+.15,dims.h+.15,.30,'#313a3b');
  const t=textures.get(item.id),m=new T.MeshBasicMaterial({map:t||null,color:t?0xffffff:0x354144,toneMapped:false,fog:false,side:T.FrontSide});displayMats.push(m);
  const face=new T.Mesh(new T.PlaneGeometry(dims.w,dims.h),m);face.rotation.y=side===1?0:Math.PI;face.position.set(x,y,z);face.name='Eye-level portfolio window '+item.id;
  // Duplicate editorial views of the SAME work are not gameplay poster-hunt
  // targets, and cannot inflate project count or replace the original board.
  face.userData={streetEditorialCampaign:item.id,originalArtwork:true,hostIndex:record.index};artRoot.add(face);
  if(t?.isCanvasTexture&&t.image?.width===t.image?.height&&mediaAspect(item.id)!==1){const a=mediaAspect(item.id),v=face.geometry.attributes.uv,ux=Math.min(1,a),vy=Math.min(1,1/a);for(let i=0;i<v.count;i++)v.setXY(i,(1-ux)/2+ux*v.getX(i),(1-vy)/2+vy*v.getY(i));v.needsUpdate=true;}
  const replaceTexture=tex=>{const iw=tex?.image?.width,ih=tex?.image?.height;if(!iw||!ih)return;const next=fitMedia(dims.w,dims.h,iw/ih);face.geometry.dispose();face.geometry=new T.PlaneGeometry(next.w,next.h);m.map=tex;m.color.set(0xffffff);m.needsUpdate=true;};
  displays.set(item.id,{face,replaceTexture});record.campaign=item.id;record.campaignDimensions=[dims.w,dims.h];
 }
 for(const e of entries){
  const [x,z,cw,cd,ch]=layout.colliders[e.index],side=z>0?-1:1,edge=z+side*cd/2,[stone,metal,light]=colors[e.style],w=cw-1.8,d=cd-1.8;
  const rec={index:e.index,profile:e.profile,style:e.style,side,storeys:0,bays:0},begin=bays;
  // Human-scale storefronts sitting on the existing solid podium. Each bay
  // has independent glass/stone, pilasters, transom, sill and door handles.
  const shopW=cw-2.04,n=Math.max(3,Math.round(shopW/2.65)),cell=shopW/n,face=edge-side*.153;
  for(let i=0;i<n;i++){const cx=x-shopW/2+(i+.5)*cell;quad(face,cx,.59,2.68,cell-.012,side,e.style,5+(e.index+i)%3);}
  const doorway=Math.floor(n/2),doorX=x-shopW/2+(doorway+.5)*cell,doorWidth=Math.min(1.54,cell*.78);
  for(let i=0;i<=n;i++)box(x-shopW/2+i*cell,1.65,face+side*.045,e.columns,2.18,.14,stone);
  box(x,.55,face+side*.042,shopW+.16,.17,.12,stone);box(x,2.78,face+side*.056,shopW+.16,.19,.14,stone);
  box(x,2.18,face+side*.046,shopW-.05,.067,.105,metal);
  for(const i of [-1,1]){box(doorX+i*doorWidth/2,1.48,face+side*.067,.08,1.74,.08,metal);box(doorX+i*.13,1.36,face+side*.099,.036,.34,.04,light)}
  box(doorX,2.36,face+side*.064,doorWidth,.08,.10,metal);
  // Shallow canopy, not street-blocking box. Sloped cloth/rain hood on brick;
  // other styles use a recessed architectural entrance light/metal hood.
  const awningW=Math.min(cell*1.02,shopW-.3),inZ=edge-side*.30,outZ=edge-side*.02;
  if(e.style===2){for(let j=0;j<7;j++)slope(doorX-awningW/2+(j+.5)*awningW/7,awningW/7,inZ,outZ,2.69,2.54,j%2?'#7f6251':'#a3886c');box(doorX,2.533,edge-side*.047,awningW,.055,.035,'#705647');}
  else{box(doorX,2.69,edge-side*.13,awningW,.095,.23,metal);box(doorX,2.64,edge-side*.045,awningW*.76,.027,.035,light)}
  // Artwork is set into a side retail window, never over the central door;
  // a street-level frame is readable while walking, unlike tall tower signs.
  if(e.id){const item=projects.find(p=>p.id===e.id),i=doorway===0?n-1:0,cx=x-shopW/2+(i+.5)*cell;if(item)display(item,cx,edge,side,1.62,Math.min(cell*.80,2.23),1.58,rec);}
  const top=ch-1,floors=Math.round((top-3)/1.75),step=(top-3)/floors,setback=3+Math.ceil(floors*.72)*step;
  for(const [y0,y1,k] of [[3.22,setback-.06,1],[setback+.12,top-.10,.82]]){
   if(y1-y0<1.)continue;const f= z+side*(d*k/2+.255),span=w*k-1.03,cols=Math.max(2,Math.round(span/(e.style===1?1.5:2.10))),bw=span/cols,storeys=Math.max(1,Math.round((y1-y0)/3.12)),h=(y1-y0)/storeys;rec.storeys+=storeys;
   for(let j=0;j<storeys;j++){
    const lower=y0+j*h;
    for(let i=0;i<cols;i++){const cx=x-span/2+(i+.5)*bw,r=hash(i,j,e.index),variant=r>.84?2:r>.73?4:r>.5?1:r>.25?3:0;quad(f,cx,lower,lower+h,bw-.007,side,e.style,variant);}
    // Brick office cornice or continuous glazed spandrel. Alternate floor
    // rhythm is intentional, not a new building or a protrusion into a lane.
    box(x,lower+.052,f+side*.041,span+.08,e.style===1?.075:.115,.082,e.style===1?metal:stone);
    if(e.style!==1&&j%3===2)box(x,lower+.11,f+side*.062,span+.12,.072,.12,light);
   }
   for(let i=0;i<=cols;i++)box(x-span/2+i*bw,(y0+y1)/2,f+side*.043,e.style===1?.062:e.columns*.54,y1-y0,.102,e.style===1?metal:stone);
  }
  rec.bays=bays-begin;records.push(rec);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeBoundingBox();geo.computeBoundingSphere();
 const frameGeo=mergeGeometries(relief,false);relief.forEach(g=>g.dispose());const panes=new T.Mesh(geo,facadeMaterial),frames=new T.Mesh(frameGeo,trimMaterial);panes.name='Cross-street photo atlas glazing';frames.name='Cross-street pilasters, spandrels and window mounts';panes.receiveShadow=frames.receiveShadow=true;root.add(panes,frames,artRoot);
 const stats={frontages:records,bays,displays:displays.size,architectureDraws:2,displayDraws:displays.size,triangles:geo.index.count/3+frameGeo.index.count/3+displays.size*2,textureBytes:0};root.userData=stats;
 return {root,stats,replaceTexture(id,tex){displays.get(id)?.replaceTexture(tex)},setTier(next){/* Shared boulevard materials already apply the active graphics tier. */},dispose(){root.removeFromParent();geo.dispose();frameGeo.dispose();for(const d of displays.values())d.face.geometry.dispose();displayMats.forEach(m=>m.dispose())}};
}
