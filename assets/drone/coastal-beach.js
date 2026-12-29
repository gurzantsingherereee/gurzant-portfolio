import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createGreeneryLayer} from './greenery.js';
import {MARINA} from './planning/organic-geography-v3.js';
const colour=new T.Color(),matrix=new T.Matrix4(),quat=new T.Quaternion(),pos=new T.Vector3(),scale=new T.Vector3();
const seed=n=>{const v=Math.sin(n*127.1+31.17)*43758.5453;return v-Math.floor(v)};
function coloured(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){
 const q=g.index?g.toNonIndexed():g;if(q!==g)g.dispose();if(!q.attributes.normal)q.computeVertexNormals();
 q.deleteAttribute('uv');q.deleteAttribute('uv1');q.rotateX(rx);q.rotateY(ry);q.rotateZ(rz);q.translate(x,y,z);
 colour.set(c);const a=new Float32Array(q.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=colour.r;a[i+1]=colour.g;a[i+2]=colour.b}
 q.setAttribute('color',new T.BufferAttribute(a,3));return q
}
function joined(parts){const geo=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());geo.computeBoundingSphere();return geo}
function lowPalm(){
 const parts=[coloured(new T.CylinderGeometry(.17,.29,6.15,7,6),'#96734f',0,3.075,0)];
 for(let i=0;i<10;i++){
  const a=i*Math.PI*.2,w=i%2?.40:.48,length=3.5+seed(i)*.9,verts=[],indices=[];
  for(let k=0;k<=8;k++){
   const t=k/8,r=t*length,leafWidth=w*Math.sin(t*Math.PI),y=6.10+1.03*Math.sin(t*Math.PI)-1.43*t*t;
   for(const side of [-1,0,1])verts.push(r*Math.cos(a)+leafWidth*side*-Math.sin(a),y+(side===0?.085:0),r*Math.sin(a)+leafWidth*side*Math.cos(a));
   if(k){const n=k*3;indices.push(n-3,n-2,n,n-2,n+1,n,n-2,n-1,n+1,n-1,n+2,n+1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);
  parts.push(coloured(g,i%3===0?'#688336':i%2?'#436e38':'#507743'));
 }
 return joined(parts);
}
function umbrella(p){
 const palettes=[['#d68255','#f6e1b5'],['#337f83','#f1dfc5'],['#bc9e59','#fff1d1']],cols=palettes[p.tone],parts=[];
 const pBox=(w,h,d,c,x,y,z,rz=0)=>parts.push(coloured(new T.BoxGeometry(w,h,d),c,x+p.x,y+p.y,z+p.z,0,0,rz));
 const leg=(x,z)=>pBox(.05,.30,.05,'#8f7458',x,.15,z);
 const trunk=coloured(new T.CylinderGeometry(.043,.045,2.24,10),'#92765b',p.x,p.y+1.12,p.z);parts.push(trunk);
 // Curved panel geometry. Fabric extends down into its scalloped hem.
 for(let i=0;i<12;i++){
  const verts=[],indices=[],a=i*Math.PI/6,b=a+Math.PI/6;
  for(let j=0;j<=5;j++)for(let k=0;k<=3;k++){
   const r=j/5*1.55,theta=a+(b-a)*k/3,y=2.35-.23*(r/1.55)**1.4-.045*Math.sin(k*Math.PI/3)*(r/1.55)**4;
   verts.push(p.x+Math.cos(theta)*r,p.y+y,p.z+Math.sin(theta)*r);
   if(j&&k){const t=j*4+k;indices.push(t-5,t-1,t,t-5,t,t-4)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);
  parts.push(coloured(g,cols[i%2]));
 }
 parts.push(coloured(new T.SphereGeometry(.08,8,6),'#b9955d',p.x,p.y+2.38,p.z));
 for(const side of [-1,1]){
  const z=side*.96;
  for(const x of [-.92,.48])for(const zz of [-.27,.27])leg(x,z+zz);
  pBox(1.78,.085,.68,'#ad9878',-.22,.30,z);pBox(.92,.085,.61,'#e6dac0',-.62,.36,z);
  pBox(.83,.075,.61,cols[0],.28,.55,z,.49);
  pBox(.20,.045,.63,cols[1],.63,.71,z,.49);
  for(let i=0;i<5;i++)pBox(.04,.014,.61,cols[0],-.95+i*.17,.408,z);
 }
 return parts
}
// Sparse original sea foam. This is a height-layered ribbon following the
// actual sampled coast, never a giant white torus or a screen-space effect.
function surfGeometry(terrain){
 const vertices=[],uv=[],indices=[];
 let previous=null;
 for(let z=-258;z<=254;z+=1.5){
  if(z>MARINA.minZ-4&&z<MARINA.maxZ+4){previous=null;continue}
  const c=terrain.coastX(z),i=vertices.length/3;
  for(const d of [3.8,.065]){vertices.push(c-d,-.342,z);uv.push(d/3.8,z)}
  if(previous!==null)indices.push(previous,previous+1,i,previous+1,i+1,i);
  previous=i;
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeBoundingSphere();return g;
}
export function createCoastalBeach(scene,plan,terrain,assets,{lite=false}={}){
 const root=new T.Group();root.name='Original coastal beach recreation';scene.add(root);
 const propsMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide});
 const fallbackGeo=lowPalm(),fallback=new T.InstancedMesh(fallbackGeo,propsMat,plan.palms.length);fallback.name='Coastal palms · low detail';fallback.castShadow=!lite;fallback.receiveShadow=!lite;root.add(fallback);
 const axis=new T.Vector3(0,1,0);
 function fallbackSelection(active){
  let i=0;for(const p of plan.palms){if(active.has(p.id))continue;matrix.compose(pos.set(p.x,p.y,p.z),quat.setFromAxisAngle(axis,p.yaw),scale.setScalar(p.scale));fallback.setMatrixAt(i++,matrix)}
  fallback.count=i;fallback.visible=i>0;fallback.instanceMatrix.needsUpdate=true;if(i){fallback.computeBoundingSphere();fallback.computeBoundingBox()}
 }
 fallbackSelection(new Set());
 const vegetation=createGreeneryLayer(root,assets,plan.palms,{kind:'beach',lite,onSelection:fallbackSelection});
 // One static visible batch per recreation pocket. Original folded canvas
 // umbrellas, planted poles, open timber reclining chairs and distinct shades.
 const furniture=[];
 for(const zone of [...new Set(plan.loungers.map(p=>p.zone))]){
  const locations=plan.loungers.filter(p=>p.zone===zone),geo=joined(locations.flatMap(umbrella)),mesh=new T.Mesh(geo,propsMat);mesh.name='Beach furniture '+zone;mesh.castShadow=!lite;mesh.receiveShadow=!lite;
  root.add(mesh);furniture.push(mesh)
 }
 const uniforms={uTime:{value:0},uWeather:{value:0},uNight:{value:0},uDetail:{value:lite?0:1}};
 const surfMaterial=new T.ShaderMaterial({name:'Coastal breaking surf',uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec2 v;varying vec3 wp;void main(){v=uv;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`varying vec2 v;varying vec3 wp;uniform float uTime,uWeather,uNight,uDetail;
 void main(){
 float drift=sin(v.y*.37+uTime*.31)*.07+sin(v.y*.81)*.033;
 float line=fract(v.x+uTime*.25+drift);float f=1.-smoothstep(.021,.12,abs(line-.27));
 float breakup=.55+.45*sin(v.y*1.13+sin(v.y*.23)*2.1+uTime*.9);
 if(uDetail>.5){float thin=abs(fract(v.x*1.7+uTime*.31+drift*.6)-.38);f=max(f,(1.-smoothstep(.01,.056,thin))*.37);breakup*=.75+.25*cos(v.y*3.1+uTime*.67);}
 float fade=(1.-smoothstep(.73,1.,v.x))*smoothstep(.015,.10,v.x);
 float dist=length(cameraPosition-wp),a=f*fade*(.26+uWeather*.15)*breakup*(1.-smoothstep(85.,170.,dist));
 vec3 c=mix(vec3(.94,.91,.78),vec3(.20,.25,.29),uNight);gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const surf=new T.Mesh(surfGeometry(terrain),surfMaterial);surf.name='West coast wave wash';surf.renderOrder=1;root.add(surf);
 let tier=lite?'low':'high';
 function update(point,t,height,weather,time){vegetation.update(height>36?{x:1000,z:1000}:point);uniforms.uTime.value=t;uniforms.uWeather.value=weather==='rain'?1:0;uniforms.uNight.value=time==='night'?1:0;
  surf.visible=height<82&&terrain.seaSigned(point.x,point.z)<150;
 }
 return{root,plan,vegetation,fallback,surf,furniture,update,setTier(v){tier=v;vegetation.setTier(v);uniforms.uDetail.value=v==='low'?0:1;fallback.castShadow=v!=='low';fallback.receiveShadow=v!=='low';for(const m of furniture){m.castShadow=v!=='low';m.receiveShadow=v!=='low'}},dispose(){vegetation.dispose();fallback.dispose();fallbackGeo.dispose();propsMat.dispose();for(const m of furniture)m.geometry.dispose();surf.geometry.dispose();surfMaterial.dispose();root.removeFromParent()}};
}
