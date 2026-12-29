import {projects,districtProjects} from '../../assets/drone/projects.js';
const byId=id=>projects.find(p=>p.id===id);
// Same sources, roles and links as the street panels.
const trail=[
 ['village','Punjab Village','Where it starts','Gurzant Singh is a creative lead and brand strategist from Punjab. Start at home, then head downtown to see how a product becomes a story.',byId('studies')],
 ['tech','Downtown','A first month at Bestor','Gurzant earned Employee of the Month in his first month at Bestor India. Watch how a change of angle reveals the ports and proportions of the hub.',byId('bestor')],
 ['food','Old Bazaar','The shelf comes alive','The food has to look good before the shopper reads a word. Watch the pack and the snack trade places in the frame.',byId('haldirams')],
 ['beauty','Lakefront','One look, one line','A kajal campaign starts at the eye. Compare the framing in Khoob with the ingredient-led imagery of Nat Habit.',byId('khoob')],
 ['drinks','Night District','Read it from the street','What survives a glance from a passing car? Compare the high contrast of 28 BLACK with the silhouette of the NEWATOMS mark.',byId('28-black')],
 ['studio','Creative Quarter','Inside the studio','Explore the motion pieces and product studies, then follow the road to the hill viewpoint to get in touch.',byId('haldirams-motion')]
];
export function initJourney({open,launch,gl}){
 const el=id=>document.getElementById(id),dlg=el('journey'),body=el('workStage');
 let active=0;
 function clean(){for(const v of body.querySelectorAll('video')){v.pause();v.removeAttribute('src');v.load()}}
 function paint(idx){
  clean();active=idx;
  const [zone,place,title,story,main]=trail[idx];
  const group=[main,...(districtProjects[zone]||[]).filter(p=>p!==main&&p.image)];
  body.innerHTML='<div class="screen"></div><section><small></small><h2></h2><p></p><div class="choices"></div><a class="project" target="_blank" rel="noopener"></a><div class="row"><button class="cta visit"></button><button class="next"></button></div></section>';
  const q=s=>body.querySelector(s);
  q('small').textContent='0'+(idx+1)+' / 06   ·   '+place;
  q('h2').textContent=title;q('p').textContent=story;
  const show=p=>{
   clean();const media=document.createElement(p.video?'video':'img');
   if(p.video){media.controls=true;media.playsInline=true;media.muted=true;media.preload='none';media.poster=p.poster||p.image;media.setAttribute('aria-label',p.name+' film')}
   else media.alt=p.name+' · '+p.role;
   media.src=p.video||p.image;
   q('.screen').replaceChildren(media);
   q('a').href=p.url;q('a').textContent=p.name+' · '+p.role+' ↗';
   for(const b of q('.choices').children)b.setAttribute('aria-pressed',String(b.dataset.id===p.id));
  };
  if(group.length>1)for(const p of group){const b=document.createElement('button');b.dataset.id=p.id;b.textContent=p.name;b.onclick=()=>show(p);q('.choices').append(b)}
  show(main);
  const v=q('.visit');v.textContent=gl?'Fly to '+place:'View project';v.onclick=()=>gl?launch(zone):q('a').click();
  const next=q('.next');next.textContent=idx===5?'Let’s talk':'Next chapter ›';
  next.onclick=()=>{if(idx===5){location.href='/contact/';return}paint(idx+1);dlg.scrollTop=0};
 }
 el('story').onclick=()=>{paint(active);open(dlg)};
 el('storyClose').onclick=()=>dlg.close();dlg.onclose=clean;
 el('prev').onclick=()=>paint((active+5)%6);
 el('career').onclick=()=>launch('story');el('career').hidden=!gl;
}
