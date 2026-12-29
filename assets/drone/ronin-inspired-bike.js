// Original road-going motorcycle visual, modeled in metres from the owner's
// photo and published TVS Ronin dimensions. Not official TVS CAD or a licensed
// branded replica. No registration, logos, source textures or third-party model.
// https://www.tvsmotor.com/tvs-ronin/features
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const PERSONAL_BIKE_DIMENSIONS=Object.freeze({length:2.040,width:.805,wheelbase:1.357,seatHeight:.795,clearance:.181,frontRadius:.2929,rearRadius:.3069,frontWidth:.110,rearWidth:.130,frontDisc:.300,rearDisc:.240});
const MATERIAL={
 rubber:['#1c1e20',.88,0],tread:['#111315',.96,0],alloy:['#24292d',.39,.40],machined:['#b6bec2',.27,.72], steel:['#8b969b',.38,.58],
 frame:['#1a1f23',.50,.26],case:['#33383c',.54,.29],fins:['#7e878b',.52,.45], gold:['#bda15e',.29,.62],chrome:['#c5ced2',.22,.79],
 tank:['#808b95',.33,.30],ivory:['#d4d9dc',.32,.20],red:['#c52726',.32,.17],fender:['#1d242b',.33,.28],
 seat:['#141619',.92,0],seam:['#363a3c',.90,0],screen:['#17232d',.24,.12],lamp:['#36414a',.23,.21],led:['#e9f5ff',.22,0],
 tail:['#a41e1d',.30,.08],amber:['#d48a29',.30,.04],glass:['#adb8c2',.18,.50]
};
const V=a=>new T.Vector3(...a),Y=new T.Vector3(0,1,0);
const signPow=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);

export function makePersonalBike(lite=true){
 const root=new T.Group();root.name='Original photo-based detailed retro roadster';
 const mats=new Map(),bodyBuckets=new Map(),radial=lite?28:40;
 const mat=k=>{if(!mats.has(k)){const [color,roughness,metalness]=MATERIAL[k],p={name:'personal-bike-'+k,color,roughness,metalness,emissive:k==='led'?'#c3dcf5':k==='tail'?'#630807':'#000',emissiveIntensity:k==='led'?.7:k==='tail'?.38:0};const paint=!lite&&['tank','ivory','red'].includes(k);mats.set(k,paint?new T.MeshPhysicalMaterial({...p,clearcoat:.36,clearcoatRoughness:.27}):new T.MeshStandardMaterial(p));}return mats.get(k)};
 // Merge fixed parts by original material; only wheel groups rotate.
 function add(g,k,buckets=bodyBuckets){if(g.index){const raw=g;g=raw.toNonIndexed();raw.dispose()}if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));if(!g.attributes.normal)g.computeVertexNormals();if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(g);}
 function emit(buckets,parent){for(const [k,geos] of buckets){const g=mergeGeometries(geos,false);geos.forEach(q=>q.dispose());if(!g)continue;const m=new T.Mesh(g,mat(k));m.name='bike-'+k;m.castShadow=!lite;m.receiveShadow=!lite;parent.add(m)}}
 function box(k,x,y,z,w,h,d,rx=0,ry=0,rz=0,b=bodyBuckets){const g=new T.BoxGeometry(w,h,d);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);add(g,k,b);}
 function sphere(k,x,y,z,rx,ry,rz,tilt=0,b=bodyBuckets){const g=new T.SphereGeometry(1,lite?12:20,lite?8:12);g.scale(rx,ry,rz);g.rotateX(tilt);g.translate(x,y,z);add(g,k,b);}
 function tube(k,a,b,r0,r1=r0,bucket=bodyBuckets,n=lite?9:14){const va=V(a),vb=V(b),d=vb.clone().sub(va),length=d.length();if(length<.001)return;const g=new T.CylinderGeometry(r1,r0,length,n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,d.normalize()));g.translate(...va.lerp(vb,.5).toArray());add(g,k,bucket);}
 function chain(k,points,r,b=bodyBuckets,n=lite?7:10){const curve=new T.CatmullRomCurve3(points.map(V),false,'centripetal');add(new T.TubeGeometry(curve,Math.max(6,(points.length-1)*(lite?2:3)),r,n,false),k,b);}
 function ring(k,profile,offset,b=bodyBuckets){const g=new T.LatheGeometry(profile.map(([axis,r])=>new T.Vector2(r,axis)),radial);g.rotateZ(-Math.PI/2);g.translate(...offset);add(g,k,b);}
 // Smooth cross-sections along longitudinal axis (tank, saddle and side pieces).
 // Cut each material band from one common normal field, so paint stripes do not
 // make false surface seams. Cross-section is an asymmetric rounded loft.
 function loft(sections,materialFor,n=lite?16:28,exponent=.8,b=bodyBuckets,{xOffset=0,warpZ=(z,t)=>z}={}){
  const p=[],uv=[],indices=[],groups=[];
  for(let i=0;i<sections.length;i++){const [z,cy,wx,up,down]=sections[i];for(let j=0;j<n;j++){const t=2*Math.PI*j/n,s=Math.sin(t),c=Math.cos(t);p.push((typeof xOffset==='function'?xOffset(z):xOffset)+wx*signPow(c,exponent),cy+(s>=0?up:down)*signPow(s,exponent),warpZ(z,t));uv.push(j/n,i/(sections.length-1));}}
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
  const outer=front?.150:.120,discX=front?.052:.052;const disc=new T.Shape();disc.absarc(0,0,outer,0,Math.PI*2,false);const center=new T.Path();center.absarc(0,0,outer*.55,0,Math.PI*2,true);disc.holes.push(center);
  for(let j=0;j<18;j++){const t=j*Math.PI*2/18,h=new T.Path();h.absarc(Math.sin(t)*outer*.82,Math.cos(t)*outer*.82,front?.005:.004,0,Math.PI*2,true);disc.holes.push(h)}
  const dg=new T.ExtrudeGeometry(disc,{depth:.004,bevelEnabled:false,curveSegments:lite?5:8});dg.rotateY(Math.PI/2);dg.translate(discX,0,0);add(dg,'machined',b);
  for(let j=0;j<5;j++){const t=j*Math.PI*2/5;tube('steel',[discX,Math.cos(t)*.037,Math.sin(t)*.037],[discX,Math.cos(t+.16)*outer*.62,Math.sin(t+.16)*outer*.62],.009,.012,b,6)}
  if(!front){ring('steel',[[ -.073,.064],[-.079,.089],[-.068,.089],[-.064,.064],[-.073,.064]],[0,0,0],b);}
  // Shallow, staggered tread geometry following the tyre crown. The grooves
  // are flush charcoal strips rather than square blocks floating above the tyre.
  const steps=lite?28:44, profile=[[-half,r-.031],[-half*.83,r-.013],[-half*.46,r-.002],[0,r],[half*.46,r-.002],[half*.83,r-.013],[half,r-.031]];
  function crown(x){for(let q=1;q<profile.length;q++)if(x<=profile[q][0]){const [a,v]=profile[q-1],[d,e]=profile[q];return T.MathUtils.lerp(v,e,(x-a)/(d-a))}return r-.031}
  for(let j=0;j<steps;j++){const t=j*2*Math.PI/steps;for(const side of [-1,1]){
   const x0=side*w*.045,x1=side*w*.39,t0=t+side*.045,t1=t+side*.012,dt=.026;
   const pos=[];for(const [x,a] of [[x0,t0],[x1,t1],[x1,t1+dt],[x0,t0+dt]]){const rr=crown(x)+.001;pos.push(x,rr*Math.cos(a),rr*Math.sin(a))}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(side>0?[0,2,1,0,3,2]:[0,1,2,0,2,3]);g.computeVertexNormals();add(g,'tread',b);
  }}
  // Twin segmented red rim pinstripes, original simple graphic, not a logo.
  for(const side of [-1,1])for(let sector=0;sector<2;sector++){
   const p=[],ix=[],steps=lite?10:15;for(let j=0;j<=steps;j++){const a=sector*Math.PI+j/steps*.98;for(const r of [.207,.210])p.push(side*.0428,Math.cos(a)*r,Math.sin(a)*r);}
   for(let j=0;j<steps;j++){const a=j*2;ix.push(...(side<0?[a,a+2,a+1,a+1,a+2,a+3]:[a,a+1,a+2,a+1,a+3,a+2]));}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();add(g,'red',b);
  }
  emit(b,pivot);
 }
 wheel(true,F,frontRadius,frontWidth);wheel(false,R,rearRadius,rearWidth);
 // Frame and drive train: double lower cradle, top frame spine, trellis under
 // saddle, real pivot, separate rear elliptical swingarm, monoshock & guards.
 for(const x of [-.104,.104]){
  chain('frame',[[x,.89,-.39],[x,.63,-.35],[x,.37,-.29],[x,.206,-.09],[x,.235,.17],[x,.40,.26]],.016);
  chain('frame',[[x,.78,-.31],[x,.73,-.03],[x,.67,.22],[x,.73,.60]],.016);
  tube('frame',[x,.39,.22],[x,.71,.59],.016);tube('frame',[x,.40,.23],[x,.32,.69],.031,.024);
  tube('steel',[x,.3069,.65],[x,.3069,.70],.016);
 }
 tube('frame',[0,.92,-.445],[0,.61,-.24],.041,.035);
 tube('steel',[-.15,.40,.22],[.15,.40,.22],.027);
 tube('frame',[-.13,.76,.61],[.13,.76,.61],.020);
 tube('steel',[0,.705,.165],[0,.365,.43],.015,.020);
 const spring=[];for(let i=0;i<=70;i++){const t=i/70,theta=t*Math.PI*2*7;spring.push([.037*Math.cos(theta),.685-.30*t+.03*Math.sin(theta),.175+.23*t]);}chain('frame',spring,.007,bodyBuckets,6);
 // Oil-cooled single cylinder, finned cylinder/head, two circular crankcase
 // covers, hoses, dark oil cooler and frame-mounted controls.
 sphere('case',0,.344,.012,.135,.125,.188,.04);loft([[-.227,.500,.060,.105,.087],[-.195,.502,.100,.125,.111],[-.07,.512,.121,.140,.130],[.056,.505,.096,.112,.092],[.105,.475,.052,.057,.069]],()=> 'case',lite?14:20,.62);
 for(let j=0;j<8;j++){const y=.416+j*.026,w=.115+Math.sin(j/7*Math.PI)*.009;loft([[-.208+j*.001,y,w*.56,.0038,.0038],[-.18+j*.001,y,w,.006,.006],[.015+j*.001,y,w,.006,.006],[.049+j*.001,y,w*.70,.004,.004]],()=>j%3?'fins':'case',lite?8:12,.6);}
 loft([[-.195,.626,.065,.035,.035],[-.17,.636,.115,.037,.039],[.006,.635,.118,.036,.039],[.039,.625,.060,.027,.027]],()=> 'case',lite?12:18,.65);
 for(const s of [-1,1]){
  tube('case',[s*.117,.348,.022],[s*.153,.348,.022],s<0?.105:.115,s<0?.085:.100);
  tube('alloy',[s*.154,.348,.022],[s*.161,.348,.022],s<0?.086:.102,s<0?.082:.098);
  tube('fins',[s*.161,.348,.022],[s*.163,.348,.022],.061,.060);
  tube('case',[s*.134,.304,.126],[s*.155,.304,.126],.056);
  for(let j=0;j<6;j++){const t=j*Math.PI/3;tube('steel',[s*.163,.348+.078*Math.sin(t),.022+.078*Math.cos(t)],[s*.168,.348+.078*Math.sin(t),.022+.078*Math.cos(t)],.005,.005,bodyBuckets,6)}
  tube('steel',[s*.158,.395,.16],[s*.225,.395,.16],.012);tube('rubber',[s*.192,.395,.16],[s*.235,.395,.16],.017,.017);
  chain('frame',[[s*.17,.51,-.27],[s*.205,.42,-.20],[s*.17,.24,-.14],[s*.11,.24,.02]],.012);
 }
 box('case',0,.497,-.242,.205,.126,.035,-.12);for(let j=0;j<6;j++)box('steel',0,.447+j*.018,-.263,.19,.006,.005,-.12);
 chain('frame',[[.095,.56,-.188],[.144,.49,-.23],[.10,.40,-.098]],.009);
 // Molded lower sump guard, exposed mechanical case above and small fasteners.
 loft([[-.302,.269,.068,.066,.035],[-.258,.238,.129,.059,.050],[-.19,.222,.141,.057,.041],[-.035,.218,.130,.038,.035],[.12,.235,.111,.028,.025],[.172,.26,.056,.018,.012]],()=> 'frame',lite?12:20,.57);
 for(const side of [-1,1]){for(const [y,z] of [[.26,-.19],[.252,.03]])tube('steel',[side*.126,y,z],[side*.139,y,z],.008,.008,bodyBuckets,6);}

 // Drive chain left side along the swingarm, rear sprocket and chain guard.
 tube('alloy',[-.077,.3069,R],[-.071,.3069,R],.088,.088);
 chain('steel',[[-.091,.384,.21],[-.091,.393,.42],[-.091,.380,R]],.008,bodyBuckets,6);
 chain('steel',[[-.091,.29,.21],[-.091,.243,.46],[-.091,.229,R]],.008,bodyBuckets,6);
 tube('frame',[-.107,.407,.24],[-.107,.401,.60],.013);
 // Long, low, angular matte-black silencer with a flared heat shield, mounting
 // bolt, inlet and dark recessed outlet. Original roadster construction.
 chain('steel',[[.072,.535,-.171],[.141,.45,-.236],[.172,.266,-.183],[.176,.222,.02],[.185,.245,.31]],.020);
 loft([[.16,.251,.023,.026,.023],[.235,.26,.048,.053,.052],[.34,.298,.067,.080,.061],[.51,.329,.077,.089,.065],[.70,.354,.075,.092,.069],[.786,.37,.068,.078,.067],[.831,.383,.046,.055,.045]],()=> 'frame',lite?14:22,.51,bodyBuckets,{xOffset:z=>.182+.045*(z-.16)/.671});
 loft([[.30,.294,.013,.028,.028],[.36,.308,.036,.065,.049],[.56,.344,.041,.072,.056],[.753,.373,.036,.068,.051],[.79,.379,.010,.025,.022]],()=> 'case',lite?10:16,.50,bodyBuckets,{xOffset:.255});
 tube('alloy',[.224,.383,.820],[.225,.388,.842],.038,.032);
 tube('frame',[.225,.388,.842],[.225,.388,.844],.024,.024);
 for(const z of [.42,.70])tube('steel',[.282,.342+(z-.42)*.12,z],[.290,.342+(z-.42)*.12,z],.006,.006,bodyBuckets,8);
 tube('frame',[.16,.53,.49],[.21,.401,.55],.014);
 // Actual wheelbase, gold upside-down forks, silver sliders and triple clamps.
 for(const s of [-1,1]){
  const x=s*.102;const A=[x,frontRadius,F],B=[x,.60,-.547],C=[x,.94,-.407];
  tube('chrome',A,B,.016,.017);tube('gold',B,C,.022,.022);tube('alloy',[x,.594,-.550],[x,.622,-.538],.026,.026);
  tube('frame',[x,.278,F],[x,.355,-.653],.028,.022);
  tube('frame',[x,.925,-.414],[s*.19,.925,-.414],.018);
 }
 tube('alloy',[-.127,.84,-.45],[.127,.84,-.45],.020);
 tube('alloy',[-.127,.955,-.401],[.127,.955,-.401],.026);
 sphere('case',.083,.375,F+.108,.031,.041,.035,.18);sphere('case',.081,.362,R+.081,.025,.034,.030);
 for(const [x,r,z] of [[.106,.376,F+.110],[.103,.36,R+.081]]){tube('steel',[x-.005,r+.012,z],[x+.006,r+.012,z],.007,.007,bodyBuckets,8);tube('steel',[x-.005,r-.012,z],[x+.006,r-.012,z],.007,.007,bodyBuckets,8);}
 // Curved mudguards concentric to the actual tyre radius, varying width and
 // wall thickness. A continuous sheet instead of a bulbous block.
 function fender(z,r,span0,span1,w,k){
  const p=[],uv=[],ix=[],N=lite?15:24,rows=5;for(let i=0;i<=N;i++){const f=i/N,t=span0+(span1-span0)*f,rr=r+.027;for(let j=0;j<rows;j++){const a=j/(rows-1)*2-1,rad=rr+.009*(1-a*a);p.push(a*w*.5*(.72+.28*Math.sin(Math.PI*f)),r+rad*Math.cos(t),z+rad*Math.sin(t));uv.push(j/(rows-1),f);}}
  for(let i=0;i<N;i++)for(let j=0;j<rows-1;j++){let a=i*rows+j;ix.push(a,a+rows,a+1,a+1,a+rows,a+rows+1)}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();add(g,k);
 }
 fender(F,frontRadius,-1.13,1.20,.128,'fender');fender(R,rearRadius,-1.02,1.26,.148,'fender');
 // Side brackets join the fender shell to the USD forks and rear stay.
 for(const side of [-1,1]){
  tube('frame',[side*.096,.573,-.563],[side*.062,.595,-.552],.009,.007);
  tube('frame',[side*.087,.481,.707],[side*.064,.568,.852],.008,.006);
  tube('steel',[side*.061,.597,-.550],[side*.070,.597,-.550],.004,.004,bodyBuckets,8);
  tube('steel',[side*.047,.570,.85],[side*.068,.570,.85],.005,.005,bodyBuckets,8);
 }

 // Sculpted tank with tapered knee recess and photo-matched ivory/red band.
 // Material borders are actual surface faces, never hovering decal blobs.
 const tank=[
 [-.420,.735,.018,.055,.022],[-.405,.755,.098,.106,.083],[-.375,.773,.157,.138,.109],[-.329,.779,.184,.160,.117],
 [-.271,.780,.197,.170,.123],[-.204,.775,.205,.174,.133],[-.136,.763,.201,.166,.124],[-.078,.750,.190,.151,.106],
 [-.038,.739,.176,.135,.093],[-.004,.735,.163,.119,.085],[.019,.731,.153,.108,.078],[.048,.726,.140,.091,.069],
 [.076,.723,.118,.070,.056],[.102,.716,.088,.046,.043],[.130,.712,.052,.027,.025],[.145,.711,.019,.009,.010]
 ];
 // Rearward silver/red accent follows the rounded shoulder, exact paint
 // boundaries are shared vertices and curve over both flanks.
 loft(tank,z=>z>=-.004&&z<.019?'red':z>=.019&&z<.076?'ivory':'tank',lite?24:40,.85,bodyBuckets,{warpZ:(z,t)=>z-.050*Math.sin(t)*Math.sin(Math.PI*(z+.420)/.565)});
 tube('alloy',[.012,.950,-.219],[.012,.956,-.219],.045,.045);
 tube('machined',[.012,.956,-.219],[.012,.960,-.219],.035,.035);
 box('frame',.012,.961,-.219,.022,.003,.011);
 // Deep, separately molded side covers with a raised edge and silver insert.
 // Angled red strip is flush to the visible outer panel, not a suspended decal.
 for(const side of [-1,1]){
  roundedPanel('frame',[[-.107,.571],[-.402,.585],[-.450,.626],[-.371,.734],[-.118,.737],[-.095,.701]],.030,[side*.130-.015,0,0]);
  roundedPanel('ivory',[[-.135,.593],[-.350,.602],[-.386,.636],[-.330,.710],[-.143,.715],[-.122,.689]],.012,[side*.151-.006,0,0]);
  const x=side*.1627,p=[x,.600,.293,x,.604,.331,x,.711,.287,x,.714,.248];const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(side<0?[0,1,2,0,2,3]:[0,2,1,0,3,2]);g.computeVertexNormals();add(g,'red');
  tube('machined',[side*.160,.680,.154],[side*.166,.680,.154],.005,.005,bodyBuckets,8);
 }
 // Upholstered, continuous stepped saddle with the front rider area and
 // pillion unobstructed. Stitched ribs define the real material.
 const seatProfile=[[.104,.731,.080,.010,.013],[.145,.744,.134,.025,.020],[.20,.745,.158,.037,.030],[.27,.745,.174,.043,.035],[.35,.746,.177,.049,.038],[.44,.751,.174,.045,.040],[.53,.755,.171,.045,.040],[.62,.755,.160,.044,.037],[.70,.752,.129,.041,.036],[.758,.746,.068,.026,.015]];
 loft(seatProfile,()=> 'seat',lite?22:32,.56);
 for(const side of [-1,1]){
  chain('seam',[[side*.088,.758,.154],[side*.148,.771,.22],[side*.165,.777,.34],[side*.163,.778,.51],[side*.147,.777,.63],[side*.081,.762,.74]],.0014,bodyBuckets,5);
 }
 // Low raised rib stitches conform to actual saddle loft cross-sections.
 // 8 arcs only; no alpha/textures or per-frame geometry changes.
 function seatAt(z){for(let i=1;i<seatProfile.length;i++)if(z<seatProfile[i][0]){const a=seatProfile[i-1],b=seatProfile[i],t=(z-a[0])/(b[0]-a[0]);return a.map((v,j)=>T.MathUtils.lerp(v,b[j],t))}return seatProfile.at(-1)}
 for(let i=0;i<8;i++){const z=.22+i*.047,[,cy,w,up]=seatAt(z),pts=[];for(let j=0;j<=12;j++){const a=.28+(Math.PI-.56)*j/12;pts.push([w*signPow(Math.cos(a),.56),cy+up*signPow(Math.sin(a),.56)+.001,z])}add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V)),lite?10:16,.0011,4,false),'seam');}
 // Clear rear grab handle and luggage rails behind pillion; the oversized
 // bag that intersected the live rider has been removed entirely.
 for(const side of [-1,1]){
  chain('steel',[[side*.123,.724,.51],[side*.162,.742,.70],[side*.176,.788,.80],[side*.143,.804,.858]],.0115);
  chain('frame',[[side*.12,.694,.47],[side*.192,.49,.53],[side*.185,.475,.77],[side*.145,.695,.82]],.011);
 }
 chain('steel',[[-.143,.804,.858],[0,.813,.879],[.143,.804,.858]],.0115);
 // Compact round black headlamp in front of the fork crown, not a long
 // protruding cylinder. Two projector recesses and cool signature LED.
 for(const side of [-1,1]){
  chain('frame',[[side*.105,.824,-.451],[side*.121,.824,-.488],[side*.10,.826,-.507]],.011);
  tube('frame',[side*.104,.865,-.435],[side*.109,.915,-.518],.008);
  tube('machined',[side*.098,.826,-.507],[side*.114,.826,-.507],.008);
 }
 tube('frame',[-.111,.915,-.519],[.111,.915,-.519],.008);
 tube('fender',[0,.826,-.466],[0,.826,-.556],.076,.100,bodyBuckets,radial);
 tube('alloy',[0,.826,-.552],[0,.826,-.569],.104,.104,bodyBuckets,radial);
 tube('lamp',[0,.826,-.568],[0,.826,-.575],.092,.092,bodyBuckets,radial);
 for(const side of [-1,1]){sphere('frame',side*.044,.803,-.575,.034,.030,.003);sphere('glass',side*.044,.803,-.579,.024,.024,.004);}
 // Recessed T-shaped light, rounded ends rather than a printed sticker.
 tube('led',[-.066,.868,-.580],[.066,.868,-.580],.006,.006);
 tube('led',[0,.783,-.581],[0,.868,-.581],.007,.007);
 for(const a of [-.066,.066])sphere('led',a,.868,-.580,.006,.006,.004);
 // Curved smoked visor with two real fasteners per bracket.
 const sp=[],uv=[],ix=[],N=lite?12:20,rows=5;
 for(let i=0;i<=N;i++){const u=i/N*2-1;for(let j=0;j<rows;j++){const t=j/(rows-1),w=.120*(1-.19*t),bottom=.886+.014*u*u,top=1.064-.031*u*u;
  sp.push(u*w,T.MathUtils.lerp(bottom,top,t),-.548+.064*t+.026*u*u);uv.push(i/N,t);}}
 for(let i=0;i<N;i++)for(let j=0;j<rows-1;j++){const a=i*rows+j;ix.push(a,a+1,a+rows,a+1,a+rows+1,a+rows)}let screenG=new T.BufferGeometry();screenG.setAttribute('position',new T.Float32BufferAttribute(sp,3));screenG.setAttribute('uv',new T.Float32BufferAttribute(uv,2));screenG.setIndex(ix);screenG.computeVertexNormals();mat('screen').side=T.DoubleSide;add(screenG,'screen');
 for(const side of [-1,1])for(const [y,z] of [[.912,-.520],[.991,-.490]])sphere('machined',side*.096,y,z,.006,.006,.005);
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
  chain('frame',[[s*.293,1.045,-.403],[s*.317,1.102,-.425],[s*.340,1.132,-.427]],.0055);
  sphere('frame',s*.340,1.137,-.426,.061,.033,.014,.08);
  sphere('glass',s*.340,1.137,-.413,.052,.025,.003,.08);
  chain('frame',[[s*.18,1.03,-.41],[s*.14,.88,-.41],[s*.12,.65,-.34]],.005,bodyBuckets,5);
  tube('frame',[s*.12,.80,-.49],[s*.175,.80,-.498],.008);sphere('frame',s*.190,.80,-.503,.026,.014,.018);sphere('amber',s*.195,.80,-.518,.021,.009,.007);
  tube('frame',[s*.10,.70,.845],[s*.153,.689,.875],.007);sphere('frame',s*.168,.689,.879,.024,.012,.016);sphere('amber',s*.171,.689,.891,.020,.008,.007);
 }
 // Compact rear LED and downward registration bracket; deliberately no plate text.
 loft([[.829,.724,.084,.023,.023],[.883,.719,.087,.024,.022],[.901,.718,.068,.015,.016]],()=> 'frame',lite?14:20,.65);
 loft([[.899,.719,.070,.011,.010],[.912,.719,.067,.010,.010]],()=> 'tail',lite?12:16,.64);
 tube('frame',[0,.72,.84],[0,.596,1.033],.018,.013);
 box('frame',0,.600,1.030,.135,.09,.013,.32);
 tube('frame',[0,.60,1.031],[0,.54,1.044],.014,.012);

 emit(bodyBuckets,root);
 root.userData.wheels=wheels;root.userData.specs=PERSONAL_BIKE_DIMENSIONS;
 root.userData.finish='Revised original Nimbus-grey-inspired roadster; original sculpted parts and materials, unobstructed rider area, manufacturer dimensions for proportions only.';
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
