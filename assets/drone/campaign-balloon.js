// One original scenic advertising balloon. No new asset, texture, decoder,
// collision object, shadow caster, route target, gameplay or light source.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {LIMITS} from './flight.js';
import {mediaAspect} from './campaign-media.js';

export const BALLOON_PROJECT='khoob';
// Route is above the north waterfront, well above the 60m manual ceiling.
// The low hanging banner is included when calculating aircraft clearance.
const WIDTH=6.8,ALT=110,OMEGA=2*Math.PI/190;
const BODY_PROFILE=[[0,1.55],[1.5,1.8],[3.5,3.65],[6,6.15],[9,7.75],[12,8.1],[14.5,7.65],[17,6.1],[19,3.6],[20.5,1.4],[20.8,0]];
export function balloonPose(seconds,out={x:0,y:0,z:0}){
 const t=seconds*OMEGA;
 out.x=-9+106*Math.cos(t);out.y=ALT+1.25*Math.sin(t*2);out.z=-201-22*Math.sin(t);
 return out;
}
function paint(g,color){const c=new T.Color(color),n=g.attributes.position.count,v=new Float32Array(n*3);for(let i=0;i<n;i++){v[i*3]=c.r;v[i*3+1]=c.g;v[i*3+2]=c.b}g.setAttribute('color',new T.BufferAttribute(v,3));return g}
function bodyGeometry(h){
 const items=[],N=16,angle=Math.PI*2/N;
 // Smooth cloth volume with slightly varied coloured gores, not a sphere or box.
 const palette=['#ee814f','#da582a','#f2ac68','#efdbc0'];
 const pos=[],nor=[],col=[],idx=[];
 for(let s=0;s<N;s++){
  const base=pos.length/3,colour=new T.Color(palette[s%4]),stripe=new T.Color(s%4===3?'#f1e5d2':'#d85a2d');
  BODY_PROFILE.forEach(([y,r],j)=>{
   const a=BODY_PROFILE[Math.max(0,j-1)],b=BODY_PROFILE[Math.min(BODY_PROFILE.length-1,j+1)],slope=(b[1]-a[1])/(b[0]-a[0]);
   for(let i=0;i<=2;i++){
    const theta=(s+i/2)*angle,c=Math.cos(theta),v=Math.sin(theta),bulge=r*(1+.018*Math.sin(i*Math.PI/2)),nm=new T.Vector3(c,-slope,v).normalize();
    pos.push(bulge*c,y,bulge*v);nor.push(nm.x,nm.y,nm.z);
    const tint=j===2||j===3?stripe:colour;
    col.push(tint.r,tint.g,tint.b);
   }
   if(j<BODY_PROFILE.length-1)for(let i=0;i<2;i++){const k=base+j*3+i;idx.push(k,k+3,k+1,k+1,k+3,k+4)}
  })
 }
 const body=new T.BufferGeometry();body.setAttribute('position',new T.Float32BufferAttribute(pos,3));body.setAttribute('normal',new T.Float32BufferAttribute(nor,3));body.setAttribute('color',new T.Float32BufferAttribute(col,3));body.setIndex(idx);items.push(body.toNonIndexed());body.dispose();
 function addBox(w,ht,d,x,y,z,c){const g=new T.BoxGeometry(w,ht,d);g.translate(x,y,z);const a=g.toNonIndexed();g.dispose();items.push(paint(a,c))}
 function tether(x0,y0,z0,x1,y1,z1,r,c){
  const a=new T.Vector3(x0,y0,z0),b=new T.Vector3(x1,y1,z1),axis=b.clone().sub(a),length=axis.length();
  const g=new T.CylinderGeometry(r,r,length,4,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));g.translate(...a.add(b).multiplyScalar(.5).toArray());const n=g.toNonIndexed();g.dispose();items.push(paint(n,c));
 }
 // Open basket silhouette, structural corners, ropes and burner housing.
 addBox(3.1,.25,2.15,0,-4.1,0,'#755033');
 for(const side of [-1,1]){
  addBox(.16,1.42,2.15,side*1.48,-3.35,0,'#aa7750');addBox(3.1,1.42,.16,0,-3.35,side*1.0,'#bc8b60');
  addBox(.28,.18,2.24,side*1.47,-2.58,0,'#644934');addBox(3.16,.18,.28,0,-2.58,side*1.02,'#644934');
  for(const z of [-1,1]){
   tether(side*1.35,-2.55,z*.91,side*1.04,.10,z*1.04,.038,'#42372f');
   addBox(.14,.17,.14,side*1.2,-3.95,z*.9,'#c3b29a');
  }
 }
 addBox(.57,.40,.75,0,-1.95,0,'#363739');
 // A tensioned advertising panel hangs below the basket, physically tied to
 // the two corner points. Mirrored planes are separate front-facing normals.
 const top=-5.75,bottom=top-h;
 tether(-1.39,-4.1,0,-WIDTH/2,top,0,.032,'#4d3e36');
 tether(1.39,-4.1,0,WIDTH/2,top,0,.032,'#4d3e36');
 // Upper and weighted lower hems (matte rods, not another billboard/project).
 addBox(WIDTH+.10,.14,.15,0,top-.03,0,'#503b30');
 addBox(WIDTH+.10,.14,.15,0,bottom+.03,0,'#503b30');
 for(const side of [-1,1])addBox(.075,h,.06,side*WIDTH/2,(top+bottom)/2,0,'#d6c1a5');
 for(const g of items)g.deleteAttribute('uv');
 const merged=mergeGeometries(items,false);items.forEach(g=>g.dispose());
 if(!merged)throw Error('Balloon geometry mismatch');return merged;
}
function posterGeometry(h){
 const pieces=[];
 for(const sign of [-1,1]){
  const plane=new T.PlaneGeometry(WIDTH,h);if(sign<0)plane.rotateY(Math.PI);
  plane.translate(0,-5.75-h/2,.045*sign);const g=plane.toNonIndexed();plane.dispose();pieces.push(g);
 }
 const merged=mergeGeometries(pieces,false);pieces.forEach(g=>g.dispose());return merged;
}
export function createCampaignBalloon(scene,textures){
 const root=new T.Group();root.name='waterfront campaign balloon';root.visible=false;scene.add(root);
 const texture=textures?.get(BALLOON_PROJECT),pose=new T.Vector3();let built=false,disposed=false,body=null,poster=null;
 function ensure(){
  if(built)return;const source=texture.image,aspect=source?.width>0&&source?.height>0?source.width/source.height:mediaAspect(BALLOON_PROJECT),h=WIDTH/aspect;
  const a=bodyGeometry(h),b=posterGeometry(h);
  body=new T.Mesh(a,new T.MeshStandardMaterial({vertexColors:true,roughness:.91,metalness:0}));
  // Identical existing canvas object: no network nor texture duplication. Fog
  // remains enabled for both halves so the display fades with distant haze.
  poster=new T.Mesh(b,new T.MeshBasicMaterial({map:texture,toneMapped:false,side:T.FrontSide}));
  poster.userData.scenicCampaignId=BALLOON_PROJECT;poster.name='actual Khoob suspended artwork';body.name='original balloon canopy and rig';root.add(body,poster);built=true;
 }
 return{root,
  update(cam,seconds,tier,time,weather){
   if(disposed)return;
   // Only clear daytime flights, and only when the real campaign has arrived.
   if(tier==='low'||time==='night'||weather!=='clear'||!texture?.userData?.campaignReady){root.visible=false;return}
   balloonPose(seconds,pose);const d=cam.position.distanceToSquared(pose),range=tier==='medium'?225:285;
   if(d>range*range||d<32*32||cam.position.y>LIMITS.high+12){root.visible=false;return}
   ensure();root.position.copy(pose);
   // Fixed broadside to the city, small graceful yaw. Never face-lock to the camera.
   root.rotation.y=.14*Math.sin(seconds*.038);root.visible=true;
  },dispose(){disposed=true;root.removeFromParent();for(const p of [body,poster])if(p){p.geometry.dispose();p.material.dispose()}root.clear()}
 };
}
