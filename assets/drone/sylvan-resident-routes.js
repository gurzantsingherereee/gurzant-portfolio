// Sylvan Riverside's residents follow only the existing, measured pedestrian
// paving. The source geometry (roads, buildings, gardens and colliders) is
// unchanged. No resident route crosses a lane, railway or unbuilt surface.
const RADIUS=.34, CLEARANCE=.12;
export const SYLVAN_RESIDENT_BUDGETS=Object.freeze({
 low:Object.freeze({count:2,radius:42,height:12}),
 medium:Object.freeze({count:3,radius:54,height:15}),
 high:Object.freeze({count:4,radius:65,height:16})
});
export const SYLVAN_RESIDENT_RADIUS=RADIUS;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const join=(id,name,role,variant,speed,dialogue)=>({id:'sylvan-resident:'+id,name,role,roleKey:'sylvan-local',variant,speed,dialogue:'Game fiction: '+dialogue});
const walkers=[
 join('bazaar-walk','Riverside neighbour','Neighbour','curator',.84,'There are two connected local shopping streets. The lower street has a row of small homes and tea shops.'),
 join('courier','Local courier','Courier','post',1.05,'I stick to the footways between the shops. The two side road connections lead back to the highway.'),
 join('visitor','Riverside visitor','Visitor','performer',.92,'Follow the inner high street to the smaller shops and the public planted pocket. Take the pavement, not the traffic lane.'),
 join('morning-walk','Morning walker','Walker','gallery',.78,'I like to walk along the shaded shopfronts. The river crossing is on the regional highway, not through this neighbourhood.'),
 join('evening-walk','Evening walker','Walker','ambient',.88,'The inner street and the older row meet at two street junctions. Stay on the public pavement.'),
 join('shopper','Riverside shopper','Shopper','curator',.81,'A few of the local storefronts have a short paved approach from the main sidewalk.'),
 join('resident','Local resident','Neighbour','post',.86,'The residential row connects to the older shopping street and back to the highway.'),
 join('traveller','Passing traveller','Traveller','photographer',.93,'The highway and railway are separate routes. Use a real station platform when you want to board the train.')
];
const garden=join('garden','Pocket-garden caretaker','Garden caretaker','chai',.69,'The public planted pocket is reached by the short paved path from the inner high street. The benches are on the garden sides; the middle path stays open.');
const shops=[
 {label:'River tea',...join('tea','Tea counter host','Tea host','chai',.67,'The River tea shopfront is on the older local shopping street. Its entrance has a measured paved approach.')},
 {label:'Riverside books',...join('books','Local bookseller','Bookseller','curator',.72,'You’ll find Riverside books among the inner high street storefronts. You can inspect the shopfront from its public footpath.')},
 {label:'Bicycle repair',...join('bicycles','Bicycle repair worker','Bicycle mechanic','post',.75,'Bicycle repair has a short approach off the inner street. Keep clear of its entrance and ride on the actual roads.')}
];
function solid(x,z,y,b,r=RADIUS+CLEARANCE){
 return x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ&&y+1.86>b.minY&&y+.025<b.maxY;
}
// Center plus eight radius samples keep the whole pedestrian footprint on
// sidewalk geometry (excluding merely painted crossings or flat bare ground).
export function sylvanResidentFloor(plan,x,z){
 const q=plan.sample(x,z);if(q?.kind!=='sidewalk'||!Number.isFinite(q.y))return null;
 if(plan.profile.waterAt(x,z,.5)||plan.residentRailReserve?.(x,z,.5))return null;
 for(let i=0;i<8;i++){const a=i*Math.PI/4,h=plan.sample(x+Math.sin(a)*(RADIUS+CLEARANCE),z+Math.cos(a)*(RADIUS+CLEARANCE));if(h?.kind!=='sidewalk'||Math.abs(h.y-q.y)>.17)return null;}
 if(plan.solids.some(b=>solid(x,z,q.y,b)))return null;
 return q.y;
}
function survey(plan,a,b,role,trim=0){
 const length=dist(a,b);if(length-trim*2<2.6)return null;
 const count=Math.ceil((length-trim*2)/.24),points=[];
 for(let i=0;i<=count;i++){
  const d=trim+(length-trim*2)*i/count,u=d/length,x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u,y=sylvanResidentFloor(plan,x,z);
  if(y===null||points.length&&Math.abs(y-points.at(-1).y)>.095)return null;
  points.push({x,z,y,d:d-trim});
 }
 return {...role,points,length:length-trim*2,dwell:role.role==='Neighbour'||role.role==='Walker'||role.role==='Traveller'||role.role==='Courier'||role.role==='Visitor'||role.role==='Shopper'?1.6:4.5};
}
export function planSylvanResidents(plan){
 const routes=[];
 // Split the long existing measured sidewalk routes into distinct local
 // walk territories with a deliberately unoccupied gap in the middle. This
 // avoids head-on pacing in a single narrow corridor.
 for(const [i,p] of plan.walkerPaths.entries()){
  if(p.points.length<2)continue;
  const a=p.points[0],b=p.points.at(-1),span=dist(a,b),at=d=>({x:a.x+(b.x-a.x)*d/span,z:a.z+(b.z-a.z)*d/span});
  for(let j=0;j<2;j++){const start=j?span/2+3.25:2.25,end=j?span-2.25:span/2-3.25,r=survey(plan,at(start),at(end),walkers[i*2+j]);if(r)routes.push(r);}
 }
 // The garden route is its wide central paved path; shop approaches stop
 // short of the physical door, leaving the last metre clear to the player.
 const gardenPath=plan.footways[plan.homes.length];
 if(gardenPath){const r=survey(plan,gardenPath.points[0],gardenPath.points.at(-1),garden,1.1);if(r)routes.push(r);}
 for(const role of shops){const i=plan.homes.findIndex(h=>h.label===role.label),p=plan.footways[i];if(i>=0&&p){const r=survey(plan,p.points[0],p.points.at(-1),role,1.15);if(r)routes.push(r);}}
 return routes;
}
export function sylvanResidentPoint(route,d,dir=1){
 d=clamp(d,0,route.length);const k=clamp(Math.floor(d/route.length*(route.points.length-1)),0,route.points.length-2),a=route.points[k],b=route.points[k+1],u=clamp((d-a.d)/(b.d-a.d||1),0,1);
 return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u,yaw:Math.atan2(-(b.x-a.x)*dir,-(b.z-a.z)*dir)};
}
function nearPlayer(a,p,r){return Math.abs(a.y-p.y)<1.9&&dist(a,p)<r;}
export function advanceSylvanResident(a,dt,p,peers=[],floor=null){
 const step=clamp(dt,0,.13),next={...a,walkingSpeed:0};if(step<=0)return next;
 const turn=(target)=>next.yaw=wrap(a.yaw+clamp(wrap(target-a.yaw),-step*3.5,step*3.5));
 // Pause and face the actual visitor; never walk towards or through them.
 if(nearPlayer(a,p,3.1)){turn(Math.atan2(a.x-p.x,a.z-p.z));return next;}
 if(a.wait>0){next.wait=Math.max(0,a.wait-step);return next;}
 const along=clamp(a.d+a.dir*a.route.speed*step,0,a.route.length),q=sylvanResidentPoint(a.route,along,a.dir);
 // Compare with both active (including pending load) actor footprints; don't
 // let two rigs materialise in each other. No all-country simulation.
 if(nearPlayer(q,p,1.4)||peers.some(b=>b.id!==a.id&&Math.abs(q.y-b.y)<1.8&&dist(q,b)<1.4))return next;
 if(floor&&floor(q.x,q.z)===false)return next;
 Object.assign(next,q,{d:along,walkingSpeed:dist(q,a)/step});next.yaw=a.yaw;turn(q.yaw);
 if(along<=0||along>=a.route.length){next.dir=-a.dir;next.wait=a.route.dwell;}
 return next;
}
// Same-level, visible line; no dialogue through a building or roadside prop.
export function sylvanCanTalk(plan,a,p){
 if(Math.abs(a.y-p.y)>.7||dist(a,p)>4.2)return false;
 const d=dist(a,p),n=Math.max(1,Math.ceil(d/.3));
 for(let i=1;i<n;i++){const u=i/n,x=a.x+(p.x-a.x)*u,z=a.z+(p.z-a.z)*u,y=a.y+(p.y-a.y)*u;if(plan.solids.some(b=>solid(x,z,y,b,.05)))return false;}
 return true;
}
