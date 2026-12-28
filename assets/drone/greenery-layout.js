import {distanceToRoadNetwork,distanceToRailNetwork,distanceToMetroAccess} from './traffic-paths.js';
import {inAvenueFootprint} from './avenue/layout.js';
import {DISTRICTS,CONTACT,LAUNCH} from './flight.js';

// Existing generic tree coordinates are candidates, not permission to place a trunk on
// a lane, railway, station path, pad or building. Use actual shared network metrics.
export function planStreetTrees(rows,blockers=[]){
 const sites=[],detail=[];
 for(const [index,row] of rows.entries()){
  const [x,z]=row,p={x,z},road=distanceToRoadNetwork(p),rail=distanceToRailNetwork(p),metro=distanceToMetroAccess(p);
  if(road<11.4||rail<8.6||metro<5.0||inAvenueFootprint(x,z,1.1))continue;
  if([LAUNCH,...DISTRICTS,CONTACT].some(d=>Math.hypot(x-d.x,z-d.z)<20))continue;
  if(blockers.some(b=>b.minY<2&&b.maxY>.05&&x>b.minX-.45&&x<b.maxX+.45&&z>b.minZ-.45&&z<b.maxZ+.45))continue;
  const id='street-tree-'+index;sites.push({id,x,z});
  // The existing cheap perimeter silhouette stays as distant LOD; only the playable
  // street areas receive detailed plants to bound cost and prevent landmark changes.
  if(Math.abs(x)>205||Math.abs(z)>205||road>44)continue;
  const palm=index%7===0,name=palm?'PalmCoconut':index%2?'NeemCanopy':'BanyanCanopy';
  detail.push({id,name,kind:palm?'palm':'tree',x,y:.01,z,yaw:index*1.618,scale:palm?.53+(index%3)*.035:.46+(index%3)*.04});
 }
 return{sites,detail};
}
