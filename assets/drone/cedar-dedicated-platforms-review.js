// Review-only platform construction on the actual surveyed dedicated Cedar
// pair. No timetable, public map, or gameplay registration.
import * as T from 'three';
import {NATIONAL_EAST_BODY as BODY} from './cedar-sandstone-national.js';
const require=(v,m)=>{if(!v)throw new Error(m)};
const side=(p,o,h=0)=>({x:p.x+p.dz*o,y:p.y+h,z:p.z-p.dx*o});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function buildInactiveDedicatedPlatforms(pilot,{profile,roadSample,accessOpenings=[]}){
 require(pilot?.candidate&&!pilot.live&&pilot.stationLevels.length===4,'exact inactive dedicated pair required');
 const root=new T.Group(),geos=[],mats=[],platforms=[],evidence=[];
 root.name='INACTIVE four supported level passenger platforms';pilot.root.add(root);
 const material=c=>{const m=new T.MeshStandardMaterial({color:c,side:T.DoubleSide});mats.push(m);return m};
 const concrete=material(0xb9b1a1),edge=material(0xe4c358),steel=material(0x424b50);
 const box=new T.BoxGeometry(1,1,1);geos.push(box);
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 function slab(parent,section,lo,hi,top,name,m=concrete){
 const v=[];const tri=(...ps)=>ps.forEach(p=>v.push(p.x,p.y,p.z));
 for(let i=1;i<section.length;i++){const a=section[i-1],b=section[i],A=side(a,lo,top),B=side(a,hi,top),C=side(b,lo,top),D=side(b,hi,top);tri(A,C,B,B,C,D)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();g.computeBoundingSphere();geos.push(g);
 const mesh=new T.Mesh(g,m);mesh.name=name;parent.add(mesh);return mesh;
 }
 function wall(parent,section,o,top,bottom,name,m=concrete){
 const v=[];for(let i=1;i<section.length;i++){const a=section[i-1],b=section[i];for(const p of [side(a,o,top),side(a,o,bottom),side(b,o,top),side(b,o,top),side(a,o,bottom),side(b,o,bottom)])v.push(p.x,p.y,p.z)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();geos.push(g);const mesh=new T.Mesh(g,m);mesh.name=name;parent.add(mesh);return mesh;
 }
 const meshBox=(g,p,w,h,l,m,name)=>{const o=new T.Mesh(box,m);o.name=name;o.position.set(p.x,p.y,p.z);o.scale.set(w,h,l);g.add(o);return o};
 try{
 for(const s of pilot.stationLevels){
 const lane=pilot.lanes.find(l=>l.lane===s.lane),other=pilot.lanes.find(l=>l.lane!==s.lane),centre=lane.atArc(s.mid);
 // Choose the outward-facing platform, away from the OTHER directional track.
 // Sample the actual other rail rows instead of assuming matching chainages.
 const nearest=other.rows.reduce((a,b)=>dist(b,centre)<dist(a,centre)?b:a);
 const sign=dist(side(centre,3.8),nearest)>dist(side(centre,-3.8),nearest)?1:-1;
 const inner=sign*1.56,outer=sign*3.8,lo=Math.min(inner,outer),hi=Math.max(inner,outer),top=.91,bottom=.55;
 const section=[];for(let i=0;i<=144;i++)section.push(lane.atArc(s.lo+(s.hi-s.lo)*i/144));
 let clearanceProbes=0;for(const p of section)for(let i=0;i<=12;i++){const o=lo+(hi-lo)*i/12,v=side(p,o,top),h=profile.heightAt(v.x,v.z);
 require(!pilot.clearanceReason(v.x,v.z,p.y)&&!roadSample(v.x,v.z)&&!profile.waterAt(v.x,v.z,.25)&&v.y-h>1,'deck footprint obstruction');clearanceProbes++}
 const g=new T.Group();g.name='Dedicated station '+s.lane+' / '+s.mid.toFixed(1);root.add(g);
 const deck=slab(g,section,lo,hi,top,'Physical passenger walking deck');
 slab(g,section,lo,hi,bottom,'Solid platform underside');
 wall(g,section,lo,top,bottom,'Inner / outer concrete fascia');wall(g,section,hi,top,bottom,'Outer / inner concrete fascia');
 slab(g,section,Math.min(inner,inner+sign*.18),Math.max(inner,inner+sign*.18),top+.006,'Tactile boarding edge',edge);
 const supports=[],outerGuards=[];const openings=accessOpenings.filter(o=>o.lane===s.lane&&o.arc>=s.lo&&o.arc<=s.hi);const guarded=d=>!openings.some(o=>Math.abs(d-o.arc)<o.halfWidth);let supportProbes=0;
 for(let d=s.lo+1.5;d<=s.hi-1;d+=5.5){const p=lane.atArc(d);for(const o of [sign*2.1,sign*3.3]){const v=side(p,o),hs=[];for(let x=-.24;x<=.241;x+=.24)for(let z=-.24;z<=.241;z+=.24){const X=v.x+x,Z=v.z+z;require(!pilot.clearanceReason(X,Z,p.y)&&!roadSample(X,Z)&&!profile.waterAt(X,Z,.25),'platform footing conflict');hs.push(profile.heightAt(X,Z));supportProbes++}
 const base=Math.min(...hs)-.1,ceil=p.y+bottom,h=ceil-base;require(h>.2&&h<8.2,'unbounded platform support');const m=meshBox(g,{x:v.x,y:(base+ceil)/2,z:v.z},.48,h,.48,concrete,'Supported platform pier');supports.push({mesh:m,base,ceil,x:v.x,z:v.z})}
 const v=side(p,outer-.07*sign,top+.52);if(guarded(d))outerGuards.push(meshBox(g,v,.11,1.04,.11,steel,'Outer safety rail post'))}
 // Continuous outer guard except the accessible ends; never on boarding edge.
 if(!openings.length){const railSection=section.slice(6,-6);wall(g,railSection,outer-sign*.07,top+1.0,top+.91,'Outer continuous handrail',steel);wall(g,railSection,outer-sign*.07,top+.55,top+.46,'Outer intermediate safety rail',steel);}else{const cuts=[s.lo+(s.hi-s.lo)*6/144,s.hi-(s.hi-s.lo)*6/144];
 for(const o of openings)cuts.push(Math.max(cuts[0],o.arc-o.halfWidth),Math.min(cuts[1],o.arc+o.halfWidth));cuts.sort((a,b)=>a-b);
 for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i];if(b-a<.001||!guarded((a+b)/2))continue;
 // Independently sample the exact lane arc, since row d may reference a different chainage.
 const rows=Array.from({length:Math.ceil((b-a)/.2)+1},(_,j)=>lane.atArc(a+(b-a)*j/Math.ceil((b-a)/.2)));
 wall(g,rows,outer-sign*.07,top+1.0,top+.91,'Outer continuous handrail',steel);
 wall(g,rows,outer-sign*.07,top+.55,top+.46,'Outer intermediate safety rail',steel);}}
 
 // Check actual rigid coach chord (all passes, not only a stopped midpoint).
 let minGap=Infinity,coachChecks=0;
 for(let d=s.lo-5.1;d<=s.hi+5.1;d+=.25){const a=lane.atArc(d-3.15),b=lane.atArc(d+3.15),L=dist(a,b),dx=(b.x-a.x)/L,dz=(b.z-a.z)/L,c={x:(a.x+b.x)/2,z:(a.z+b.z)/2};
 for(const p of section){const v=side(p,inner),X=v.x-c.x,Z=v.z-c.z,along=X*dx+Z*dz,lateral=X*dz-Z*dx;if(Math.abs(along)>BODY.half+.05)continue;
 const gap=Math.abs(lateral)-BODY.width;minGap=Math.min(minGap,gap);coachChecks++;require(gap>.08,'coach swept boarding edge conflict '+JSON.stringify({s,d,gap}))}}
 // Three native ray points per cross-section, below no decorative geometry.
 root.updateMatrixWorld(true);let meshHits=0,maxError=0;
 for(const p of section.slice(1,-1))for(const o of [inner+sign*.09,(inner+outer)/2,outer-sign*.12]){const v=side(p,o,top);ray.set(new T.Vector3(v.x,v.y+2,v.z),down);const hit=ray.intersectObject(deck,false)[0];require(hit,'native boarding deck ray missed');maxError=Math.max(maxError,Math.abs(hit.point.y-v.y));meshHits++}
 require(maxError<.012,'native boarding deck mismatch '+maxError);
 for(const p of supports){ray.set(new T.Vector3(p.x,p.ceil+1,p.z),down);const hit=ray.intersectObject(p.mesh,false)[0];require(hit&&Math.abs(hit.point.y-p.ceil)<.004,'native platform support disconnected')}
 function walkSurface(x,z){ray.set(new T.Vector3(x,s.level+10,z),down);const hit=ray.intersectObject(deck,false)[0];return hit?hit.point.y:null}
 let floorChecks=0;for(const p of section.slice(1,-1)){const v=side(p,(inner+outer)/2,top),y=walkSurface(v.x,v.z);require(y!=null&&Math.abs(y-v.y)<.012,'walk surface missing');floorChecks++}
 platforms.push({lane:s.lane,s,sign,deck,group:g,walkSurface,ends:[side(section[0],(inner+outer)/2,top),side(section.at(-1),(inner+outer)/2,top)],outer:side(centre,outer,top),supports});
 evidence.push({lane:s.lane,mid:s.mid,length:s.hi-s.lo,grade:s.grade,side:sign,clearanceProbes,supportProbes,piers:supports.length,coachChecks,minGap,meshHits,maxError,floorChecks,ends:platforms.at(-1).ends});
 }
 require(platforms.length===4,'four platforms required');
 return{root,platforms,evidence,candidate:true,live:false,accessConnected:false,dispose(){root.removeFromParent();for(const g of geos)g.dispose();for(const m of mats)m.dispose()}};
 }catch(e){root.removeFromParent();for(const g of geos)g.dispose();for(const m of mats)m.dispose();throw e}
}
