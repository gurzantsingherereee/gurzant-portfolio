// Optional first-person underwater presentation; one instanced fish batch,
// no extra render pass or asset bundles. Existing scene fog/materials restored
// immediately after the underwater render, including exception paths.
import * as T from 'three';
export function createSwimVisuals(scene,nav){
 const group=new T.Group();group.name='AIR underwater wildlife';group.visible=false;scene.add(group);
 // An original low-poly fish body and forked tail in one indexed 3D mesh.
 const body=new T.IcosahedronGeometry(.5,1);body.scale(.23,.32,1);
 const tip=new T.BufferGeometry();tip.setAttribute('position',new T.Float32BufferAttribute([0,0,.40,0,.29,.89,0,0,.73,0,0,.40,0,0,.73,0,-.29,.89],3));tip.computeVertexNormals();
 // Assemble independent positions/normals to avoid another draw call.
 const a=body.index?body.toNonIndexed():body,b=tip,xyz=[],normals=[];
 for(const g of [a,b]){xyz.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array);}
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geom.setAttribute('normal',new T.Float32BufferAttribute(normals,3));body.dispose();if(a!==body)a.dispose();tip.dispose();
 const mat=new T.MeshStandardMaterial({color:'#80c6b0',roughness:.58,metalness:.15,side:T.DoubleSide}),mesh=new T.InstancedMesh(geom,mat,24);mesh.count=0;mesh.frustumCulled=false;group.add(mesh);
 const obj=new T.Object3D(),col=new T.Color();let tick=-Infinity,visible=false;
 const fish=Array.from({length:24},(_,i)=>({angle:i*2.399963,seed:i*13.317,x:NaN,z:NaN,size:.55+(i%5)*.12}));
 function update(s,t,tier){
  const under=s?.rideMode==='swim'&&s.y<s.waterline-.06;group.visible=under;if(!under){visible=false;return}if(visible&&t-tick<.14)return;visible=true;tick=t;
  group.position.set(Math.round(s.x/128)*128,0,Math.round(s.z/128)*128);let n=0;for(let i=0;i<(tier==='low'?10:tier==='medium'?16:24);i++){
   const f=fish[i],ang=f.angle+t*.07,r=2.4+(i%6)*1.35;
   if(!Number.isFinite(f.x)||Math.hypot(f.x-s.x,f.z-s.z)>12){f.x=s.x+Math.sin(ang)*r;f.z=s.z+Math.cos(ang)*r;}
   let c=nav.column(f.x,f.z);if(!c||!c.canDive){f.angle+=.37;f.x=NaN;continue}
   const x=f.x+Math.sin(ang)*.055,z=f.z+Math.cos(ang)*.055,next=nav.column(x,z);if(next?.canDive){f.x=x;f.z=z;c=next}else f.angle+=Math.PI*.7;
   const y=Math.max(c.bed+.42,Math.min(c.level-.30,s.y+Math.sin(f.seed+t*.3)*.65));if(nav.solid({x:f.x,y,z:f.z},.35,.22,.22))continue;
   obj.position.set(f.x-group.position.x,y,f.z-group.position.z);obj.rotation.set(0,ang+Math.PI*.5,Math.sin(t*3+f.seed)*.09);const scale=f.size*(c.kind==='sea'?1.3:.65);obj.scale.setScalar(scale);obj.updateMatrix();mesh.setMatrixAt(n,obj.matrix);col.set(i%3===0?'#adc8c7':i%3===1?'#83a8a4':'#a5ae76');mesh.setColorAt(n++,col);
  }
  mesh.count=n;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }
 const fog=new T.FogExp2('#246d72',.095),background=new T.Color('#276e76');
 // Only the actual back of the existing water material is retouched. Front
 // faces retain the normal physically motivated water/planar reflection.
 // The original water shader computes filtered wave normals and distance,
 // allowing the underside treatment without another texture or render pass.
 const undersideMarker='// AIR_SWIM_UNDERSIDE';
 function underside(material){
  if(!material?.isShaderMaterial||material.fragmentShader.includes(undersideMarker)||!material.fragmentShader.includes('gl_FragColor=vec4(col,1.);'))return;
  material.fragmentShader=material.fragmentShader.replace('gl_FragColor=vec4(col,1.);',`${undersideMarker}
  if(!gl_FrontFacing){
   float shimmer=sin(dot(q,vec2(2.7,1.1))+time*1.7+sin(q.y*1.65-time*.8)*1.4)
    *sin(dot(q,vec2(-1.25,3.1))-time*1.1+sin(q.x*.75)*1.2);
   float caustic=pow(clamp(.5+.5*shimmer,0.,1.),5.)*(1.-smoothstep(.25,1.65,pixel));
   float angle=clamp(-dot(n,view),0.,1.);
   float lum=(.3+.7*daylight)*(1.-night*.85)*(1.-weather*.50);
   vec3 turquoise=mix(vec3(.025,.17,.21),vec3(.08,.37,.41),angle);
   col=turquoise*(.72+.42*lum)+vec3(.10,.27,.24)*caustic*lum;
   col=mix(col,vec3(.035,.20,.22),smoothstep(5.,22.,dist));
  }
  gl_FragColor=vec4(col,1.);`);
  material.needsUpdate=true;
 }

 function render(fn,{sky,waterMaterial,underwater,waterKind}={}){
  if(!underwater)return fn();
  underside(waterMaterial);
  const sea=scene.getObjectByName('Western sea'),oldSea=sea?.visible;const oldFog=scene.fog,oldBackground=scene.background,oldSky=sky?.visible,oldSide=waterMaterial?.side;
  scene.fog=fog;scene.background=background;if(sky)sky.visible=false;if(sea&&waterKind!=='sea')sea.visible=false;if(waterMaterial)waterMaterial.side=T.DoubleSide;
  try{return fn()}finally{scene.fog=oldFog;scene.background=oldBackground;if(sky)sky.visible=oldSky;if(sea)sea.visible=oldSea;if(waterMaterial)waterMaterial.side=oldSide}
 }
 return{root:group,update,render,dispose(){group.removeFromParent();mesh.dispose();geom.dispose();mat.dispose()}};
}
