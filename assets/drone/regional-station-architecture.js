// Original compact architecture for the *existing* physical railway islands.
// No new obstacles: the canopy, columns and station boards occupy the same
// clearance envelope as the surveyed old design. Boarding strip stays empty.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const THEMES={
  mountain:['#334e55','#879c91','#e3d7c6','MOUNTAIN','folded'],
  north:['#284d40','#91a792','#dce6d2','NORTH RIDGE','folded'],
  west:['#704735','#d3b18c','#f5e7d0','WEST RIDGE','arched'],
  sandstone:['#815238','#d0aa77','#fae4b4','SANDSTONE SOUTH','arched'],
  sandstoneEast:['#774233','#d4b98d','#fae4c3','SANDSTONE EAST','butterfly'],
  eastReach:['#285866','#9ebbb5','#e8f1de','EAST REACH','arched'],
  east:['#234c6c','#91b5c5','#edf3ef','EAST COUNTRY','butterfly'],
  cedar:['#3d5254','#b3beb3','#f2eddb','CEDAR','butterfly'],
};
const stationName=s=>s.name.replace(/ rail station$/i,'').toUpperCase();
export function stationVisualInfo(station,plan){
 const id=station.id||station.name.toLowerCase(),theme=id.includes('sandstone-east')?'sandstoneEast':id.includes('east-reach')?'eastReach':id.includes('sandstone')?'sandstone':id.includes('west-ridge')?'west':id.includes('north-ridge')?'north':id.includes('east-country')?'east':id.includes('cedar')?'cedar':'mountain';
 const [ink,roof,highlight,region,shape]=THEMES[theme],dest=plan.stations.find(s=>s.index!==station.index),duration=t=>{const s=Math.round(t);return s<60?s+' sec':Math.floor(s/60)+'m '+s%60+'s';},travel=duration(plan.travel),serviceGap=duration(plan.period/2);
 return {theme,ink,roof,highlight,region,shape,title:stationName(station),destination:plan.multiStop?'MULTIPLE STATIONS':dest?stationName(dest):'REGIONAL SERVICE',travel,serviceGap};
}
function panelTexture(info){
 if(typeof document==='undefined')return null;
 let canvas,ctx;try{canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;ctx=canvas.getContext('2d')}catch{return null}
 if(!ctx)return null;const W=1024;ctx.fillStyle=info.ink;ctx.fillRect(0,0,W,512);
 const text=(str,x,y,font,max)=>{ctx.font=font;ctx.fillText(str,x,y,max)};
 // The header and destination are the REAL route endpoint names. The
 // headway is derived from the actual alternating train schedule, not an
 // invented fixed clock timetable or lane assignment.
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=info.highlight;
 text('AIR  /  '+info.region+'  •  REGIONAL RAIL',W/2,27,'bold 25px sans-serif',970);
 ctx.fillStyle='#ffffff';text(info.title,W/2,86,'bold 58px sans-serif',980);
 ctx.fillStyle=info.highlight;ctx.fillRect(22,124,980,4);
 ctx.fillStyle='#edf4ef';text('SCHEDULED SERVICE  •  OPEN GUIDEWAY',W/2,153,'bold 22px sans-serif',970);
 const small=(x,y,w,h,title,lines)=>{ctx.fillStyle='#f2eee1';ctx.fillRect(x+2,y+2,w-4,h-4);ctx.fillStyle=info.ink;ctx.fillRect(x+2,y+2,w-4,35);ctx.textAlign='left';ctx.fillStyle='#fff';text(title,x+16,y+20,'bold 20px sans-serif',w-28);ctx.fillStyle='#192727';lines.forEach((v,i)=>text(v,x+16,y+62+i*31,(i===0?'bold 24':'21')+'px sans-serif',w-28));ctx.textAlign='center'};
 small(0,180,512,166,'DEPARTURES',['TO '+info.destination,'Journey '+info.travel,'Service every '+info.serviceGap]);
 small(512,180,512,166,'BOARDING',['WAIT FOR OPEN DOORS','Either track • follow prompts','Stay behind yellow edge']);
 small(0,346,512,166,'WAY OUT',['PUBLIC ACCESS','Use paved approach ramp','No crossing tracks']);
 small(512,346,512,166,'TRANSFER',['REGIONAL RAIL','Board from this island','Check real destinations in Menu']);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function roofGeometry(shape){
 // Entire roof stays inside old 24 × .18 × 3.55 collision AABB.
 // Vary the visible steel profile without altering its conservative box.
 const sections=shape==='butterfly'?[[-1.775,3.22],[-.92,3.17],[0,3.10],[.92,3.17],[1.775,3.22]]:shape==='arched'?[[-1.775,3.12],[-.92,3.19],[0,3.23],[.92,3.19],[1.775,3.12]]:[[-1.775,3.13],[-.8,3.23],[.8,3.23],[1.775,3.13]],points=sections.map(([z,y])=>({z,y})),pos=[];
 function q(a,b,c,d){for(const p of [a,b,c,a,c,d])pos.push(...p)}
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];q([-12,a.y,a.z],[12,a.y,a.z],[12,b.y,b.z],[-12,b.y,b.z]);q([-12,a.y-.035,a.z],[-12,b.y-.035,b.z],[12,b.y-.035,b.z],[12,a.y-.035,a.z]);for(const x of [-12,12])q([x,a.y,a.z],[x,b.y,b.z],[x,b.y-.035,b.z],[x,a.y-.035,a.z]);}
 for(const a of [points[0],points.at(-1)])q([-12,a.y,a.z],[-12,a.y-.035,a.z],[12,a.y-.035,a.z],[12,a.y,a.z]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.computeVertexNormals();return g;
}
export function createRegionalStationArchitecture(station,plan){
 const info=stationVisualInfo(station,plan),root=new T.Group();root.name='Regional station architectural shelter: '+station.name;root.position.set(station.x,station.platformY,station.z);root.rotation.y=Math.atan2(-station.dz,station.dx);
 const materials=[],geometries=[],textures=[],bins={};const make=(key,color,roughness,metalness,emissive=0)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness,emissive,side:T.DoubleSide});materials.push(m);bins[key]={m,gs:[]};};
 make('roof',info.roof,.58,.44);make('frame',info.ink,.52,.52);make('light',info.highlight,.55,.25,0x4a4634);
 const part=(key,x,y,z,w,h,d)=>{const g=new T.BoxGeometry(w,h,d).toNonIndexed();g.translate(x,y,z);bins[key].gs.push(g)};
 const beam=(key,a,b,w)=>{const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start),g=new T.BoxGeometry(w,dir.length(),w).toNonIndexed();g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));const mid=start.add(end).multiplyScalar(.5);g.translate(mid.x,mid.y,mid.z);bins[key].gs.push(g)};
 bins.roof.gs.push(roofGeometry(info.shape));
 // Real cantilever posts stay within the two previous .20m column footprints.
 for(const x of [-9,9]){
  part('frame',x,1.55,1.34,.18,3.1,.18);
  part('roof',x,.11,1.34,.195,.22,.195);part('roof',x,2.98,1.34,.195,.2,.195);
  // Lightweight cantilever trusses above head clearance make the long,
  // one-sided shelter structurally believable without extra floor columns.
  beam('frame',[x,2.55,1.34],[x,3.07,-1.55],.075);
  beam('frame',[x,3.065,1.34],[x,3.065,-1.55],.075);
 }
 // Folded roof seams and steel edge trim, never extending the roof envelope.
 for(const z of [-1.73,1.73])part('frame',0,3.15,z,24,.14,.085);
 for(const x of [-11.95,11.95])part('frame',x,3.15,0,.085,.14,3.45);
 for(const x of [-9,-6,-3,0,3,6,9])part('frame',x,3.075,0,.035,.025,3.4);
 for(const z of [-.95,.95])part('light',0,3.035,z,21,.032,.075);
 // Sign housings sit overhead, leaving island footways, trains, door area,
 // access ramps and previous physical collider volumes exactly untouched.
 // A pair of opaque full-height station signboards faces both the
 // real rails and island; no overlapping centre duplicate behind them.
 for(const z of [-1.71,1.71])part('frame',0,2.77,z,10.6,.66,.09);
 for(const x of [-7.8,7.8])part('frame',x,2.75,0,3.85,.68,.13);
 for(const [key,{m,gs}] of Object.entries(bins)){const g=mergeGeometries(gs);gs.forEach(q=>q.dispose());geometries.push(g);const mesh=new T.Mesh(g,m);mesh.name='Regional shelter '+key;root.add(mesh)}
 const tex=panelTexture(info);if(tex){
  textures.push(tex);const m=new T.MeshBasicMaterial({map:tex,side:T.FrontSide});materials.push(m);const panels=[];
  function board(x,y,w,h,rect,side,z=.077){const [a,b,c,d]=rect,g=new T.PlaneGeometry(w,h).toNonIndexed(),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(a+uv.getX(i)*c)/1024,1-(b+(1-uv.getY(i))*d)/512);if(side<0)g.rotateY(Math.PI);g.translate(x,y,side*z);panels.push(g);}
  for(const side of [-1,1]){
   board(0,2.77,10.55,.64,[0,0,1024,180],side,1.761);board(0,2.77,10.55,.64,[0,30,1024,102],-side,-1.659);
   board(-7.8,2.75,3.8,.66,[0,180,512,166],side);
   board(7.8,2.75,3.8,.66,[side>0?0:512,346,512,166],side);
  }
  const g=mergeGeometries(panels);panels.forEach(q=>q.dispose());geometries.push(g);const mesh=new T.Mesh(g,m);mesh.name='Readable double-sided station route boards';root.add(mesh);
 }
 root.userData.stationVisual={...info,stationId:station.id};return {root,materials,geometries,textures,info};
}
