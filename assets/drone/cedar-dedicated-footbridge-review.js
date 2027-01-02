// Review-only native geometry. No transport registry, player, or map registration.
import * as T from 'three';
const must=(ok,why)=>{if(!ok)throw Error(why)};
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const offset=(a,v,d)=>({x:a.x+v.x*d,y:a.y,z:a.z+v.z*d});
export function buildInactiveDedicatedFootbridges(pilot,platforms,survey){
 must(pilot.candidate&&!pilot.live&&survey.results.length===2&&survey.results.every(r=>r.best),'two surveyed inactive spans required');
 const root=new T.Group();root.name='INACTIVE paired Cedar pedestrian concourses';pilot.root.add(root);
 const geos=[],mats=[],bridges=[],towers=[],ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 const mat=c=>{const m=new T.MeshStandardMaterial({color:c,side:T.DoubleSide});mats.push(m);return m};
 const steel=mat(0x42535e),deckMat=mat(0xb5aea0),doorMat=mat(0x7b9ca7),glass=new T.MeshStandardMaterial({color:0x719ba6,transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide});mats.push(glass);
 const box=new T.BoxGeometry(1,1,1);geos.push(box);
 function cube(parent,x,y,z,w,h,l,m,name){const o=new T.Mesh(box,m);o.name=name;o.position.set(x,y,z);o.scale.set(w,h,l);parent.add(o);return o}
 function mesh(parent,rows,m,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(rows.flatMap(p=>[p.x,p.y,p.z]),3));g.computeVertexNormals();g.computeBoundingSphere();geos.push(g);const o=new T.Mesh(g,m);o.name=name;parent.add(o);return o}
 const line=(a,b,width,m,name)=>{const o=new T.Mesh(box,m),u=new T.Vector3(a.x,a.y,a.z),v=new T.Vector3(b.x,b.y,b.z),d=v.clone().sub(u);o.name=name;o.position.copy(u.add(v).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());o.scale.set(width,d.length(),width);root.add(o);return o};
 const floor=(obj,x,z,y)=>{ray.set(new T.Vector3(x,y+2.5,z),down);return ray.intersectObject(obj,false)[0]?.point.y??null};
 // Two portal floors share the same surveyed inward-facing lift door. A moving
 // cabin is isolated from both concourses except when stopped at their levels.
 function tower(site,upper,p,trussHeight,{upperSide=-1}={}){
  const g=new T.Group();g.name='Surveyed lift tower '+site.lane+' @ '+site.arc;g.position.set(site.anchor.x,0,site.anchor.z);
  g.rotation.y=Math.atan2(site.out.x,site.out.z);root.add(g);
  // Local Z points outwards; local X may be opposite site.side on one direction.
  const lower=site.lower??site.base.y,base=site.groundMin-.15,roof=upper+trussHeight+.3;
  cube(g,0,base+.2,0,2.96,.4,2.96,deckMat,'Solid foundation');
  for(const x of [-1.41,1.41])for(const z of [-1.41,1.41])cube(g,x,(base+roof)/2,z,.16,roof-base,.16,steel,'Tower column');
  for(const x of [-1.43,1.43])cube(g,x,(base+roof)/2,0,.12,roof-base,2.7,glass,'Enclosed shaft side');
  cube(g,0,roof,0,2.96,.2,2.96,steel,'Tower cap');
  const doors=[];
  for(const side of [-1,1]){
   const levels=[{y:lower,side:-1},{y:upper,side:upperSide}].filter(d=>d.side===side);
   if(!levels.length){cube(g,0,(base+roof)/2,side*1.43,2.7,roof-base,.12,glass,'Enclosed shaft back');continue}
   for(const x of [-1.10,1.10])cube(g,x,(base+roof)/2,side*1.44,.52,roof-base,.12,steel,'Portal jamb');
   let z0=base;
   for(const {y} of levels){
    if(y>z0+.001)cube(g,0,(z0+y)/2,side*1.44,1.68,y-z0,.12,steel,'Shaft front infill');
    const threshold=cube(g,0,y-.06,side*1.41,1.68,.12,.18,deckMat,'Portal threshold');
    const door=cube(g,0,y+1.12,side*1.44,1.68,2.24,.10,doorMat,'Interlocked landing gate');doors.push({door,threshold,y,side});
    z0=y+2.24;
   }
   if(roof>z0+.001)cube(g,0,(z0+roof)/2,side*1.44,1.68,roof-z0,.12,steel,'Shaft front infill');
  }
  const cabin=new T.Group();cabin.name='Moving enclosed lift cabin';g.add(cabin);
  const cabinFloor=cube(cabin,0,-.09,0,2.64,.18,2.64,deckMat,'Cabin walking floor');
  for(const x of [-1.27,1.27])cube(cabin,x,1.12,0,.10,2.24,2.64,steel,'Cabin side');
  const gates=[];
  const gate=cube(cabin,0,1.12,-1.27,2.54,2.24,.1,doorMat,'Cabin interlock');gates.push({side:-1,gate});
  if(upperSide===1)gates.push({side:1,gate:cube(cabin,0,1.12,1.27,2.54,2.24,.1,doorMat,'Opposite cabin interlock')});
  else cube(cabin,0,1.12,1.27,2.54,2.24,.10,steel,'Cabin back');
  const state={y:lower,target:lower,open:null,travel:false};
  function update(){
   cabin.position.y=state.y;
   for(const d of doors)d.door.visible=!(state.open===d.y&&!state.travel);
   for(const d of gates)d.gate.visible=state.open===null||state.travel||!doors.some(p=>p.y===state.open&&p.side===d.side);
   root.updateMatrixWorld(true);
  }
  function request(target){must(target===lower||target===upper,'unknown lift level');state.open=null;state.target=target;state.travel=Math.abs(state.y-target)>1e-8;update()}
  function advance(dt){must(Number.isFinite(dt)&&dt>=0,'invalid lift delta');if(state.travel){const delta=state.target-state.y,step=Math.min(Math.abs(delta),dt*1.4);state.y+=Math.sign(delta)*step;if(Math.abs(state.y-state.target)<1e-8){state.y=state.target;state.travel=false}}update()}
  function open(){must(!state.travel&&doors.some(d=>d.y===state.y),'no open shaft during travel');state.open=state.y;update()}
  const inward=offset({...site.anchor,y:lower},site.out,-1.5),start=offset(site.base,site.out,-.12);
  // A slightly inset 1.68 m landing precisely meets the lower entrance.
  const landing=mesh(root,[offset(start,site.side,-.84),offset(inward,site.side,-.84),offset(start,site.side,.84),offset(start,site.side,.84),offset(inward,site.side,-.84),offset(inward,site.side,.84)],deckMat,'Supported lower platform landing');
  for(const w of [-.84,.84]){
   const a=offset(start,site.side,w),b=offset(inward,site.side,w);
   // The fifth lift has a low, ground-side lateral walkway arriving at its toe.
   // Keep the elevated gates and upper landing guarded, but leave the first
   // 1.05 m of the low ground entry open to the actual surveyed roadside strip.
   const guardStart=upperSide===1?mix(a,b,Math.min(.9,1.05/Math.hypot(b.x-a.x,b.z-a.z))):a;
   line({...guardStart,y:guardStart.y+1.1},{...b,y:b.y+1.1},.08,steel,'Landing handrail');
   line({...guardStart,y:guardStart.y+.5},{...b,y:b.y+.5},.07,steel,'Landing mid rail');
   line({...a,y:a.y-.12},{...b,y:b.y-.12},.15,steel,'Landing support beam');
  }
  const topFace=offset({...site.anchor,y:upper},site.out,upperSide*1.5);
  update();return{g,p,site,lower,upper,landing,start,inward,topFace,doors,cabin,cabinFloor,gate,gates,state,request,advance,open};
 }
 try{
 for(const r of survey.results){
  const q=r.best,find=s=>platforms.platforms.find(p=>p.lane===s.lane&&s.arc>=p.s.lo&&s.arc<=p.s.hi),a=tower(q.a,q.y,find(q.a),q.L>65?4.3:3),b=tower(q.b,q.y,find(q.b),q.L>65?4.3:3);must(a.p&&b.p,'surveyed platform missing');towers.push(a,b);
  const v={x:q.dz,z:-q.dx},L=Math.hypot(b.topFace.x-a.topFace.x,b.topFace.z-a.topFace.z),n=Math.ceil(L/4);
  // Match the two doorway edges exactly, with a uniform intermediate truss.
  const orient=s=>s.x*v.x+s.z*v.z>=0?s:{x:-s.x,z:-s.z};
  const rows=Array.from({length:n+1},(_,i)=>{const u=i/n,c=mix(a.topFace,b.topFace,u),side=i===0?orient(q.a.side):i===n?orient(q.b.side):v;return{c,left:offset(c,side,-.84),right:offset(c,side,.84)}});
  const vertices=[],under=[],trussHeight=L>65?4.3:3,sideMembers=[];
  for(let i=1;i<rows.length;i++){
   const x=rows[i-1],z=rows[i],f=[x.left,z.left,x.right,x.right,z.left,z.right];vertices.push(...f);under.push(...f.map(p=>({...p,y:p.y-.38})));
   for(const side of ['left','right']){
    const A=x[side],B=z[side],topA={...A,y:A.y+trussHeight},topB={...B,y:topA.y};
    line({...A,y:A.y-.26},{...B,y:B.y-.26},.22,steel,'Truss lower chord');
    line(topA,topB,.18,steel,'Truss upper chord');
    const diagonal=line(A,topB,.13,steel,'Diagonal truss brace');
    const upright=line(A,topA,.12,steel,'Truss upright');
    const guard=line({...A,y:A.y+1.1},{...B,y:B.y+1.1},.08,steel,'Bridge guard rail');
    const midGuard=line({...A,y:A.y+.5},{...B,y:B.y+.5},.07,steel,'Bridge intermediate guard');
    sideMembers.push({i,side,diagonal,upright,guard,midGuard});
   }
  }
  for(const row of rows)line({...row.left,y:q.y+trussHeight},{...row.right,y:q.y+trussHeight},.16,steel,'Truss roof portal');
  const walkDeck=mesh(root,vertices,deckMat,'Continuous elevated pedestrian deck');
  const underside=mesh(root,under,steel,'Bridge underside');root.updateMatrixWorld(true);
  const info={candidate:true,live:false,end:r.end,length:L,deckHeight:q.y,trackClearance:q.minTrack,roadClearance:q.minRoad,rows,walkDeck,underside,a,b,sideMembers,trussHeight};bridges.push(info);
 }
 function attachEastRoadLift(groundSurvey){
  must(!groundSurvey.live&&groundSurvey.best,'validated ground approach needed');
  must(towers.length===4,'ground lift may be attached only once');
  const q=groundSurvey.best,b=bridges.find(x=>x.end==='east'),site={...q.site,base:{x:q.site.endpoint.x,y:q.site.endpoint.y,z:q.site.endpoint.z},offset:q.site.radius};
  must(b&&q.index>1&&q.index<b.rows.length-2&&q.key==='left','survey junction not present');
  const t=tower(site,b.deckHeight,null,3,{upperSide:1});towers.push(t);
  const i=q.index,key=q.key,C=b.rows[i][key],A=b.rows[i-1][key],B=b.rows[i+1][key],inward={x:b.rows[i].c.x-C.x,z:b.rows[i].c.z-C.z};
  const unit=(a,b)=>{const L=Math.hypot(b.x-a.x,b.z-a.z);return{x:(b.x-a.x)/L,z:(b.z-a.z)/L}};
  const tangent=unit(A,B),normal={x:tangent.z,z:-tangent.x},W=.84,halfOpening=.96;
  const a=offset(C,tangent,-halfOpening),z=offset(C,tangent,halfOpening);
  // Retain full load-bearing chords; replace only two diagonal bays with
  // overhead braces and an open portal. Guard runs outside opening untouched.
  const members=b.sideMembers.filter(m=>m.side===key&&(m.i===i||m.i===i+1));must(members.length===2,'missing parent truss bays');
  for(const m of members){for(const o of [m.diagonal,m.guard,m.midGuard])o.removeFromParent();if(m.i===i+1)m.upright.removeFromParent()}
  const portalMembers=[];
  for(const [P,Q] of [[A,a],[z,B]]){
   for(const [h,w,name] of [[1.1,.08,'Bridge guard rail'],[.5,.07,'Bridge intermediate guard']])portalMembers.push(line({...P,y:P.y+h},{...Q,y:Q.y+h},w,steel,name));
  }
  for(const P of [a,z])portalMembers.push(line(P,{...P,y:P.y+b.trussHeight},.12,steel,'Junction portal upright'));
  portalMembers.push(line({...a,y:a.y+2.45},{...z,y:z.y+2.45},.18,steel,'Junction overhead header'));
  for(const [P,Q] of [[A,a],[B,z]])portalMembers.push(line({...P,y:P.y+b.trussHeight},{...Q,y:Q.y+2.45},.15,steel,'Junction overhead brace'));
  const start=offset(C,inward,.12),end=t.topFace,exit=offset(C,inward,-1.15),vector=unit(exit,end),cross={x:vector.z,z:-vector.x};
  // Orient edge orders consistently, without twisting the branch floor.
  const orient=s=>s.x*cross.x+s.z*cross.z>=0?s:{x:-s.x,z:-s.z};
  const sideA=orient(tangent),sideB=orient(site.side),L=Math.hypot(exit.x-start.x,exit.z-start.z)+Math.hypot(end.x-exit.x,end.z-exit.z),n=Math.ceil(Math.hypot(end.x-exit.x,end.z-exit.z)/2);
  const row=(c,s)=>({c,left:offset(c,s,-W),right:offset(c,s,W)});
  const rows=[row(start,sideA),row(exit,sideA),...Array.from({length:n},(_,j)=>{const c=mix(exit,end,(j+1)/n),s=j===n-1?sideB:cross;return row(c,s)})];
  const v=[],u=[],branchMembers=[];
  for(let j=1;j<rows.length;j++){
   const a=rows[j-1],b=rows[j],f=[a.left,b.left,a.right,a.right,b.left,b.right];
   v.push(...f);u.push(...f.map(p=>({...p,y:p.y-.38})));
   for(const s of ['left','right']){
    const A=a[s],B=b[s],topA={...A,y:A.y+3},topB={...B,y:B.y+3};
    branchMembers.push(line({...A,y:A.y-.26},{...B,y:B.y-.26},.22,steel,'Branch lower chord'));
    branchMembers.push(line(topA,topB,.18,steel,'Branch upper chord'));
    branchMembers.push(line(A,topB,.13,steel,'Branch diagonal brace'));
    branchMembers.push(line(A,topA,.12,steel,'Branch upright'));
    branchMembers.push(line({...A,y:A.y+1.1},{...B,y:B.y+1.1},.08,steel,'Branch guard rail'));
    branchMembers.push(line({...A,y:A.y+.5},{...B,y:B.y+.5},.07,steel,'Branch intermediate guard'));
   }
  }
  for(const row of rows)branchMembers.push(line({...row.left,y:row.c.y+3},{...row.right,y:row.c.y+3},.16,steel,'Branch roof portal'));
  const walkDeck=mesh(root,v,deckMat,'East roadside lift branch deck'),underside=mesh(root,u,steel,'East roadside lift branch underside');root.updateMatrixWorld(true);
  return{live:false,accessConnected:false,parent:b,tower:t,walkDeck,underside,rows,length:L,portalMembers,branchMembers,opening:{a,z,C,start,tangent,inward}};
 }
 root.updateMatrixWorld(true);
 return {root,bridges,towers,candidate:true,live:false,accessConnected:false,floor,attachEastRoadLift,dispose(){root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose())}};
 }catch(e){root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());throw e}
}
