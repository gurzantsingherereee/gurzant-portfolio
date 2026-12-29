// Original fictional woodland residence, procedural geometry + materials only.
// All coordinates are local metres on the surveyed 22 x 24m dry cabin pad.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {orientedPlacementBox} from './organic-placement.js';
export const FOREST_CABIN_FOOTPRINT=Object.freeze({minX:-11,maxX:11,minZ:-12,maxZ:12,front:'positive-z'});
const hash=(x,y)=>{const q=Math.sin(x*127.1+y*311.7)*43758.5453;return q-Math.floor(q)};
function tex(kind){
 const n=128,data=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i/n,v=j/n,r=hash(i,j);let c;
  if(kind==='wood'){
   const g=Math.sin(i*.85+2.5*Math.sin(j*.095))+Math.sin(i*.32+Math.sin(j*.047)*2.4),fine=Math.sin(i*2.7+j*.021),k=22*g+7*fine+10*r;
   c=[170+k*.38,130+k*.33,87+k*.27];
  }else if(kind==='rings'){
   const d=Math.hypot(u-.5,v-.5),g=Math.sin(d*95+Math.sin(Math.atan2(v-.5,u-.5)*5)*1.5),k=g*22+r*13;
   c=[168+k,121+k*.8,66+k*.55];
  }else if(kind==='shingle'){
   const cell=12,offset=Math.floor(j/15)%2?6:0,a=(i+offset)%cell,b=j%15,seam=a<=1||b<=1;
   const q=hash(Math.floor((i+offset)/cell),Math.floor(j/15))*20;
   const k=seam?-15:5+q+2*r;c=[38+k,43+k,43+k];
  }else{
   const a=hash(Math.floor(i/5),Math.floor(j/6));const q=32*a+26*r,small=r>.84?25:0;
   c=[109+q+small,101+q+small,75+q+small];
  }
  const k=(j*n+i)*4;for(let m=0;m<3;m++)data[k+m]=Math.max(0,Math.min(255,c[m]));data[k+3]=255;
 }
 const t=new T.DataTexture(data,n,n);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function createForestCabin(scene,site,terrain,{lite=false}={}){
 if(!site||![site.x,site.y,site.z].every(Number.isFinite))return null;
 const root=new T.Group();root.name='Original forest log cabin · fictional woodland house';root.position.set(site.x,site.y,site.z);scene.add(root);
 const logs=tex('wood'),rings=tex('rings'),shingles=tex('shingle'),earth=tex('earth');shingles.repeat.set(2.5,2.2);
 const ownedTextures=[logs,rings,shingles,earth],materials=[],batches=new Map(),meshes=[],solids=[];
 let tier=lite?'low':'high',disposed=false;
 const mat=(color,roughness=.8,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness,metalness:0,...extra});materials.push(m);return m};
 const bark=mat('#d1aa7e',.84,{map:logs}),barkDark=mat('#ad8765',.9,{map:logs}),cut=mat('#d6b386',.81,{map:rings}),trim=mat('#623e29',.9,{map:logs}),floorMat=mat('#c6a078',.87,{map:logs}),roof=mat('#9da5a2',.94,{map:shingles}),roofTrim=mat('#333a37'),stone=mat('#888477',.97),stoneDark=mat('#5c5c52',.98),ground=mat('#c7b399',.99,{map:earth}),glass=mat('#9cc7c3',.19,{transparent:true,opacity:.38,depthWrite:false,side:T.DoubleSide}),linen=mat('#dbc7a8',.99),fabric=mat('#526c60',.93),iron=mat('#333730',.67,{metalness:.22}),brass=mat('#b99152',.53,{metalness:.47}),lantern=mat('#ffcf8c',.46,{emissive:'#ffc26a',emissiveIntensity:.95}),leaf=mat('#4b6942'),rug=mat('#58655c'),paper=mat('#eee3c6');
 function add(g,m,x,y,z,rx=0,ry=0,rz=0){const o=new T.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.updateMatrix();const q=g.index?g.toNonIndexed():g.clone();g.dispose();q.applyMatrix4(o.matrix);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(q)}
 function solid(x,y,z,w,h,d,id,kind){const q=orientedPlacementBox(site.x+x,site.z+z,w,d,0,site.y+y-h/2,h);q.id='forest-cabin-'+id;if(kind)q.kind=kind;solids.push(q)}
 function box(x,y,z,w,h,d,m,id=null,kind=null,rx=0,rz=0){add(new T.BoxGeometry(w,h,d),m,x,y,z,rx,0,rz);if(id)solid(x,y,z,w,h,d,id,kind)}
 const floor=.30,wallTop=3.05,wallH=wallTop-floor,houseX=4.35,houseZ=3.55;
 // Visible foundation with individual rubble stones, wood subfloor and real
 // porch deck. Deck heights are exported to physical pedestrian and vehicle queries.
 box(0,.09,0,8.88,.40,7.24,stone,'foundation','transport-deck');
 box(0,.25,0,8.76,.10,7.12,floorMat,'interior-floor','transport-deck');
 box(0,.25,4.77,9.54,.10,2.50,floorMat,'porch-floor','transport-deck');
 for(let i=0;i<20;i++){const x=-4.30+i*.45;box(x,.303,0,.015,.008,7.1,trim);box(x,.303,4.76,.014,.008,2.48,trim)}
 for(const side of [-1,1])for(let j=0;j<16;j++){
  const x=-4.14+j*.55,z=side*3.62,y=.12+hash(j,side)*.09;
  const g=new T.IcosahedronGeometry(.25,1);g.scale(1.15,.63,.84);add(g,j%3?stone:stoneDark,x,y,z,0,j*.43,0);
 }
 // Rounded, alternating timber courses with cut end-grain disks. Each
 // segmented facade preserves a physical opening at its window/door.
 function logSegment(a,b,y,bound,alongX,j){
  if(b-a<.06)return;const len=b-a,r=.194,m=j%5===1?barkDark:bark;
  if(alongX){add(new T.CylinderGeometry(r,r,len,10,1,false),m,(a+b)/2,y,bound,0,0,Math.PI/2);for(const x of [a-.003,b+.003])add(new T.CircleGeometry(r*.94,12),cut,x,y,bound,0,Math.PI*(x<a?-.5:.5),0)}
  else{add(new T.CylinderGeometry(r,r,len,10,1,false),m,bound,y,(a+b)/2,Math.PI/2,0,0);for(const z of [a-.003,b+.003])add(new T.CircleGeometry(r*.94,12),cut,bound,y,z,0,z<a?Math.PI:0,0)}
 }
 const holesFront=[[-.83,.83,0,2.39],[-3.30,-1.75,.98,2.29],[1.75,3.30,.98,2.29]],holesBack=[[-2.90,-1.44,1.02,2.26],[1.40,2.86,1.02,2.26]],holesSide=[[-1.58,.06,.98,2.29]];
 function wall(bound,alongX,limit,holes,id){
  const n=8,step=wallH/n;
  for(let j=0;j<n;j++){const y=floor+(j+.5)*step,over=j%2===0?.19:.06;let segments=[[-limit-over,limit+over]];
   for(const [a,b,lo,hi] of holes){if(y-floor+step/2<lo||y-floor-step/2>hi)continue;segments=segments.flatMap(([x,z])=>b<=x||a>=z?[[x,z]]:[[x,Math.max(x,a)],[Math.min(z,b),z]].filter(([v,w])=>w-v>.06))}
   for(const [a,b] of segments)logSegment(a,b,y,bound,alongX,j);
  }
  const endpoints=[-limit,...holes.flatMap(q=>q.slice(0,2)),limit].sort((a,b)=>a-b);
  for(let i=0;i<endpoints.length-1;i++){const a=endpoints[i],b=endpoints[i+1],mid=(a+b)/2,opening=holes.find(q=>mid>q[0]&&mid<q[1]);
   const block=(y0,y1,suffix)=>{if(y1<=y0+.001)return;if(alongX)solid(mid,(y0+y1)/2,bound,b-a,y1-y0,.38,id+'-'+i+suffix);else solid(bound,(y0+y1)/2,mid,.38,y1-y0,b-a,id+'-'+i+suffix)};
   if(!opening)block(floor,wallTop,'solid');else{block(floor,floor+opening[2],'lower');block(floor+opening[3],wallTop,'upper');if(opening[2]>0){if(alongX)solid(mid,floor+(opening[2]+opening[3])/2,bound,b-a,opening[3]-opening[2],.12,id+'-glass-'+i);else solid(bound,floor+(opening[2]+opening[3])/2,mid,.12,opening[3]-opening[2],b-a,id+'-glass-'+i)}}
  }
 }
 wall(houseZ,true,houseX,holesFront,'front');wall(-houseZ,true,houseX,holesBack,'back');wall(-houseX,false,houseZ,holesSide,'west');wall(houseX,false,houseZ,holesSide,'east');
 function window(bound,alongX,a,b,lo,hi){
  const cx=(a+b)/2,cy=floor+(lo+hi)/2,w=b-a,h=hi-lo;
  const bl=(u,y,wu,hh,dep,m)=>alongX?box(u,y,bound,wu,hh,dep,m):box(bound,y,u,dep,hh,wu,m);
  bl(cx,cy,w,h,.04,glass);
  const course=wallH/8,missLow=Math.floor(lo/course)*course,missHigh=Math.ceil(hi/course)*course;
  if(lo>missLow+.005)bl(cx,floor+(missLow+lo)/2,w+.07,lo-missLow,.35,barkDark);
  if(missHigh>hi+.005)bl(cx,floor+(missHigh+hi)/2,w+.07,missHigh-hi,.35,barkDark);
  for(const u of [a,cx,b])bl(u,cy,.085,h+.18,.13,trim);
  for(const y of [floor+lo,cy,floor+hi])bl(cx,y,w+.15,.085,.13,trim);
  bl(cx,floor+lo-.10,w+.24,.085,.41,barkDark);
  // Soft inner curtains behind the actual glazing, leave central glass.
  for(const u of [a+.18,b-.18])bl(u,cy,.24,h-.16,.05,linen);
 }
 for(const q of holesFront.slice(1))window(houseZ,true,...q);for(const q of holesBack)window(-houseZ,true,...q);for(const x of [-houseX,houseX])window(x,false,...holesSide[0]);
 // Door is visibly parked open against the wall; the center passage is free.
 for(const x of [-.86,.86])box(x,1.52,houseZ,.12,2.44,.23,trim);
 box(0,2.70,houseZ,1.86,.14,.24,trim);box(-1.52,1.49,houseZ-.15,1.12,2.28,.13,trim,'ajar-door-leaf');
 for(let i=0;i<5;i++)box(-1.98+i*.22,1.49,houseZ-.075,.045,2.16,.032,bark);box(-1.11,1.27,houseZ-.06,.08,.14,.09,brass);
 // Steep twin charcoal roof slopes; textured shingle rectangles tile the
 // geometry at real scale. A filled gable under each slope blocks the air.
 const ridge=5.32,half=4.77,edgeY=2.96,rise=ridge-edgeY,len=Math.hypot(half,rise),angle=Math.atan2(rise,half);
 for(const s of [-1,1]){
  const x=s*half/2,y=(ridge+edgeY)/2;
  box(x,y,0,len,.22,8.26,roof,null,null,0,-s*angle);
  for(const z of [-4.14,4.14])box(x,y-.05,z,len+.13,.20,.15,roofTrim,null,null,0,-s*angle);
  box(s*4.82,2.96,0,.16,.23,8.37,roofTrim);
  // Conservatively use a stepped sloped roof collider rather than a giant
  // volume extending beyond the shape or through the actual interior room.
  for(let j=0;j<12;j++){const w=half/12,xx=s*(j+.5)*w,top=ridge-rise*(j/12);solid(xx,top-.13,0,w,.28+rise/12,8.26,'sloped-roof-'+s+'-'+j);}
 }
 box(0,ridge+.10,0,.24,.28,8.38,roofTrim);
 for(const z of [-houseZ,houseZ]){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-4.35,wallTop,0,4.35,wallTop,0,0,ridge-.10,0,0,ridge-.10,0,4.35,wallTop,0,-4.35,wallTop,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1,.5,1,1,0,0,0],2));g.computeVertexNormals();add(g,barkDark,0,0,z-Math.sign(z)*.135);
  for(let j=0;j<7;j++){const y=wallTop+(j+.5)*(ridge-wallTop)/7,lim=Math.max(0,houseX*(1-(y-wallTop+.13)/(ridge-wallTop))-.14);if(lim>.05){logSegment(-lim,lim,y,z,true,j);solid(0,y,z,2*lim,(ridge-wallTop)/7,.39,'gable-'+z+'-'+j)}}
  box(0,3.23,z+.04*Math.sign(z),1.25,.18,.13,trim);
 }
 // Rustic roof treatment: timber rafter ends, porch lean-to and roof gutter.
 const porchCenter=4.88,porchSlope=.10;
 box(0,2.86,porchCenter,9.65,.16,2.89,roof,null,null,porchSlope);
 // Six tight world-space strip AABBs follow the real rotated roof
 // instead of a tall bounding block that would seal the open veranda.
 // Apply precisely the same X rotation as the visible box above.
 for(let j=0;j<6;j++){
  const a=-2.89/2+j*2.89/6,b=a+2.89/6,ys=[],zs=[];
  for(const y of [-.08,.08])for(const z of [a,b]){
   ys.push(2.86+y*Math.cos(porchSlope)-z*Math.sin(porchSlope));
   zs.push(porchCenter+y*Math.sin(porchSlope)+z*Math.cos(porchSlope));
  }
  const y0=Math.min(...ys),y1=Math.max(...ys),z0=Math.min(...zs),z1=Math.max(...zs);
  solid(0,(y0+y1)/2,(z0+z1)/2,9.65,y1-y0,z1-z0,'porch-roof-'+j);
 }
 box(0,2.69,6.31,9.72,.16,.14,roofTrim,'porch-gutter');
 for(const x of [-4.38,-1.55,1.55,4.38]){
  box(x,1.50,5.92,.19,2.40,.19,trim,'porch-post-'+x);
  box(x,2.48,5.92,.35,.11,.35,barkDark);
 }
 for(let i=0;i<10;i++)box(-4.47+i*.99,2.80,4.81,.09,.12,2.90,trim,null,null,porchSlope);
 for(const s of [-1,1]){
  for(let x=1.42;x<=4.50;x+=.42){box(s*x,.72,6.03,.078,.82,.078,trim);}
  box(s*2.95,1.13,6.03,3.11,.095,.12,trim,'porch-rail-front-'+s);
  box(s*4.55,1.13,4.80,.12,.095,2.45,trim,'porch-rail-side-'+s);
  for(let z=3.78;z<5.95;z+=.43)box(s*4.55,.72,z,.075,.82,.075,trim);
  solid(s*2.95,.72,6.03,3.11,.86,.12,'porch-rail-block-'+s);
  solid(s*4.55,.72,4.80,.12,.86,2.45,'porch-side-block-'+s);
 }
 const porchEnd=6.02,stepWidth=2.66,stepLength=.42;const stairBase=terrain.heightAt(site.x,site.z+7.1)-site.y;const stairBottom=Math.min(.10,stairBase),stairRise=(floor-stairBottom)/3,stair=[];
 for(let j=0;j<3;j++){const center=porchEnd+(j+.5)*stepLength,top=floor-(j+1)*stairRise;stair.push({minZ:center-stepLength/2,maxZ:center+stepLength/2,top});const bottom=Math.min(top-.08,terrain.heightAt(site.x,site.z+center)-site.y);box(0,(top+bottom)/2,center,stepWidth,top-bottom,stepLength, floorMat,'stair-'+j,'transport-deck')}
 // Furnished main common room: stone hearth, sideboard and kitchen, sofa,
 // dining area and sleeping nook. Keep an actual 1.6m central path.
 box(-2.65,.67,-2.78,2.50,.72,.78,fabric,'sofa-base');box(-2.65,1.04,-3.10,2.50,.72,.20,fabric,'sofa-back');for(const x of [-3.78,-1.52])box(x,.94,-2.78,.23,.58,.85,linen,'sofa-arm-'+x);
 box(-2.61,.305,-1.36,2.28,.012,1.68,rug);
 box(-2.68,.77,-1.43,1.20,.11,.64,barkDark,'coffee-table');for(const x of [-3.16,-2.22])for(const z of [-1.69,-1.18])box(x,.55,z,.07,.40,.07,trim);
 box(-3.20,.68,1.21,1.15,.76,1.61,linen,'armchair');box(-3.68,.98,1.21,.17,.72,1.61,linen);
 box(2.80,.73,-2.90,2.74,.86,1.22,barkDark,'kitchen-base');box(2.80,1.20,-2.90,2.80,.105,1.27,stone);
 for(const x of [1.74,2.62,3.50]){box(x,.76,-2.27,.76,.66,.035,floorMat);box(x,.97,-2.24,.18,.045,.065,brass)}
 box(3.22,1.30,-2.90,.65,.06,.62,iron);box(3.22,1.41,-3.12,.055,.27,.055,iron);
 box(2.57,.64,1.62,2.22,.60,1.98,trim,'bed');box(2.57,.99,1.62,2.15,.16,1.91,linen);box(2.57,1.12,2.25,2.03,.19,.56,fabric);box(2.57,1.18,2.59,2.22,.82,.14,trim,'bed-head');
 box(1.35,.73,-.25,.64,.66,.55,trim,'bedside-table');box(1.35,1.10,-.25,.64,.10,.55,trim);
 // A real stone fireplace with a dark inset and layered chimney, no smoke
 // simulation or flame pass. Warm orange ember and visible stacked logs.
 box(-.53,.99,-3.07,1.22,1.37,.84,stone,'hearth');box(-.53,1.67,-3.00,1.53,.13,.99,trim);box(-.53,.71,-2.635,.66,.66,.05,iron);
 box(-.53,.48,-2.59,.47,.11,.16,lantern);
 for(let k=0;k<8;k++){const xx=-1.1+(k%4)*.31,yy=.47+Math.floor(k/4)*.35;box(xx,yy,-2.59,.28,.25,.09,k%3?stone:stoneDark)}
 box(-.53,3.70,-3.02,.72,4.43,.73,stone,'chimney');box(-.53,5.96,-3.02,.87,.19,.85,stoneDark);
 // Porch bench, picnic log and two actual glazed wall lanterns.
 box(-3.04,.76,4.49,1.88,.14,.68,barkDark,'bench');box(-3.04,1.04,4.16,1.88,.43,.11,trim);
 for(const x of [-3.78,-2.30])box(x,.49,4.49,.12,.42,.47,trim);
 for(const x of [-1.20,1.20]){box(x,2.10,houseZ+.21,.18,.33,.15,lantern);box(x,2.28,houseZ+.21,.25,.06,.20,iron);box(x,1.92,houseZ+.21,.25,.06,.20,iron)}
 // Cut firewood stack under a tiny covered bay with actual horizontal logs.
 for(let row=0;row<4;row++)for(let j=0;j<5-row;j++){const x=-6.28+j*.34+row*.17,y=.18+row*.28,z=-1.65;add(new T.CylinderGeometry(.16,.16,.96,9),j%2?bark:barkDark,x,y,z,Math.PI/2,0,0);add(new T.CircleGeometry(.149,12),cut,x,y,z+.483)}
 solid(-5.62,.64,-1.65,2.03,1.28,1.08,'wood-pile');
 // Grounded individual site stones and foliage at the rear. No trees or
 // private roads generated here; the shared forest planner reserves this pad.
 for(let j=0;j<12;j++){
  const x=-8.7+hash(j,51)*2.1,z=-8.5+hash(j,73)*6.5,r=.22+hash(j,91)*.32,y=terrain.heightAt(site.x+x,site.z+z)-site.y;
  const g=new T.IcosahedronGeometry(r,1);g.scale(1.25,.73,.88);add(g,j%3?stone:stoneDark,x,y+r*.28,z,0,j*.92,0);
  if(j%3===0)solid(x,y+r*.24,z,r*2,.49,r*1.6,'yard-rock-'+j)
 }
 // Dirt/gravel arrival and parking patch draped on exact terrain triangles.
 // This is an actual dry ground overlay, not an invented raised platform.
 function patch(name,x0,x1,z0,z1){const step=.85,nx=Math.ceil((x1-x0)/step),nz=Math.ceil((z1-z0)/step),verts=[],uv=[],idx=[];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz;verts.push(x,terrain.heightAt(site.x+x,site.z+z)-site.y+.022,z);uv.push(x/3,z/3)}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;idx.push(a,b,a+1,a+1,b,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const mesh=new T.Mesh(g,ground);mesh.name=name;mesh.receiveShadow=!lite;root.add(mesh);meshes.push(mesh);
 }
 patch('Forest cabin · pedestrian arrival',-2,2,7.30,10.25);patch('Forest cabin · gravel parking',5.15,10.50,2.70,10.25);patch('Forest cabin · open approach',2,5.15,7.25,10.25);
 for(const [m,gs] of batches){const g=mergeGeometries(gs);gs.forEach(v=>v.dispose());const mesh=new T.Mesh(g,m);mesh.castShadow=!lite&&!m.transparent;mesh.receiveShadow=!lite;root.add(mesh);meshes.push(mesh)}
 const inside=new T.PointLight('#ffcf88',0,7.4,2);inside.position.set(-.5,2.42,.3);inside.castShadow=false;root.add(inside);inside.visible=false;
 const entrance={id:'forest-cabin-entrance',name:'Forest Cabin',x:site.x,z:site.z+7.50,y:terrain.heightAt(site.x,site.z+7.50)};
 const parking={x:site.x+7.85,z:site.z+6.60,y:terrain.heightAt(site.x+7.85,site.z+6.60),w:5.35,d:7.55};
 root.userData={fictional:true,site,entrance,parking};
 function walkSurface(x,z,opts={}){const wx=x-site.x,wz=z-site.z,prior=opts.priorY,spawn=opts.spawnFromY;
  const offer=(local,kind)=>{const top=site.y+local;return (!Number.isFinite(prior)||Math.abs(prior-top)<.43)&&(!Number.isFinite(spawn)||spawn>=top-.025)?{y:top,kind}:null};
  if(Math.abs(wx)<4.26&&Math.abs(wz)<3.53)return offer(floor,'forest cabin floor');
  if(Math.abs(wx)<4.68&&wz>=3.51&&wz<=6.02)return offer(floor,'forest cabin porch');
  if(Math.abs(wx)<stepWidth*.5){for(const s of stair){if(wz>=s.minZ&&wz<=s.maxZ)return offer(s.top,'forest cabin steps')}}
  return null;
 }
 function update(p,t,time='sunset'){if(disposed)return;const d=Math.hypot(p.x-site.x,p.z-site.z);root.visible=d<200;inside.visible=d<32&&p.y<(site.y+25)&&tier!=='low'&&time!=='day';inside.intensity=time==='night'?7.0:3.0;lantern.emissiveIntensity=time==='night'?2.0:time==='day'?.12:.85}
 const stats={draws:meshes.length,triangles:meshes.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0),solids:solids.length};
 return {root,site,solids,walkSurface,update,entrance,parking,stats,setTier(v){tier=v;for(const m of meshes){m.castShadow=v!=='low'&&!m.material.transparent;m.receiveShadow=v!=='low'}},dispose(){if(disposed)return;disposed=true;root.removeFromParent();meshes.forEach(m=>m.geometry.dispose());materials.forEach(m=>m.dispose());ownedTextures.forEach(t=>t.dispose());inside.dispose()}};
}
