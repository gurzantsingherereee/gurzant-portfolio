// Original far architectures: projective atlas from the actual decoded source
// model geometry/materials, with distinctive measured-envelope proxy shells.
// Nothing here changes placement, collider or full-detail model coordinates.
import * as T from 'three';
import atlasUrl from './infill/proxy-atlas.webp?url';
import ATLAS from './infill/proxy-atlas.json';
const TINT={
 InfillTownhouse:'#d1ba98',InfillHaveli:'#c8b090',InfillGallery:'#ae806d',InfillScreenOffice:'#b4b3a2',InfillTerrace:'#c6957e',InfillDecoCafe:'#769b91',InfillHeritage:'#c5ab85',InfillStudio:'#aa785e',InfillOffice:'#b4b6b0',InfillBalcony:'#bd8c78',
 EastBankResidential:'#c8bba4',EastBankOffice:'#84a4ab',EastBankTerraced:'#b6b2a2',EastBankCrown:'#86a4aa'
};
export const INFILL_PROXY_ATLAS_BYTES=ATLAS.tile*ATLAS.columns*ATLAS.tile*ATLAS.rows*4;
export const INFILL_PROXY_GPU_MIP_BYTES=Math.round(INFILL_PROXY_ATLAS_BYTES*4/3);
export const INFILL_PROXY_ATLAS=ATLAS;
export function proxyUV(name,point,model,normal){
 const {min:a,max:b}=model, f=(i)=>T.MathUtils.clamp((point[i]-a[i])/(b[i]-a[i]),0,1);
 const nx=Math.abs(normal[0]),ny=Math.abs(normal[1]),nz=Math.abs(normal[2]);let u,v,face;
 if(ny>=nx&&ny>=nz){face=4;u=f(0);v=1-f(2);}
 else if(nx>=nz){face=normal[0]>=0?0:1;u=face===0?1-f(2):f(2);v=f(1);}
 else {face=normal[2]>=0?2:3;u=face===2?f(0):1-f(0);v=f(1);}
 const slot=ATLAS.models.indexOf(name)*5+face;if(slot<0)throw Error('Missing model projection '+name);
 const {tile,pad,columns,rows}=ATLAS,inner=tile-2*pad;
 return [((slot%columns)*tile+pad+.5+u*(inner-1))/(tile*columns),1-(Math.floor(slot/columns)*tile+pad+.5+(1-v)*(inner-1))/(tile*rows)];
}
export function createInfillProxyGeometry(name,model){
 if(!model||!ATLAS.models.includes(name))throw Error('Unknown original proxy '+name);
 const {min:a,max:b}=model,to=(v)=>v.map((x,i)=>a[i]+x*(b[i]-a[i]));
 const pos=[],norm=[],uv=[],colors=[],tint=new T.Color(TINT[name]||'#a8a39c');
 function tri(x,y,z){
  x=to(x);y=to(y);z=to(z);
  const v=new T.Vector3(...y).sub(new T.Vector3(...x)).cross(new T.Vector3(...z).sub(new T.Vector3(...x))).normalize(),n=v.toArray();
  const c=tint.clone().multiplyScalar(n[1]>.7?.88:n[1]<-.7?.68:n[0]>.7?.95:1);
  for(const p of [x,y,z]){pos.push(...p);norm.push(...n);uv.push(...proxyUV(name,p,model,n));colors.push(c.r,c.g,c.b);}
 }
 const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
 // Extruded x,z polygon CCW as seen from below, and floor/roof.
 function extrude(poly,y0,y1){
  const A=poly.map(([x,z])=>[x,y0,z]),B=poly.map(([x,z])=>[x,y1,z]);
  for(let i=1;i<poly.length-1;i++){tri(A[0],A[i],A[i+1]);tri(B[0],B[i+1],B[i]);}
  for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length;quad(A[i],B[i],B[j],A[j]);}
 }
 const box=(x0,x1,y0,y1,z0,z1)=>extrude([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],y0,y1);
 // Gabled or sawtooth roof along z, with x/z-aligned end walls. Roof slopes
 // receive the roof projection, never an unrelated model's neighboring tile.
 function gable(x0,x1,y0,y1,z0,z1,ridge=(z0+z1)/2){
  const A=[x0,y0,z0],B=[x0,y0,z1],C=[x0,y1,ridge],D=[x1,y0,z0],E=[x1,y0,z1],F=[x1,y1,ridge];
  tri(A,B,C);tri(D,F,E);quad(A,C,F,D);quad(C,B,E,F);quad(A,D,E,B);
 }
 function roofRoom(y0,y1,x0=.12,x1=.40,z0=.12,z1=.40){box(x0,x1,y0,y1,z0,z1);}
 switch(name){
 case 'InfillDecoCafe':
  extrude([[.04,.05],[.98,.05],[.98,.70],[.90,.86],[.75,.94],[.04,.94]],0,.84);
  box(.04,.70,.84,.875,.05,.91);roofRoom(.875,1,.13,.40,.09,.39);break;
 case 'InfillHeritage':
 case 'InfillHaveli':
  box(.035,.965,0,.86,.06,.94);box(.025,.975,.86,.895,.052,.948);
  roofRoom(.895,1,name==='InfillHaveli'?.56:.14,name==='InfillHaveli'?.87:.40,.12,.39);break;
 case 'InfillStudio':
  box(.04,.96,0,.86,.05,.94);roofRoom(.86,1,.14,.43,.11,.35);
  for(let j=0;j<3;j++)gable(.08+j*.30,.30+j*.30,.86,.94,.38,.89,.81);break;
 case 'InfillGallery':
  box(.035,.965,0,.87,.06,.94);box(.21,.79,.87,1,.22,.78);break;
 case 'InfillTownhouse':
  box(.035,.965,0,.79,.06,.94);gable(.025,.49,.79,1,.045,.955);gable(.51,.975,.79,.985,.045,.955);break;
 case 'InfillOffice':
  box(.055,.945,0,.725,.045,.955);box(.18,.88,.725,.91,.10,.77);roofRoom(.91,1,.30,.52,.17,.43);break;
 case 'InfillScreenOffice':
  box(.055,.945,0,.82,.045,.955);box(.15,.85,.82,.93,.15,.85);roofRoom(.93,1,.28,.72,.25,.75);break;
 case 'InfillBalcony':
  box(.055,.945,0,.87,.05,.95);box(.22,.80,.87,.94,.15,.84);roofRoom(.94,1,.20,.43,.18,.40);break;
 case 'InfillTerrace':
  box(.04,.96,0,.48,.06,.94);box(.10,.91,.48,.72,.08,.82);box(.17,.84,.72,.90,.10,.72);roofRoom(.90,1,.19,.46,.15,.39);break;
 case 'EastBankResidential':
  box(.02,.98,0,.93,.02,.98);box(.22,.78,.93,1,.22,.78);break;
 case 'EastBankOffice':
  box(.02,.98,0,.88,.02,.98);box(.12,.88,.88,.96,.12,.88);box(.29,.71,.96,1,.29,.71);break;
 case 'EastBankTerraced':
  box(.02,.98,0,.53,.02,.98);box(.08,.92,.53,.77,.08,.87);box(.14,.86,.77,.94,.14,.76);roofRoom(.94,1,.27,.65,.27,.59);break;
 case 'EastBankCrown':
  box(.02,.98,0,.88,.02,.98);box(.10,.90,.88,.94,.10,.90);box(.28,.72,.94,.99,.28,.72);box(.46,.54,.99,1,.46,.54);break;
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeBoundingBox();g.computeBoundingSphere();return g;
}
// One texture shared by all far instances, deferred until after game entry;
// old tinted proxy geometry remains visible if the image/network fails.
// No server requests/tests need browser decoding.
export function createInfillProxyMaterial({loadTexture=null}={}){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0,side:T.FrontSide});
 let closed=false,texture=null,ready=Promise.resolve(false);
 if(loadTexture||typeof Image!=='undefined'&&typeof document!=='undefined'){
  ready=Promise.resolve().then(()=>loadTexture?loadTexture():new T.TextureLoader().loadAsync(atlasUrl)).then(t=>{
   if(closed){t.dispose();return false;}
   t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
   texture=t;material.map=t;material.vertexColors=false;material.needsUpdate=true;return true;
  }).catch(()=>false);
 }
 return{material,ready,get loaded(){return !!texture;},dispose(){closed=true;texture?.dispose();material.dispose()}};
}
