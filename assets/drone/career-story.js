// Original game-fiction narrative, anchored only to public portfolio/About facts.
// No real address, employer floorplan, reproduction of a real office or client claims.
export const CAREER_CHAPTERS=Object.freeze([
 {id:'home',room:'house',zone:'village',title:'01 / Where it begins',place:"Gurzant’s house",district:'Heritage Quarter',fact:'From Punjab. A creative lead and brand strategist working across identity, packaging and e-commerce.',objective:'Find the creative desk and open the first story archive.',narrative:'Every journey begins with a point of view. Take a moment to explore the workspace before heading into the city.',link:'/about/',linkLabel:'Read the real About page'},
 {id:'bestor',room:'office-bestor',zone:'tech',title:'02 / The foundations',place:'Bestor India office',district:'Downtown',fact:'Senior Graphic Designer · Oct 2023 – Mar 2026. Employee of the Month, one month after joining Bestor India.',objective:'Visit the product-design archive and review the Bestor chapter.',narrative:'A fictional design office celebrating the craft behind product presentation and brand design. Explore the existing public portfolio case.',link:'/projects/bestor/',linkLabel:'Open the real Bestor case study'},
 {id:'shftx',room:'office-shftx',zone:'drinks',title:'03 / A shift in scale',place:'Shftx Tech office',district:'Night District',fact:'Creative Lead Manager · 2026.',objective:'Explore the leadership room and continue the timeline.',narrative:'The chapter represents a move into creative leadership. Its room, desks and visual boards are original game fiction; no internal project is reproduced.',link:'/about/',linkLabel:'Read the real experience timeline'},
 {id:'loveinstore',room:'office-loveinstore',zone:'food',title:'04 / Creative commerce',place:'Love In Store office',district:'Old Bazaar',fact:'Assistant Manager, Design · E-commerce · Jul 2026 – Present (as shown in the portfolio).',objective:'Visit the commerce workroom and review this chapter.',narrative:'A fictional retail-design workspace inspired by the public role, not an actual office, process or client brief. No confidential materials are included.',link:'/about/',linkLabel:'Read the real experience timeline'},
 {id:'studio',room:'studio',zone:'studio',title:'05 / Build your own direction',place:'Creative studio',district:'Creative Quarter',fact:'Independent portfolio exploring creative direction, visual identity, packaging, product imagery and motion.',objective:'Enter the studio, review the last archive and complete the career route.',narrative:'This original creative headquarters brings the journey together. Discover the real published portfolio work and the ideas behind it.',link:'/work/',linkLabel:'Explore the public portfolio'}
]);
export const OFFICE_INTERIORS=CAREER_CHAPTERS.filter(c=>c.room.startsWith('office-')).map(c=>({id:c.room,name:c.place,description:'Fictional game interpretation; not the real office. '+c.fact}));
export const careerForRoom=id=>CAREER_CHAPTERS.find(c=>c.room===id)||null;
export const careerForZone=id=>CAREER_CHAPTERS.find(c=>c.zone===id)||null;
export const careerRooms=zone=>OFFICE_INTERIORS.filter(i=>careerForRoom(i.id)?.zone===zone).map(i=>i.id);
export function careerState(progress){
 const current=progress?.career&&typeof progress.career==='object'?progress.career:{};
 const checked=Array.isArray(current.completed)?current.completed:[];
 // Only a contiguous ordered prefix counts, so malformed old/local saves cannot skip chapters.
 const completed=[];for(const c of CAREER_CHAPTERS){if(!checked.includes(c.id))break;completed.push(c.id)}
 return {active:!!current.active,completed};
}
export function nextCareerChapter(progress){return CAREER_CHAPTERS[careerState(progress).completed.length]||null}
export function beginCareer(progress,{restart=false}={}){
 const saved=careerState(progress);progress.career={active:true,completed:restart?[]:saved.completed};
 return nextCareerChapter(progress);
}
export function completeCareerChapter(progress,room){
 const current=careerState(progress),next=nextCareerChapter(progress);
 if(!current.active||!next||next.room!==room)return {ok:false,next,completed:current.completed.length};
 current.completed.push(next.id);current.active=current.completed.length<CAREER_CHAPTERS.length;progress.career=current;
 return {ok:true,next:nextCareerChapter(progress),completed:current.completed.length};
}
function element(doc,tag,text,cls){const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n}
function button(doc,txt,fn){const b=element(doc,'button',txt);b.type='button';b.addEventListener('click',fn);return b}
function archiveLink(doc,c){const a=element(doc,'a',c.linkLabel);a.href=c.link;return a}
export function careerMenu(doc,progress,{onStart,onRoute,onRestart}){
 const state=careerState(progress),next=nextCareerChapter(progress),w=element(doc,'div','','career-story-menu');
 w.append(element(doc,'small','AIR / ORIGINAL CAREER STORY'));
 w.append(element(doc,'p','Five chapters connect Gurzant’s real public career timeline through fictional, explorable interiors. Travel at your own pace; the normal city and case missions remain open.'));
 const progressBar=element(doc,'progress');progressBar.max=CAREER_CHAPTERS.length;progressBar.value=state.completed.length;progressBar.setAttribute('aria-label','Career chapters completed');
 w.append(progressBar,element(doc,'p',state.completed.length+'/'+CAREER_CHAPTERS.length+' chapters complete','career-progress-label'));
 for(const c of CAREER_CHAPTERS){const row=element(doc,'article','','career-chapter-row');
 row.append(element(doc,'small',state.completed.includes(c.id)?'✓ COMPLETE':next?.id===c.id?'NEXT CHAPTER':'CHAPTER LOCKED'),element(doc,'h3',c.title),element(doc,'p',c.place+' · '+c.district));w.append(row)}
 if(next){if(!state.active)w.append(button(doc,'Start career storyline',()=>onStart(next)));else w.append(button(doc,'Route to '+next.place,()=>onRoute(next)))}
 else {w.append(element(doc,'p','Career route complete. The city is yours to keep exploring.'),button(doc,'Replay story from chapter 1',onRestart))}
 return w;
}
export function careerArchive(doc,progress,room,{onComplete}){
 const c=careerForRoom(room);if(!c)return null;
 const state=careerState(progress),next=nextCareerChapter(progress),w=element(doc,'div','','career-archive');
 w.append(element(doc,'small','AIR / CREATIVE STORY · FICTIONAL LOCATION'),element(doc,'h3',c.title),element(doc,'p',c.narrative),element(doc,'small','VERIFIED PORTFOLIO TIMELINE'),element(doc,'p',c.fact,'career-fact'),archiveLink(doc,c));
 if(state.active&&next?.id===c.id)w.append(element(doc,'p',c.objective),button(doc,'Complete chapter',()=>onComplete(c)));
 else if(state.completed.includes(c.id))w.append(element(doc,'p','Chapter already complete.'));
 else if(state.active)w.append(element(doc,'p','Explore freely. Complete the earlier chapter first to progress.'));
 else w.append(element(doc,'p','Start the guided career route from the Story menu to track your journey.'));
 return w;
}
