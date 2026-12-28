// Visibility budgeting is separate from resident identity, saved visit state, and
// collision occupancy. High-altitude drone mode does not allocate ground people.
export function selectVisibleResidents(candidates,{radius=43,max=10,maxHeight=28,heightAboveGround=0,walking=false,inView=()=>true}={}){
 if(heightAboveGround>maxHeight||max<=0)return new Set();
 const near=walking?13:7,eligible=candidates.filter(n=>n.eligible!==false&&Number.isFinite(n.distance)&&n.distance<=radius+(walking&&n.wasVisible?3:0)&&(n.distance<=near||walking&&n.wasVisible&&n.distance<=near+4||inView(n)));
 // Very near people first even if ambient; prioritise named interactive residents
 // amongst the remaining local candidates rather than far people through walls.
 eligible.sort((a,b)=>(a.distance<=near?0:a.ambient?2:1)-(b.distance<=near?0:b.ambient?2:1)||(a.distance-(walking&&a.wasVisible?1.2:0))-(b.distance-(walking&&b.wasVisible?1.2:0)));
 return new Set(eligible.slice(0,max).map(n=>n.id));
}
