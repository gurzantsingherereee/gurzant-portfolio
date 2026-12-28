import * as T from 'three';
import portrait from '../portrait.webp';
import { projects } from './projects.js';
import {OFFICE_INTERIORS} from './career-story.js';
import {buildCareerOffice} from './career-interiors.js';
export const INTERIORS=[
 {id:'house',name:"Gurzant’s house",description:'Original scenic house interpretation. Personal decor illustrative, not a claim about the real home.'},
 {id:'studio',name:'Creative studio',description:'Screening room, rotating product forms and artwork from the portfolio.'},
 {id:'gallery',name:'Street photography gallery',description:'Placeholder frames: verified Gurzant street-photography originals needed.'},
 {id:'music',name:'Record & music shop',description:'Original fictional shop. No unlicensed recordings or album artwork added.'},
 {id:'disco',name:'Night District disco',description:'Original neon scene, slow floor lights, DJ and motion screening.'},
 {id:'cafe',name:'Creative café',description:'Chai counter, rooftop fairy lights and journal menu.'},
 ...OFFICE_INTERIORS
];
export function buildInterior(type,textures,logo){
 const scene=new T.Scene();scene.background=new T.Color('#2b2929');const camera=new T.PerspectiveCamera(52,1,.1,60);camera.position.set(0,3.2,10);camera.lookAt(0,1.6,-3);
 const own=[],rotating=[],dancers=[],floorLights=[],videos=[];const mat=c=>{const m=new T.MeshStandardMaterial({color:c,roughness:.8});return m};
 function mesh(g,m,x,y,z){const o=new T.Mesh(g,typeof m==='string'?mat(m):m);o.position.set(x,y,z);scene.add(o);return o}
 const box=(x,y,z,w,h,d,c)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z);
 const cyl=(x,y,z,r,h,c)=>mesh(new T.CylinderGeometry(r,r,h,24),c,x,y,z);
 function screen(tex,x,y,z,w,h){const m=new T.MeshBasicMaterial({map:tex});return mesh(new T.PlaneGeometry(w,h),m,x,y,z)}
 function label(text,x,y,z,w,h){const c=document.createElement('canvas');c.width=640;c.height=200;const ctx=c.getContext('2d');ctx.fillStyle='#f7ead9';ctx.fillRect(0,0,640,200);ctx.fillStyle='#282828';ctx.font='bold 46px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,320,100,600);const tex=new T.CanvasTexture(c);own.push(tex);screen(tex,x,y,z,w,h)}
 const hemi=new T.HemisphereLight('#fff1d0','#ac8f74',2.4),light=new T.DirectionalLight('#ffa971',3);light.position.set(-5,7,4);scene.add(hemi,light);
 box(0,-.25,-2,16,.5,17,'#8d7761');box(0,3,-10,16,6,.35,'#d5c0a5');box(-8,3,-2,.3,6,16,'#ae947d');box(8,3,-2,.3,6,16,'#9a9a8c');
 for(let x=-6;x<=6;x+=3)box(x,5.55,-5,.13,.1,6,'#f7d39e');
 if(type.startsWith('office-')){buildCareerOffice({type,scene,screen,label,box,cyl,mesh,textures,own})
 }else if(type==='house'){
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
 }else if(type==='disco'){
  label('AIR / NIGHT SESSION',0,5.1,-9.7,8,1.2);box(0,1,-8,5.5,2,2.1,'#222e44');box(0,2.12,-8,5.8,.24,2.4,'#be7240');
  for(let i=0;i<2;i++)cyl(-1.5+i*3,2.32,-8, .64,.12,'#2c3c54');const dj=mesh(new T.SphereGeometry(.3,12,8),'#b28a6b',0,3,-8.4);box(0,2.54,-8.4,.7,.8,.4,'#9881b7');
  const mb=mesh(new T.SphereGeometry(.82,18,12),new T.MeshStandardMaterial({color:'#d5d8f3',metalness:.9,roughness:.18}),0,4.9,-3);rotating.push(mb);
  for(let i=0;i<7;i++)for(let j=0;j<7;j++){const material=new T.MeshStandardMaterial({color:j%2?'#663c86':'#285a78',emissive:j%2?'#8c5aba':'#4a94bd',emissiveIntensity:.4,roughness:.75});const o=box(-3.4+i*1.15,.04,-5+j*1.13,1.07,.08,1.06,material);floorLights.push(o)}
  for(let j=0;j<5;j++){const g=new T.Group();g.position.set(-3.3+j*1.65,.1,-2+(j%2)*1.5);scene.add(g);const body=new T.Mesh(new T.BoxGeometry(.38,.65,.33),mat(['#cf6b87','#e3af6d','#688fba'][j%3]));body.position.y=1.03;g.add(body);const head=new T.Mesh(new T.SphereGeometry(.21,10,6),mat('#ba905f'));head.position.y=1.57;g.add(head);dancers.push(g)}
  for(let s of [-1,1]){const item=projects.find(p=>p.video&&p.id===(s<0?'haldirams-motion':'newatoms'));if(item?.video){const video=document.createElement('video');video.src=item.video;video.muted=true;video.loop=true;video.playsInline=true;video.preload='metadata';const vtex=new T.VideoTexture(video);vtex.colorSpace=T.SRGBColorSpace;own.push(vtex);videos.push(video);screen(vtex,s*5,3.5,-9.65,3.7,2.5);video.play().catch(()=>{})}}
 }else if(type==='cafe'){
  label('AIR / CHAI & NOTES',0,5.2,-9.72,7.3,1.2);box(0,1,-7.5,8,2,2,'#8d5b37');box(0,2.1,-7.5,8.3,.23,2.2,'#efd5ad');for(let i=-2;i<=2;i++){cyl(i*1.1,2.35,-7.4,.18,.36,'#a57255');cyl(i*1.1,2.56,-7.4,.13,.03,'#b59373')}
  for(let s of [-1,1])for(let j=0;j<3;j++){cyl(s*4,.75,-4+j*2.6,.82,.17,'#ae8050');cyl(s*4,.34,-4+j*2.6,.12,.7,'#563922');box(s*4+1.05,.37,-4+j*2.6,.65,.7,.65,'#9a5f3e')}
  for(let x=-6;x<=6;x+=.75){mesh(new T.SphereGeometry(.07,8,6),new T.MeshBasicMaterial({color:'#ffd48f'}),x,5.15-Math.cos(x*.3)*.42,-2)}
  label('JOURNAL MENU / DESIGN NOTES',0,3.8,-9.72,7,1.0);
 }else if(type==='music'){
  label('AIR / MUSIC SHOP',0,5,-9.74,7,1.2);for(let i=0;i<4;i++){box(-5+i*3.4,1.4,-8.8,2.6,2.8,.8,'#644c39');for(let j=0;j<4;j++){cyl(-5+i*3.4,.7+j*.51,-8.2,.35,.08,'#22272a').rotation.x=Math.PI/2}}label('Original shop · visit studio soundtrack on portfolio',0,3.6,-9.74,10,.8)
 }
 return {scene,camera,update(t){for(const o of rotating)o.rotation.y=t*.6;dancers.forEach((d,i)=>{d.rotation.y=Math.sin(t*2+i)*.65;d.position.y=.1+Math.abs(Math.sin(t*2.1+i))*.1});floorLights.forEach((o,i)=>{o.material.emissiveIntensity=.3+.25*(1+Math.sin(t*.8+i*.13))})},resize(w,h){camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix()},dispose(){videos.forEach(v=>{v.pause();v.removeAttribute("src");v.load()});scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});own.forEach(t=>t.dispose())}}
}
