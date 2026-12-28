// AIR next-phase optional discovery prototypes. These are fictional encounters,
// never messages, endorsements, employee biographies or real client dialogue.
// All actual creative claims/media/links are resolved from the existing catalog.
export const VENUE_EVENTS=Object.freeze([
 Object.freeze({id:'studio-screening-demo',room:'studio',name:'Creative screening desk',role:'Design guide',variant:'curator',projects:['haldirams-motion'],intro:'Choose a real motion study and notice how framing, hierarchy and timing change the product story.',zone:'studio'}),
 Object.freeze({id:'bestor-hub-demo',room:'office-bestor',name:'Product demo reception',role:'Product design guide',variant:'photographer',projects:['bestor'],intro:'Explore the published Bestor product presentation. Compare the product silhouette, the supporting detail and the motion view.',zone:'tech'}),
 Object.freeze({id:'newatoms-identity',room:'office-shftx',name:'Identity review desk',role:'Creative review guide',variant:'curator',projects:['newatoms'],intro:'Look through the public NEWATOMS identity case study. This fictional exhibit is not a claim about an actual employer’s office or client relationship.',zone:'tech'}),
 Object.freeze({id:'haldirams-campaign-demo',room:'retail-demo',name:'Retail display counter',role:'Display guide',variant:'gallery',projects:['haldirams','haldirams-motion'],intro:'Explore the original public Haldiram’s campaign images and motion. Notice the pack, product and headline hierarchy. This showroom does not sell real products.',zone:'tech'})
]);
const known=new Map(VENUE_EVENTS.map(e=>[e.id,e]));
export function venueForRoom(room,interactionId=null){
 if(interactionId){const e=known.get(interactionId);return e?.room===room?e:null}
 return VENUE_EVENTS.find(e=>e.room===room)||null;
}
export function venueState(progress){
 const raw=progress?.venues&&typeof progress.venues==='object'?progress.venues:{};
 const seen=[...new Set(Array.isArray(raw.seen)?raw.seen:[])].filter(x=>known.has(x));
 const saved=[...new Set(Array.isArray(raw.saved)?raw.saved:[])].filter(x=>seen.includes(x));
 return {seen,saved,last:seen.includes(raw.last)?raw.last:seen.at(-1)||null};
}
export function seeVenue(progress,id,{resume=false}={}){
 if(!known.has(id))return false;
 const s=venueState(progress);if(resume&&!s.seen.includes(id))return false;
 if(!s.seen.includes(id))s.seen.push(id);s.last=id;progress.venues=s;return true;
}
export function saveVenueBookmark(progress,id){
 const s=venueState(progress);if(!s.seen.includes(id))return false;
 const fresh=!s.saved.includes(id);if(fresh)s.saved.push(id);s.last=id;progress.venues=s;return fresh;
}
export function venueCollection(progress){const s=venueState(progress);return {...s,entries:s.seen.map(id=>({...known.get(id),saved:s.saved.includes(id)}))}}
// Only a real near/forward/reachable interaction wins. Named guides beat
// incidental products, and neither can interfere with ordinary walking or exits.
export function nearVenueContext(eye,forward,points,clear=()=>true){
 let best=null;
 for(const p of points){if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))continue;
  const dx=p.x-eye.x,dz=p.z-eye.z,d=Math.hypot(dx,dz),radius=p.kind==='guide'?2.85:2.35;
  if(d<.38||d>radius||(dx*forward.x+dz*forward.z)/d<.32||!clear(eye,p,d))continue;
  const priority=p.kind==='guide'?0:1;
  if(!best||priority<best.priority||priority===best.priority&&d<best.distance)best={...p,distance:d,priority};
 }return best;
}
