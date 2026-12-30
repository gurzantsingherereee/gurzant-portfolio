// Original rural community circle: physically sampled, dry, local outdoor
// dance setting. Uses existing MIT-licensed avatar rigs, no music download.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {HARVEST_VILLAGE as SITE} from './harvest-village-site.js';
import {makePerson} from './npc-characters.js';
import {createLicensedDanceCast} from './dance-session.js';
export const HARVEST_GREEN_STEPS=Object.freeze({id:'harvest-green-steps',name:'Harvest Lantern Circle',x:SITE.x+4.2,z:SITE.z-225.5,radius:2.5});
const site=HARVEST_GREEN_STEPS,TAU=Math.PI*2,local=(x,z)=>({x:x-SITE.x,z:z-SITE.z}),dist=(x,z)=>Math.hypot(x-site.x,z-site.z);
const overlap=(a,b,p=.12)=>a.minX<b.maxX+p&&a.maxX>b.minX-p&&a.minZ<b.maxZ+p&&a.maxZ>b.minZ-p;
export function surveyHarvestGreenSteps(profile,plan,solids=[]){
 if(!plan?.green||!profile?.heightAt)return null;
 const x0=site.x-site.radius,x1=site.x+site.radius,z0=site.z-site.radius,z1=site.z+site.radius,bounds={minX:Math.min(x0,SITE.x+.82),maxX:x1,minZ:z0-.85,maxZ:z1};
 if(bounds.minX<plan.green.minX||bounds.maxX>plan.green.maxX||bounds.minZ<plan.green.minZ||bounds.maxZ>plan.green.maxZ)return null;
 const blockers=[...plan.houses.map(q=>q.bounds),...plan.props.map(q=>q.bounds),...solids];if(blockers.some(b=>overlap(bounds,b)))return null;
 const ys=[];for(let x=bounds.minX;x<=bounds.maxX+.01;x+=.35)for(let z=bounds.minZ;z<=bounds.maxZ+.01;z+=.35){const y=profile.heightAt(x,z);if(!Number.isFinite(y)||profile.waterAt(x,z,.15)||profile.continentSample(x,z)?.biome!=='farmland')return null;ys.push(y);}
 if(Math.max(...ys)-Math.min(...ys)>.48)return null;
 return {...site,bounds,minY:Math.min(...ys),maxY:Math.max(...ys)};
}
export function createHarvestGreenSteps(group,{profile,plan,solids=[],tier='low',castFactory=createLicensedDanceCast}={}){
 const surveyed=surveyHarvestGreenSteps(profile,plan,solids);if(!surveyed)return null;const root=new T.Group();root.name='Harvest Lantern Circle · original community dance';group.add(root);
 const mats=[],geos=[],textures=[],colliders=[],faces=[],parts=new Map();
 const mat=(color,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness:.91,...extra});mats.push(m);return m};
 const earth=mat('#aa6949'),warm=mat('#d2a35c'),cream=mat('#e4cb94'),green=mat('#426a5f'),rust=mat('#a34f43'),wood=mat('#765035'),dark=mat('#48392c'),light=mat('#eed8a4',{emissive:'#e5af6e',emissiveIntensity:.24});
 const yAt=(x,z)=>profile.heightAt(x,z)+.086,point=(x,z,dy=0)=>[x,yAt(x,z)+dy,z];
 function triangle(a,b,c,m,physical=false){const cross=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);if(cross>0){[b,c]=[c,b]}if(!parts.has(m))parts.set(m,[]);const arr=parts.get(m);for(const p of [a,b,c])arr.push(p[0]-SITE.x,p[1],p[2]-SITE.z);if(physical)faces.push([a,b,c]);}
 function rect(x0,x1,z0,z1,m,delta=0,physical=false){const n=Math.ceil((x1-x0)/.32),k=Math.ceil((z1-z0)/.32);for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n,c=z0+(z1-z0)*j/k,d=z0+(z1-z0)*(j+1)/k;const p=point(a,c,delta),q=point(b,c,delta),r=point(a,d,delta),s=point(b,d,delta);triangle(p,r,q,m,physical);triangle(q,r,s,m,physical);}}
 // Radial tiled circle: measured triangles are the actual physical floor;
 // narrow yellow border, alternating warm earth wedges and painted step zones.
 for(let ring=0;ring<7;ring++){const ra=site.radius*ring/7,rb=site.radius*(ring+1)/7;for(let j=0;j<32;j++){const a=TAU*j/32,b=TAU*(j+1)/32,at=(r,t)=>point(site.x+r*Math.cos(t),site.z+r*Math.sin(t)),m=ring===6?warm:ring===5?green:ring<2?cream:(j%4<2?earth:rust);triangle(at(ra,a),at(rb,a),at(rb,b),m,true);if(ra>0)triangle(at(ra,a),at(rb,b),at(ra,b),m,true);}}
 // Connect the circle's west edge with the actual central north-south walkway.
 rect(SITE.x+.82,site.x-2.5,site.z-.7,site.z+.7,cream,0,true);
 for(const s of [-1,1]){const x=site.x+s*.77;rect(x-.48,x+.48,site.z-.48,site.z+.48,green,.013);for(const z of [site.z-.47,site.z+.47])rect(x-.48,x+.48,z-.035,z+.035,warm,.016);}
 for(const [m,a] of parts){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,m);mesh.name='Harvest radial courtyard floor';root.add(mesh);geos.push(g);}
 const decorations=new Map(),tmp=new T.Object3D();
 function mesh(g,m,x,y,z,rx=0,ry=0,rz=0){tmp.position.set(x-SITE.x,y,z-SITE.z);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();const q=g.index?g.toNonIndexed():g;q.applyMatrix4(tmp.matrix);if(q!==g)g.dispose();if(!decorations.has(m))decorations.set(m,[]);decorations.get(m).push(q);}
 function box(x,y,z,w,h,d,m){mesh(new T.BoxGeometry(w,h,d),m,x,y,z)}
 function post(x,z,i){const y=profile.heightAt(x,z);mesh(new T.CylinderGeometry(.075,.105,2.85,10),wood,x,y+1.425,z);mesh(new T.CylinderGeometry(.21,.25,.3,10),dark,x,y+.15,z);colliders.push({id:'harvest-lantern-post-'+i,kind:'harvest-town-square',minX:x-.25,maxX:x+.25,minZ:z-.25,maxZ:z+.25,minY:y,maxY:y+2.85});return y+2.85;}
 const z=site.z-site.radius-.55,xA=site.x-2.1,xB=site.x+2.1,yA=post(xA,z,0),yB=post(xB,z,1),y=(yA+yB)/2;
 box(site.x,y,z,4.4,.14,.17,wood);
 for(let i=0;i<15;i++){const u=i/14,x=xA+(xB-xA)*u,yy=y-.12-.24*Math.sin(Math.PI*u);box(x,yy-.12,z,.025,.36,.024,dark);mesh(new T.SphereGeometry(.075,9,6),light,x,yy-.29,z);const v=new T.BufferGeometry();v.setAttribute('position',new T.Float32BufferAttribute([-.15,0,0,.15,0,0,0,-.30,.035],3));v.computeVertexNormals();mesh(v,[rust,warm,green][i%3],x,yy+.1,z-.025);}
 if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=1024;c.height=224;const ctx=c.getContext?.('2d');if(ctx){ctx.fillStyle='#614b35';ctx.fillRect(0,0,1024,224);ctx.fillStyle='#f0dca4';ctx.textAlign='center';ctx.font='bold 66px Georgia';ctx.fillText('HARVEST LANTERN CIRCLE',512,94,980);ctx.font='bold 27px Arial';ctx.fillText('COMMUNITY STEPS  /  WALK INTO THE CIRCLE',512,164,980);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textures.push(tex);const signMat=mat('#ffffff',{map:tex,side:T.DoubleSide});mesh(new T.PlaneGeometry(3.95,.88),signMat,site.x,y-.04,z+.10);}}
 for(const [m,gs] of decorations){const g=mergeGeometries(gs,false);gs.forEach(q=>q.dispose());if(!g)continue;g.computeBoundingSphere();const o=new T.Mesh(g,m);o.castShadow=tier!=='low';root.add(o);geos.push(g);}
 let cast=null,people=[];function release(){cast?.dispose();cast=null;for(const o of people)o.removeFromParent();people=[];}
 function sample(x,z){if(x<surveyed.bounds.minX||x>surveyed.bounds.maxX||z<surveyed.bounds.minZ||z>surveyed.bounds.maxZ)return null;for(const [a,b,c] of faces){const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-dz*ex;if(Math.abs(det)<1e-9)continue;const X=x-a[0],Z=z-a[2],u=(X*ez-Z*ex)/det,v=(dx*Z-dz*X)/det;if(u<-.00001||v<-.00001||u+v>1.00001)continue;return{x,z,y:a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]),kind:'sidewalk',material:'paver',roadId:'harvest-lantern-circle'};}return null;}
 function context(p){const s=sample(p.x,p.z);return s&&dist(p.x,p.z)<1.85&&Math.abs(p.y-s.y)<1.2?{...site,y:sample(site.x,site.z).y,type:'dance',range:2.6,label:'Join harvest lantern steps'}:null;}
 function update(p,t,round,reduced){const d=dist(p.x,p.z);if(d>(cast?33:22)||p.y-profile.heightAt(p.x,p.z)>14){release();return;}if(!cast){for(const [offset,variant] of [[-1.25,'curator'],[1.25,'chai']]){const x=site.x+offset,z=site.z-1.35,y=sample(x,z)?.y??yAt(x,z),o=makePerson(variant),l=local(x,z);o.position.set(l.x,y,l.z);o.rotation.y=Math.PI;root.add(o);people.push(o);}cast=castFactory(people,people);}cast.update(t,round,reduced);}
 return {root,site:surveyed,colliders,sample,context,update,stats:()=>cast?.stats()||{licensed:0,activeRig:0,poses:0},dispose(){release();root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())}};
}
