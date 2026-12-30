// Original tunnel-inspired covered gallery at Lakefront station. The railway
// remains elevated: this is a weathered arch envelope, not a buried rail line.
// No external artwork, changed tracks, new service stops or player teleports.
import * as T from 'three';
const R=6.12,SPRING=3.6,RISE=1.8,LENGTH=14;
export const METRO_GALLERY_ZONE='beauty';
export const metroGalleryProfile=Object.freeze({radius:R,spring:SPRING,rise:RISE,length:LENGTH});
const hash=(x,y,z)=>{let v=Math.sin(x*77.17+y*35.9+z*18.31)*43758.5453;return v-Math.floor(v)};
function shellGeometry(top,segments,rings,depth=0,z0=-LENGTH/2,z1=LENGTH/2){
 const positions=[],indices=[],colors=[];
 const color=new T.Color();
 const profile=(a)=>[(R+depth)*Math.cos(a),top+SPRING+(RISE+depth)*Math.sin(a)];
 // Both side walls and arch share a continuous cross-section.
 const rows=[[R+depth,top],...[...Array(segments+1)].map((_,i)=>profile(Math.PI*i/segments)),[-R-depth,top]];
 for(let i=0;i<=rings;i++){
  const z=z0+(z1-z0)*i/rings;
  for(let j=0;j<rows.length;j++){
   const [x,y]=rows[j];positions.push(x,y,z);
   const grain=.33+hash(x,y,z)*.13,stain=.07*Math.sin(z*.91+x*2.1)+.06*Math.sin(z*2.3+j*.7),wet=.10*Math.exp(-Math.max(0,y-top)/.75);
   const seam=i%4===0?.045:0;
   color.setRGB(grain+stain-wet-seam,grain+stain-wet-seam-.035,grain+stain-wet-seam-.075);
   colors.push(color.r,color.g,color.b);
  }
 }
 for(let i=0;i<rings;i++)for(let j=0;j<rows.length-1;j++){const a=i*rows.length+j,b=a+rows.length;indices.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function mesh(g,geo,mat,x=0,y=0,z=0,name=''){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.name=name;g.add(o);return o}
export function buildMetroGallery(station,{top,lite,collider}){
 const g=new T.Group();g.name='AIR Lakefront covered concrete gallery';station.add(g);
 const concrete=new T.MeshStandardMaterial({name:'AIR Lakefront weathered vault',vertexColors:true,roughness:.83,side:T.DoubleSide});
 const rib=new T.MeshStandardMaterial({color:0x55534a,roughness:.89,side:T.DoubleSide,vertexColors:true});
 const wire=new T.MeshStandardMaterial({color:0x2e3436,roughness:.5,metalness:.55});
 const lamp=new T.MeshStandardMaterial({color:0xffe1b0,emissive:0xffd08b,emissiveIntensity:1.85,roughness:.4});
 const trim=new T.MeshStandardMaterial({color:0x887e69,roughness:.88});
 const floor=new T.MeshStandardMaterial({color:0x77766c,roughness:.28,metalness:.06,transparent:true,opacity:.72,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 const vault=mesh(g,shellGeometry(top,lite?16:32,lite?16:36),concrete,0,0,0,'Weathered concrete vault');vault.castShadow=!lite;vault.receiveShadow=!lite;
 // Short structural cross-sections add repeating arch shadows without new
 // columns across track or the accessible stair opening.
 for(const z of [-6.8,-3.4,0,3.4,6.8]){
  mesh(g,shellGeometry(top,lite?12:24,2,-.09,z-.14,z+.14),rib,0,0,0,'Concrete expansion rib');
 }
 // Long cable runs, mount boxes and warm luminaires: all above head height or
 // outside the existing side railing. No gameplay lights/shadow passes added.
 for(const side of [-1,1]){
  for(let c=0;c<3;c++)mesh(g,new T.BoxGeometry(.035,.035,13.8),wire,side*(R-.16),top+2.64+c*.105,0,'Service cable');
  for(const z of [-5.2,0,5.2]){
   mesh(g,new T.BoxGeometry(.15,.28,.28),trim,side*(R-.14),top+2.84,z,'Conduit box');
   mesh(g,new T.BoxGeometry(.16,.12,.58),wire,side*(R-.20),top+3.08,z,'Lamp housing');
   mesh(g,new T.BoxGeometry(.055,.09,.46),lamp,side*(R-.31),top+3.08,z,'Warm platform lamp');
  }
  for(const z of [-4.85,-.65,3.95]){
   const p=mesh(g,new T.PlaneGeometry(.54,.92),floor,side*4.61,top+.006,z,'Damp platform patch');p.rotation.x=-Math.PI/2;p.rotation.z=side*.11;
  }
  // Segmented side wall collision boxes; the platform remains inside x<6.0,
  // stairs beyond each end stay unobstructed.
  for(let z=-6.75;z<=6.76;z+=.5)collider(side*R,top+SPRING/2,z,.12,SPRING,.5);
 }
 // Drone/camera collision volumes approximate curved ceiling from above,
 // with no overlap in the verified train envelope (rail+2.51m).
 for(let x=-5.8;x<5.81;x+=.4){
  const roof=top+SPRING+RISE*Math.sqrt(Math.max(0,1-(x/R)**2));
  collider(x,roof,0,.43,.22,LENGTH);
 }
 return g;
}
