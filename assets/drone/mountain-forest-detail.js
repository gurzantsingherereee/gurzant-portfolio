// Local scenic approach only. Original crown geometry + verified CC0 Poly
// Haven Fern 02 and Forest Ground 01. Never creates physics in a new world.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {foliageUV,FOLIAGE_TILE} from './forest-foliage.js';
import {FOREST_PLANT_DIMENSIONS} from './forest-vegetation.js';
const smooth=x=>{const a=Math.max(0,Math.min(1,x));return a*a*(3-2*a)};
const noise=(a,b)=>{const q=Math.sin(a*127.1+b*311.7)*43758.5453;return q-Math.floor(q)};
export function mountainForestWeight(x,z){
 // Fixed local wooded valley with natural feathered borders; preserves the
 // existing capital and remote plate. Coordinate corridor is authored.
 const w=smooth((x+450)/45)*smooth((220-x)/45)*smooth((-850-z)/45)*smooth((z+1500)/45);
 return w*(.70+.30*(.5+.5*Math.sin(x*.021+Math.sin(z*.012)*1.1)));
}
// Regional woodland is sampled from the actual biome and elevations, not
// from a country-map label alone. Rock summits and underwater cells stay clear.
export function woodlandForestWeight(profile,x,z,s=profile.continentSample(x,z)){
 const local=mountainForestWeight(x,z);if(local>.04)return local;
 if(Math.max(Math.abs(x),Math.abs(z))<2000||s.distance<7||s.height>1000||s.coastStyle)return 0;
 const woodlandHill=s.biome==='mountain'&&/woodland|boreal|deepwood|forest/i.test(s.regionId||'');
 return s.biome==='forest'?1:woodlandHill?.62:0;
}
export function mountainForestSlopeSafe(profile,x,z,r=1.6){
 const y=profile.heightAt(x,z);if(!Number.isFinite(y))return false;
 const hs=[[r,0],[-r,0],[0,r],[0,-r]].map(([a,b])=>profile.heightAt(x+a,z+b));return hs.every(h=>Number.isFinite(h)&&Math.abs(h-y)<=r*.69)&&Math.hypot(hs[0]-hs[1],hs[2]-hs[3])/(2*r)<.69;
}
export function mountainForestClear(profile,x,z,margin=2){
 return !profile.capitalDevelopmentNear?.(x,z,margin)&&!profile.continentalRoadNear?.(x,z,margin)&&!profile.roadAt?.(x,z,{radius:margin})&&!profile.waterAt(x,z,margin)&&mountainForestSlopeSafe(profile,x,z);
}
// Dense alpha-tested foliage clusters follow real species canopy dimensions.
// They are geometry, not opaque tree blobs and not a second physical trunk.
export function scenicCrownGeometry(kind){
 const D=FOREST_PLANT_DIMENSIONS[kind],p=[],uv=[],colors=[],tile=kind==='broadleaf'?FOLIAGE_TILE.leaf:FOLIAGE_TILE.needle;
 for(let i=0;i<42;i++){
  const a=i*2.39996,t=(i+.5)/42,r=kind==='broadleaf'?D.radius*(.35+.6*noise(i,71))*Math.sin(Math.PI*(.18+.72*t)):D.radius*(1-.77*t)*(.55+.4*noise(i,71)),
  y=kind==='broadleaf'?D.height*(.55+.42*t):D.height*(.30+.66*t),x=Math.cos(a)*r,z=Math.sin(a)*r,size=(kind==='broadleaf'?1.5:1.35)*(1+.65*noise(i,81))*(kind==='broadleaf'?1:(1-.46*t)),yaw=a+.5;
  const n=new T.Vector3(Math.cos(yaw),.13+noise(i,18)*.72,Math.sin(yaw)).normalize(),u=new T.Vector3(n.z,0,-n.x).normalize().multiplyScalar(size*.65),v=n.clone().cross(u).normalize().multiplyScalar(size*.43),c=new T.Vector3(x,y,z),q=[c.clone().sub(u).sub(v),c.clone().add(u).sub(v),c.clone().add(u).add(v),c.clone().sub(u).add(v)],id=[0,1,2,0,2,3],U=[[0,0],[1,0],[1,1],[0,1]],s=.79+.18*noise(i,9);
  for(const j of id){p.push(q[j].x,q[j].y,q[j].z);uv.push(...foliageUV(tile,...U[j]));colors.push(s,s,s*.90);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
const FERN_URL=new URL('./mountain-forest/polyhaven-fern02-near.glb',import.meta.url).href;
const MAP_URLS=[
 new URL('./mountain-forest/forest-floor-diffuse.webp',import.meta.url).href,
 new URL('./mountain-forest/forest-floor-nor_gl.webp',import.meta.url).href,
 new URL('./mountain-forest/forest-floor-arm.webp',import.meta.url).href
];
const B={low:6,medium:10,high:14};
export function createMountainForestAssets(group){
 let state='idle',maps=[],ferns=[],floor=null,mat=null,closed=false,version=0,pending=null,loading=Promise.resolve(false),stats={ferns:0,fernTriangles:0,floorTriangles:0,draws:0};
 const root=new T.Group();root.name='Northern wooded approach CC0 undergrowth';group.add(root);
 function start(){
  if(state!=='idle'||typeof document==='undefined')return;
  state='loading';
  const loader=new GLTFLoader(),tex=new T.TextureLoader();
  loading=Promise.allSettled([loader.loadAsync(FERN_URL),...MAP_URLS.map(u=>tex.loadAsync(u))]).then(res=>{
   if(closed){for(const r of res.slice(1))if(r.status==='fulfilled')r.value.dispose();if(res[0].status==='fulfilled')res[0].value.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});return false;}
   if(res[0].status==='fulfilled'){
    const source=res[0].value.scene;source.updateMatrixWorld(true);source.traverse(o=>{
     if(!o.isMesh||ferns.length>=2)return;const g=o.geometry.clone().applyMatrix4(o.matrixWorld);g.computeBoundingBox();
     const box=g.boundingBox,c=box.getCenter(new T.Vector3()),H=Math.max(.14,box.max.y-box.min.y);g.translate(-c.x,-box.min.y,-c.z);g.scale(1/H,1/H,1/H);g.computeBoundingSphere();
     const m=o.material.clone();m.side=T.DoubleSide;m.alphaTest=.38;m.transparent=false;m.depthWrite=true;
     const model=new T.InstancedMesh(g,m,B.high);model.name='Poly Haven Fern 02 · near instanced CC0';model.count=0;model.visible=false;model.frustumCulled=false;root.add(model);ferns.push(model);
    });source.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
   }
   if(res.slice(1).every(r=>r.status==='fulfilled')){
    maps=res.slice(1).map(r=>r.value);maps[0].colorSpace=T.SRGBColorSpace;
    for(const t of maps){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;t.needsUpdate=true;}
    // These are actual CC0 maps, not a generated photograph or fake texture.
    mat=new T.MeshStandardMaterial({map:maps[0],normalMap:maps[1],roughnessMap:maps[2],aoMap:maps[2],roughness:.97,normalScale:new T.Vector2(.65,.65),vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide});
    floor=new T.Mesh(new T.BufferGeometry(),mat);floor.name='Northern forest floor · CC0 scanned leaf-litter PBR';floor.visible=false;floor.receiveShadow=true;root.add(floor);
   }else for(const r of res.slice(1))if(r.status==='fulfilled')r.value.dispose();
   state='ready';version++;return ferns.length>0||!!floor;
  }).catch(()=>{state='failed';version++;return false;});
 }
 const dummy=new T.Object3D(),tint=new T.Color();
 function hide(){for(const m of ferns){m.count=0;m.visible=false;}if(floor)floor.visible=false;stats={ferns:0,fernTriangles:0,floorTriangles:0,draws:0};}
 function floorGeometry(p,profile,ox,oz,tier){
  const radius=tier==='low'?10:15,step=1.4,P=[],U=[],C=[],r=radius;
  function corner(x,z){const d=Math.hypot(x-p.x,z-p.z),w=woodlandForestWeight(profile,x,z);if(w<.1||d>r+step||!mountainForestClear(profile,x,z,1.12))return null;
   const y=profile.heightAt(x,z);return [x-ox,y+.028,z-oz,x*.5,z*.5,Math.max(0,Math.min(.88,(r-d)/3.4))*w];}
  for(let z=Math.floor((p.z-r)/step)*step;z<p.z+r;z+=step)for(let x=Math.floor((p.x-r)/step)*step;x<p.x+r;x+=step){
   const q=[corner(x,z),corner(x,z+step),corner(x+step,z),corner(x+step,z+step)];if(q.some(a=>!a)||q.every(a=>a[5]<.012))continue;
   for(const i of [0,1,2,2,1,3]){const a=q[i];P.push(...a.slice(0,3));U.push(a[3],a[4]);C.push(.90,.94,.83,a[5]);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,4));g.computeVertexNormals();if(P.length)g.computeBoundingSphere();return g;
 }
 function update(rows,p,profile,tier,ox,oz,nearHeight){
  if(woodlandForestWeight(profile,p.x,p.z)<.04||nearHeight>25){hide();return new Set();}
  start();if(state!=='ready')return new Set();
  const used=new Set(),n=ferns.length?rows.filter(q=>q.kind==='fern'&&woodlandForestWeight(profile,q.x,q.z)>.15).slice(0,B[tier]||6):[];
  let count=0,tris=0,draws=0;
  for(const [i,m] of ferns.entries()){
   let j=0;for(const [k,r] of n.entries()){if(k%ferns.length!==i)continue;dummy.position.set(r.x-ox,r.y,r.z-oz);dummy.scale.setScalar(.48+r.scale*.34);dummy.rotation.y=r.angle;dummy.updateMatrix();m.setMatrixAt(j,dummy.matrix);tint.setRGB(.90,.98,.84);m.setColorAt(j,tint);j++;used.add(r.id);}
   m.count=j;m.visible=j>0;m.castShadow=tier==='high';m.receiveShadow=tier!=='low';if(j){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;count+=j;tris+=j*(m.geometry.index?.count??m.geometry.attributes.position.count)/3;draws++;}
  }
  let floorTriangles=0;if(floor){
   const g=floorGeometry(p,profile,ox,oz,tier);floor.geometry.dispose();floor.geometry=g;floorTriangles=g.attributes.position.count/3;floor.visible=floorTriangles>0;floor.receiveShadow=tier!=='low';mat.normalMap=tier==='low'?null:maps[1];mat.roughnessMap=tier==='low'?null:maps[2];mat.aoMap=tier==='low'?null:maps[2];if(mat.userData.tier!==tier){mat.userData.tier=tier;mat.needsUpdate=true;}if(floor.visible)draws++;}
  stats={ferns:count,fernTriangles:tris,floorTriangles,draws};return used;
 }
 return {root,update,hide,get ready(){return loading},get version(){return version},get stats(){return stats},dispose(){closed=true;hide();const textures=new Set();for(const m of ferns){for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])if(m.material[k])textures.add(m.material[k]);m.dispose();m.geometry.dispose();m.material.dispose();}textures.forEach(t=>t.dispose());maps.forEach(t=>t.dispose());floor?.geometry.dispose();mat?.dispose();root.removeFromParent();root.clear();}};
}
