// Cedar Junction civic district: original fictional community clinic, public
// park, market and transit shelter. Physical wet/dry terrain and pedestrian
// floors are shared with the existing continuous game; no teleport interiors.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createVillaSurfaceTextures,villaMaterialMaps,metreTile,projectVillaUV} from './coastal-villa-finish.js';
import {createForestVegetation} from './forest-vegetation.js';
import {makePerson} from './npc-characters.js';
import {createLicensedDanceCast} from './dance-session.js';
export const CEDAR_FOLK_STAGE=Object.freeze({id:'cedar-folk-steps',name:'Cedar Courtyard Steps',x:685,z:-1214.2,minX:682.1,maxX:687.9,minZ:-1218.4,maxZ:-1211.4});
const X=780,Z=-1200;
export const CEDAR_CIVIC_SITES=Object.freeze({
 clinic:Object.freeze({id:'cedar-clinic',name:'Cedar Community Clinic',x:780,z:-1200,entryX:780,entryZ:-1210.4,bounds:{minX:760,maxX:800,minZ:-1220,maxZ:-1180}}),
 park:Object.freeze({id:'cedar-park',name:'Cedar Central Park',x:680,z:-1200,bounds:{minX:660,maxX:700,minZ:-1220,maxZ:-1180}}),
 market:Object.freeze({id:'cedar-market',name:'Cedar Market',x:870,z:-1120,bounds:{minX:850,maxX:890,minZ:-1140,maxZ:-1100}}),
 bus:Object.freeze({id:'cedar-bus-shelter',name:'Cedar Junction Bus Stop',x:877,z:-1151.5,bounds:{minX:874,maxX:880,minZ:-1153,maxZ:-1150}})
});
const inside=(x,z,b,p=0)=>x>=b.minX-p&&x<=b.maxX+p&&z>=b.minZ-p&&z<=b.maxZ+p;
const lerp=(a,b,t)=>a+(b-a)*t;
function surveyRegion(profile,b){
 let min=Infinity,max=-Infinity;
 for(let x=b.minX;x<=b.maxX+.001;x+=2)for(let z=b.minZ;z<=b.maxZ+.001;z+=2){const y=profile.heightAt(x,z);if(!Number.isFinite(y)||profile.waterAt(x,z,.45))return null;min=Math.min(min,y);max=Math.max(max,y);}
 return {min,max};
}
export function surveyCedarCivic(profile){
 if(!profile?.heightAt||!profile.waterAt)return null;const s={...CEDAR_CIVIC_SITES};
 for(const [id,q] of Object.entries(s)){const survey=surveyRegion(profile,q.bounds);if(!survey||survey.max-survey.min>5.2)return null;s[id]={...q,...survey};}
 // Use the actual rendered profile, not the macro map label. Arrival is dry
 // open public forecourt, away from walls, roads and the future bus station.
 const arrivalX=s.clinic.x,arrivalZ=-1222;return {id:'cedar-civic',name:'Cedar Junction · Civic Centre',x:arrivalX,z:arrivalZ,arrivalY:profile.heightAt(arrivalX,arrivalZ)+6,regional:true,sites:s};
}
export function createCedarCivic(scene,{profile,tier='low',physicalTileAt=()=>true,nearObstacles=()=>[]}={}){
 const root=new T.Group();root.name='Cedar Junction original civic spaces';root.position.set(X,0,Z);scene.add(root);
 const site=surveyCedarCivic(profile);let active=null,quality=tier,closed=false;
 const stats={loaded:false,draws:0,triangles:0,solids:0,floors:0,signs:0,parkTrees:0,marketStalls:0,clinicRooms:0};
 function mount(){
  const {clinic,park,market,bus}=site.sites,mats=[],textures=[],batches=new Map(),solids=[],floors=[],signs=[],interactions=[],treeSites=[],manualMeshes=[];
  const fin=createVillaSurfaceTextures();textures.push(...fin.textures);
  const mat=(color,r=.83,metal=0,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness:r,metalness:metal,...extra});mats.push(m);return m};
  const cream=mat('#e6dfc9'),stone=metreTile(mat('#c9c3b1',.9,0,villaMaterialMaps(fin.stone,.38)),2.4),brick=metreTile(mat('#bd815e',.90,0,villaMaterialMaps(fin.stone,.26)),1.6),paving=metreTile(mat('#c9bea8',.92,0,villaMaterialMaps(fin.paver,.36)),2.1),wood=metreTile(mat('#b19569',.88,0,villaMaterialMaps(fin.wood,.36)),1.6);
  const teal=mat('#2d7772',.58),dark=mat('#254c4a',.75),glass=mat('#3c7379',.26,.16,{envMapIntensity:.65}),metal=mat('#5e6766',.52,.52),warm=mat('#f3e6ca',.81),white=mat('#e8ece4',.90),terracotta=mat('#bb6c4a',.91),grass=mat('#68804d',.98),leaf=mat('#4b753b',.91),flower=mat('#e1bd55',.87),red=mat('#b46a52',.85),blue=mat('#517b7e',.90),light=mat('#e1d2a5',.63,0,{emissive:0x786143,emissiveIntensity:.18});
  const yAt=(x,z)=>profile.heightAt(x,z);
  function solid(x,y,z,w,h,d,id,kind='cedar-civic-solid'){const rec={id:'cedar-'+id,kind,minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,minY:y-h/2,maxY:y+h/2};solids.push(rec);return rec;}
  function part(g,m,x,y,z,rx=0,ry=0,rz=0){const t=new T.Object3D();t.position.set(x-X,y,z-Z);t.rotation.set(rx,ry,rz);t.updateMatrix();const q=g.index?g.toNonIndexed():g;q.applyMatrix4(t.matrix);if(q!==g)g.dispose();projectVillaUV(q,m.userData?.villaTileMetres);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(q);}
  function box(x,y,z,w,h,d,m,id=null,kind=null,rx=0,ry=0,rz=0){part(new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);if(id)solid(x,y,z,w,h,d,id,kind||'cedar-civic-solid');}
  function cyl(x,y,z,a,b,h,m,n=16,id=null){part(new T.CylinderGeometry(a,b,h,n),m,x,y,z);if(id)solid(x,y,z,2*Math.max(a,b),h,2*Math.max(a,b),id);}
  function slab(x0,x1,z0,z1,y,m,id,bottom=y-.18){box((x0+x1)/2,(y+bottom)/2,(z0+z1)/2,x1-x0,y-bottom,z1-z0,m,id,'transport-deck');floors.push({id,minX:x0,maxX:x1,minZ:z0,maxZ:z1,y:(x,z)=>y});}
  // The actual vertex sampler is also the physical floor sampler. Patch
  // triangles share their vertices with floorAt; no invisible flat plane.
  function patch(x0,x1,z0,z1,sample,m,id,step=1.5,physical=true){
   const nx=Math.ceil((x1-x0)/step),nz=Math.ceil((z1-z0)/step),vertices=[],uv=[],idx=[],heights=[];
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=lerp(x0,x1,i/nx),z=lerp(z0,z1,j/nz),y=sample(x,z);heights.push(y);vertices.push(x-X,y,z-Z);uv.push((x-X)/2.1,(z-Z)/2.1);}
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;idx.push(a,b,a+1,a+1,b,b+1);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const q=g.toNonIndexed();g.dispose();if(!batches.has(m))batches.set(m,[]);batches.get(m).push(q);
   if(physical)floors.push({id,minX:x0,maxX:x1,minZ:z0,maxZ:z1,y(x,z){const a=(x-x0)/(x1-x0)*nx,b=(z-z0)/(z1-z0)*nz,i=Math.min(nx-1,Math.max(0,Math.floor(a))),j=Math.min(nz-1,Math.max(0,Math.floor(b))),u=a-i,v=b-j,k=j*(nx+1)+i,h=heights[k],e=heights[k+1],s=heights[k+nx+1],d=heights[k+nx+2];return u+v<=1?h+(e-h)*u+(s-h)*v:d+(s-d)*(1-u)+(e-d)*(1-v);}});
  }
  function natural(x,z){return yAt(x,z)+.075;}
  function roadY(x,z){const r=profile.surfaceAt?.(x,z,{radius:.08})||profile.roadAt?.(x,z,{radius:.08});return r&&Number.isFinite(r.y)?r.y:yAt(x,z)+.035;}
  function pathLink(x,w,z0,z1,startY,endY,id){
   // blend near each endpoint, remain close to actual terrain in middle.
   const y=(x,z)=>{const t=(z-z0)/(z1-z0),a=Math.min(1,Math.max(0,t*3)),b=Math.min(1,Math.max(0,(1-t)*3));const wanted=lerp(lerp(startY,natural(x,z),a),endY,1-b);return Math.max(wanted,yAt(x,z)+.052);};
   patch(x-w/2,x+w/2,Math.min(z0,z1),Math.max(z0,z1),y,paving,id,.70);
  }
  function sign(text,sub,x,y,z,w,h,yaw=0,bg='#285f5b'){
   const c=typeof document!=='undefined'?document.createElement('canvas'):null;if(c){c.width=1024;c.height=240;const ctx=c.getContext?.('2d');if(ctx){ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#f7f3df';ctx.textAlign='center';ctx.font='bold 78px Arial,sans-serif';ctx.fillText(text,512,115,985);ctx.font='bold 32px Arial,sans-serif';ctx.fillText(sub,512,188,980);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;textures.push(tex);const m=new T.MeshStandardMaterial({map:tex,roughness:.77,side:T.DoubleSide});mats.push(m);part(new T.PlaneGeometry(w,h),m,x,y,z,0,yaw,0);signs.push(text);return;}}
   // CPU no-canvas fixtures retain the physical engraved sign board and
   // readable accessibility name independently of texture decoding.
   signs.push(text);box(x,y,z,w,h,.12,dark);
  }
  function bench(x,z,yaw=0,id='bench'){
   const y=yAt(x,z)+.025;box(x,y+.53,z,1.85,.13,.62,wood);box(x,y+.86,z+.26,1.9,.56,.105,wood);for(const a of [-.70,.70]){box(x+a,y+.26,z,.12,.51,.53,metal);box(x+a,y+.77,z,.1,.08,.62,metal);}
   solid(x,y+.64,z,1.95,1.24,.73,id);
  }
  function lamp(x,z,id){const y=yAt(x,z);cyl(x,y+1.85,z,.065,.15,3.7,metal,10,id);cyl(x,y+3.75,z,.18,.30,.18,dark);cyl(x,y+3.60,z,.25,.19,.24,light,10);}
  // CLINIC: measured, non-floating foundation with a full-width paved lobby.
  const cx=clinic.x,cz=clinic.z-1,w=22,d=17.2,x0=cx-w/2,x1=cx+w/2,z0=cz-d/2,z1=cz+d/2,foot={minX:x0,maxX:x1,minZ:z0,maxZ:z1},f=surveyRegion(profile,foot),base=f.max+.070,wallH=3.9;
  slab(x0,x1,z0,z1,base,paving,'clinic-floor',f.min-.04);
  // A gently sloped forecourt occupies the north half of the reserved parcel,
  // and connects to the actual north sidewalk. Door is physically open.
  pathLink(cx,4.8,-1234.6,z0,roadY(cx,-1234.6),base,'clinic-public-approach');
  for(const [a,b] of [[cx-8,cx-2.4],[cx+2.4,cx+8]])patch(a,b,z0-4,z0,(x,z)=>lerp(natural(x,z),base,Math.max(0,(z-z0+4)/4)),paving,'clinic-front-court-'+a,.65);
  function wall(x,z,W,D,h,id,m=cream,y=base+h/2){box(x,y,z,W,h,D,m,id);}
  wall(cx,z1-.18,w,.36,wallH,'clinic-back');wall(x0+.18,cz,.36,d,wallH,'clinic-west');wall(x1-.18,cz,.36,d,wallH,'clinic-east');
  for(const s of [-1,1]){
   const x=cx+s*(2.35+(w/2-2.35)/2),width=w/2-2.35;
   wall(x,z0+.16,width,.32,wallH,'clinic-front-side-'+s,cream);
   // Deep trim and horizontal windows on the entry wings, no fake doorway.
   box(x,base+1.42,z0-.023,width-.48,1.56,.045,glass);box(x,base+.58,z0-.18,width-.31,.18,.42,stone);
   for(let j=0;j<4;j++)box(x-width*.37+j*width*.24,base+1.42,z0-.065,.13,1.60,.16,metal);
   box(cx+s*2.30,base+1.85,z0-.05,.26,3.65,.30,stone);
  }
  wall(cx,z0+.16,4.70,.32,1.05,'clinic-door-header',teal,base+3.375);
  box(cx,base+2.92,z0-.09,4.72,.18,.23,stone); // 4.15m actual clearance
  // Roof parapet and an architectural canopy, not a plain cuboid.
  box(cx,base+wallH+.15,cz,w+.35,.30,d+.35,stone,'clinic-roof','transport-deck');box(cx,base+wallH+.43,cz,w+.75,.26,d+.75,teal);
  for(const s of [-1,1]){box(cx+s*(w/2-.1),base+wallH+.76,cz,.22,.46,d+.12,cream);box(cx,base+wallH+.76,cz+s*(d/2-.1),w,.46,.22,cream);}
  box(cx,base+3.11,z0-2.35,7.35,.30,4.9,wood,'clinic-canopy','transport-deck');box(cx,base+3.34,z0-2.35,7.60,.15,5.15,teal);
  for(const s of [-1,1]){const x=cx+s*3.48;box(x,base+1.44,z0-4.45,.23,2.86,.23,stone,'clinic-portico-'+s);box(x,base+.17,z0-4.45,.51,.28,.51,stone);}
  sign('CEDAR COMMUNITY CLINIC','PUBLIC RECEPTION  /  HEALTH & WELLBEING',cx,base+4.05,z0-.58,11.9,1.05,Math.PI);
  // Teal plus marks: original fictional wayfinding, not the Red Cross.
  for(const s of [-1,1]){const x=cx+s*9.1;box(x,base+3.03,z0-.05,.88,.24,.08,teal);box(x,base+3.03,z0-.05,.24,.88,.08,teal);}
  // Physically walkable reception from north through a broad door opening.
  box(cx,base+.48,cz+4.6,6.40,.94,1.18,wood,'clinic-reception-counter');box(cx,base+1.01,cz+4.6,6.65,.12,1.36,stone);
  for(let i=-4;i<=4;i++)box(cx+i*.63,base+.48,cz+4.00,.09,.92,.08,teal);
  box(cx,base+2.25,cz+8.10,8.7,2.2,.14,teal);for(let k=-8;k<=8;k++)box(cx+k*.46,base+2.25,cz+7.99,.09,2.05,.075,wood);sign('WELCOME','COMMUNITY INFORMATION DESK',cx,base+2.34,cz+7.94,6.9,1.1,Math.PI);
  for(const x of [cx-1.55,cx+1.55]){box(x,base+1.18,cz+4.66,.58,.20,.31,metal);box(x,base+1.36,cz+4.66,.09,.39,.12,metal);box(x,base+1.58,cz+4.68,.78,.46,.095,dark);box(x,base+1.58,cz+4.73,.67,.35,.02,glass);box(x,base+1.12,cz+4.29,.57,.033,.18,metal);}
  box(cx,base+.077,cz-1.8,3.1,.015,8.1,teal);for(const s of [-1,1])box(cx+s*1.50,base+.087,cz-1.8,.055,.012,8.1,stone);
  for(const s of [-1,1]){
   const x=cx+s*7.4;
   for(const z of [cz-3.8,cz-.8]){box(x,base+.42,z,2.45,.58,.84,wood,'clinic-waiting-seat-'+s+'-'+z);box(x,base+.77,z+.33,2.42,.54,.16,teal);}
   box(cx+s*9.4,base+.6,cz+4.5,1.05,1.16,1.05,stone,'clinic-side-cabinet-'+s);
   // Layered acoustic cladding, opaque walls behind the visible panels.
   for(let i=0;i<8;i++)box(cx+s*10.78,base+1.8,cz-6+i*1.2,.10,2.52,.17,wood);
   cyl(cx+s*4.5,base+.32,cz-5.5,.32,.26,.64,terracotta,12,'clinic-planter-'+s);
   for(let j=0;j<5;j++)part(new T.IcosahedronGeometry(.32,1),leaf,cx+s*4.5+.15*Math.sin(j*2),base+.90+.12*Math.cos(j*3),cz-5.5+.15*Math.cos(j*2));
  }
  for(const z of [cz-4,cz,cz+4])for(const x of [cx-4.5,cx+4.5])box(x,base+3.79,z,1.95,.085,.34,light);
  interactions.push({id:'cedar-clinic-help',name:'Cedar Community Clinic',text:'Fictional community reception. Ask about town facilities or view the local community noticeboard.',x:cx,y:base,z:cz+2.5,range:3.2});
  // CENTRAL PARK: natural contours, connected gravel paths, a planted
  // circular island, benches and real tree-trunk obstacle envelopes.
  const px=park.x,pz=park.z;
  pathLink(px,3.2,-1234.6,-1220,roadY(px,-1234.6),natural(px,-1220),'park-north-link');
  pathLink(px,3.2,-1165.4,-1180,roadY(px,-1165.4),natural(px,-1180),'park-south-link');
  patch(px-1.6,px+1.6,pz-20,pz+20,natural,paving,'park-central-path',1.0);
  for(const [a,b] of [[px-19,px-1.6],[px+1.6,px+19]])patch(a,b,pz-1.65,pz+1.65,natural,paving,'park-cross-path-'+a,1);
  for(const [i,[dx,dz]] of [[-12,-12],[12,-12],[-12,12],[12,12]].entries()){
   const x=px+dx,z=pz+dz,y=yAt(x,z),r=3.2;
   // Irregular raised shallow bed edge, not a floating lawn platform.
   for(let j=0;j<18;j++){const a=j*Math.PI/9,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r,Y=yAt(X,Z);part(new T.BoxGeometry(.30,.28,.95),stone,X,Y+.12,Z,0,-a,0);}
   for(let j=0;j<24;j++){const a=j*2.399,r0=.65+1.9*((j%5)/5),X=x+Math.cos(a)*r0,Z=z+Math.sin(a)*r0,Y=yAt(X,Z);part(new T.IcosahedronGeometry(.30+(j%3)*.07,1),j%5?leaf:flower,X,Y+.20,Z,0,j*.63,0);}
   treeSites.push({id:'cedar-park-tree-'+i,x:x-X,y,z:z-Z,kind:'broadleaf',scale:.66+(i%3)*.10,yaw:i*1.25});solid(x,y+3.8,z,.55,7.6,.55,'park-tree-'+i);
  }
  for(const [i,[a,b]] of [[-5,-8],[5,-8],[-5,8],[5,8],[-14,-3],[14,3]].entries())bench(px+a,pz+b,0,'park-bench-'+i);
  for(const [i,[a,b]] of [[-3,-17],[3,17],[-17,-3],[17,3]].entries())lamp(px+a,pz+b,'park-lamp-'+i);
  // Central planting marker alongside the path; actual seat-height stone rim.
  for(const [i,[dx,dz]] of [[-16,-5],[16,-5],[-16,7],[16,7]].entries()){const x=px+dx,z=pz+dz,y=yAt(x,z);treeSites.push({id:'cedar-park-edge-'+i,x:x-X,y,z:z-Z,kind:'broadleaf',scale:.60+i*.055,yaw:i*1.95});solid(x,y+3.65,z,.44,7.3,.44,'park-edge-tree-'+i);}
  const gardenY=yAt(px+8,pz-6);cyl(px+8,gardenY+.21,pz-6,2.0,2.05,.42,stone,24,'park-planter');cyl(px+8,gardenY+.44,pz-6,1.78,1.78,.05,grass,24);
  for(let k=0;k<16;k++){const a=k*2.399;part(new T.IcosahedronGeometry(.26,1),k%3?leaf:flower,px+8+Math.sin(a)*(k%5)*.33,gardenY+.61,pz-6+Math.cos(a)*(k%5)*.33,0,a,0);}
  sign('CEDAR CENTRAL PARK','PUBLIC GARDEN  /  OPEN WALKWAYS',px-6,yAt(px-6,pz-17)+1.65,pz-17,5.0,1.0,Math.PI);box(px-8.2,yAt(px-8.2,pz-17)+.74,pz-17,.10,1.48,.14,metal,'park-signpost');
  interactions.push({id:'cedar-park-information',name:'Cedar Central Park',text:'A quiet public green space with connected footpaths and shaded seats.',x:px-3,y:yAt(px-3,pz-16),z:pz-16,range:2.8});
  // Original outdoor community step courtyard, contiguous with the existing
  // central park footpath. All floor triangles follow the surveyed grade.
  const dance=CEDAR_FOLK_STAGE,stageMat=mat('#8d5639',.82,0,villaMaterialMaps(fin.wood,.3)),stageTrim=mat('#e4b65b',.85),stageTeal=mat('#355c54',.78);
  patch(dance.minX,dance.maxX,dance.minZ,dance.maxZ,natural,stageMat,'park-step-courtyard',.55);
  patch(px+1.6,dance.minX,dance.z-.95,dance.z+.95,natural,paving,'park-step-access',.5);
  for(const x of [dance.minX+.17,dance.maxX-.17])patch(x-.06,x+.06,dance.minZ+.15,dance.maxZ-.15,(x,z)=>natural(x,z)+.012,stageTrim,'park-stage-edge-'+x,.55,false);
  for(const z of [dance.minZ+.18,dance.maxZ-.18])patch(dance.minX+.16,dance.maxX-.16,z-.06,z+.06,(x,z)=>natural(x,z)+.012,stageTrim,'park-stage-edge-'+z,.55,false);
  // Two distinct inlaid step squares, no collision geometry in the footway.
  for(const x of [dance.x-.83,dance.x+.83])patch(x-.57,x+.57,dance.z-.62,dance.z+.54,(x,z)=>natural(x,z)+.014,stageTeal,'park-step-square-'+x,.28,false);
  const archZ=dance.minZ-.24;
  for(const x of [dance.minX+.15,dance.maxX-.15]){const y=yAt(x,archZ);box(x,y+1.65,archZ,.19,3.3,.22,wood,'park-folk-post-'+x);box(x,y+.24,archZ,.52,.48,.52,stone);}
  const archY=Math.max(yAt(dance.minX,archZ),yAt(dance.maxX,archZ))+3.28;
  box(dance.x,archY,archZ,dance.maxX-dance.minX,.24,.27,wood);sign('CEDAR COURTYARD STEPS','COMMUNITY DANCE  /  WALK ONTO THE MARKED FLOOR',dance.x,archY-.36,archZ+.12,5.20,.72,0,'#355c54');
  for(let i=0;i<13;i++){const x=dance.minX+.2+i*.45,y=archY-.73-.28*Math.sin(i*Math.PI/12);box(x,y,archZ,.045,.40,.045,metal);part(new T.SphereGeometry(.065,8,5),light,x,y-.24,archZ);for(let j=0;j<3;j++)box(x,archY-.1-j*.11,archZ+.09,.18,.08,.026,[stageTrim,terracotta,stageTeal][(i+j)%3]);}
  // MARKET: four walk-up stalls face a real open central aisle, with roof
  // framing, readable product signs, display shelving, crates and produce.
  const mx=market.x,mz=market.z;
  pathLink(mx,4.4,-1154.6,mz-18,roadY(mx,-1154.6),natural(mx,mz-18),'market-north-link');
  patch(mx-17,mx+17,mz-18,mz+18,natural,paving,'market-plaza',1.25);
  for(const [i,[dx,dz,label,sub,col]] of [[-9,-9,'FRESH PRODUCE','ORCHARD & GARDEN',terracotta],[9,-9,'BAKERY','DAILY BREAD',blue],[-9,8,'CHAI & SNACKS','LOCAL CAFE',teal],[9,8,'CRAFTS','LOCAL MAKERS',warm]].entries()){
   const x=mx+dx,z=mz+dz,y=Math.max(...[-3,0,3].flatMap(a=>[-2.8,0,2.8].map(b=>yAt(x+a,z+b))))+.06;
   slab(x-3,x+3,z-2.8,z+2.8,y,stone,'market-kiosk-floor-'+i,Math.min(y-.20,yAt(x,z)-.05));
   box(x,y+1.37,z+2.65,5.8,2.70,.25,wood,'market-back-'+i);box(x,y+1.37,z-2.65,5.8,2.70,.25,wood,'market-window-'+i);box(x,y+1.73,z-2.81,4.85,1.26,.055,glass);for(let k=-2;k<=2;k++)box(x+k*.99,y+1.73,z-2.85,.10,1.34,.12,metal);box(x,y+.86,z-2.84,5.20,.15,.24,stone);
   for(const s of [-1,1])for(const t of [-1,1])box(x+s*2.8,y+1.53,z+t*2.7,.14,3.05,.14,metal,'market-post-'+i+s+t);
   box(x,y+3.02,z,6.4,.20,6.3,col,'market-roof-'+i,'transport-deck');box(x,y+3.24,z,6.6,.16,6.45,warm);
   const front=x-Math.sign(dx)*2.8;box(front,y+.55,z,.70,1.02,4.7,wood,'market-counter-'+i);box(front,y+1.09,z,.92,.10,4.9,stone);
   for(let j=-3;j<=3;j++){box(front,y+1.19,z+j*.60,.67,.18,.55,terracotta);for(let k=0;k<3;k++)part(new T.IcosahedronGeometry(.13,1),[red,flower,leaf][(i+k+j+24)%3],front+(k%2-.5)*.17,y+1.34,z+j*.6+(k-1)*.14);}
   for(let j=0;j<6;j++)box(x,y+2.86,z-2.68+j*1.08,6.4,.14,.50,j%2?col:warm);
   sign(label,sub,front-Math.sign(dx)*.16,y+2.48,z,4.80,.73,Math.sign(dx)*-Math.PI/2);
  }
  sign('CEDAR MARKET','OPEN AIR COMMUNITY MARKET',mx, yAt(mx,mz-15)+2.75,mz-15,7.6,1.1,Math.PI);for(const s of [-1,1])box(mx+s*3.68,yAt(mx+s*3.68,mz-15)+1.43,mz-15,.18,2.86,.18,metal,'market-signpost-'+s);
  for(const [i,[a,b]] of [[-3,-15],[3,15],[-15,0],[15,0]].entries())lamp(mx+a,mz+b,'market-lamp-'+i);
  interactions.push({id:'cedar-market-info',name:'Cedar Market',text:'Four original walk-up stalls: fresh produce, bakery, chai and local crafts. Explore the central pedestrian market aisle.',x:mx,y:yAt(mx,mz),z:mz,range:3.2});
  // BUS STOP: covered recess remains off the physical sidewalk/road.
  const bx=bus.x,bz=bus.z,by=yAt(bx,bz)+.045;pathLink(bx,3.0,-1154.6,bz-1.42,roadY(bx,-1154.6),natural(bx,bz-1.42),'bus-sidewalk-link');patch(bx-3,bx+3,bz-1.42,bz+1.42,natural,paving,'bus-waiting-forecourt',.55);
  for(const x of [bx-2.65,bx+2.65])for(const z of [bz-.78,bz+.77]){const y=yAt(x,z);box(x,y+1.28,z,.13,2.56,.13,metal,'bus-column-'+x+'-'+z);}
  box(bx,by+2.63,bz,5.8,.18,2.14,teal,'bus-roof','transport-deck');box(bx,by+1.45,bz+.84,5.28,1.88,.09,glass,'bus-back-panel');
  box(bx,by+.48,bz+.36,3.78,.14,.46,wood,'bus-seat');box(bx-1.5,by+.23,bz+.36,.10,.45,.41,metal);box(bx+1.5,by+.23,bz+.36,.10,.45,.41,metal);
  sign('CEDAR JUNCTION','BUS STOP  /  WAITING SHELTER',bx,by+2.82,bz-.93,5.4,.65,Math.PI);
  interactions.push({id:'cedar-bus-information',name:'Cedar Junction Bus Stop',text:'Public roadside waiting shelter. Use the connected town streets and existing transit routes to continue exploring.',x:bx,y:by,z:bz-.75,range:2.6});
  for(const [m,gs] of batches){const g=mergeGeometries(gs,false);gs.forEach(q=>q.dispose());if(!g)continue;g.computeBoundingSphere();const mesh=new T.Mesh(g,m);mesh.name='Cedar civic material '+m.uuid.slice(0,8);mesh.castShadow=quality!=='low';mesh.receiveShadow=true;root.add(mesh);manualMeshes.push(mesh);}
  const vegetation=treeSites.length?createForestVegetation(root,treeSites,{tier:quality}):null;
  active={mats,textures,floors,solids,signs,interactions,vegetation,manualMeshes,cast:null,people:[]};stats.loaded=true;stats.solids=solids.length;stats.floors=floors.length;stats.signs=signs.length;stats.parkTrees=treeSites.length;stats.marketStalls=4;stats.clinicRooms=1;
 }
 function calculate(){let draws=0,triangles=0;root.traverse(o=>{if(o.isMesh&&o.visible){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});stats.draws=draws;stats.triangles=triangles;}
 function unload(){if(!active)return;const a=active;releaseDanceCast(a);active=null;a.vegetation?.dispose();for(const o of a.manualMeshes){o.geometry.dispose();o.removeFromParent();}a.mats.forEach(m=>m.dispose());a.textures.forEach(t=>t.dispose());Object.assign(stats,{loaded:false,draws:0,triangles:0,solids:0,floors:0,signs:0,parkTrees:0,marketStalls:0,clinicRooms:0});}
 function releaseDanceCast(a){a.cast?.dispose();a.cast=null;for(const o of a.people)o.removeFromParent();a.people=[];}
 function updateDance(p,t=0,round=null,reduced=false){if(!active)return;const d=CEDAR_FOLK_STAGE,dy=(p.y??0)-profile.heightAt(p.x,p.z);if(Math.hypot(p.x-d.x,p.z-d.z)>(active.cast?35:24)||dy>18){if(active.cast)releaseDanceCast(active);return;}if(!active.cast){for(const [x,z,variant] of [[d.x-1.8,d.minZ+1.3,'performer'],[d.x+1.8,d.minZ+1.3,'photographer']]){const o=makePerson(variant);o.position.set(x-X,profile.heightAt(x,z)+.08,z-Z);o.rotation.y=Math.PI;root.add(o);active.people.push(o);}active.cast=createLicensedDanceCast(active.people,active.people);}active.cast.update(t,round,reduced);}
 function danceContext(p){const d=CEDAR_FOLK_STAGE;if(!active||!inside(p.x,p.z,d,-.38)||Math.abs(p.y-profile.heightAt(p.x,p.z))>1.4)return null;return{...d,y:profile.heightAt(d.x,d.z)+.075,range:3.2,type:'dance',label:'Join courtyard steps'};}
 function update(p){if(closed||!site)return false;const d=Math.hypot(p.x-780,p.z+1170),ready=Object.values(site.sites).every(q=>physicalTileAt(q.x,q.z));if(d>(active?285:240)||!ready){unload();return false;}
  if(!active){
   const overlap=(a,b)=>a.minX<b.maxX+.14&&a.maxX>b.minX-.14&&a.minZ<b.maxZ+.14&&a.maxZ>b.minZ-.14;
   if(Object.values(site.sites).some(q=>(nearObstacles(q.x,q.z,32)||[]).some(b=>overlap(q.bounds,b))))return false;
   mount();
  }
  active.vegetation?.update({x:p.x-X,y:p.y,z:p.z-Z},quality,{height:Math.max(0,(p.y??profile.heightAt(p.x,p.z)+2)-profile.heightAt(p.x,p.z))});calculate();return true;
 }
 function floorAt(x,z,opts={}){if(!active)return null;let best=-Infinity,id;for(const f of active.floors){if(!inside(x,z,f))continue;const y=f.y(x,z);if(y>best){best=y;id=f.id;}}if(!Number.isFinite(best)||Number.isFinite(opts.priorY)&&Math.abs(opts.priorY-best)>.77||Number.isFinite(opts.spawnFromY)&&best>opts.spawnFromY+.15)return null;return {y:best,kind:'cedar-civic',id};}
 function near(x,z,r=12){return active?active.solids.filter(b=>x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ):[];}
 function interactionAt(p,r=3.2){if(!active)return null;return active.interactions.filter(o=>Math.hypot(o.x-p.x,o.z-p.z)<=Math.min(r,o.range)&&Math.abs(o.y-p.y)<2.2).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]??null;}
 return {root,site,stats,update,setTier(t){quality=t;if(active){active.vegetation?.setTier(t);for(const o of active.manualMeshes)o.castShadow=t!=='low';}},floorAt,nearObstacles:near,interactionAt,danceContext,updateDance,danceStats:()=>active?.cast?.stats()||{licensed:0,activeRig:0,poses:0},dispose(){closed=true;unload();root.removeFromParent();}};
}
