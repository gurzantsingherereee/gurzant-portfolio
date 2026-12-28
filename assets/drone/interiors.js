import * as T from 'three';
import portrait from '../portrait.webp';
import { projects } from './projects.js';
export const INTERIORS=[
 {id:'house',name:"Gurzant’s house",description:'Original scenic house interpretation. Personal decor illustrative, not a claim about the real home.'},
 {id:'studio',name:'Creative studio',description:'Screening room, rotating product forms and artwork from the portfolio.'},
 {id:'gallery',name:'Street photography gallery',description:'Placeholder frames: verified Gurzant street-photography originals needed.'},
 {id:'music',name:'Record & music shop',description:'Original fictional shop. No unlicensed recordings or album artwork added.'}
];
export function buildInterior(type,textures,logo){
 const scene=new T.Scene();scene.background=new T.Color('#2b2929');const camera=new T.PerspectiveCamera(52,1,.1,60);camera.position.set(0,3.2,10);camera.lookAt(0,1.6,-3);
 const own=[],rotating=[];const mat=c=>{const m=new T.MeshStandardMaterial({color:c,roughness:.8});return m};
 function mesh(g,m,x,y,z){const o=new T.Mesh(g,typeof m==='string'?mat(m):m);o.position.set(x,y,z);scene.add(o);return o}
 const box=(x,y,z,w,h,d,c)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z);
 const cyl=(x,y,z,r,h,c)=>mesh(new T.CylinderGeometry(r,r,h,24),c,x,y,z);
 function screen(tex,x,y,z,w,h){const m=new T.MeshBasicMaterial({map:tex});return mesh(new T.PlaneGeometry(w,h),m,x,y,z)}
 function label(text,x,y,z,w,h){const c=document.createElement('canvas');c.width=640;c.height=200;const ctx=c.getContext('2d');ctx.fillStyle='#f7ead9';ctx.fillRect(0,0,640,200);ctx.fillStyle='#282828';ctx.font='bold 46px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,320,100,600);const tex=new T.CanvasTexture(c);own.push(tex);screen(tex,x,y,z,w,h)}
 const hemi=new T.HemisphereLight('#fff1d0','#ac8f74',2.4),light=new T.DirectionalLight('#ffa971',3);light.position.set(-5,7,4);scene.add(hemi,light);
 box(0,-.25,-2,16,.5,17,'#8d7761');box(0,3,-10,16,6,.35,'#d5c0a5');box(-8,3,-2,.3,6,16,'#ae947d');box(8,3,-2,.3,6,16,'#9a9a8c');
 for(let x=-6;x<=6;x+=3)box(x,5.55,-5,.13,.1,6,'#f7d39e');
 if(type==='house'){
  label('GURZANT SINGH',0,5,-9.77,6,1.2);box(-3,1.12,-5,5,.22,2,'#8d5334');for(let s of [-1,1])box(-3+s*2, .5,-5,.32,1,.35,'#78492e');
  box(-3,1.58,-5.2,.95,.7,.2,'#20262b');box(-2,1.3,-4.65,.65,.24,.58,'#222628');cyl(-2,1.52,-4.39,.17,.19,'#3c4c54');const ring=mesh(new T.TorusGeometry(.42,.08,8,24),'#161c20',-4.35,1.55,-4.7);
  box(4,1.2,-8.8,2.7,2.4,.7,'#745333');const award=mesh(new T.PlaneGeometry(1.7,1.7),new T.MeshBasicMaterial({map:logo,transparent:true}),4,2.9,-8.37);label('EMPLOYEE OF THE MONTH',4,1.7,-8.35,2.25,.58);
  const tx=new T.TextureLoader().load(portrait);tx.colorSpace=T.SRGBColorSpace;own.push(tx);screen(tx,-5.4,3.8,-9.77,2.2,2.2);
  box(1,.2,1,5,.3,2.8,'#bb8e6d');box(1,.78,1,5,.7,.45,'#cfae93');label('ROOFTOP / SCENIC DECK',4,4.9,-9.77,5,1)
 }else if(type==='studio'){
  const items=projects.filter(p=>p.image).slice(0,8);const hero=textures.get(items[0].id);screen(hero,0,4,-9.72,5,3.9);label('SCREENING ROOM',0,1.55,-9.76,5,.65);
  for(let s of [-1,1]){for(let i=0;i<3;i++){box(s*5,0.7,-4+i*2.2,2.2,1.4,1.8,'#60574e');const item=items[1+(i+(s+1)*1.5)%items.length];const t=textures.get(item.id);if(t){const q=screen(t,s*5,2,-4+i*2.2,1.65,1.8);rotating.push(q)}}}
  for(let i=0;i<3;i++)cyl(-2.3+i*2.3,.44,-.7,1,.88,'#665b50');for(let i=0;i<3;i++){const q=mesh(new T.BoxGeometry(.85,1.5,.65),['#a24731','#d79f49','#4c8d8b'][i],-2.3+i*2.3,1.58,-.7);rotating.push(q)}
  label('PACKAGING / PROCESS BOARD',0,5.4,-9.75,6,.8)
 }else if(type==='gallery'){
  for(let i=0;i<3;i++){box(-4.5+i*4.5,3,-9.65,3.2,3,.16,'#3f3b3a');label('PHOTO PLACEHOLDER',-4.5+i*4.5,3,-9.52,2.9,2.7)}label('STREET PHOTOGRAPHY / ORIGINALS PENDING',0,5.3,-9.65,9,1)
 }else if(type==='music'){
  label('AIR / MUSIC SHOP',0,5,-9.74,7,1.2);for(let i=0;i<4;i++){box(-5+i*3.4,1.4,-8.8,2.6,2.8,.8,'#644c39');for(let j=0;j<4;j++){cyl(-5+i*3.4,.7+j*.51,-8.2,.35,.08,'#22272a').rotation.x=Math.PI/2}}label('Original shop · visit studio soundtrack on portfolio',0,3.6,-9.74,10,.8)
 }
 return {scene,camera,update(t){for(const o of rotating)o.rotation.y=t*.6},resize(w,h){camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix()},dispose(){scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});own.forEach(t=>t.dispose())}}
}
