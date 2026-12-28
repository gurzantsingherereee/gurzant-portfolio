// Original AIR V3 landscaping planner: derive planting from the same physical road,
// plot, rail and terrain data used by the actual city. No planting on pavement/water.
const crossDist=(x,z,a,b)=>{
 const dx=b.x-a.x,dz=b.z-a.z,d=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/d));
 return Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
};
const boxDist=(x,z,b)=>Math.hypot(Math.max(0,b.minX-x,x-b.maxX),Math.max(0,b.minZ-z,z-b.maxZ));
const seeded=n=>{const s=Math.sin(n*12.9898+78.233)*43758.5453123;return s-Math.floor(s)};
function indexSegments(paths,extraWidth=0){
 const cells=new Map(),size=20,cell=(x,z)=>Math.floor(x/size)+':'+Math.floor(z/size);
 for(const r of paths){const pts=r.path?.points||r.points||[];for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],w=r.widthSamples?.length?Math.max(r.widthSamples[i-1],r.widthSamples[i]):r.width||0;
  const clear=w/2+(r.kind==='walk'?0:r.sidewalk??(r.kind==='expressway'?0:1.85))+extraWidth;
  // 8m margin exceeds the largest permitted crown's radius.
  for(let ix=Math.floor((Math.min(a.x,b.x)-clear-8)/size);ix<=Math.floor((Math.max(a.x,b.x)+clear+8)/size);ix++)for(let iz=Math.floor((Math.min(a.z,b.z)-clear-8)/size);iz<=Math.floor((Math.max(a.z,b.z)+clear+8)/size);iz++){
   const k=ix+':'+iz,list=cells.get(k)||[];list.push({a,b,clear});cells.set(k,list);
  }
 }}
 return(x,z,radius)=>(cells.get(cell(x,z))||[]).every(p=>crossDist(x,z,p.a,p.b)>=p.clear+radius);
}
export function planOrganicLandscape({graph,terrain,blockers=[],railPaths=[],accessPaths=[],courtyards=[],parkPlots=[],limit=1250}){
 const bounds=graph.bounds,roads=indexSegments([...(graph.roads||[]),...(graph.pedestrianLinks||[])]),rails=indexSegments(railPaths,4.9),access=indexSegments(accessPaths,.9);
 const cityCentres=graph.anchors||[],sites=[],grid=new Map(),cell=8;
 const add=(x,z,salt,forced=false)=>{
  // Actual geometry kit radius bound includes every possible yaw.
  const palm=seeded(salt+91)<.24,scale=palm?.42+seeded(salt+12)*.12:.37+seeded(salt+12)*.10,radius=(palm?5.45:7.85)*scale;
  if(x<bounds.minX+radius||x>bounds.maxX-radius||z<bounds.minZ+radius||z>bounds.maxZ-radius)return;
  if(cityCentres.some(p=>Math.hypot(x-p.x,z-p.z)<(p.id==='launch'?27:p.id==='village'?30:p.id==='contact'?27:22)))return;
  if(blockers.some(b=>boxDist(x,z,b)<radius+.35))return;
  if(!roads(x,z,radius+.20)||!rails(x,z,radius+.30)||!access(x,z,radius+.25))return;
  const y=terrain.heightAt(x,z);
  if(terrain.waterAt(x,z,radius+.3)||!Number.isFinite(y))return;
  let low=y,high=y;for(let i=0;i<8;i++){const a=i*Math.PI/4,xx=x+radius*Math.cos(a),zz=z+radius*Math.sin(a);
   if(terrain.waterAt(xx,zz,.35))return;
   const h=terrain.heightAt(xx,zz);low=Math.min(low,h);high=Math.max(high,h);
  }
  if(high-low>1.65)return;
  const gx=Math.floor(x/cell),gz=Math.floor(z/cell);
  for(let ix=gx-2;ix<=gx+2;ix++)for(let iz=gz-2;iz<=gz+2;iz++)for(const p of grid.get(ix+':'+iz)||[])if(Math.hypot(x-p.x,z-p.z)<Math.max(3.1,(radius+p.radius)*.74))return;
  // Render at sampled terrain surface rather than world y=0.
  const p={id:'organic-tree-'+sites.length,x,y,z,radius,scale,name:palm?'PalmCoconut':seeded(salt+3)<.52?'NeemCanopy':'BanyanCanopy',kind:palm?'palm':'tree',yaw:seeded(salt+4)*Math.PI*2,forced};
  sites.push(p);const k=gx+':'+gz,list=grid.get(k)||[];list.push(p);grid.set(k,list);
 };
 // Authored courtyard and pocket park candidates first, then jittered coverage.
 let salt=0;for(const p of [...courtyards,...parkPlots]){if(Number.isFinite(p.x)&&Number.isFinite(p.z))add(p.x,p.z,++salt,true);}
 for(let z=bounds.minZ+6;z<bounds.maxZ-6&&sites.length<limit;z+=6.8)for(let x=bounds.minX+6;x<bounds.maxX-6&&sites.length<limit;x+=6.8){
  const i=++salt,xx=x+(seeded(i*2)-.5)*5.3,zz=z+(seeded(i*2+1)-.5)*5.3;
  // More trees on raised natural land; leave ordinary empty lots for actual urban blocks.
  const elevated=terrain.heightAt(xx,zz)>1.6;if(elevated||seeded(i+830)>.58)add(xx,zz,i);
 }
 return{sites,detail:sites.map(p=>({...p})),audit:{count:sites.length,forced:sites.filter(p=>p.forced).length}};
}
