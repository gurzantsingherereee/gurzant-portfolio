// Original fictional seaside residence: open portico, glazed living rooms,
// terraces and waterfront dock. No real address, family or property claim.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createLuxuryYacht} from './luxury-yacht.js';
import {createFleetVisuals} from './vehicle-assets.js';
import {FLEET_BODY_BOUNDS} from './fleet-visuals.js';
import {createGreeneryLayer} from './greenery.js';
import {orientedPlacementBox} from './organic-placement.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rampY=(r,x)=>{const f=clamp((x-r.x0)/(r.x1-r.x0),0,1);return r.y0+(r.y1-r.y0)*f*f*(3-2*f)};
const hash=(x,y)=>{const t=Math.sin(x*127.1+y*311.7)*43758.5453;return t-Math.floor(t)};
function materialTexture(wood){
 const n=128,a=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const q=(y*n+x)*4,noise=hash(x,y),tone=wood?175+33*Math.sin(x*.71+2.4*Math.sin(y*.023))+18*Math.sin(x*.20+y*.081)+noise*16:207+19*Math.sin(x*.12+y*.08)*Math.cos(y*.17)+noise*18;
  a[q]=tone;a[q+1]=tone*(wood?.85:.97);a[q+2]=tone*(wood?.69:.91);a[q+3]=255;
 }const t=new T.DataTexture(a,n,n);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
}
function poolNormals(){
 const n=64,b=new Uint8Array(n*n*4),tau=Math.PI*2;
 for(let z=0;z<n;z++)for(let x=0;x<n;x++){
  const a=tau*(3*x+2*z)/n,c=tau*(x-4*z)/n,nx=.12*Math.cos(a)+.06*Math.cos(c),nz=.08*Math.cos(a)-.10*Math.cos(c),ny=Math.sqrt(1-nx*nx-nz*nz),i=(z*n+x)*4;b[i]=Math.round((nx*.5+.5)*255);b[i+1]=Math.round((nz*.5+.5)*255);b[i+2]=Math.round((ny*.5+.5)*255);b[i+3]=255;
 }
 const t=new T.DataTexture(b,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,2);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
}
function release(root){const gs=new Set(),ms=new Set(),ts=new Set();root?.traverse(o=>{if(o.isMesh){gs.add(o.geometry);for(const m of [].concat(o.material)){ms.add(m);for(const t of Object.values(m))if(t?.isTexture)ts.add(t)}}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());root?.removeFromParent()}
export function createCoastalVilla(scene,site,terrain,greeneryAssets,{lite=false,onMooredObstacle=()=>{}}={}){
 if(!site)return null;
 const root=new T.Group();root.name='Fictional Coastal Mansion · three-level waterfront estate';root.position.set(site.x,site.y,site.z);scene.add(root);
 const batches=new Map(),materials=[],geometries=[],solids=[],meshList=[],t1=materialTexture(false),t2=materialTexture(true),ownerTextures=[t1,t2];let disposed=false,tier=lite?'low':'high',boatStarted=false,moored=null,boatReady=Promise.resolve(false);
 const mat=(color,roughness=.84,metalness=0,params={})=>{const m=new T.MeshStandardMaterial({color,roughness,metalness,...params});materials.push(m);return m};
 const ivory=mat('#f4eadd',.74,0),warmStone=mat('#c4b39e',.91,0,{map:t1}),charcoal=mat('#242a2d',.43,.22),timber=mat('#aa7952',.62,0,{map:t2}),pavers=mat('#b7aea0',.95,0,{map:t1}),slate=mat('#756c60',.79,0),glass=mat('#8fc0bf',.16,.14,{transparent:true,opacity:.44,depthWrite:false,side:T.DoubleSide}),fabric=mat('#e6ded0',.96),seat=mat('#b39b84',.94),green=mat('#728a56',.90),leaf=mat('#47743a',.9),gold=mat('#f8d9a4',.38,.04,{emissive:'#ffc078',emissiveIntensity:1.2}),black=mat('#1b2529',.54,.26);
 const local=(x,y,z)=>({x:x+site.x,y:y+site.y,z:z+site.z});
 function solid(x,y,z,w,h,d,id,kind){const q=local(x,y,z),b=orientedPlacementBox(q.x,q.z,w,d,0,q.y-h/2,h);b.id='villa-'+id;if(kind)b.kind=kind;solids.push(b);}
 function add(g,m,x,y,z,rx=0,ry=0,rz=0){const o=new T.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.updateMatrix();const q=g.index?g.toNonIndexed():g.clone();g.dispose();q.applyMatrix4(o.matrix);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(q)}
 function box(x,y,z,w,h,d,m,id=null,kind=null){add(new T.BoxGeometry(w,h,d),m,x,y,z);if(id)solid(x,y,z,w,h,d,id,kind)}
 function cyl(x,y,z,rt,rb,h,m,n=12){add(new T.CylinderGeometry(rt,rb,h,n),m,x,y,z)}
 const poolNormal=poolNormals();ownerTextures.push(poolNormal);
 const poolTile=mat('#377776',.69,0),poolDark=mat('#346e77',.61,0),poolWater=mat('#45a4aa',.20,.02,{normalMap:poolNormal,normalScale:new T.Vector2(.64,.64),transparent:true,opacity:.86,side:T.DoubleSide});
 const floor=.12,upper=3.47,third=6.82,roofTop=10.14,rear=-16,front=-.65,side=8.8,driveEnd=site.drivewayRamp.x0-site.x;
 const stairs=[{id:'main-stair',x0:-13.6,x1:-6.3,z0:5.2,z1:7,steps:18,bottom:floor,top:upper},{id:'upper-stair',x0:-6.2,x1:-13.5,z0:-7,z1:-5.2,steps:18,bottom:upper,top:third}];
 // Terraced foundation genuinely supports the house and parking; its
 // separate ramp opening is not blocked by a solid rectangle.
 const base=site.baseY-site.y,baseTop=.09;
 function foundation(x0,x1,z0,z1,id){box((x0+x1)/2,(base+baseTop)/2,(z0+z1)/2,x1-x0,baseTop-base,z1-z0,warmStone,id,'transport-deck');box((x0+x1)/2,.096,(z0+z1)/2,x1-x0,.012,z1-z0,green)}
 foundation(-22.45,driveEnd,-11.95,11.95,'main-retaining-plinth');
 for(const d of [-1,1])foundation(driveEnd,22.45,d<0?-11.95:3.52,d<0?-3.52:11.95,'front-retaining-'+d);
 function slab(x0,x1,z0,z1,top,m,id,h=.29){if(x1-x0>.01&&z1-z0>.01)box((x0+x1)/2,top-h/2,(z0+z1)/2,x1-x0,h,z1-z0,m,id,'transport-deck')}
 function floorWithWell(x0,x1,z0,z1,top,w,id){const a=Math.min(w.x0,w.x1),b=Math.max(w.x0,w.x1);slab(x0,x1,z0,w.z0,top,ivory,id+'-south');slab(x0,x1,w.z1,z1,top,ivory,id+'-north');slab(x0,a,w.z0,w.z1,top,ivory,id+'-west');slab(b,x1,w.z0,w.z1,top,ivory,id+'-east')}
 slab(rear-.15,front+.3,-side-.1,side+.1,floor,warmStone,'ground-floor',.06);
 floorWithWell(-18.45,1,-9.55,9.55,upper,stairs[0],'middle-slab');
 floorWithWell(-17.55,-.1,-9.3,9.3,third,stairs[1],'penthouse-slab');
 slab(-17.4,-2.42,-8.85,8.85,roofTop-.1,ivory,'roof-eave',.28);slab(-17.25,-2.51,-8.73,8.73,roofTop,charcoal,'roof-cap',.1);
 for(const x of [-17.22,-2.6])box(x,roofTop+.2,0,.15,.4,17.42,ivory,'roof-parapet-'+x);
 for(const z of [-8.67,8.67])box(-9.91,roofTop+.2,z,14.48,.4,.15,ivory,'roof-parapet-'+z);
 // Open three-level living-space facade, glazed windows, actual doors
 // and internal room divisions, wide warm-lit cantilevered terraces.
 function wallX(x,a,b,y0,y1,m,id){if(b-a>.01)box(x,(y0+y1)/2,(a+b)/2,.18,y1-y0,b-a,m,id)}
 function wallZ(z,a,b,y0,y1,m,id){if(b-a>.01)box((a+b)/2,(y0+y1)/2,z,b-a,y1-y0,.18,m,id)}
 function glazedX(x,a,b,y0,y1,id){wallX(x,a,b,y0,y1,glass,id);for(let z=a;z<=b+.01;z+=1.42)box(x,(y0+y1)/2,Math.min(z,b),.10,y1-y0,.064,charcoal);box(x,(y0+y1)/2,b,.1,y1-y0,.08,charcoal);for(const y of [y0,y1])box(x,y,(a+b)/2,.11,.07,b-a,charcoal)}
 function glazedZ(z,a,b,y0,y1,id){wallZ(z,a,b,y0,y1,glass,id);for(let x=a;x<=b+.01;x+=1.42)box(Math.min(x,b),(y0+y1)/2,z,.065,y1-y0,.11,charcoal);box(b,(y0+y1)/2,z,.08,y1-y0,.11,charcoal);for(const y of [y0,y1])box((a+b)/2,y,z,b-a,.07,.11,charcoal)}
 const levels=[{n:'ground',lo:floor,hi:upper-.30,a:rear,b:front,z:side},{n:'middle',lo:upper,hi:third-.30,a:rear,b:front-.28,z:side-.1},{n:'penthouse',lo:third,hi:roofTop-.38,a:-16,b:-3.5,z:8.08}];
 for(const l of levels){
  for(const x of [l.a,l.b]){
   wallX(x,-l.z,-l.z+.70,l.lo,l.hi,warmStone,l.n+'-column-a-'+x);wallX(x,l.z-.7,l.z,l.lo,l.hi,ivory,l.n+'-column-b-'+x);
   glazedX(x,-l.z+.7,-2.05,l.lo+.045,l.hi-.13,l.n+'-curtain-a-'+x);glazedX(x,2.05,l.z-.7,l.lo+.045,l.hi-.13,l.n+'-curtain-b-'+x);
   wallX(x,-2.05,2.05,l.hi-.25,l.hi,ivory,l.n+'-door-header-'+x);
   for(const z of [-2.05,2.05])box(x,(l.lo+l.hi)/2,z,.13,l.hi-l.lo,.10,charcoal);box(x,l.hi-.18,0,.12,.09,4.1,charcoal);box(x+.08,(l.lo+l.hi-.25)/2,1.90,.048,l.hi-l.lo-.25,.22,timber);
  }
  for(const z of [-l.z,l.z]){
   wallZ(z,l.a,l.a+1,l.lo,l.hi,warmStone,l.n+'-side-west-'+z);glazedZ(z,l.a+1,l.a+6.15,l.lo+.10,l.hi-.18,l.n+'-window-a-'+z);
   wallZ(z,l.a+6.15,l.a+7.15,l.lo,l.hi,ivory,l.n+'-side-column-'+z);glazedZ(z,l.a+7.15,l.b-1,l.lo+.10,l.hi-.18,l.n+'-window-b-'+z);wallZ(z,l.b-1,l.b,l.lo,l.hi,warmStone,l.n+'-side-east-'+z);
  }
  // Two actual wing rooms per side plus central corridor. Gaps between
  // masonry sections are 1.8m doors, not painted closed door pictures.
  for(const z of [-3,3]){
   wallZ(z,l.a+.2,-12.05,l.lo,l.hi,ivory,l.n+'-partition-rear-'+z);wallZ(z,-10.25,-5.25,l.lo,l.hi,ivory,l.n+'-partition-middle-'+z);
   wallZ(z,-3.45,l.b-.05,l.lo,l.hi,ivory,l.n+'-partition-front-'+z);
   for(const x of [-12.05,-10.25,-5.25,-3.45])if(x>l.a&&x<l.b)box(x,l.lo+1.12,z,.10,2.24,.25,timber);
  }
  for(const s of [-1,1]){const a=s<0?-l.z:3,b=s<0?-3:l.z;wallX(-9,a,s<0?-7.15:5.05,l.lo,l.hi,ivory,l.n+'-room-a-'+s);wallX(-9,s<0?-5.05:7.15,b,l.lo,l.hi,ivory,l.n+'-room-b-'+s)}
  box(l.b+.12,(l.lo+l.hi)/2,-l.z+.92,.28,l.hi-l.lo,1.12,warmStone,l.n+'-stone-feature');
  for(let i=0;i<7;i++)box(l.b+.20,l.lo+1.50,l.z-2.65+i*.29,.21,2.65,.08,timber);
  for(const z of [-6.5,0,6.5])box((l.a+l.b)/2,l.hi-.10,z,l.b-l.a-.72,.032,.052,gold);
 }
 for(const [top,a,b,z] of [[upper,-18.45,1,9.55],[third,-17.55,-.1,9.30]]){
  for(const x of [a+.13,b-.13]){box(x,top+.5,0,.07,1,z*2-.25,glass,'balcony-rail-'+top+'-'+x);box(x,top+1,0,.11,.085,z*2-.25,charcoal);for(let i=0;i<14;i++)box(x,top+.5,-z+.46+i*(z*2-.92)/13,.07,1.03,.07,charcoal);box(x,top-.21,0,.042,.025,z*2-.32,gold)}
  for(const s of [-1,1]){box((a+b)/2,top+.5,s*(z-.10),b-a-.23,1,.06,glass,'terrace-side-'+top+'-'+s);box((a+b)/2,top+1,s*(z-.10),b-a-.2,.082,.1,charcoal)}
 }
 for(const s of stairs){const w=Math.abs(s.x1-s.x0)/s.steps,sign=Math.sign(s.x1-s.x0);for(let i=0;i<s.steps;i++){const h=s.bottom+(s.top-s.bottom)*(i+1)/s.steps,x=s.x0+sign*(i+.5)*w;box(x,h-.075,(s.z0+s.z1)/2,w,.15,s.z1-s.z0,timber,s.id+'-'+i,'transport-deck');if(i%2===0)for(const z of [s.z0,s.z1])box(x,h+.43,z,.055,.86,.055,charcoal)}}
 function sofa(x,z,y,id){box(x,y+.27,z,3.5,.52,1.13,fabric,id);box(x,y+.72,z-.49,3.5,.55,.20,fabric,id+'-back');for(const a of [-1,1])box(x+a*1.62,y+.55,z,.22,.51,1.12,seat,id+'-arm-'+a)}
 function table(x,z,y,id,w=2,d=.95){box(x,y+.77,z,w,.10,d,timber,id);for(const a of [-1,1])for(const b of [-1,1])box(x+a*(w/2-.10),y+.39,z+b*(d/2-.10),.067,.75,.067,charcoal)}
 function bed(x,z,y,id){box(x,y+.26,z,2.02,.50,2.28,timber,id);box(x,y+.58,z,1.94,.19,2.18,fabric);box(x,y+.74,z+.73,1.78,.20,.51,seat);box(x,y+.89,z+1.07,2.03,.90,.12,timber,id+'-headboard')}
 sofa(-12.7,-6.30,floor,'ground-lounge');table(-13.1,-4.75,floor,'living-table',1.78,.72);box(-14.8,floor+.88,-6.25,.15,1.77,2.5,charcoal,'lounge-display');
 table(-3.6,5.19,floor,'dining-table',2.72,1.08);for(const d of [-1,1])for(const x of [-4.75,-3.6,-2.45]){box(x,floor+.45,5.19+d*.95,.55,.42,.59,seat,'dining-chair-'+d+'-'+x);box(x,floor+.78,5.19+d*1.15,.57,.52,.12,fabric)}
 box(-4.10,floor+.48,8.17,5.35,.95,.77,timber,'kitchen-counter');box(-4.10,floor+.99,8.17,5.41,.10,.83,warmStone);table(-4.2,-5.70,floor,'studio-desk',2.28,.82);box(-4.2,floor+1.28,-5.95,1.10,.66,.07,charcoal);
 // Keep centre hall clear on every floor and real stair approaches clear.
 sofa(-7.65,-1.85,upper,'middle-sofa');table(-3.4,-1.83,upper,'middle-table',1.37,.65);
 for(const s of [-1,1]){bed(-3.65,s*6.25,upper,'middle-front-bedroom-'+s);bed(-14.35,s*4.22,upper,'middle-rear-bedroom-'+s);bed(-6.2,s*6.03,third,'penthouse-bedroom-'+s);box(-5.0,third+1.05,s*7.77,2.05,2.1,.36,timber,'penthouse-wardrobe-'+s)}
 sofa(-12.1,1.90,third,'penthouse-sofa');table(-10.1,2.0,third,'penthouse-table',1.43,.68);
 const sideFence=11.85,frontFence=22.32,rearFence=-22.32;
 function fenceZ(z,a,b){box((a+b)/2,.29,z,b-a,.58,.3,warmStone,'side-base-'+z);for(const y of [.73,1.08,1.43])box((a+b)/2,y,z,b-a,.076,.12,charcoal);for(let x=a+.3;x<b;x+=.42)box(x,1.03,z,.054,1.08,.09,black);for(let x=a+.45;x<b;x+=3)box(x,1,z,.165,1.2,.165,charcoal);solid((a+b)/2,.94,z,b-a,1.31,.18,'side-rail-'+z)}
 function fenceX(x,a,b,id){box(x,.25,(a+b)/2,.29,.51,b-a,warmStone,id+'-base');for(const y of [.68,1.03,1.38])box(x,y,(a+b)/2,.11,.076,b-a,charcoal);for(let z=a+.26;z<b;z+=.42)box(x,1.01,z,.09,1.06,.060,black);solid(x,.94,(a+b)/2,.18,1.31,b-a,id+'-rail')}
 fenceZ(-sideFence,rearFence,frontFence);fenceZ(sideFence,rearFence,frontFence);fenceX(frontFence,-sideFence,-3.50,'front-gate-south');fenceX(frontFence,3.50,sideFence,'front-gate-north');fenceX(rearFence,-sideFence,-1.63,'rear-fence-south');fenceX(rearFence,1.63,sideFence,'rear-fence-north');
 for(const z of [-3.69,3.69]){box(frontFence,.97,z,.55,1.95,.55,ivory,'gate-post-'+z);box(frontFence,1.99,z,.61,.15,.61,charcoal);box(frontFence,2.10,z,.38,.1,.38,gold)}
 for(const z of [-1.8,1.8])box(rearFence,.85,z,.43,1.75,.43,warmStone,'rear-post-'+z);
 for(const s of [-1,1])for(let i=0;i<16;i++)box(frontFence-.14,1.02,s*(4+i*.23),.12,1.52,.073,charcoal);
 box(20.12,1.36,10.45,3.15,2.7,2.44,warmStone,'gatehouse');box(20.12,2.77,10.45,3.52,.24,2.79,ivory,'gatehouse-roof','transport-deck');glazedX(21.72,9.45,11.34,.73,2.32,'gatehouse-window');box(21.79,2.55,10.43,.04,.028,2.18,gold);
 // Ten real 3.15×5.8m perpendicular bays, a clear 6.8m central aisle.
 slab(.60,driveEnd,-9.32,9.32,floor,pavers,'parking-deck',.065);
 for(const sp of site.parking){for(const d of [-1,1])box(sp.x+d*(sp.w/2-.065),floor+.009,sp.z,.05,.012,sp.l-.15,ivory);box(sp.x,floor+.009,sp.z+Math.sign(sp.z)*(sp.l/2-.06),sp.w-.16,.012,.055,ivory)}
 const labelCanvas=document.createElement('canvas');labelCanvas.width=640;labelCanvas.height=64;const lc=labelCanvas.getContext('2d');lc.clearRect?.(0,0,640,64);lc.fillStyle='#ebe0cb';lc.font='bold 38px sans-serif';lc.textAlign='center';lc.textBaseline='middle';for(let i=0;i<10;i++)lc.fillText(String(i+1).padStart(2,'0'),i*64+32,32,60);
 const labelTex=new T.CanvasTexture(labelCanvas);labelTex.colorSpace=T.SRGBColorSpace;ownerTextures.push(labelTex);const lm=new T.MeshBasicMaterial({map:labelTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});materials.push(lm);
 const ng=[];for(const [i,sp] of site.parking.entries()){const g=new T.PlaneGeometry(.68,.68);g.rotateX(-Math.PI/2);g.rotateY(sp.yaw);const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setX(k,(uv.getX(k)+i)/10);g.translate(sp.x,floor+.025,sp.z-Math.sign(sp.z)*2.45);ng.push(g)}
 {const geo=mergeGeometries(ng);ng.forEach(g=>g.dispose());const mesh=new T.Mesh(geo,lm);mesh.name='Ten numbered parking bays';root.add(mesh);geometries.push(geo)}
 // Entry ramp, and independent rear dry boardwalk ramp down to water.
 function rampMesh(r,m,id){const len=r.x1-r.x0,n=Math.ceil(len/.22),vs=[],uv=[],ix=[];for(let i=0;i<=n;i++){const a=i/n,wx=r.x0+len*a,yy=rampY(r,wx);for(const d of [-1,1]){vs.push(wx-site.x,yy-site.y,d*r.half);uv.push(wx/2,d*r.half/2)}if(i){const j=i*2;ix.push(j-2,j-1,j,j-1,j+1,j);const from=r.x0+len*(i-1)/n,h0=rampY(r,from);solids.push({id:id+'-'+i,minX:from,maxX:wx,minZ:site.z-r.half,maxZ:site.z+r.half,minY:Math.min(h0,yy)-.15,maxY:Math.max(h0,yy),kind:'transport-deck'})}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const o=new T.Mesh(g,m);o.name=id;o.receiveShadow=!lite;root.add(o);geometries.push(g);meshList.push(o)}
 rampMesh(site.drivewayRamp,pavers,'mansion entrance ramp');rampMesh(site.beachRamp,timber,'mansion rear beach boardwalk');
 // Open pedestrian approach to house, with decorative posts at sides only.
 for(const z of [-2.90,2.90]){box(.18,.41,z,.17,.62,.17,charcoal,'lobby-post-'+z);box(.18,.75,z,.18,.085,.18,gold)}
 slab(-22.40,-15.75,-10.98,10.98,floor,pavers,'sea-terrace',.065);
 const pool={x:-19.22,z:-6.81,w:5.62,d:7.42,top:.53};
 box(pool.x,.20,pool.z,pool.w,.38,pool.d,poolDark);for(const s of [-1,1]){box(pool.x,.34,pool.z+s*(pool.d/2-.15),pool.w,.66,.30,warmStone);box(pool.x,.66,pool.z+s*(pool.d/2-.15),pool.w,.075,.30,ivory)}
 box(pool.x+pool.w/2-.15,.34,pool.z,.30,.66,pool.d,warmStone);box(pool.x+pool.w/2-.15,.66,pool.z,.30,.075,pool.d,ivory);box(pool.x-pool.w/2+.15,.28,pool.z,.30,.54,pool.d,poolTile);box(pool.x-pool.w/2+.15,.56,pool.z,.30,.045,pool.d,poolTile);box(pool.x+pool.w/2+.02,.15,pool.z,.035,.035,pool.d-.2,gold);solid(pool.x,.32,pool.z,pool.w,.68,pool.d,'decorative-plunge-pool');
 const pw=new T.PlaneGeometry(pool.w-.45,pool.d-.5);pw.rotateX(-Math.PI/2);const pm=new T.Mesh(pw,poolWater);pm.position.set(pool.x,.56,pool.z);pm.name='Large sea-facing reflecting pool';pm.receiveShadow=!lite;root.add(pm);geometries.push(pw);meshList.push(pm);
 for(let i=0;i<4;i++){const z=3.4+i*1.42;box(-18.9,floor+.22,z,2.2,.44,.72,timber,'sea-lounger-'+i);box(-19.3,floor+.48,z,1.22,.09,.68,fabric);box(-18.05,floor+.62,z,.68,.12,.68,fabric)}
 table(-17.2,9.5,floor,'terrace-side-table',1.38,1.20);
 for(const s of [-1,1]){box(10.1,.29,s*10.72,14.85,.42,1.75,warmStone,'garden-bed-'+s);box(10.1,.51,s*10.72,14.6,.024,1.55,green);for(let i=0;i<12;i++){const g=new T.IcosahedronGeometry(.35,1);g.scale(1,.8,.85);add(g,i%2?leaf:green,3.4+i*1.18,.76,s*10.72)}for(const x of [2,19,-14.5,-21.6]){box(x,.40,s*2.97,.12,.79,.12,charcoal);box(x,.82,s*2.97,.16,.15,.16,gold)}}
 const pier=site.pier,px=(pier.minX+pier.maxX)/2-site.x,pz=(pier.minZ+pier.maxZ)/2-site.z,pLen=pier.maxX-pier.minX,py=(pier.maxY+pier.minY)/2-site.y;
 box(px,py,pz,pLen,pier.maxY-pier.minY,pier.maxZ-pier.minZ,timber);solids.push(pier);
 for(const d of [-1,1]){const xx=site.moored.x+d*1.52-site.x,yy=pier.maxY-site.y;box(xx,yy+.055,1.05,.19,.11,.09,charcoal);box(xx,yy+.115,1.05,.31,.045,.12,charcoal)}
 for(let u=pier.minX+.3;u<pier.maxX-.1;u+=.38)box(u-site.x,pier.maxY-site.y+.003,0,.012,.006,2.64,slate);
 for(let u=pier.minX+.6;u<pier.maxX;u+=3.3)for(const s of [-1,1]){const z=site.z+s*.98,ground=terrain.heightAt(u,z),h=pier.maxY-ground;if(h>.27)box(u-site.x,ground-site.y+h/2,z-site.z,.25,h,.25,timber,'pier-support-'+u+'-'+s)}
 for(const s of [-1,1]){const boat=s<0?site.berth.boat:site.moored;for(let u=pier.minX+.5;u<pier.maxX-.32;u+=2.1){if(Math.abs(u-boat.x)<2.75)continue;const xx=u-site.x,zz=s*1.23,yy=pier.maxY-site.y;box(xx,yy+.49,zz,.085,.98,.085,charcoal,'dock-post-'+s+'-'+u);box(xx+.70,yy+.94,zz,1.40,.075,.075,charcoal,'dockrail-'+s+'-'+u)}}
 function pathMesh(points){const vs=[],uv=[],ix=[];for(let i=0;i<points.length;i++){const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],p=points[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;for(const d of [-1,1]){const x=p.x+d*dz/l*2,z=p.z-d*dx/l*2;vs.push(x-site.x,terrain.heightAt(x,z)-site.y+.028,z-site.z);uv.push(x/2,z/2)}if(i){const j=i*2;ix.push(j-2,j,j-1,j-1,j,j+1)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const o=new T.Mesh(g,pavers);o.name='Coastal Mansion surveyed four-metre approach';o.material.side=T.DoubleSide;o.receiveShadow=!lite;root.add(o);geometries.push(g);meshList.push(o)}
 pathMesh(site.access);
 for(const [m,gs] of batches){const g=mergeGeometries(gs);gs.forEach(v=>v.dispose());const o=new T.Mesh(g,m);o.castShadow=!lite&&!m.transparent;o.receiveShadow=!lite;root.add(o);geometries.push(g);meshList.push(o)}
 const garden=new T.Group();garden.name='Coastal Mansion landscaped palms';scene.add(garden);const trees=[];
 for(const s of [-1,1])for(const [i,x] of [3.0,10.1,17.2].entries())trees.push({id:'mansion-drive-palm-'+s+'-'+i,x:site.x+x,z:site.z+s*10.72,y:site.y+.53,name:i%2?'PalmRoyal':'PalmCoconut',kind:'palm',scale:.46,yaw:i*.8});
 for(const [i,z] of [9.6,-10.8].entries())trees.push({id:'mansion-sea-palm-'+i,x:site.x-21.9,z:site.z+z,y:site.y+.12,name:i?'PalmRoyal':'PalmCoconut',kind:'palm',scale:.42,yaw:i*1.2});
 for(const p of trees)solids.push({...orientedPlacementBox(p.x,p.z,.34,.34,0,p.y,3.2),id:p.id+'-trunk'});
 const cheap=new T.Group();garden.add(cheap);for(const p of trees){const g=new T.Group();g.position.set(p.x,p.y,p.z);cheap.add(g);const h=new T.Mesh(new T.CylinderGeometry(.095,.16,3.3,8),timber);h.position.y=1.65;g.add(h);for(let i=0;i<8;i++){const a=i*Math.PI/4,m=new T.Mesh(new T.SphereGeometry(1,6,4),leaf);m.scale.set(.28,.16,1.28);m.position.set(Math.sin(a)*.8,3.32,Math.cos(a)*.8);m.rotation.y=a;g.add(m)}}
 const vegetation=createGreeneryLayer(garden,greeneryAssets,trees,{kind:'beach',lite,onSelection:ids=>cheap.children.forEach((g,i)=>g.visible=!ids.has(trees[i].id))});
 const fleet=createFleetVisuals(),parkedCars=[],choices=[{i:0,type:'sedan',slot:0,colour:'#a6afb1'},{i:3,type:'sport',slot:0,colour:'#b04127'},{i:7,type:'suv',slot:0,colour:'#283034'}];
 for(const choice of choices){const sp=site.parking[choice.i],group=new T.Group(),proxy=fleet.proxy(choice.type,choice.slot,choice.colour,lite);group.name='Parked original car · '+sp.id;group.position.set(sp.x,floor,sp.z);group.rotation.y=sp.yaw;group.add(proxy);root.add(group);fleet.setProxyLOD(proxy,choice.colour,'medium');const a=FLEET_BODY_BOUNDS[proxy.userData.variant];solid(sp.x,floor+a.h/2,sp.z,a.w,a.h,a.l,'parked-'+sp.id);parkedCars.push({space:sp,group,proxy,choice,model:null,loading:false})}
 const lighting=[new T.PointLight('#ffd2a0',0,11.5,2),new T.PointLight('#ffd5a3',0,11,2),new T.PointLight('#ffd7ae',0,10,2)];
 for(const [i,l] of lighting.entries()){l.position.set(-8.25,[2.95,6.22,9.55][i],0);l.castShadow=false;l.visible=false;root.add(l)}
 root.userData={fictional:true,site};let lightingTime=null;
 function loadMoored(){if(boatStarted)return boatReady;boatStarted=true;try{const y=createLuxuryYacht({lite:tier==='low'});if(disposed){y.dispose();return Promise.resolve(false)}moored=y;y.group.position.set(site.moored.x-site.x,terrain.cfg.waterLevels.sea-site.y,site.moored.z-site.z);y.group.rotation.y=site.moored.yaw;root.add(y.group);
  // Bow -Z and yaw π put the two actual stern cleats toward the jetty.
  // Add sagging original mooring lines to the physical deck cleats.
  for(const d of [-1,1]){const a=new T.Vector3(d*1.66,.88,6.48).applyAxisAngle(new T.Vector3(0,1,0),site.moored.yaw).add(y.group.position),b=new T.Vector3(site.moored.x-d*1.52-site.x,site.pier.maxY-site.y+.125,1.05),mid=a.clone().lerp(b,.55);mid.y=Math.max(terrain.cfg.waterLevels.sea-site.y+.10,(a.y+b.y)*.5-.15);const geo=new T.TubeGeometry(new T.CatmullRomCurve3([a,mid,b]),9,.024,5,false),line=new T.Mesh(geo,charcoal);line.name='Original yacht stern mooring line';root.add(line);geometries.push(geo)}
  onMooredObstacle(site.mooredObstacle);boatReady=Promise.resolve(true)}catch(e){console.warn('Original moored yacht unavailable',e?.message);boatReady=Promise.resolve(false)}return boatReady}
 function updateFleet(p){const d=Math.hypot(p.x-site.x,p.z-site.z),near=d<(tier==='high'?60:tier==='medium'?38:23);for(const c of parkedCars){const yes=near&&(tier!=='low'||c.choice.i===3);if(yes&&!c.model&&!c.loading){c.loading=true;fleet.closeModel(c.group,c.proxy.userData.variant,tier==='low',c.choice.colour).then(o=>{if(disposed||!o){o?.root.removeFromParent();return}c.model=o;c.proxy.visible=false}).catch(()=>{}).finally(()=>{c.loading=false})}if(c.model){c.model.root.visible=yes;c.proxy.visible=!yes;if(yes)c.model.setShadows(tier!=='low')}}}
 function vehicleSurface(x,z,opts={}){const wx=x-site.x,wz=z-site.z,prior=opts.priorY,spawn=opts.spawnFromY;const available=top=>(!Number.isFinite(prior)||Math.abs(prior-top)<.43)&&(!Number.isFinite(spawn)||spawn>=top-.025)?{y:top,kind:'plaza'}:null;const r=site.drivewayRamp;if(x>=r.x0-.025&&x<=r.x1+.025&&Math.abs(wz)<=r.half+.02)return available(rampY(r,x));if(wx>=.6&&wx<=driveEnd+.025&&Math.abs(wz)<=9.32)return available(site.y+floor);return null}
 function walkSurface(x,z,opts={}){const wx=x-site.x,wz=z-site.z,prior=opts.priorY,spawn=opts.spawnFromY;const available=(top,kind='villa floor')=>(!Number.isFinite(prior)||Math.abs(prior-top)<.43)&&(!Number.isFinite(spawn)||spawn>=top-.025)?{y:top,kind}:null;
  if(wx>=-17.17&&wx<=-2.55&&Math.abs(wz)<8.58&&(Number.isFinite(prior)&&prior>site.y+roofTop-.43||Number.isFinite(spawn)&&spawn>=site.y+roofTop-.025)){const q=available(site.y+roofTop,'villa roof');if(q)return q}
  if(x>=pier.minX+.34&&x<=pier.maxX+.1&&z>=pier.minZ+.32&&z<=pier.maxZ-.32)return available(pier.maxY,'marina pier');const br=site.beachRamp;if(x>=br.x0-.12&&x<=br.x1+.10&&Math.abs(wz)<=br.half-.15)return available(rampY(br,x),'marina pier');
  const drive=vehicleSurface(x,z,opts);if(drive)return drive;
  for(const st of stairs){const dist=(wx-st.x0)*Math.sign(st.x1-st.x0),length=Math.abs(st.x1-st.x0);if(dist>=-.05&&dist<=length+.03&&wz>=st.z0&&wz<=st.z1){const step=clamp(Math.floor((dist+.34)/length*st.steps)+1,1,st.steps),h=site.y+st.bottom+(st.top-st.bottom)*step/st.steps,q=available(h,'villa stair');if(q)return q}}
  function within(a,b,z,w){const h=wx>=Math.min(w.x0,w.x1)&&wx<=Math.max(w.x0,w.x1)&&wz>=w.z0&&wz<=w.z1;return wx>=a+.09&&wx<=b-.09&&Math.abs(wz)<z-.09&&!h}
  if(within(-17.55,-.10,9.3,stairs[1])){const q=available(site.y+third,'villa third floor');if(q&&(prior>site.y+third-.43||spawn>=site.y+third))return q}
  if(within(-18.45,1,9.55,stairs[0])){const q=available(site.y+upper,'villa upper floor');if(q&&(prior>site.y+upper-.43||spawn>=site.y+upper))return q}
  if(wx>=-22.45&&wx<=driveEnd&&Math.abs(wz)<=11.92)return available(site.y+floor,'villa terrace');return null
 }
 function update(p,t,time){const d=Math.hypot(p.x-site.x,p.z-site.z);root.visible=d<245;garden.visible=d<245;vegetation.update(d<80&&p.y<42?p:{x:1000,z:1000});updateFleet(p);const mood=time==='night'?'night':time==='sunset'?'sunset':'day';if(mood!==lightingTime){lightingTime=mood;gold.emissiveIntensity=mood==='night'?2.55:mood==='sunset'?1.65:.18;for(const [i,l] of lighting.entries())l.intensity=mood==='night'?10-i*.6:mood==='sunset'?7.8-i*.7:0;moored?.setEnvironment?.(time)}const lit=d<49&&p.y<36&&mood!=='day';for(const [i,l] of lighting.entries())l.visible=lit&&(tier==='high'||tier==='medium'&&i===0);if(d<60&&tier!=='low'){poolNormal.offset.x=t*.012;poolNormal.offset.y=t*.006}if(d<125){loadMoored();moored?.setEnvironment?.(time)}if(moored)moored.group.visible=d<230}
 return{root,site,solids,vegetation,walkSurface,vehicleSurface,update,pool,warmLights:lighting,parkedCars,get yacht(){return moored},get boatReady(){return boatReady},loadMoored,setTier(v){tier=v;vegetation.setTier(v);moored?.setTier(v);for(const mesh of meshList){mesh.castShadow=v!=='low'&&!mesh.material.transparent;mesh.receiveShadow=v!=='low'}},dispose(){disposed=true;vegetation.dispose();garden.removeFromParent();cheap.traverse(o=>{if(o.isMesh)o.geometry.dispose()});moored?.dispose();fleet.dispose();root.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());ownerTextures.forEach(t=>t.dispose())},berth:site.berth};
}
