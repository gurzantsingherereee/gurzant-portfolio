// Preserve the original archive hashes and sources, but open each individual
// deliverable like a first-class portfolio case. No source media is fetched.
const root=document.querySelector('.case');
if(root){
 const heading=root.querySelector('.case-heading'),title=heading.querySelector('.page-title'),subtitle=heading.querySelector('div:first-child > p'),summary=heading.querySelector('.case-summary'),navigation=root.querySelector('.archive-navigation');
 const sectionList=[...root.querySelectorAll('.archive-block')];
 const entries=[...root.querySelectorAll('.archive-entry')];
 const original={title:title.innerHTML,subtitle:subtitle.textContent,summary:summary.innerHTML,titlePage:document.title};
 const fold=title.querySelector('.heading-fold')?.cloneNode(true);
 const back=document.createElement('a');back.className='archive-overview-link';back.href='/projects/archive/';back.textContent='All archive entries';back.hidden=true;root.querySelector('.back').after(back);
 const jumpTop=()=>window.scrollTo(0,0);
 function render(){
   const hash=location.hash.slice(1);
   const target=entries.find(el=>el.id===hash);
   root.classList.toggle('archive-case-single',!!target);
   for(const section of sectionList)section.hidden=!!target&&!section.contains(target);
   for(const entry of entries)entry.hidden=!!target&&entry!==target;
   navigation.hidden=!!target;back.hidden=!target;
   if(!target){title.innerHTML=original.title;subtitle.textContent=original.subtitle;summary.innerHTML=original.summary;document.title=original.titlePage;return}
   const name=target.querySelector('h3').textContent,desc=target.querySelector('div:first-child > p').textContent,group=target.closest('.archive-block').querySelector('h2').textContent;
   title.textContent=name;if(fold)title.append(fold.cloneNode(true));
   subtitle.textContent=desc;
   const eyebrow=document.createElement('span');eyebrow.className='eyebrow';eyebrow.textContent=group;
   const p=document.createElement('p');p.textContent=group.startsWith('Bestor')?'Work from my time on the Bestor team. The original source is retained below.':'Earlier creative work. The original source is retained below.';
   summary.replaceChildren(eyebrow,p);
   document.title=name+' — Gurzant Singh';
   // A case title should be seen before artwork, despite legacy fragment scrolling.
   requestAnimationFrame(()=>requestAnimationFrame(jumpTop));
 }
 window.addEventListener('hashchange',render);
 window.addEventListener('pageshow',()=>{if(root.classList.contains('archive-case-single'))jumpTop()});
 render();
}
