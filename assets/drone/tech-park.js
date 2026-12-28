// Next-phase candidate: one original mixed-use infill pavilion on the surveyed
// Downtown east-bank local street. No imported architecture/photo/brand logos.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {orientedPlacementBox,surveyPlacement} from './organic-placement.js';
import {organicGroundFloor} from './planning/organic-plan.js';
import {fitMedia,mediaAspect} from './campaign-media.js';

export const TECH_PARK_REPLACED_LOT='v3-existing-downtown-east-bank:4.00:1:0';
export const TECH_PARK_PRESERVED_TOWER='v3-tower-v3-local-076-155-tower-33--1';
export const TECH_PARK_ID='air-eastbank-work-courtyard';
const X=186.92,Z=-137,Y=.45,YAW=-Math.PI/2,FRONT=3.60,EDGE=9.32;
const ENTRIES=[
 {id:'tech-park-bestor',name:'AIR / Product demo lobby',room:'office-bestor',interactionId:'bestor-hub-demo',u:-3.36,art:'bestor',label:'01 · PRODUCT'},
 {id:'tech-park-shftx',name:'AIR / Identity studio lobby',room:'office-shftx',interactionId:'newatoms-identity',u:0,art:'newatoms',label:'02 · IDENTITY'},
 {id:'highstreet-retail',name:'AIR / Campaign showroom',room:'retail-demo',interactionId:'haldirams-campaign-demo',u:3.36,art:'haldirams',label:'03 · SHOWROOM'}
];
const world=(u,v,h=0)=>({x:X-v,z:Z+u,y:Y+h});
function localBox(id,u,v,w,d,bottom,top){
 return {...orientedPlacementBox(X-v,Z+u,w,d,YAW,Y+bottom,top-bottom),id};
}
const overlaps=(a,b,p=.0)=>a.minX<b.maxX+p&&a.maxX>b.minX-p&&a.minZ<b.maxZ+p&&a.maxZ>b.minZ-p;
export function techParkDeck(x,z){
 const u=z-Z,v=T.MathUtils.clamp(X-x,FRONT,EDGE);if(X-x<FRONT-.0001||X-x>EDGE+.0001)return;
 const t=T.MathUtils.clamp((v-FRONT)/(8.20-FRONT),0,1),half=T.MathUtils.lerp(5.10,4.00,t);if(Math.abs(u)>half+.0001)return;
 const sidewalk=organicGroundFloor({x:178.55,z:Z+u});
 const top=sidewalk?.kind==='sidewalk'?sidewalk.y:.474;
 return Y+(top-Y)*t;
}
export function techParkWalkSurface(x,z){
 const h=techParkDeck(x,z);if(Number.isFinite(h))return {kind:'sidewalk',y:h};
 if(x>=X-FRONT&&x<=X-.22&&Math.abs(z-Z)<4.98)return{kind:'shop forecourt',y:Y};
}
export function planTechPark({graph,lots,fixed,railPaths,accessPaths,terrain,busBays,lanes=[]}){
 const source=lots.find(l=>l.id===TECH_PARK_REPLACED_LOT),tower=lots.find(l=>l.id===TECH_PARK_PRESERVED_TOWER);
 if(!source||!tower)return null;
 const retained=lots.filter(l=>l.id!==source.id),survey=surveyPlacement({graph,railPaths,accessPaths,terrain,busBays,lanes,fixed:[...fixed,...retained.map(t=>({...t.bounds,id:t.id}))]});
 const bounds=localBox(TECH_PARK_ID,0,0,11,14,-.70,20.40);
 if(survey.fit(bounds,{margin:.55,waterMargin:1.0}))return null;
 // The apron ends exactly at the existing asphalt edge. The inherited
 // graded road omitted its sidewalk, so this actual raised frontage strip
 // supplies the missing 1.12m pavement, not a fictitious map surface.
 const apron={...localBox('eastbank-entry-forecourt',0,(FRONT+EDGE)/2,10.2,EDGE-FRONT,-.70,2)};
 // Allow the very final edge of the apron to meet the existing road, but it must
 // never intrude into any other building plot, structure or waterways.
 if([...fixed,...retained.map(l=>l.bounds)].some(b=>overlaps(b,apron,.06)))return null;
 for(let u=-4;u<=4;u+=.4)for(let v=FRONT;v<=EDGE;v+=.3){
  const p=world(u,v);if(terrain.waterAt(p.x,p.z,.08)||techParkDeck(p.x,p.z)===undefined)return null;
 }
 const entrances=ENTRIES.map(e=>({...e,type:'door',zone:'tech',...world(e.u,FRONT+.27),nx:-1,nz:0}));
 return{ id:TECH_PARK_ID,bounds,apron,replace:[source.id],preserved:[tower.id],entrances,
  road:'existing-downtown-east-bank',walkSurface:techParkWalkSurface,site:{x:X,y:Y,z:Z,yaw:YAW},reserve:[bounds,apron]};
}
// Original procedural architectural geometry with differentiated podium,
// lobby, office glazing, fins and roof service elements. Draws are material
// batches rather than one draw per window or curtain-wall mullion.
export function createTechPark(scene,plan,textures,{lite=false}={}){
 if(!plan)return null;const root=new T.Group();root.name='AIR Eastbank work courtyard / fictional prototype';root.position.set(X,Y,Z);root.rotation.y=YAW;scene.add(root);
 let closed=false;const batches=new Map(),mats=new Map(),ownedTex=[],artFaces=[],colliders=[];
 const mat=(name,color,roughness=.72,metalness=0,opts={})=>{
  if(!mats.has(name))mats.set(name,new T.MeshStandardMaterial({name,color,roughness,metalness,...opts}));return mats.get(name);
 };
 const limestone=mat('Eastbank warm stone','#b9b5a6',.87),sand=mat('Eastbank champagne trim','#d8c4a2',.65,.12),
  graphite=mat('Eastbank dark anodised metal','#3a494e',.46,.30),brass=mat('Eastbank copper fins','#a58665',.52,.28),
  shade=mat('Eastbank shadow reveal','#262d31',.86),back=mat('Eastbank lobby plaster','#bbb2a0',.91),
  warm=mat('Eastbank canopy lens','#f1d3a4',.48,0,{emissive:'#f1c68e',emissiveIntensity:.55}),
  glass=[mat('Eastbank office glass A','#526f78',.35,.45),mat('Eastbank office glass B','#617780',.39,.43),mat('Eastbank office glass C','#435f66',.38,.47)],
  clear=mat('Eastbank lobby clear glass','#8ca4a9',.41,.08,{transparent:true,opacity:.20,depthWrite:false,side:T.DoubleSide}),
  green=mat('Eastbank planted olive foliage','#647953',.95),darkgreen=mat('Eastbank planter foliage','#405a41',.96),
  bark=mat('Eastbank planting soil','#695844',.94),stone=mat('Eastbank apron textured tile','#b0a69a',.83);
 function addGeo(g,m,tx=0,ty=0,tz=0,ry=0,casts=false){
  if(ry)g.rotateY(ry);g.translate(tx,ty,tz);
  if(m.transparent){const o=new T.Mesh(g,m);o.name=m.name;root.add(o);return;}
  const key=m.uuid+'-'+casts;if(!batches.has(key))batches.set(key,{m,casts,gs:[]});
  if(g.index){const q=g.toNonIndexed();g.dispose();g=q}batches.get(key).gs.push(g);
 }
 function box(u,h,v,w,H,d,m,casts=false){addGeo(new T.BoxGeometry(w,H,d),m,u,h,v,0,casts)}
 function obstacle(id,u,v,w,d,bottom,top){const b=localBox(id,u,v,w,d,bottom,top);colliders.push(b);return b}
 function panel(u,h,v,w,H,m,ry=0){addGeo(new T.PlaneGeometry(w,H),m,u,h,v,ry)}
 function sign(str,u,h,v,w,H){
  const c=document.createElement('canvas');c.width=Math.min(1024,Math.round(w/H*90));c.height=Math.max(48,Math.round(c.width*H/w));const ctx=c.getContext('2d');ctx.fillStyle='#273238';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#eee5d5';ctx.font='bold '+Math.round(c.height*.59)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,c.width/2,c.height/2,c.width*.93);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;ownedTex.push(tex);const m=new T.MeshBasicMaterial({name:'Campus original directory',map:tex,toneMapped:false});panel(u,h,v,w,H,m);mats.set(m.uuid,m);
 }
 function artwork(id,u,h,v,w,H){
  const t=textures.get(id);if(!t)return;
  const size=fitMedia(w,H,mediaAspect(id));box(u,h,v-.024,size.w+.08,size.h+.08,.08,graphite);
  const o=new T.Mesh(new T.PlaneGeometry(size.w,size.h),new T.MeshBasicMaterial({map:t,toneMapped:false}));o.name='Campus demo artwork '+id;o.position.set(u,h,v+.032);o.userData.scenicCampaignId=id;root.add(o);artFaces.push(o);
 }
 // Asphalt to pavers: an actual sloped slab adapts to the existing road
 // grades from all sampled front positions. Its analytical surface is shared
 // with player/ride grounding (no decorative hovering ramp).
 const a=[],uv=[],idx=[];const count=20,rows=[...Array.from({length:10},(_,i)=>T.MathUtils.lerp(FRONT,8.2,i/9)),EDGE],steps=rows.length-1;for(let j=0;j<=steps;j++){
  const v=rows[j],t=T.MathUtils.clamp((v-FRONT)/(8.2-FRONT),0,1),half=T.MathUtils.lerp(5.1,4,t);
  for(let i=0;i<=count;i++){
   const u=-half+2*half*i/count,p=world(u,v),h=techParkDeck(p.x,p.z);
   a.push(u,(h??Y)-Y+.004,v);uv.push(u/1.3,v/1.3);if(i<count&&j<steps){const k=j*(count+1)+i;idx.push(k,k+count+1,k+1,k+1,k+count+1,k+count+2)}
  }
 }
 const paver=new T.BufferGeometry();paver.setAttribute('position',new T.Float32BufferAttribute(a,3));paver.setAttribute('uv',new T.Float32BufferAttribute(uv,2));paver.setIndex(idx);paver.computeVertexNormals();addGeo(paver,stone);
 for(const sign of [-1,1]){
  const p=[],uv=[],idx=[];
  for(let j=0;j<=steps;j++){const v=rows[j],t=T.MathUtils.clamp((v-FRONT)/(8.2-FRONT),0,1),u=sign*T.MathUtils.lerp(5.1,4,t),w=world(u,v),h=(techParkDeck(w.x,w.z)??Y)-Y;
   p.push(u,h,v,u,-.72,v);uv.push(v/1.2,1,v/1.2,0);if(j<steps){const k=j*2;idx.push(...(sign<0?[k,k+2,k+1,k+1,k+2,k+3]:[k,k+1,k+2,k+1,k+3,k+2]))}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();addGeo(g,limestone);
 }
 // Retaining slab and approach flank taper. Visible lower sides, but no
 // collider across a pedestrian entry; step-free access is at the front.
 box(0,-.35,-1.45,10.2,.70,10.10,limestone);box(0,-.39,6.46,7.96,.62,5.68,limestone);
 for(const k of [-1,1])box(k*5.02,-.19,1.8,.16,.38,3.35,sand);
 // True entrance opening positions are measurable, with sheltered canopy
 // and real lobby floors / free vestibules before the event threshold.
 box(0,-.045,-1.45,10.2,.09,10.1,stone);
 // Ground podium columns, side/back walls and a lobby spine behind open doors.
 for(const u of [-4.98,-1.68,1.68,4.98]){
  box(u,1.75,3.47,.21,3.5,.30,graphite,true);obstacle('campus-front-column-'+u,u,3.47,.26,.38,0,3.5);
 }
 for(const side of [-1,1]){
  box(side*5.04,1.76,-1.6,.20,3.52,10.03,limestone,true);obstacle('campus-side-wall-'+side,side*5.04,-1.6,.23,10.03,0,3.52);
 }
 box(0,1.75,-6.43,10.1,3.5,.22,limestone,true);obstacle('campus-rear',0,-6.43,10.1,.25,0,3.5);
 box(0,1.75,-.24,10,3.5,.22,back);obstacle('campus-lobby-back',0,-.24,10,.22,0,3.5);
 for(const u of [-1.68,1.68]){box(u,1.72,1.10,.15,3.44,2.6,back);obstacle('campus-lobby-part-'+u,u,1.10,.15,2.6,0,3.44)}
 for(const e of plan.entrances){
  const u=e.u;for(const sign of [-1,1]){
   // Side lights only; both center door leaves are visibly open, not a solid
   // collision plane masquerading as a portal.
   box(u+sign*1.13,1.38,3.57,.024,2.76,.027,graphite);
   panel(u+sign*1.15,1.39,3.57,.47,2.62,clear);
   box(u+sign*1.35,1.45,3.57,.055,2.86,.07,graphite);
   obstacle('campus-door-jamb-'+e.id+sign,u+sign*1.12,3.53,.56,.13,0,2.8);
  }
  box(u,2.61,3.56,1.65,.11,.12,graphite);panel(u,2.98,3.56,2.54,.55,clear);
  box(u,3.24,3.57,3.16,.26,.34,shade);sign(e.label,u,3.24,3.751,2.78,.21);
  // Portal has a small physically modeled demonstration/reception counter
  // visible through the opening, with real campaign display beyond.
  box(u+.87,.57,.80,.86,1.14,.55,graphite);box(u+.87,1.15,.80,.96,.085,.65,sand);
  obstacle('campus-counter-'+e.id,u+.87,.80,.88,.58,0,1.20);
  box(u+.87,1.36,.65,.44,.33,.06,shade);artwork(e.art,u,2.07,-.08,2.83,1.58);
  box(u,3.37,1.2,2.18,.06,1.35,warm);
 }
 // Broad continuous sheltered frontage, slim canopy fascia and recessed lenses.
 box(0,3.51,-1.40,10.35,.32,10.30,limestone,true);
 box(0,3.38,4.63,10.56,.20,2.58,graphite,true);box(0,3.47,5.86,10.60,.12,.17,sand);
 for(const u of [-4.1,-2.0,0,2.0,4.1])box(u,3.259,4.75,1.15,.023,.12,warm);
 // Two-floor retail/workroom podium: broad shop-height glazing on the
 // street, opaque cream returns, side fins and a setback terrace.
 box(0,4.96,-1.53,10.2,2.62,9.96,limestone,true);
 box(0,4.91,3.48,9.94,2.34,.065,glass[0]);for(let i=0;i<=10;i++)box(-4.88+i*.976,4.91,3.54,.065,2.34,.10,graphite);
 for(const u of [-3.3,0,3.3]){box(u,5.07,3.57,2.4,1.4,.026,glass[1]);box(u,5.81,3.63,2.52,.063,.15,sand)}
 box(0,5.97,3.64,10.2,.25,.27,graphite);sign('AIR / EASTBANK WORK COURTYARD',0,6.29,3.77,7.25,.40);
 box(0,6.44,-1.40,10.36,.24,10.2,sand,true);obstacle('campus-podium-upper',0,-1.42,10.2,10.1,3.35,6.56);
 // Five upper office stories: stepped silhouette, vertical blades over real
 // window divisions, individual tonal pane variation. No ultra-glossy mirrors.
 const tx=-.62,w=8.54,depth=8.22,cz=-2.13,lo=6.56,storey=2.55,levels=5,H=storey*levels;
 box(tx,lo+H/2,cz,w,H,depth,shade,true);obstacle('campus-office-tower',tx,cz,w,depth,lo,lo+H+.65);
 const vf=cz+depth/2+.034,vb=cz-depth/2-.034;
 for(let j=0;j<levels;j++){
  const h=lo+(j+.50)*storey;
  for(const v of [vf,vb]){
   for(let i=0;i<7;i++){const u=tx-w/2+(i+.5)*w/7;
    box(u,h,v,w/7-.08,storey-.36,.046,glass[(i+j*2)%3]);
    box(u+w/14,h,v,.045,storey,.10,graphite);
   }
   box(tx,h-storey/2+.10,v,w+.09,.14,.19,limestone);
  }
  for(const sign of [-1,1])for(let i=0;i<6;i++){
   const v=cz-depth/2+(i+.5)*depth/6,u=tx+sign*(w/2+.034);
   box(u,h,v,.046,storey-.36,depth/6-.08,glass[(j+i+sign+3)%3]);
   box(u,h,v+depth/12,.10,storey,.047,graphite);
  }
 }
 for(const u of [tx-w/2,tx+w/2,tx-1.48,tx+1.48]){
  box(u,lo+H/2,vf+.13,.135,H+.14,.38,brass);box(u,lo+H/2,vb-.13,.135,H+.14,.38,graphite);
 }
 box(tx,lo+H+.12,cz,w+.39,.30,depth+.35,limestone,true);box(tx,lo+H+.35,cz,w+.27,.25,depth+.24,graphite);
 box(tx-.87,lo+H+.63,cz-1.4,2.33,.48,2.41,limestone,true);for(let i=0;i<4;i++)box(tx-1.70+i*.54,lo+H+.91,cz-1.40,.36,.12,1.45,graphite);
 // Terrace rails / architectural greenery set back from the active walkway.
 for(const u of [-4.40,4.40]){box(u,6.83,3.04,.92,.54,.76,limestone);box(u,7.18,3.04,.85,.35,.53,green)}
 box(0,6.87,3.54,9.9,.08,.08,graphite);
 for(let j=0;j<6;j++)box(-4.65+j*1.86,6.76,3.54,.045,.55,.045,graphite);
 // Seating / planters only outside the three pedestrian approach lanes.
 for(const side of [-1,1]){
  const u=side*4.55,v=4.30;box(u,.23,v,.46,.46,1.10,sand);box(u,.47,v,.42,.06,1.04,bark);
  obstacle('campus-planted-edge-'+side,u,v,.48,1.12,0,.61);
  for(let j=0;j<5;j++){
   const g=new T.SphereGeometry(.27,8,5);g.scale(.76,1.35,.82);
   addGeo(g,j%2?green:darkgreen,u,.71+(j%2)*.10,v-.37+j*.18);
  }
 }
 for(const {m,gs,casts} of batches.values()){
  const g=mergeGeometries(gs,false);gs.forEach(x=>x.dispose());if(!g)throw Error('Campus geometry batch mismatch');
  const o=new T.Mesh(g,m);o.name='Eastbank architectural batch / '+m.name;o.castShadow=!lite&&casts;o.receiveShadow=!lite;root.add(o);
 }
 root.updateMatrixWorld(true);
 return{root,entrances:plan.entrances,colliders,walkSurface:plan.walkSurface,artFaces,
  update(eye,tier='high'){root.visible=Math.hypot(eye.x-X,eye.z-Z)<(tier==='low'?145:260)},
  dispose(){if(closed)return;closed=true;root.removeFromParent();const materials=new Set();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material)}});materials.forEach(m=>m.dispose());ownedTex.forEach(t=>t.dispose());root.clear()}
 };
}
