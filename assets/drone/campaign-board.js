// A street-facing campaign is a framed physical panel, not a decal inside a
// building. Each local +Z image faces the street. Every support stays BEHIND
// the image, and extends back into the real measured host wall.
import * as T from 'three';
import {fitMedia,mediaAspect} from './campaign-media.js';
export const CAMPAIGN_FACE_DEPTH=.096;
export function buildStreetCampaign(item,texture,width,height,{supportDepth=1.7,frameMaterial=null,upperAnchorDrop=0}={}){
 const root=new T.Group(),ownFrame=!frameMaterial,frame=frameMaterial||new T.MeshStandardMaterial({color:'#354144',metalness:.44,roughness:.55});
 const fitted=fitMedia(width,height,mediaAspect(item.id)),w=fitted.w,h=fitted.h;
 const box=(x,y,z,bw,bh,bd,name)=>{const o=new T.Mesh(new T.BoxGeometry(bw,bh,bd),frame);o.position.set(x,y,z);o.name=name;root.add(o);return o};
 box(0,0,0,w+.18,h+.18,.16,'Campaign structural backplate');
 for(const u of [-.34,.34]){
  box(u*w,0,-.115,.13,h*.78,.10,'Campaign rear upright');
  for(const v of [-.31,.31]){
   const from=new T.Vector3(u*w,v*h,-.04),to=new T.Vector3(u*w,v*h-(v>0?upperAnchorDrop:0),-supportDepth-.04),mid=from.clone().lerp(to,.5);
   const beam=box(mid.x,mid.y,mid.z,.11,.14,from.distanceTo(to),'Campaign wall cantilever');
   beam.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),to.clone().sub(from).normalize());
   beam.userData.mountFrom=from.toArray();beam.userData.mountTo=to.toArray();
  }
 }
 const mat=new T.MeshBasicMaterial({map:texture||null,color:texture?0xffffff:0x354144,toneMapped:false,fog:false,side:T.FrontSide});
 const face=new T.Mesh(new T.PlaneGeometry(w,h),mat);face.position.z=CAMPAIGN_FACE_DEPTH;face.name='Street campaign '+item.id;face.userData.campaignPoster=item.id;root.name='Supported campaign '+item.id;root.add(face);
 // The production streamer preserves native ratio. Some test/legacy callers
 // supply a single square canvas with letterbox padding; crop only that padding.
 if(texture?.isCanvasTexture&&texture.image?.width===texture.image?.height&&mediaAspect(item.id)!==1){
  const a=mediaAspect(item.id),uv=face.geometry.attributes.uv,ux=Math.min(1,a),vy=Math.min(1,1/a);
  for(let i=0;i<uv.count;i++)uv.setXY(i,(1-ux)/2+ux*uv.getX(i),(1-vy)/2+vy*uv.getY(i));uv.needsUpdate=true;
 }
 function replaceTexture(tex){if(!tex?.image?.width||!tex?.image?.height)return;const next=fitMedia(width,height,tex.image.width/tex.image.height);face.geometry.dispose();face.geometry=new T.PlaneGeometry(next.w,next.h);mat.map=tex;mat.color.set(0xffffff);mat.needsUpdate=true}
 return {root,face,w,h,supportDepth,replaceTexture,dispose(){root.traverse(o=>o.geometry?.dispose());mat.dispose();if(ownFrame)frame.dispose()}};
}
// Surveyed clearances relative to the actual original compressed GLB faces.
// Old Bazaar boards originally crossed 0.393–0.513m of rail/stone projections.
// Center ACT II on the real individual storefront (instead of its side joint).
export const BAZAAR_CAMPAIGN_MOUNTS=Object.freeze([
 {id:'haldirams',x:-7.66,y:5.75,z:-23.35,yaw:Math.PI/2,w:5.14,h:5.24},
 {id:'act-ii',x:7.66,y:5.70,z:-4.29,yaw:-Math.PI/2,w:4.94,h:4.84},
 {id:'zydus',x:-7.66,y:5.95,z:21.8,yaw:Math.PI/2,w:4.94,h:4.84,upperAnchorDrop:1.65}
]);
// Same original four towers; use their open boulevard-facing sides. Their
// previous -Z faces pointed into the next close tower row.
export const DOWNTOWN_CAMPAIGN_MOUNTS=Object.freeze({
 lloyd:{x:2.40,z:29,yaw:-Math.PI/2},
 havells:{x:-12.40,z:30,yaw:Math.PI/2},
 bestor:{x:1.90,z:-33,yaw:-Math.PI/2},
 mutantishere:{x:-15.40,z:-17,yaw:Math.PI/2}
});

// The source downtown exporter merged the four old anthracite billboard
// substrates into one material batch. Remove ONLY the authored chamfered sign
// boxes, by their exact recorded limits (not by visibility, material-wide
// hiding, or a building-wide cutout). Windows, grilles, towers remain intact.
export function removeBakedCampaignFrames(mesh,mounts){
 if(mesh.material?.name!=='anthracite')return 0;
 const g=mesh.geometry,p=g?.attributes?.position;if(!p)return 0;
 const ids=g.index?.array||Array.from({length:p.count},(_,i)=>i),kept=[],near=(v,a,b)=>v>=a-.002&&v<=b+.002;
 let removed=0;
 for(let i=0;i<ids.length;i+=3){
  const tri=[ids[i],ids[i+1],ids[i+2]];
  const isFrame=mounts.some(([,x,z,y,w,h])=>tri.every(k=>near(p.getX(k),x-(w+.28)/2,x+(w+.28)/2)&&near(p.getY(k),y-h/2,y+h/2+.28)&&near(p.getZ(k),z-.17,z+.17)));
  if(isFrame)removed++;else kept.push(...tri);
 }
 if(removed){g.setIndex(kept);g.computeBoundingBox();g.computeBoundingSphere()}
 return removed;
}
