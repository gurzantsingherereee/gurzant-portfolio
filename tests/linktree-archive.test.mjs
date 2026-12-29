// Metadata-only Linktree archive inventory; never opens remote videos or documents.
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync,readdirSync} from 'node:fs';import {join,resolve} from 'node:path';
import {runInNewContext} from 'node:vm';import {Window} from 'happy-dom';
const root=resolve(process.env.PORTFOLIO_DIST||'.'),source=JSON.parse(readFileSync('tests/evidence/linktree-source-inventory.json','utf8'));
const settings={disableJavaScriptFileLoading:true,disableCSSFileLoading:true,enableImageFileLoading:false,disableJavaScriptEvaluation:true,enableIframePageLoading:false};
const origin='https://portfolio.test', w=new Window({url:origin+'/work/',settings});
function read(route){const p=join(root,route);return readFileSync(statSync(p).isDirectory()?join(p,'index.html'):p,'utf8')}
const doc=route=>new w.DOMParser().parseFromString(read(route),'text/html');
function normalize(value){const u=new URL(value);if(u.hostname==='youtu.be')return 'youtube:'+u.pathname.slice(1);if(u.hostname.endsWith('youtube.com')&&u.pathname==='/watch')return 'youtube:'+u.searchParams.get('v');return u.hostname.replace(/^www\./,'')+u.pathname.replace(/\/$/,'')}
test('all 27 current public Linktree destinations have exact one-to-one archive cards, and no added claims',()=>{
 const work=doc('/work/'),archive=doc('/projects/archive/'),rows=source.project_links;
 assert.equal(source.public_source,'https://linktr.ee/Gurzantsinghere');assert.equal(rows.length,27);
 assert.equal(work.querySelectorAll('.project-tile').length,43);assert.equal(new Set(rows.map(r=>normalize(r.source_url))).size,27);
 assert.equal(archive.querySelectorAll('.archive-entry').length,27);
 for(const r of rows){const card=work.querySelector('.project-tile[href="/projects/archive/#'+r.archive_anchor+'"]');assert(card,r.archive_anchor);
  const destination=archive.getElementById(r.archive_anchor),link=destination?.querySelector('a.archive-source');assert(link,r.archive_anchor);
  assert.equal(normalize(link.getAttribute('href')),normalize(r.source_url));
  if(r.source_type==='YOUTUBE_VIDEO')assert.equal(destination.querySelectorAll('video,audio,iframe').length,0,'external work remains reference link');
 }
 assert.equal(archive.querySelector('#chargexpert').querySelectorAll('img').length,9);
 assert.match(archive.querySelector('#february').textContent,/Preview unavailable/);assert(!archive.querySelector('#february img'));
});
test('Work categories visibly group every card and no filter leaves an empty section heading',()=>{
 w.document.body.innerHTML=doc('/work/').querySelector('main').outerHTML;
 const d=w.document,groups=[...d.querySelectorAll('.work-group')];
 const summary=groups.map(g=>[g.querySelector('h2').id,g.querySelectorAll('.project-tile').length]);
 assert.deepEqual(summary.map(x=>x[1]),[9,7,9,7,9,2]);
 assert.equal(d.querySelectorAll(".master-filterrow button").length,7);
 assert([...d.querySelectorAll(".master-filterrow button")].every(b=>b.querySelector("svg")&&b.querySelector(".filter-short")));
 const visible=()=>[...d.querySelectorAll('.project-tile')].filter(c=>!c.hidden);
 runInNewContext(readFileSync('assets/work.js','utf8'),{window:w,document:d,location:w.location,history:w.history,URL,URLSearchParams,innerHeight:800,matchMedia:()=>({matches:true})});
 function filter(tag,count){d.querySelector('[data-filter="'+tag+'"]').click();assert.equal(visible().length,count,tag);assert(groups.every(g=>g.hidden===[...g.querySelectorAll('.project-tile')].every(c=>c.hidden)))}
 filter('brand-packaging',9);filter('ecommerce',12);filter('campaign-social',18);filter('motion-work',8);filter('product-3d',10);filter('web-digital',4);filter('all',43);
 filter('brand-bestor',17);filter('brand-packaging',7);d.querySelector('.clear-query').click();
 filter('lis',10);d.querySelector('.clear-query').click();
 w.history.replaceState(null,'','/work/?category=ai');w.dispatchEvent(new w.Event('pageshow'));assert.equal(visible().length,7);
 w.history.replaceState(null,'','/work/?category=packaging');w.dispatchEvent(new w.Event('pageshow'));assert.equal(visible().length,7);
 d.getElementById('work-search').value='nothing-not-in-archive';d.getElementById('work-search').dispatchEvent(new w.Event('input'));assert(groups.every(g=>g.hidden));filter('all',0);d.querySelector('.clear-query').click();assert.equal(visible().length,43);assert(groups.every(g=>!g.hidden));assert(!d.querySelector('.work-groups').classList.contains('is-filtered'));
});
test('deep-linked original archive projects use the regular case heading, focused gallery and preserved source',()=>{
 const page=new Window({url:origin+'/projects/archive/#chargexpert',settings});
 page.document.body.innerHTML=doc('/projects/archive/').querySelector('main').outerHTML;
 const d=page.document;
 runInNewContext(readFileSync('assets/archive-case.js','utf8'),{window:page,document:d,location:page.location,requestAnimationFrame:fn=>fn()});
 const visible=[...d.querySelectorAll('.archive-entry')].filter(e=>!e.hidden);
 assert.equal(visible.length,1);assert.equal(visible[0].id,'chargexpert');
 assert.equal(d.querySelector('.page-title').textContent,'Bestor ChargeXpert');
 assert.equal(visible[0].querySelectorAll('img').length,9);assert.match(visible[0].querySelector('.archive-source').href,/cables-ctc.pdf/);
 assert(d.querySelector('.archive-navigation').hidden);assert(d.querySelector('.case').classList.contains('archive-case-single'));
 page.history.replaceState(null,'','/projects/archive/#packaging');page.dispatchEvent(new page.Event('hashchange'));
 assert(!d.querySelector('.archive-navigation').hidden);assert.equal([...d.querySelectorAll('.archive-entry')].filter(e=>!e.hidden).length,27);
 void page.happyDOM.abort();
});
test('no Unicode action-sticker fallback: 43 cards and every normal built case/close action use aria-hidden stroke SVGs',()=>{
 const pages=['/','/work/','/about/','/blog/','/contact/','/services/', ...readdirSync(join(root,'projects'),{withFileTypes:true}).filter(p=>p.isDirectory()&&existsSync(join(root,'projects',p.name,'index.html'))).map(p=>'/projects/'+p.name+'/')];
 const work=doc('/work/');
 for(const card of work.querySelectorAll('.project-tile')){
  const arrow=card.querySelector('.project-info > span svg.arrow.up-right');
  assert(arrow&&arrow.getAttribute('viewBox')==='0 0 24 24'&&arrow.getAttribute('stroke')==='currentColor'&&arrow.getAttribute('aria-hidden')==='true');assert(!card.querySelector('.project-info').textContent.includes('↗'));
 }
 const glyph=/[↖↗↘↙→←▶▷►×]/u;
 for(const path of pages){const page=doc(path);
  for(const el of page.querySelectorAll('button, a'))assert(!glyph.test(el.textContent),path+': '+el.textContent.slice(-40));
  for(const el of page.querySelectorAll('.close-preview'))assert(el.querySelector('svg[aria-hidden="true"]')&&el.getAttribute('aria-label'));
 }
});
test.after(()=>w.happyDOM.abort());
