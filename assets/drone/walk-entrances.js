// Only registered original exterior doors enter modeled interiors. Exact labels
// support the existing shop records, while explicit room IDs support surveyed placements.
const exactRooms={
 'DISCO / AIR':'disco','CHAI CAFE':'cafe','ROOFTOP CAFE':'cafe',
 'PUNJABI DHABA':'cafe','CREATIVE STUDIO':'studio'
};
const rooms=new Set(['house','cafe','disco','studio','gallery','music','office-bestor','office-shftx','office-loveinstore','retail-demo']);
export function roomForWalkEntrance(door){
 if(!door||!Number.isFinite(door.x)||!Number.isFinite(door.z))return null;
 if(rooms.has(door.room))return door.room;
 return exactRooms[String(door.name||'').trim().toUpperCase()]||null;
}
