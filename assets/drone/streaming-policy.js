// Compressed city (575×527m) streaming policy. The far horizon is a cheap visual
// skyline, not a claim that the simulation contains a fully detailed real 6km world.
export const CITY_CHUNK_METRES=60;
export const STREAM_BUDGETS={
 low:{detailRadius:78,maxDetail:34,proxyRadius:580,padding:10,shadowRadius:0,buildRadius:122,nearBuild:46,cadence:.46,districtRadius:152,propRadius:60,npcRadius:43,npcMax:10,npcHeight:28},
 medium:{detailRadius:112,maxDetail:65,proxyRadius:690,padding:12,shadowRadius:34,buildRadius:154,nearBuild:52,cadence:.32,districtRadius:205,propRadius:85,npcRadius:50,npcMax:18,npcHeight:35},
 high:{detailRadius:148,maxDetail:112,proxyRadius:810,padding:15,shadowRadius:55,buildRadius:185,nearBuild:60,cadence:.22,districtRadius:260,propRadius:110,npcRadius:55,npcMax:28,npcHeight:42}
};
export const streamBudget=tier=>STREAM_BUDGETS[tier]||STREAM_BUDGETS.low;
function clamp01(x){return Math.max(0,Math.min(1,x))}
export function altitudeDetail(tier,height=0,{walking=false}={}){
 const p=streamBudget(tier),h=Math.max(0,height),f=walking?1:1-clamp01((h-14)/42);
 // At 56m above the actual surface, all ordinary buildings are silhouettes.
 const cap=Math.floor(p.maxDetail*f*f);return{radius:cap?Math.max(20,p.detailRadius*(.30+.70*f)):0,cap};
}
export function horizontalDistance(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
// Critical nearest-district entry or a real teleport must never wait behind
// a construction timer. Other chunks build at bounded cadence, closest first.
export function createDistrictStream(anchors,groups,build){
 let previous=null,lastBuild=-Infinity;
 const stats={constructed:groups.size,visible:0,lastBuild:-Infinity,total:anchors.length,updates:0};
 function update(s,t,tier='low',{height=0,visible=null}={}){
  const p=streamBudget(tier),teleport=previous&&horizontalDistance(previous,s)>34,closest=[...anchors].sort((a,b)=>horizontalDistance(a,s)-horizontalDistance(b,s));
  const pending=closest.find(d=>!groups.has(d.id)&&horizontalDistance(d,s)<=p.buildRadius);
  if(pending&&(horizontalDistance(pending,s)<=p.nearBuild||teleport||t<lastBuild||t-lastBuild>=p.cadence)){
   build(pending);lastBuild=t;stats.lastBuild=t;
  }
  for(const d of anchors){const g=groups.get(d.id);if(g)g.visible=visible?!!visible(g,d,p,height):horizontalDistance(d,s)<=p.districtRadius+(height>35?85:0);}
  previous={x:s.x,z:s.z};stats.constructed=groups.size;stats.visible=[...groups.values()].filter(g=>g.visible).length;stats.updates++;return stats;
 }
 return{stats,update,reset(){previous=null;lastBuild=-Infinity}};
}
