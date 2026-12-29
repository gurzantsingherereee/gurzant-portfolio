// Original editorial monuments; source campaign art remains untouched and never wrapped.
// The chamfered footprint stays inside the former cylindrical landmark envelope.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fitMedia,mediaAspect} from './campaign-media.js';
const outline=[[-.62,.76],[.62,.76],[.76,.62],[.76,-.62],[.62,-.76],[-.62,-.76],[-.76,-.62],[-.76,.62]];
const palette={khoob:['#262628','#ceb36e'],'nat-habit':['#344f42','#bdc49c'],everyuth:['#344652','#e1d8bb'],'28-black':['#242326','#c3a476'],newatoms:['#33323d','#b8c6cf']};
function shell(r,h){
 const shape=new T.Shape();outline.forEach(([x,z],i)=>shape[i?'lineTo':'moveTo'](x*r,z*r));shape.closePath();
 const g=new T.ExtrudeGeometry(shape,{depth:h*.95,bevelEnabled:true,bevelThickness:h*.025,bevelSize:r*.025,bevelSegments:1,steps:1});
 // XY cross section -> horizontal, extrusion extends upward.
 g.rotateX(-Math.PI/2);g.translate(0,h*.025,0);return g;
}
function panelSet(w,h,y,z,roof=null){
 const geometries=[];
 for(let i=0;i<4;i++){
  const g=new T.PlaneGeometry(w,h);g.translate(0,y,z);g.rotateY(i*Math.PI/2);geometries.push(g);
 }
 if(roof){const g=new T.PlaneGeometry(roof.w,roof.h);g.rotateX(-Math.PI/2);g.translate(0,roof.y,0);geometries.push(g);}
 const merged=mergeGeometries(geometries,false);geometries.forEach(g=>g.dispose());return merged;
}
function labelTexture(item,colors){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const ctx=canvas.getContext('2d');
 if(ctx){ctx.fillStyle=colors[0];ctx.fillRect(0,0,512,256);ctx.fillStyle=colors[1];ctx.fillRect(22,18,4,124);ctx.fillRect(22,152,4,86);ctx.textAlign='left';ctx.textBaseline='middle';let size=56;
  do{ctx.font='700 '+size+'px Arial, sans-serif';if(!ctx.measureText||ctx.measureText(item.name).width<=454)break;size--}while(size>24);
  ctx.fillStyle='#ffffff';ctx.fillText(item.name,39,66);ctx.font='500 23px Arial, sans-serif';ctx.fillStyle=colors[1];ctx.fillText('PORTFOLIO  /  CASE STUDY',42,120);
  ctx.fillStyle='#f3f2ee';let roleSize=24;const role=item.role||'Portfolio case study';do{ctx.font='500 '+roleSize+'px Arial, sans-serif';if(!ctx.measureText||ctx.measureText(role).width<=450)break;roleSize--}while(roleSize>15);ctx.fillText(role,42,194);
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}
export function createPortfolioLandmark(parent,{item,texture,x,z,y=0,r,h}){
 const root=new T.Group();root.name='Portfolio monument '+item.id;root.position.set(x,y,z);parent.add(root);
 const colors=palette[item.id]||['#30343a','#d1bb96'],owned=[],parts=[];
 function add(geometry,material,label){const m=new T.Mesh(geometry,material);m.name=label;root.add(m);owned.push(geometry,material);parts.push(m);return m}
 const body=add(shell(r,h),new T.MeshStandardMaterial({color:colors[0],roughness:.58,metalness:.3}),'Chamfered solid monument');body.castShadow=true;body.receiveShadow=true;
 // Thin metallic cap and base bands, each octagonal and within footprint.
 const bands=[];for(const cy of [h*.035,h*.18,h*.945]){const g=shell(r*.995,h*.043);g.translate(0,cy,0);bands.push(g)}
 // Slender metal vertical ribs are at the chamfered shoulders, never on the art plane.
 for(const sx of [-1,1])for(const sz of [-1,1]){const g=new T.BoxGeometry(r*.045,h*.74,r*.045);g.translate(sx*r*.665,h*.56,sz*r*.665);bands.push(g.toNonIndexed());g.dispose();}
 const bandsMerged=mergeGeometries(bands,false);bands.forEach(g=>g.dispose());add(bandsMerged,new T.MeshStandardMaterial({color:colors[1],roughness:.43,metalness:.6}),'Metal trim');
 const offset=r*.79, art=fitMedia(r*1.18,h*.57,mediaAspect(item.id)),artY=h*.48;
 add(panelSet(art.w+r*.04,art.h+r*.04,artY,offset),new T.MeshStandardMaterial({color:colors[1],roughness:.52,metalness:.35}),'Artwork edge frames');
 let artwork=null;let originalUV=null;
 if(texture){const g=panelSet(art.w,art.h,artY,offset+r*.008);originalUV=g.attributes.uv.array.slice();artwork=add(g,new T.MeshBasicMaterial({map:texture,toneMapped:false,fog:false}),'Original campaign '+item.id);artwork.userData.landmarkCampaign=item.id;}
 function setArt(t){if(!artwork||!t)return;artwork.material.map=t;artwork.material.needsUpdate=true;const uv=artwork.geometry.attributes.uv;uv.array.set(originalUV);
  if(t.isCanvasTexture&&t.image?.width===t.image?.height){const a=mediaAspect(item.id),uw=Math.min(1,a),vh=Math.min(1,1/a);for(let i=0;i<uv.count;i++)uv.setXY(i,(1-uw)/2+uv.getX(i)*uw,(1-vh)/2+uv.getY(i)*vh);}uv.needsUpdate=true;
 }
 setArt(texture);
 const title=labelTexture(item,colors);owned.push(title);const titleW=Math.min(r*1.18,h*.9),titleH=titleW*144/512;
 const upper=panelSet(titleW,titleH,h*.84,offset+r*.012,{w:titleW,h:titleH,y:h+r*.012});
 const lower=panelSet(titleW,titleW*112/512,h*.25,offset+r*.012);
 for(const [g,start,end] of [[upper,112/256,1],[lower,0,112/256]]){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,start+uv.getY(i)*(end-start));}
 const labels=mergeGeometries([upper,lower],false);upper.dispose();lower.dispose();
 add(labels,new T.MeshBasicMaterial({map:title,toneMapped:false,fog:false}),'Original project name');
 return {root,item,artwork,art,r,h,parts,setArt,dispose(){root.removeFromParent();owned.forEach(o=>o.dispose())}};
}
