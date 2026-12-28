import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Original fictional Punjab kothi interpretation. No real home/address, no invented family identities.
// All original architecture fits the surveyed local envelope ±4.156m X, -4.665..+5.501m Z, -.10..6.221m Y.
export function createFictionalPunjabHome(scene,site,{lite=false}={}){
 const root=new T.Group();root.name="Fictional Punjab kothi";if(!site)return{root,ready:Promise.resolve(false),dispose(){}};
 root.position.set(site.x,site.y,site.z);root.rotation.y=site.yaw;root.scale.setScalar(site.scale);scene.add(root);
 const materials=[],geometries=[],batches=new Map(),shadows=!lite;
 const material=(color,roughness=.82,metalness=.02)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness});materials.push(m);return m};
 const plaster=material('#dfc9ac'),cream=material('#f2e2c2'),terracotta=material('#a76a4b'),darkWood=material('#523d30',.57),glass=material('#5e8488',.24,.2),iron=material('#494c49',.45,.5),stone=material('#8a8270'),plant=material('#527149'),soil=material('#74553d');
 const add=(g,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.updateMatrix();let geo=g.index?g.toNonIndexed():g.clone();geo.applyMatrix4(o.matrix);g.dispose();if(!batches.has(m))batches.set(m,[]);batches.get(m).push(geo)};
 const box=(x,y,z,w,h,d,m)=>add(new T.BoxGeometry(w,h,d),m,x,y,z);
 const cyl=(x,y,z,r,h,m,n=12)=>add(new T.CylinderGeometry(r,r,h,n),m,x,y,z);
 const arch=(x,y,z,w,h,depth,m)=>{const rr=w/2,top=h-rr,shape=new T.Shape();shape.moveTo(-rr,0);shape.lineTo(rr,0);shape.lineTo(rr,top);shape.absarc(0,top,rr,0,Math.PI,false);shape.lineTo(-rr,0);const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:16});add(g,m,x,y,z)};
 // Raised plinth, two cream-plastered stories, broad chajjas, roof parapet with traditional accents.
 box(0,.09,.12,8.15,.18,9.65,stone);box(0,1.60,-.25,7.45,3.02,8.42,plaster);box(0,4.27,-.52,6.92,2.35,7.86,plaster);
 box(0,3.13,-.2,7.86,.24,8.60,cream);box(0,5.53,-.48,7.38,.24,8.15,cream);box(0,5.83,3.55,7.28,.45,.24,terracotta);box(0,5.83,-4.48,7.28,.45,.24,terracotta);
 for(const side of [-1,1])box(side*3.52,5.83,-.48,.24,.45,8.05,terracotta);
 // Actual exterior doorway + front veranda, arched wooden panel set at x=-.28, z=4.45.
 box(-.28,.12,4.93,1.6,.18,.96,stone);arch(-.28,.20,4.02,1.5,2.44,.14,cream);arch(-.28,.22,4.18,1.22,2.26,.16,darkWood);
 box(-.28,1.18,4.37,.055,1.78,.07,terracotta);box(-.10,1.12,4.39,.18,.045,.045,iron);
 box(0,2.84,4.56,7.72,.18,1.40,cream);box(0,2.99,5.19,7.72,.15,.15,terracotta);
 for(const x of [-3.35,3.35]){cyl(x,1.45,5.00,.16,2.60,cream);box(x,.16,5,.44,.14,.44,stone);box(x,2.76,5,.42,.14,.42,terracotta)}
 // Recessed glazed windows, chamfered frames and iron grills on actual wall planes.
 function window(x,y,z,w,h){box(x,y,z,w+.20,h+.20,.14,cream);box(x,y,z+.08,w,h,.10,glass);for(const q of [-.3,0,.3])box(x+w*q,y,z+.15,.035,h,.05,iron);box(x,y,z+.15,w,.035,.05,iron)}
 window(-2.38,1.54,4.01,1.56,1.38);window(1.93,1.54,4.01,1.75,1.45);
 for(const x of [-2.25,.05,2.1])window(x,4.13,3.48,1.24,1.38);
 box(0,3.28,4.02,6.78,.17,1.34,stone);box(0,4.06,4.63,6.78,.08,.12,terracotta);
 for(let i=0;i<20;i++){const x=-3.19+i*.335;box(x,3.71,4.63,.055,.67,.07,iron)}
 for(const side of [-1,1])for(const z of [-2.8,0,2.3]){
  box(side*3.80,1.62,z,.115,1.48,1.46,cream);box(side*3.87,1.62,z,.045,1.25,1.23,glass);box(side*3.90,1.62,z,.053,.045,1.23,iron);
 }
 // Brick lattice/jali accent and terracotta details, no invented personal address.
 for(let i=0;i<11;i++){box(-3.65+i*.66,5.85,3.69,.24,.29,.10,cream)}
 for(const x of [-2.73,2.95]){box(x,.18,4.72,.58,.35,.62,soil);cyl(x,.55,4.72,.25,.45,plant,9);cyl(x,.80,4.72,.19,.27,plant,8)}
 for(const [m,gs] of batches){const g=mergeGeometries(gs);gs.forEach(x=>x.dispose());if(!g)continue;const mesh=new T.Mesh(g,m);mesh.castShadow=shadows;mesh.receiveShadow=true;root.add(mesh);geometries.push(g)}
 // Printed nameplate is a scenic sign; no street address or real-life claim.
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d');c.fillStyle='#593e2c';c.fillRect(0,0,512,128);c.fillStyle='#f4e0b0';c.font='bold 34px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText("GURZANT'S HOUSE",256,43,488);c.font='23px sans-serif';c.fillText('FICTIONAL HOME / PUNJAB',256,86,470);const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;const sm=new T.MeshBasicMaterial({map:t}),sg=new T.PlaneGeometry(2.31,.58),sign=new T.Mesh(sg,sm);sign.position.set(-.28,2.48,4.36);root.add(sign);materials.push(sm);geometries.push(sg);
 root.userData={fictional:true,entrance:site.entrance,site};
 return{root,ready:Promise.resolve(root),dispose(){root.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());t.dispose()}};
}
