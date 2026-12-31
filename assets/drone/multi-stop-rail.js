// Actual reversible two-track service with intermediate dwells. Each physical
// train remains on its own track; no terminal teleport, no fake itinerary.
// Four daily departures require a separate physical fleet/crossover design.
const mod=(x,n)=>((x%n)+n)%n,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const BODY=10,DWELL=7,LANE=3.2;
export function makeMultiStopSchedule(stations,travel,period){
 const seq=[...stations.map((_,i)=>i),...stations.slice(1,-1).map((_,i)=>stations.length-2-i),0],events=[];let t=0;
 for(let i=0;i<seq.length-1;i++){const a=seq[i],b=seq[i+1],direction=Math.sign(b-a),depart=t+DWELL,arrive=depart+travel[Math.min(a,b)];events.push({a,b,direction,start:t,depart,arrive});t=arrive;}
 if(t>period-DWELL)throw Error('Reversible timetable lacks real terminal dwell');
 return {events,period,headway:period/2,travel,lastArrival:t};
}
export function multiStopState(plan,clock,lane,sample){
 const sch=plan.multiStop,u=mod(clock+lane*sch.headway,sch.period);
 const event=sch.events.find(p=>u<p.arrive),dwell=!event||u<event.depart,direction=event?.direction??-1,a=event?.a??0,b=event?.b??0,k=event?clamp((u-event.depart)/(event.arrive-event.depart),0,1):0,f=k*k*(3-2*k),d=mix(plan.stations[a].d,plan.stations[b].d,f),p=sample(plan.rows,d),offset=lane?LANE:-LANE;
 const v=dwell?(event?u-event.start:u-sch.lastArrival):0,door=dwell?clamp(Math.min(v,DWELL-v)/.65,0,1):0;
 return {...p,x:p.x+p.dz*offset,z:p.z-p.dx*offset,bodyLength:BODY,tangent:[p.dx*direction,p.grade*direction,p.dz*direction],station:dwell?a:null,dwell,door,direction,lane,yaw:Math.atan2(-p.dz,p.dx),clock,trainId:plan.serviceId+'-'+lane,velocity:event&&!dwell?6*k*(1-k)*Math.abs(plan.stations[a].d-plan.stations[b].d)/(event.arrive-event.depart):0};
}
export function multiStopJourney(plan,spot,destination,clock){
 const a=plan.stations.find(s=>s.id===spot?.station?.id),b=plan.stations.find(s=>s.id===destination);if(!a||!b||a===b||!Number.isFinite(clock))return null;
 const sch=plan.multiStop,sign=Math.sign(b.index-a.index);let best=null;
 for(let lane=0;lane<2;lane++)for(const [i,e] of sch.events.entries()){
  if(e.a!==a.index||e.direction!==sign)continue;
  const arrival=sch.events.slice(i).find(p=>p.b===b.index&&p.direction===sign);if(!arrival)continue;
  let base=e.start-lane*sch.headway,cycle=Math.floor((clock-base)/sch.period),start=base+cycle*sch.period;if(clock>=start+DWELL-.65){cycle++;start+=sch.period}
  const departAt=e.depart-lane*sch.headway+cycle*sch.period,stopAt=arrival.arrive-lane*sch.headway+cycle*sch.period;
  const j={line:'regional-shuttle',serviceId:plan.serviceId,from:a,to:b,lane,boardAt:Math.max(clock,start+.65),departAt,stopAt,arriveAt:stopAt+.65,period:sch.period,through:true};
  // The terminal 0 arrival precedes a deliberate layover; the train stays
  // physically there. Open the destination doors during this final dwell.
  if(!best||j.boardAt<best.boardAt)best=j;
 }
 return best;
}
