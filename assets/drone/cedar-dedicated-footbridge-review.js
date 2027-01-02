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
 function tower(site,upper,p,trussHeight){
  const g=new T.Group();g.name='Surveyed lift tower '+site.lane+' @ '+site.arc;g.position.set(site.anchor.x,0,site.anchor.z);
  g.rotation.y=Math.atan2(site.out.x,site.out.z);root.add(g);
  // Local Z points outwards; local X may be opposite site.side on one direction.
  const lower=site.base.y,base=site.groundMin-.15,roof=upper+trussHeight+.3;
  cube(g,0,base+.2,0,2.96,.4,2.96,deckMat,'Solid foundation');
  for(const x of [-1.41,1.41])for(const z of [-1.41,1.41])cube(g,x,(base+roof)/2,z,.16,roof-base,.16,steel,'Tower column');
  for(const x of [-1.43,1.43])cube(g,x,(base+roof)/2,0,.12,roof-base,2.7,glass,'Enclosed shaft side');
  cube(g,0,(base+roof)/2,1.43,2.7,roof-base,.12,glass,'Enclosed shaft back');
  cube(g,0,roof,0,2.96,.2,2.96,steel,'Tower cap');
  for(const x of [-1.10,1.10])cube(g,x,(base+roof)/2,-1.44,.52,roof-base,.12,steel,'Portal jamb');
  // Enclose the front between the portals, and below/above them.
  for(const [lo,hi] of [[base,lower],[lower+2.24,upper],[upper+2.24,roof]])if(hi>lo+.001)cube(g,0,(lo+hi)/2,-1.44,1.68,hi-lo,.12,steel,'Shaft front infill');
  const doors=[];
  for(const y of [lower,upper]){
   const threshold=cube(g,0,y-.06,-1.41,1.68,.12,.18,deckMat,'Portal threshold');
   const door=cube(g,0,y+1.12,-1.44,1.68,2.24,.10,doorMat,'Interlocked landing gate');doors.push({door,threshold,y});
  }
  const cabin=new T.Group();cabin.name='Moving enclosed lift cabin';g.add(cabin);
  const cabinFloor=cube(cabin,0,-.09,0,2.64,.18,2.64,deckMat,'Cabin walking floor');
  for(const x of [-1.27,1.27])cube(cabin,x,1.12,0,.10,2.24,2.64,steel,'Cabin side');
  cube(cabin,0,1.12,1.27,2.54,2.24,.10,steel,'Cabin back');
  const gate=cube(cabin,0,1.12,-1.27,2.54,2.24,.1,doorMat,'Cabin interlock');
  const state={y:lower,target:lower,open:null,travel:false};
  function update(){
   cabin.position.y=state.y;
   for(const d of doors)d.door.visible=!(state.open===d.y&&!state.travel);
   gate.visible=state.open===null||state.travel;
   root.updateMatrixWorld(true);
  }
  function request(target){must(target===lower||target===upper,'unknown lift level');state.open=null;state.target=target;state.travel=Math.abs(state.y-target)>1e-8;update()}
  function advance(dt){must(Number.isFinite(dt)&&dt>=0,'invalid lift delta');if(state.travel){const delta=state.target-state.y,step=Math.min(Math.abs(delta),dt*1.4);state.y+=Math.sign(delta)*step;if(Math.abs(state.y-state.target)<1e-8){state.y=state.target;state.travel=false}}update()}
  function open(){must(!state.travel&&doors.some(d=>d.y===state.y),'no open shaft during travel');state.open=state.y;update()}
  const inward=offset({...site.anchor,y:lower},site.out,-1.5),start=offset(site.base,site.out,-.12);
  // A slightly inset 1.68 m landing precisely meets the lower entrance.
  const landing=mesh(root,[offset(start,site.side,-.84),offset(inward,site.side,-.84),offset(start,site.side,.84),offset(start,site.side,.84),offset(inward,site.side,-.84),offset(inward,site.side,.84)],deckMat,'Supported lower platform landing');
  for(const w of [-.84,.84]){
   const a=offset(start,site.side,w),b=offset(inward,site.side,w);line({...a,y:a.y+1.1},{...b,y:b.y+1.1},.08,steel,'Landing handrail');
   line({...a,y:a.y+.5},{...b,y:b.y+.5},.07,steel,'Landing mid rail');
   line({...a,y:a.y-.12},{...b,y:b.y-.12},.15,steel,'Landing support beam');
  }
  const topFace=offset({...site.anchor,y:upper},site.out,-1.5);
  update();return{g,p,site,lower,upper,landing,start,inward,topFace,doors,cabin,cabinFloor,gate,state,request,advance,open};
 }
 try{
 for(const r of survey.results){
  const q=r.best,find=s=>platforms.platforms.find(p=>p.lane===s.lane&&s.arc>=p.s.lo&&s.arc<=p.s.hi),a=tower(q.a,q.y,find(q.a),q.L>65?4.3:3),b=tower(q.b,q.y,find(q.b),q.L>65?4.3:3);must(a.p&&b.p,'surveyed platform missing');towers.push(a,b);
  const v={x:q.dz,z:-q.dx},L=Math.hypot(b.topFace.x-a.topFace.x,b.topFace.z-a.topFace.z),n=Math.ceil(L/4);
  // Match the two doorway edges exactly, with a uniform intermediate truss.
  const orient=s=>s.x*v.x+s.z*v.z>=0?s:{x:-s.x,z:-s.z};
  const rows=Array.from({length:n+1},(_,i)=>{const u=i/n,c=mix(a.topFace,b.topFace,u),side=i===0?orient(q.a.side):i===n?orient(q.b.side):v;return{c,left:offset(c,side,-.84),right:offset(c,side,.84)}});
  const vertices=[],under=[],trussHeight=L>65?4.3:3;
  for(let i=1;i<rows.length;i++){
   const x=rows[i-1],z=rows[i],f=[x.left,z.left,x.right,x.right,z.left,z.right];vertices.push(...f);under.push(...f.map(p=>({...p,y:p.y-.38})));
   for(const side of ['left','right']){
    const A=x[side],B=z[side],topA={...A,y:A.y+trussHeight},topB={...B,y:topA.y};
    line({...A,y:A.y-.26},{...B,y:B.y-.26},.22,steel,'Truss lower chord');
    line(topA,topB,.18,steel,'Truss upper chord');
    line(A,topB,.13,steel,'Diagonal truss brace');
    line(A,topA,.12,steel,'Truss upright');
    line({...A,y:A.y+1.1},{...B,y:B.y+1.1},.08,steel,'Bridge guard rail');
    line({...A,y:A.y+.5},{...B,y:B.y+.5},.07,steel,'Bridge intermediate guard');
   }
  }
  for(const row of rows)line({...row.left,y:q.y+trussHeight},{...row.right,y:q.y+trussHeight},.16,steel,'Truss roof portal');
  const walkDeck=mesh(root,vertices,deckMat,'Continuous elevated pedestrian deck');
  const underside=mesh(root,under,steel,'Bridge underside');root.updateMatrixWorld(true);
  const info={candidate:true,live:false,end:r.end,length:L,deckHeight:q.y,trackClearance:q.minTrack,roadClearance:q.minRoad,rows,walkDeck,underside,a,b};bridges.push(info);
 }
 root.updateMatrixWorld(true);
 return {root,bridges,towers,candidate:true,live:false,accessConnected:false,floor,dispose(){root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose())}};
 }catch(e){root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());throw e}
}
