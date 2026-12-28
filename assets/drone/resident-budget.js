// Visibility budgeting is separate from resident identity, saved visit state, and
// collision occupancy. High-altitude drone mode does not allocate ground people.
export function selectVisibleResidents(candidates,{radius=43,max=10,maxHeight=28,heightAboveGround=0,inView=()=>true}={}){
 if(heightAboveGround>maxHeight||max<=0)return new Set();
 const eligible=candidates.filter(n=>n.eligible!==false&&Number.isFinite(n.distance)&&n.distance<=radius&&(n.distance<=7||inView(n)));
 // Very near people first even if ambient; prioritise named interactive residents
 // amongst the remaining local candidates rather than far people through walls.
 eligible.sort((a,b)=>(a.distance<=7?0:a.ambient?2:1)-(b.distance<=7?0:b.ambient?2:1)||a.distance-b.distance);
 return new Set(eligible.slice(0,max).map(n=>n.id));
}
