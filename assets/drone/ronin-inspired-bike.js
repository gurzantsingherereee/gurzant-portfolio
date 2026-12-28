// Original road-going motorcycle visual, modeled in metres from the owner's
// photo and published TVS Ronin dimensions. Not official TVS CAD or a licensed
// branded replica. No registration, logos, source textures or third-party model.
// https://www.tvsmotor.com/tvs-ronin/features
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const PERSONAL_BIKE_DIMENSIONS=Object.freeze({length:2.040,width:.805,wheelbase:1.357,seatHeight:.795,clearance:.181,frontRadius:.2929,rearRadius:.3069,frontWidth:.110,rearWidth:.130,frontDisc:.300,rearDisc:.240});
const MATERIAL={
 rubber:['#242526',.91,.02],tread:['#303133',.95,.01],alloy:['#272b2c',.34,.63],machined:['#a4a8a7',.29,.76], steel:['#777e81',.37,.75],
 frame:['#1b2223',.44,.45],case:['#292e2c',.49,.42],fins:['#646b6a',.52,.60], gold:['#bb9550',.30,.76],chrome:['#c2c6c4',.19,.92],
 tank:['#86857a',.34,.63],ivory:['#c5c4b6',.30,.46],red:['#bc322c',.31,.37],fender:['#202728',.26,.48],
 seat:['#242525',.91,0],seam:['#5e5f58',.82,0],screen:['#121a1c',.45,.05],lamp:['#414a48',.21,.52],led:['#fff5df',.27,0],
 tail:['#a51b18',.32,.15],amber:['#d78a22',.36,.08],bag:['#30382f',.95,.01],strap:['#191e1b',.91,0],buckle:['#c7ad4b',.53,.25],glass:['#98a5a6',.12,.89]
};
const V=a=>new T.Vector3(...a),Y=new T.Vector3(0,1,0);
const signPow=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);

export function makePersonalBike(lite=true){
 const root=new T.Group();root.name='Original photo-based detailed retro roadster';
 const mats=new Map(),bodyBuckets=new Map(),radial=lite?28:40;
 const mat=k=>{if(!mats.has(k)){const [color,roughness,metalness]=MATERIAL[k];mats.set(k,new T.MeshStandardMaterial({name:'personal-bike-'+k,color,roughness,metalness,emissive:k==='led'?'#d8c58a':k==='tail'?'#4a0908':'#000',emissiveIntensity:k==='led'?.55:k==='tail'?.28:0}));}return mats.get(k)};
 // Merge fixed parts by original material; only wheel groups rotate.
 function add(g,k,buckets=bodyBuckets){if(g.index){const raw=g;g=raw.toNonIndexed();raw.dispose()}if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));if(!g.attributes.normal)g.computeVertexNormals();if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(g);}
 function emit(buckets,parent){for(const [k,geos] of buckets){const g=mergeGeometries(geos,false);geos.forEach(q=>q.dispose());if(!g)continue;const m=new T.Mesh(g,mat(k));m.name='bike-'+k;m.castShadow=!lite;m.receiveShadow=!lite;parent.add(m)}}
 function box(k,x,y,z,w,h,d,rx=0,ry=0,rz=0,b=bodyBuckets){const g=new T.BoxGeometry(w,h,d);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);add(g,k,b);}
 function sphere(k,x,y,z,rx,ry,rz,tilt=0,b=bodyBuckets){const g=new T.SphereGeometry(1,lite?12:20,lite?8:12);g.scale(rx,ry,rz);g.rotateX(tilt);g.translate(x,y,z);add(g,k,b);}
 function tube(k,a,b,r0,r1=r0,bucket=bodyBuckets,n=lite?9:14){const va=V(a),vb=V(b),d=vb.clone().sub(va),length=d.length();if(length<.001)return;const g=new T.CylinderGeometry(r1,r0,length,n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,d.normalize()));g.translate(...va.lerp(vb,.5).toArray());add(g,k,bucket);}
 function chain(k,points,r,b=bodyBuckets,n=10){const curve=new T.CatmullRomCurve3(points.map(V),false,'centripetal');add(new T.TubeGeometry(curve,Math.max(8,points.length*(lite?3:5)),r,n,false),k,b);}
 function ring(k,profile,offset,b=bodyBuckets){const g=new T.LatheGeometry(profile.map(([axis,r])=>new T.Vector2(r,axis)),radial);g.rotateZ(-Math.PI/2);g.translate(...offset);add(g,k,b);}
 // Smooth cross-sections along longitudinal axis (tank, saddle and side pieces).
 // Cut each material band from one common normal field, so paint stripes do not
 // make false surface seams. Cross-section is an asymmetric rounded loft.
 function loft(sections,materialFor,n=lite?16:28,exponent=.8,b=bodyBuckets){
  const p=[],uv=[],indices=[],groups=[];
  for(let i=0;i<sections.length;i++){const [z,cy,wx,up,down]=sections[i];for(let j=0;j<n;j++){const t=2*Math.PI*j/n,s=Math.sin(t),c=Math.cos(t);p.push(wx*signPow(c,exponent),cy+(s>=0?up:down)*signPow(s,exponent),z);uv.push(j/n,i/(sections.length-1));}}
  for(let i=0;i<sections.length-1;i++){const k=materialFor((sections[i][0]+sections[i+1][0])/2,i);for(let j=0;j<n;j++){const a=i*n+j,b0=i*n+(j+1)%n,c=a+n,d=b0+n;indices.push(a,b0,c,b0,d,c);groups.push(k,k)}}
  for(let j=1;j<n-1;j++){indices.push(0,j+1,j,(sections.length-1)*n,(sections.length-1)*n+j,(sections.length-1)*n+j+1);groups.push(materialFor(sections[0][0],0),materialFor(sections.at(-1)[0],sections.length-1))}
  const whole=new T.BufferGeometry();whole.setAttribute('position',new T.Float32BufferAttribute(p,3));whole.setAttribute('uv',new T.Float32BufferAttribute(uv,2));whole.setIndex(indices);whole.computeVertexNormals();
  const normal=whole.attributes.normal,parts=new Map();for(let k=0;k<groups.length;k++){const name=groups[k];if(!parts.has(name))parts.set(name,{p:[],n:[],uv:[]});const out=parts.get(name);for(let j=0;j<3;j++){const i=indices[k*3+j];out.p.push(p[i*3],p[i*3+1],p[i*3+2]);out.n.push(normal.getX(i),normal.getY(i),normal.getZ(i));out.uv.push(uv[2*i],uv[2*i+1]);}}
  whole.dispose();for(const [name,q] of parts){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.uv,2));add(g,name,b);}
 }
 function roundedPanel(k,points,depth,origin,b=bodyBuckets){const shape=new T.Shape();shape.moveTo(...points[0]);for(const p of points.slice(1))shape.lineTo(...p);shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.007,bevelThickness:.004});g.rotateY(Math.PI/2);g.translate(...origin);add(g,k,b)}
 const {wheelbase,frontRadius,rearRadius,frontWidth,rearWidth}=PERSONAL_BIKE_DIMENSIONS;
 const F=-wheelbase/2,R=wheelbase/2,wheels=[];
 function wheel(front,z,r,w){
  const pivot=new T.Group();pivot.name=front?'front wheel axle':'rear wheel axle';pivot.position.set(0,r,z);pivot.userData={radius:r,width:w};root.add(pivot);wheels.push(pivot);const b=new Map(),bead=.2159,half=w/2;
  // Real radial profile: bead, curved sidewall, broad crown, inner opening.
  ring('rubber',[[-half*.66,bead],[-half*.96,bead+.016],[-half,r-.031],[-half*.83,r-.013],[-half*.46,r-.002],[0,r],[half*.46,r-.002],[half*.83,r-.013],[half,r-.031],[half*.96,bead+.016],[half*.66,bead],[-half*.66,bead]],[0,0,0],b);
  ring('alloy',[[-.034,.190],[-.039,bead+.002],[-.029,bead+.004],[.029,bead+.004],[.039,bead+.002],[.034,.190],[-.034,.190]],[0,0,0],b);
  for(const s of [-1,1])ring('machined',[[s*.037,.200],[s*.042,.207],[s*.039,.215],[s*.035,.215],[s*.037,.200]],[0,0,0],b);
  tube('alloy',[-.058,0,0],[.058,0,0],.054,.054,b,18);
  tube('chrome',[-.073,0,0],[.073,0,0],.018,.018,b,12);
  // Nine machined swept cast-alloy spokes; unlike wire spokes these have an
  // actual broad web and a polished strip on the outer faces.
  for(let i=0;i<9;i++){const t=i*Math.PI*2/9;const shape=new T.Shape();shape.moveTo(-.023,.041);shape.lineTo(.020,.041);shape.lineTo(.035,.184);shape.lineTo(.012,.201);shape.lineTo(-.009,.188);shape.closePath();
   let g=new T.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:1,steps:1});g.translate(0,0,-.0125);g.rotateY(Math.PI/2);g.rotateX(t);add(g,'alloy',b);
   const p1=[.014,Math.sin(t)*.063,Math.cos(t)*.063],p2=[.014,Math.sin(t+.08)*.193,Math.cos(t+.08)*.193];tube('machined',p1,p2,.009,.008,b,6);
  }
  // Visible perforated brake rotor ring, central spider and caliper mounted
  // separately on the fork/swingarm (not spun with the wheel).
  const outer=front?.150:.120,discX=front?-.047:.052;const disc=new T.Shape();disc.absarc(0,0,outer,0,Math.PI*2,false);const center=new T.Path();center.absarc(0,0,outer*.55,0,Math.PI*2,true);disc.holes.push(center);
  for(let j=0;j<18;j++){const t=j*Math.PI*2/18,h=new T.Path();h.absarc(Math.sin(t)*outer*.82,Math.cos(t)*outer*.82,front?.005:.004,0,Math.PI*2,true);disc.holes.push(h)}
  const dg=new T.ExtrudeGeometry(disc,{depth:.004,bevelEnabled:false,curveSegments:lite?5:8});dg.rotateY(Math.PI/2);dg.translate(discX,0,0);add(dg,'machined',b);
  for(let j=0;j<5;j++){const t=j*Math.PI*2/5;tube('steel',[discX,Math.cos(t)*.037,Math.sin(t)*.037],[discX,Math.cos(t+.16)*outer*.62,Math.sin(t+.16)*outer*.62],.009,.012,b,6)}
  if(!front){ring('steel',[[ -.073,.064],[-.079,.089],[-.068,.089],[-.064,.064],[-.073,.064]],[0,0,0],b);}
  // Wide-block directional tread following crown. Shallow individual blocks,
  // not exaggerated spikes. No alpha textures or additional draw calls.
  for(let j=0;j<(lite?26:40);j++){const t=j*2*Math.PI/(lite?26:40);for(const s of [-1,1]){
    const a=t+s*.045,rr=r-.004;const g=new T.BoxGeometry(w*.39,.005,.021);g.rotateY(s*.30);g.rotateX(a);g.translate(s*w*.22,rr*Math.cos(a),rr*Math.sin(a));add(g,'tread',b);
  }}
  emit(b,pivot);
 }
 wheel(true,F,frontRadius,frontWidth);wheel(false,R,rearRadius,rearWidth);
 // Frame and drive train: double lower cradle, top frame spine, trellis under
 // saddle, real pivot, separate rear elliptical swingarm, monoshock & guards.
 for(const x of [-.104,.104]){
  chain('frame',[[x,.89,-.39],[x,.63,-.35],[x,.37,-.29],[x,.206,-.09],[x,.235,.17],[x,.40,.26]],.016);
  chain('frame',[[x,.78,-.31],[x,.73,-.03],[x,.67,.22],[x,.73,.60]],.016);
  tube('frame',[x,.39,.22],[x,.71,.59],.016);tube('frame',[x,.40,.23],[x,.32,.69],.028,.024);
  tube('steel',[x,.3069,.65],[x,.3069,.70],.016);
 }
 tube('frame',[0,.92,-.445],[0,.61,-.24],.041,.035);
 tube('steel',[-.15,.40,.22],[.15,.40,.22],.027);
 tube('frame',[-.13,.76,.61],[.13,.76,.61],.020);
 tube('steel',[0,.705,.165],[0,.365,.43],.015,.020);
 const spring=[];for(let i=0;i<=70;i++){const t=i/70,theta=t*Math.PI*2*7;spring.push([.037*Math.cos(theta),.685-.30*t+.03*Math.sin(theta),.175+.23*t]);}chain('frame',spring,.007,bodyBuckets,6);
 // Oil-cooled single cylinder, finned cylinder/head, two circular crankcase
 // covers, hoses, dark oil cooler and frame-mounted controls.
 sphere('case',0,.355,.015,.147,.15,.192,.05);sphere('case',0,.475,-.065,.118,.15,.130,-.13);
 for(let j=0;j<7;j++){const y=.426+j*.026;box(j%2?'fins':'case',0,y,-.070-(j*.0015),.262,.011,.216,-.06);}
 box('case',0,.622,-.076,.245,.064,.189,-.06);
 for(const s of [-1,1]){
  tube('case',[s*.132,.363,.01],[s*.159,.363,.01],.113,.104);
  tube('fins',[s*.160,.363,.01],[s*.166,.363,.01],.089,.089);
  tube('case',[s*.134,.304,.126],[s*.155,.304,.126],.056);
  for(let j=0;j<6;j++){const t=j*Math.PI/3;tube('steel',[s*.163,.363+.090*Math.sin(t),.01+.090*Math.cos(t)],[s*.168,.363+.090*Math.sin(t),.01+.090*Math.cos(t)],.005,.005,bodyBuckets,6)}
  tube('steel',[s*.158,.395,.16],[s*.225,.395,.16],.012);tube('rubber',[s*.192,.395,.16],[s*.235,.395,.16],.017,.017);
  chain('frame',[[s*.17,.51,-.27],[s*.205,.42,-.20],[s*.17,.24,-.14],[s*.11,.24,.02]],.012);
 }
 box('case',0,.497,-.242,.205,.126,.035,-.12);for(let j=0;j<6;j++)box('steel',0,.447+j*.018,-.263,.19,.006,.005,-.12);
 chain('frame',[[.095,.56,-.188],[.144,.49,-.23],[.10,.40,-.098]],.009);
 // Drive chain left side along the swingarm, rear sprocket and chain guard.
 tube('alloy',[-.077,.3069,R],[-.071,.3069,R],.088,.088);
 chain('steel',[[-.091,.384,.21],[-.091,.393,.42],[-.091,.380,R]],.008,bodyBuckets,6);
 chain('steel',[[-.091,.29,.21],[-.091,.243,.46],[-.091,.229,R]],.008,bodyBuckets,6);
 tube('frame',[-.107,.407,.24],[-.107,.401,.60],.013);
 // Single side exhaust: curved header, dark heat shield and tapered muffler.
 chain('steel',[[.086,.50,-.162],[.146,.42,-.24],[.178,.25,-.18],[.175,.235,.17],[.185,.31,.40]],.022);
 tube('case',[.188,.31,.25],[.218,.36,.79],.046,.060);
 tube('fender',[.218,.36,.79],[.220,.363,.825],.060,.050);
 tube('steel',[.222,.364,.824],[.224,.367,.838],.040,.034);
 tube('case',[.224,.367,.839],[.227,.370,.844],.027,.027);
 tube('fins',[.225,.33,.38],[.245,.37,.62],.024,.024);
 // Actual wheelbase, gold upside-down forks, silver sliders and triple clamps.
 for(const s of [-1,1]){
  const x=s*.102;const A=[x,frontRadius,F],B=[x,.60,-.547],C=[x,.94,-.407];
  tube('chrome',A,B,.016,.017);tube('gold',B,C,.022,.022);
  tube('frame',[x,.278,F],[x,.355,-.653],.028,.022);
  tube('frame',[x,.925,-.414],[s*.19,.925,-.414],.018);
 }
 tube('alloy',[-.127,.84,-.45],[.127,.84,-.45],.020);
 tube('alloy',[-.127,.955,-.401],[.127,.955,-.401],.026);
 box('case',-.086,.37,F+.112,.050,.075,.060,.18);box('case',.085,.362,R+.086,.042,.064,.053);
 // Curved mudguards concentric to the actual tyre radius, varying width and
 // wall thickness. A continuous sheet instead of a bulbous block.
 function fender(z,r,span0,span1,w,k){
  const p=[],uv=[],ix=[],N=lite?15:24,rows=5;for(let i=0;i<=N;i++){const f=i/N,t=span0+(span1-span0)*f,rr=r+.027;for(let j=0;j<rows;j++){const a=j/(rows-1)*2-1,rad=rr+.009*(1-a*a);p.push(a*w*.5*(.72+.28*Math.sin(Math.PI*f)),r+rad*Math.cos(t),z+rad*Math.sin(t));uv.push(j/(rows-1),f);}}
  for(let i=0;i<N;i++)for(let j=0;j<rows-1;j++){let a=i*rows+j;ix.push(a,a+rows,a+1,a+1,a+rows,a+rows+1)}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();add(g,k);
 }
 fender(F,frontRadius,-1.13,1.20,.128,'fender');fender(R,rearRadius,-1.02,1.26,.148,'fender');
 // Sculpted tank with tapered knee recess and photo-matched ivory/red band.
 // Material borders are actual surface faces, never hovering decal blobs.
 const tank=[
 [-.438,.737,.015,.025,.015],[-.415,.751,.090,.079,.073],[-.382,.762,.151,.132,.111],[-.335,.768,.185,.157,.119],
 [-.275,.770,.199,.170,.131],[-.20,.765,.202,.179,.141],[-.127,.755,.195,.173,.133],[-.086,.746,.184,.162,.126],
 [-.052,.739,.174,.143,.108],[-.025,.735,.162,.128,.098],[.005,.730,.150,.112,.086],
 [.04,.728,.136,.094,.069],[.082,.724,.112,.074,.055],[.123,.716,.065,.039,.034],[.146,.712,.018,.012,.012]
 ];
 loft(tank,z=>z>-.127&&z<-.052?'ivory':z>=-.052&&z<-.025?'red':'tank',lite?20:32,.84);
 tube('alloy',[.012,.937,-.219],[.012,.944,-.219],.048,.048);
 tube('machined',[.012,.944,-.219],[.012,.949,-.219],.037,.037);
 box('frame',.012,.950,-.219,.023,.005,.013);
 // Two-tone tapered side covers under the saddle with a red detail. No nameplate.
 for(const s of [-1,1]){
  roundedPanel('ivory',[[-.055,.60],[-.20,.63],[-.29,.71],[-.13,.746],[.03,.717]],.018,[s*.118-.009,0,0]);
  // discreet fasteners on the body matching the photo
  tube('machined',[s*.141,.696,.02],[s*.148,.696,.02],.005);
 }
 // Real 795mm stepped seat; tip narrows at tank, sculpted rear saddle.
 loft([[.106,.731,.102,.012,.015],[.17,.746,.155,.035,.025],[.24,.748,.174,.043,.031],[.34,.748,.181,.047,.036],[.45,.754,.179,.041,.038],[.57,.758,.166,.038,.032],[.68,.753,.132,.038,.028],[.742,.749,.063,.021,.016]],()=> 'seat',lite?16:24,.60);
 for(const s of [-1,1])chain('seam',[[s*.10,.759,.17],[s*.165,.780,.27],[s*.174,.783,.40],[s*.158,.784,.58],[s*.08,.763,.72]],.0017,bodyBuckets,6);
 // Real rear carrier and soft luggage from the supplied photo. Main strapped
 // pillion bag (shaped fabric), two side luggage bars, buckles and seam piping.
 for(const s of [-1,1]){chain('steel',[[s*.13,.735,.48],[s*.19,.769,.73],[s*.185,.816,.88],[s*.15,.825,.93]],.012);
  chain('frame',[[s*.14,.71,.45],[s*.215,.47,.50],[s*.207,.47,.83],[s*.15,.73,.86]],.011);}
 loft([[.28,.891,.095,.075,.060],[.36,.930,.185,.105,.113],[.47,.935,.218,.120,.117],[.58,.933,.222,.113,.112],[.69,.922,.205,.098,.100],[.78,.902,.144,.076,.080],[.84,.875,.071,.039,.040]],()=> 'bag',lite?16:24,.52);
 for(const s of [-1,1]){
  chain('strap',[[s*.185,.854,.41],[s*.213,.94,.47],[s*.176,1.034,.50],[s*.164,1.039,.61],[s*.202,.945,.70],[s*.183,.857,.76]],.012);
  box('buckle',s*.207,.93,.66,.025,.042,.034,0,0,s*.12);
  chain('seam',[[s*.172,.979,.36],[s*.209,.997,.46],[s*.208,.989,.64],[s*.146,.953,.78]],.0023,bodyBuckets,5);
 }
 // Black round headlamp housing, warm LED T-face and small smoked flyscreen
 // with four fasteners. No reproduced registration plate or brand marks.
 // Visible dual brackets fix the actual lamp and screen to the moving
 // front fork assembly; no disconnected/floating headlight.
 for(const s of [-1,1]){
  chain('frame',[[s*.104,.824,-.452],[s*.115,.824,-.535],[s*.099,.826,-.652]],.014);
  tube('frame',[s*.104,.865,-.435],[s*.108,.918,-.672],.011);
  tube('machined',[s*.098,.826,-.652],[s*.114,.826,-.652],.010);
 }
 tube('frame',[-.113,.918,-.671],[.113,.918,-.671],.008);
 tube('fender',[0,.826,-.60],[0,.826,-.754],.091,.105,bodyBuckets,radial);
 tube('alloy',[0,.826,-.751],[0,.826,-.772],.107,.107,bodyBuckets,radial);
 tube('lamp',[0,.826,-.771],[0,.826,-.780],.097,.096,bodyBuckets,radial);
 for(const s of [-1,1]){sphere('steel',s*.043,.806,-.780,.031,.029,.004);sphere('glass',s*.043,.806,-.784,.022,.023,.003);}
 box('led',0,.871,-.785,.135,.013,.007);box('led',0,.826,-.786,.015,.094,.008);
 const screenP=[[-.142,.883],[-.148,.969],[-.127,1.065],[-.102,1.127],[.102,1.127],[.127,1.065],[.148,.969],[.142,.883]];
 const screenV=[],screenUV=[],sx=[...screenP];for(const [x,y] of sx){screenV.push(x,y,-.728+(y-.90)*.42);screenUV.push((x+.15)/.3,(y-.88)/.25)}const contour=sx.map(p=>new T.Vector2(...p)),tri=T.ShapeUtils.triangulateShape(contour,[]);let screenG=new T.BufferGeometry();screenG.setAttribute('position',new T.Float32BufferAttribute(screenV,3));screenG.setAttribute('uv',new T.Float32BufferAttribute(screenUV,2));screenG.setIndex(tri.flat());screenG.computeVertexNormals();mat('screen').side=T.DoubleSide;add(screenG,'screen');
 for(const x of [-.103,.103])for(const y of [.921,1.063])sphere('machined',x,y,-.735+(y-.90)*.42,.008,.008,.006);
 // Offset digital pod, bars swept in the horizontal plane, grips, levers,
 // throttle cables and oval mirrors high enough to be seen in chase view.
 tube('alloy',[0,.94,-.401],[0,1.01,-.401],.023);
 tube('alloy',[-.12,1.013,-.39],[.12,1.013,-.39],.013);
 tube('alloy',[-.062,1.017,-.39],[.09,1.018,-.39],.015);
 tube('frame',[-.055,1.020,-.494],[-.055,1.049,-.494],.054,.054);
 tube('screen',[-.055,1.048,-.494],[-.055,1.052,-.494],.048,.048);box('glass',-.055,1.053,-.494,.061,.003,.028);
 for(const s of [-1,1]){
  chain('frame',[[s*.08,1.012,-.39],[s*.19,1.025,-.425],[s*.285,1.04,-.416],[s*.391,1.04,-.376]],.012);
  tube('rubber',[s*.282,1.04,-.415],[s*.397,1.04,-.375],.022,.022,bodyBuckets,12);
  for(let j=0;j<5;j++){const t=j/5,x=s*(.292+.085*t),z=-.410+.035*t;tube('alloy',[x-s*.001,1.04,z],[x+s*.003,1.04,z],.023,.023,bodyBuckets,8)}
  chain('steel',[[s*.275,1.046,-.431],[s*.335,1.035,-.474],[s*.386,1.024,-.449]],.005);
  chain('frame',[[s*.293,1.045,-.403],[s*.338,1.13,-.440],[s*.368,1.247,-.434]],.006);
  sphere('frame',s*.370,1.253,-.428,.075,.041,.019,.09);
  sphere('glass',s*.370,1.253,-.410,.063,.033,.004,.09);
  chain('frame',[[s*.18,1.03,-.41],[s*.14,.88,-.41],[s*.12,.65,-.34]],.005,bodyBuckets,5);
  tube('frame',[s*.15,.80,-.66],[s*.205,.80,-.659],.009);sphere('amber',s*.215,.80,-.661,.034,.017,.022);
  tube('frame',[s*.13,.71,.87],[s*.188,.705,.880],.008);sphere('amber',s*.193,.705,.883,.030,.014,.022);
 }
 box('frame',0,.727,.924,.14,.062,.026);box('tail',0,.735,.942,.132,.033,.014);
 box('frame',0,.63,.91,.13,.13,.018,.12);
 emit(bodyBuckets,root);
 root.userData.wheels=wheels;root.userData.specs=PERSONAL_BIKE_DIMENSIONS;
 root.userData.finish='Original visual interpretation of owner motorcycle; manufacturer dimensions used for proportions only.';
 return root;
}

// Pose the existing original Sikh rider onto actual seat, pegs and grips.
// Bone targeting is analytic two-link IK at setup, not per-frame work.
export function posePersonalRider(rider,bike){
 const bones=rider.userData.character?.mesh?.skeleton?.bones||[],byName=new Map(bones.map(b=>[b.name,b]));
 const hips=byName.get('hips');if(!hips)return null;
 rider.position.set(0,.025,.255);rider.rotation.set(-.10,0,0);hips.rotation.x=-.32;const head=byName.get('head');if(head)head.rotation.x=.40;
 bike.updateWorldMatrix(true,true);
 function aim(bone,rest,direction){const inv=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();bone.quaternion.setFromUnitVectors(rest.clone().normalize(),direction.clone().normalize().applyQuaternion(inv));bone.updateWorldMatrix(true,true);}
 function solve(first,second,end,target,pole){
  const start=first.getWorldPosition(new T.Vector3()),rest=second.position.clone(),l1=rest.length(),l2=end.length(),unit=target.clone().sub(start),d0=unit.length();
  if(d0<1e-5)return null;unit.normalize();const d=Math.min(l1+l2-.0001,Math.max(Math.abs(l1-l2)+.0001,d0));
  const along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along)),bend=pole.clone().addScaledVector(unit,-pole.dot(unit));
  if(bend.lengthSq()<1e-8)bend.set(0,1,0).addScaledVector(unit,-unit.y);bend.normalize();
  const joint=start.clone().addScaledVector(unit,along).addScaledVector(bend,h),tip=start.clone().addScaledVector(unit,d);
  aim(first,rest,joint.clone().sub(start));const actualJoint=second.getWorldPosition(new T.Vector3());aim(second,end,tip.clone().sub(actualJoint));
  return{error:end.clone().applyMatrix4(second.matrixWorld).distanceTo(target)};
 }
 const errors=[];
 for(const [side,s] of [['left',-1],['right',1]]){
  const grip=bike.localToWorld(new T.Vector3(s*.345,1.04,-.392)),peg=bike.localToWorld(new T.Vector3(s*.214,.397,.16)),q=bike.getWorldQuaternion(new T.Quaternion());
  errors.push(solve(byName.get(side+'Shoulder'),byName.get(side+'Elbow'),new T.Vector3(0,-.24,0),grip,new T.Vector3(s*.45,-.65,.18).applyQuaternion(q)));
  errors.push(solve(byName.get(side+'Thigh'),byName.get(side+'Knee'),new T.Vector3(0,-.38,-.047),peg,new T.Vector3(s*.60,.1,-.85).applyQuaternion(q)));
 }
 rider.updateWorldMatrix(true,true);return errors.filter(Boolean);
}
