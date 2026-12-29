import {makeAircraft} from '../../assets/drone/skypark.js';
import * as T from 'three';
import {W,H,sites,rand} from './geography.js';
export function makeWorld(canvas,geo){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
 if(!gl)return null;
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.02,620);
 const tex=new T.CanvasTexture(geo.canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 const ground=new T.MeshLambertMaterial({map:tex});
 const grain=rand(43021),data=new Uint8Array(256*256*4);
 for(let i=0;i<data.length;i+=4){
  const v=125+grain()*130;data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;
 }
 const detail=new T.DataTexture(data,256,256);detail.wrapS=detail.wrapT=T.RepeatWrapping;
 detail.generateMipmaps=true;detail.minFilter=T.LinearMipmapLinearFilter;detail.magFilter=T.LinearFilter;detail.needsUpdate=true;
 ground.onBeforeCompile=shader=>{
  shader.uniforms.grainTex={value:detail};
  shader.fragmentShader='uniform sampler2D grainTex;\n'+shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    diffuseColor.rgb*=0.4 + .48*texture2D(grainTex,vMapUv*vec2(130.,73.)).r+.32*texture2D(grainTex,vMapUv*vec2(39.,22.)).r;`)
 };
 const light=new T.DirectionalLight(0xffefcf,2.25);light.position.set(-80,48,-62);
 scene.add(light,new T.HemisphereLight(0xedf9ff,0xa7abae,1.65));
 scene.fog=new T.FogExp2(0xdce5dd,.006);
 const sky=new T.Mesh(new T.SphereGeometry(520,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir;
 void main(){
 vec3 d=normalize(dir);float a=max(0.,d.y);
 vec3 sky=mix(vec3(.862,.898,.866),vec3(.198,.498,.706),pow(min(1.,a*1.7),.67));
 float s=max(0.,dot(d,normalize(vec3(-.57,.25,-1.))));
 gl_FragColor=vec4(sky+vec3(1.,.65,.25)*(.27*pow(s,14.)+pow(s,1600.)),1.);}`}));
 scene.add(sky);
 const ocean=new T.Mesh(new T.PlaneGeometry(3400,2500),new T.MeshBasicMaterial({color:0x216782}));
 ocean.rotation.x=-Math.PI/2;ocean.position.set(1000,-.55,550);scene.add(ocean);
 // Keep a fixed moving window of terrain tiles. All vertices use global
 // grid samples at shared edges, with local coordinates in kilometres.
 const tiles=new Map(),N=64,B=64;
 let cell='';
 const groves=new Map(),treeShape=new T.ConeGeometry(.56,1,5),pine=new T.MeshLambertMaterial();
 function forest(i,j){
  const f=rand(2876+129*i+j),trees=[];
  for(let k=0;k<1550;k++){
   const x=(i+f())*B,z=(j+f())*B;
   if(!geo.woodland(x,z))continue;
   const h=.48+f()*.84;
   trees.push([x,geo.height(x,z)+h*.28,z,h,h,h,f()*6,[0x225544,0x316549,0x305b38,0x4c7839,0x193f34][Math.floor(f()*5)]])
  }
  return instances(treeShape,pine,trees)
 }
 function tile(tx,tz,reuse){
  const g=reuse?.geometry||new T.PlaneGeometry(B,B,N,N).rotateX(-Math.PI/2),{position:p,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
   const x=tx*B+i%(N+1),z=tz*B+Math.floor(i/(N+1));
   p.setY(i,x<0||z<0||x>W||z>H?-1:geo.height(x,z));uv.setXY(i,x/W,1-z/H)
  }
  p.needsUpdate=uv.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=reuse||new T.Mesh(g,ground);
  mesh.position.set(tx*B+B/2,0,tz*B+B/2);scene.add(mesh);return mesh;
 }
 function refresh(x,z){
  const a=Math.floor(x/B),b=Math.floor(z/B);
  if(cell===a+':'+b)return;
  cell=a+':'+b;
  const needed=new Map(),pool=[];
  for(let i=a-4;i<=a+4;i++)for(let j=b-4;j<=b+4;j++){
   if(i>=0&&j>=0&&i*B<W&&j*B<H)needed.set(i+':'+j,[i,j])
  }
  for(const [key,mesh] of tiles)if(!needed.has(key)){tiles.delete(key);scene.remove(mesh);pool.push(mesh)}
  for(const [key,[i,j]] of needed)if(!tiles.has(key))tiles.set(key,tile(i,j,pool.pop()));
  for(const mesh of pool)mesh.geometry.dispose();
  for(const [k,m] of groves)if(!needed.has(k)||Math.abs(needed.get(k)[0]-a)>1||Math.abs(needed.get(k)[1]-b)>1){
   scene.remove(m);m.dispose();groves.delete(k)
  }
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
   const k=i+':'+j;if(needed.has(k)&&!groves.has(k))groves.set(k,forest(i,j))
  }
 }
 const seed=rand(116),dummy=new T.Object3D();
 const block=new T.BoxGeometry(),metal=new T.MeshStandardMaterial({roughness:.52,metalness:.14});
 function instances(geom,material,entries,group=scene){
  const m=new T.InstancedMesh(geom,material,entries.length);
  for(let [i,[x,y,z,w,h,d,angle,c]] of entries.entries()){
   dummy.position.set(x,y,z);dummy.rotation.set(0,angle,0);dummy.scale.set(w,h,d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new T.Color(c));
  }
  group.add(m);return m
 }
 const facade=document.createElement('canvas');facade.width=64;facade.height=128;
 const ctx=facade.getContext('2d');ctx.fillStyle='#ecf7ff';ctx.fillRect(0,0,64,128);
 for(let i=0;i<8;i++)for(let j=0;j<22;j++){
  ctx.fillStyle=seed()>.82?'#ffe2a5':seed()>.5?'#607f94':'#416275';ctx.fillRect(i*8+1,j*6+1,6,4)
 }
 const windows=new T.CanvasTexture(facade);windows.colorSpace=T.SRGBColorSpace;
 const glass=new T.MeshStandardMaterial({map:windows,roughness:.38});
 for(const s of sites.filter(s=>s.r)){
  const towers=[],roofs=[],shade=[];
  for(let k=0;k<s.r*10;k++){
   const r=Math.pow(seed(),.72)*s.r*1.35,a=seed()*Math.PI*2,x=s.x+Math.cos(a)*r,z=s.z+Math.sin(a)*r;
   const y=geo.height(x,z);if(y<.05)continue;
   const h=(.4+seed()**2*7*Math.exp(-r*.04))*(s.i===0?1.45:1),w=.55+seed()*1.18;
   towers.push([x,y+h/2-.2,z,w,h+.4,w*.83,-a,seed()>.45?0xbfcdd2:0xffebd1]);
   shade.push([x+h*.41,y+.015,z+h*.29,w+h*.98,.012,w*.9,-.61,0x263c44]);
   roofs.push([x,y+h,z,w+.04,.1,w*.83+.04,-a,0xd5d2bb])
  }
  instances(block,new T.MeshBasicMaterial({transparent:true,opacity:.38,depthWrite:false}),shade);instances(block,glass,towers);instances(block,metal,roofs)
 }
 // Signature spire, estate and slate wings are visual proxies at survey scale.
 function solid(parent,g,c,x,y,z,w,h,d){const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.52}));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh}
 const box=(par,c,...a)=>solid(par,block,c,...a);
 const capital=sites[0],estate=sites[1];
 for(let i=0;i<5;i++)box(scene,0x668ba1,capital.x,1.7+3*i,capital.z,3-i*.56,3,3-i*.56);
 box(scene,0xf4e1bc,capital.x,16,capital.z,.12,3,.12);
 const manor=new T.Group();manor.position.set(estate.x,geo.height(estate.x,estate.z),estate.z);scene.add(manor);
 box(manor,0x8ba657,0,-.4,0,15,.95,13);box(manor,0xe6d8b9,0,.13,2,9,.16,8);
 for(let i=-1;i<=1;i++){
  let x=i*3.9,z=i?0:-1.4;
  box(manor,0xffefcf,x,1.32,z,3.9,2.5,3.7);
  let roof=solid(manor,new T.CylinderGeometry(.75,1,1,4),0x344453,x,3.1,z,3,1.25,2.95);roof.rotation.y=Math.PI/4;
  for(let j=-1;j<=1;j++)for(let k=0;k<2;k++)box(manor,0x355565,x+j,1+k,z+1.87,.48,.75,.05)
 }
 box(manor,0x42babb,-5,.15,4,3,.1,2);
 const pad=solid(manor,new T.CylinderGeometry(1,1,1,48),0x1f343f,0,3.84,-1.4,1.62,.15,1.62);
 for(let x of [-.44,.44])box(manor,0xffe3ac,x,3.94,-1.4,.2,.05,1.55);
 box(manor,0xffe3ac,0,3.94,-1.4,.94,.05,.18);
 const cyl=new T.CylinderGeometry(1,1,1,24);
 const row=[];
 for(let x of [-7,7])for(let i=-5;i<=5;i++)row.push([x,.9,i,1.15,2,1.15,0,0x244e35]);
 instances(treeShape,pine,row,manor);
 for(let x of [-1.5,-.65,.65,1.5])solid(manor,cyl,0xfff9e5,x,1.48,.74,.115,2.75,.115);
 solid(manor,cyl,0xf8e4bd,0,.3,3.85,1.4,.3,1.4);
 solid(manor,cyl,0x308ba3,0,.48,3.85,1.22,.08,1.22);
 solid(manor,cyl,0xffedc4,0,.85,3.85,.21,.85,.21);
 solid(manor,cyl,0xffedc4,0,1.12,3.85,.59,.15,.59);
 const pole=new T.Group();scene.add(pole);
 const ring=new T.Mesh(new T.TorusGeometry(2.2,.11,6,56),new T.MeshBasicMaterial({color:0xffb448}));ring.rotation.x=Math.PI/2;pole.add(ring);
 const stem=new T.Mesh(new T.CylinderGeometry(.05,.08,14,8),new T.MeshBasicMaterial({color:0xffdc91,transparent:true,opacity:.85}));stem.position.y=7;pole.add(stem);
 const marker=new T.Mesh(new T.OctahedronGeometry(.84),new T.MeshBasicMaterial({color:0xff723c}));marker.position.y=14.5;pole.add(marker);
 // Vehicle in a separate foreground scene keeps a stable physical silhouette.
 const cockpit=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.01,12),craft=new T.Group(),rotors=[];
 cockpit.add(craft,new T.HemisphereLight(0xffffff,0xb3c0ce,1.8),light.clone());
 const black=0x13242b,white=0xf7f4e7;
 const body=solid(craft,new T.SphereGeometry(1,32,20),white,0,.05,0,.47,.21,.62);
 box(craft,black,0,.04,.39,.63,.22,.32);box(craft,0xff5928,0,.15,.38,.34,.06,.32);
 box(craft,black,0,-.15,.18,.34,.18,.29);
 for(const x of [-1,1])for(const z of [-1,1]){
  const b=box(craft,black,x*.57,0,z*.39,1.12,.105,.16);b.rotation.y=-x*z*.59;
  solid(craft,cyl,black,x,.02,z*.67,.14,.27,.14);
  solid(craft,cyl,z>0?0xff642b:0x64f2ba,x,.11,z*.67,.148,.04,.148);
  const rotor=new T.Group();rotor.position.set(x,.19,z*.67);craft.add(rotor);rotors.push(rotor);
  const disk=new T.Mesh(new T.CylinderGeometry(.61,.61,.012,36),new T.MeshBasicMaterial({color:0x142027,transparent:true,opacity:.24}));rotor.add(disk);
  box(rotor,black,0,0,0,1.19,.024,.074);
  const guard=new T.Mesh(new T.TorusGeometry(.635,.022,6,52),metal);guard.rotation.x=Math.PI/2;guard.position.set(x,.126,z*.67);craft.add(guard)
 }
 const airplane=makeAircraft();cockpit.add(airplane);airplane.visible=false;
 renderer.autoClear=false;
 function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(1280000/(innerWidth*innerHeight))));
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=cam.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();cam.updateProjectionMatrix();
 }
 resize();addEventListener('resize',resize);
 function draw(p,target,t){
  refresh(p.x,p.z);
  let y=p.yaw,top=geo.height(p.x,p.z);
  const h=Math.max(p.alt,top+17);
  camera.position.set(p.x,h,p.z);
  camera.rotation.set(-.47-p.pitch,-y,0,'YXZ');sky.position.copy(camera.position);
  pole.position.set(target.x,Math.max(.3,geo.height(target.x,target.z))+.3,target.z);
  marker.rotation.y=t;marker.position.y=15+Math.sin(t*2)*.6;
  pole.visible=Math.hypot(p.x-target.x,p.z-target.z)>30;
  const scale=Math.min(.74,cam.aspect/.98);
  craft.scale.setScalar(scale);craft.position.set(0,(innerWidth<740?-.41:-1.12)+Math.sin(t*3)*.025,-5.8);
  craft.rotation.set(.26+p.speed*.002,-p.turn*.12,-p.turn*.27,'YXZ');
  craft.visible=!p.plane;airplane.visible=!!p.plane;
  if(p.plane){
   airplane.scale.setScalar(scale*.242);airplane.position.copy(craft.position);
   airplane.rotation.set(.25,-p.turn*.1,-p.turn*.55,'YXZ')
  }
  for(let [i,rotor] of rotors.entries())rotor.rotation.y=t*(i%2?1:-1)*34;
  renderer.clear();renderer.render(scene,camera);renderer.clearDepth();renderer.render(cockpit,cam)
 }

 draw.dispose=()=>{
  removeEventListener('resize',resize);
  const materials=new Set(),geometries=new Set();
  for(const s of [scene,cockpit])s.traverse(o=>{
   if(!o.isMesh)return;
   if(o.isInstancedMesh)o.dispose();
   geometries.add(o.geometry);materials.add(o.material)
  });
  for(const g of geometries)g.dispose();
  for(const m of materials)m.dispose();
  tex.dispose();windows.dispose();detail.dispose();renderer.dispose()
 };
 return draw;
}
