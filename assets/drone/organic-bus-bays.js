import {projectWorldUV} from './road-materials.js';
import * as T from 'three';
export {planOrganicBusBays,graphRoadWidth,baySample} from './organic-bus-bays-layout.js';
// Existing road layer MUST cut its original sidewalk ribbon over this span.
// This function also applies to kerbs, streetlights and other roadside objects.
export function clipBaySidewalkSpans(bays,roadId,side,from,to){
 let spans=[[from,to]];
 for(const b of bays.filter(b=>b.roadId===roadId&&b.side===side)){
  const a=b.startAlong,z=b.endAlong;
  spans=spans.flatMap(([u,v])=>z<=u||a>=v?[[u,v]]:[[u,Math.max(u,a)],[Math.min(v,z),v]].filter(([m,n])=>n-m>.02));
 }
 return spans;
}
function ribbon(sections,a,b,raise=0){
 const v=[],uv=[],i=[];
 for(const s of sections){for(const p of [s[a],s[b]]){v.push(p.x,p.y+raise,p.z);uv.push(p.x/2,p.z/2)}}
 for(let k=0;k<sections.length-1;k++){const j=k*2;let face=[j,j+2,j+1,j+1,j+2,j+3];const ax=v[(j+2)*3]-v[j*3],az=v[(j+2)*3+2]-v[j*3+2],bx=v[(j+1)*3]-v[j*3],bz=v[(j+1)*3+2]-v[j*3+2];if(az*bx-ax*bz<0)face=[j,j+1,j+2,j+1,j+3,j+2];i.push(...face)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(i);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function kerb(sections,upper,lower,reverse=false){
 const v=[],uv=[],idx=[];
 for(let i=0;i<sections.length;i++){const s=sections[i],a=s[upper],b=s[lower];v.push(a.x,a.y,a.z,b.x,b.y,b.z);uv.push(i*.5,0,i*.5,.10)}
 for(let i=0;i<sections.length-1;i++){const j=i*2;idx.push(...(reverse?[j,j+1,j+2,j+1,j+3,j+2]:[j,j+2,j+1,j+1,j+2,j+3]))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
// Meshes use same shared asphalt/paving materials as organic graph. No added texture
// download and no route duplication. All bays are real traversable paved surfaces.
export function createOrganicBusBays(scene,bays,{asphalt,paving,kerbMaterial,markingMaterial}={}){
 const root=new T.Group();root.name='Organic physical bus laybys';const owned=[],gs=[];
 const material=(m,color)=>{if(m)return m;const x=new T.MeshStandardMaterial({color,roughness:.92,side:T.DoubleSide});owned.push(x);return x};
 const asphaltM=material(asphalt,0x44474a),paveM=material(paving,0xb8ae9b),curbM=material(kerbMaterial||paving,0xa59b89),markM=material(markingMaterial,0xd4b757);
 function mount(g,m,n){gs.push(g);const mesh=new T.Mesh(g,m);mesh.name=n;mesh.receiveShadow=true;root.add(mesh);return mesh}
 const markWidth=.10;
 for(const b of bays){
  if(!b.paved||!b.sections?.length)continue;
  mount(projectWorldUV(ribbon(b.sections,'near','outer',.002),4),asphaltM,b.id+'-paved-layby');
  mount(projectWorldUV(ribbon(b.sections,'sidewalkInner','sidewalkOuter',0),2.4),paveM,b.id+'-relocated-sidewalk');
  // Kerb from actual road edge to relocated sidewalk top; no curb on former through-lane edge.
  const ks=b.sections.map(s=>({...s,lowerOuter:{...s.sidewalkOuter,y:s.near.y}}));
  mount(kerb(ks,'sidewalkInner','outer',b.side===1),curbM,b.id+'-inner-kerb');mount(kerb(ks,'sidewalkOuter','lowerOuter',b.side===-1),curbM,b.id+'-outer-kerb');
  // Short bus bay edge marking only along parallel platform (not across vehicle approach).
  const middle=b.sections.filter(s=>s.along>=b.along-6.1&&s.along<=b.along+6.1).map(s=>{const dx=s.near.x-s.outer.x,dz=s.near.z-s.outer.z,l=Math.hypot(dx,dz)||1;const p={x:s.outer.x+dx/l*.20,y:s.outer.y,z:s.outer.z+dz/l*.20};return{a:p,b:{...p,x:p.x+dx/l*markWidth,z:p.z+dz/l*markWidth}}});
  if(middle.length>1)mount(ribbon(middle,'a','b',.005),markM,b.id+'-bay-line');
 }
 scene.add(root);return{root,placements:bays.filter(b=>b.shelter).map(b=>b.shelter),dispose(){gs.forEach(g=>g.dispose());owned.forEach(m=>m.dispose());root.removeFromParent()}};
}
