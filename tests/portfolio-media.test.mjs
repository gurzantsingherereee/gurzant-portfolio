// No external requests. Local artwork and HtmlMediaElement DOM state are not iPhone/GPU playback tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {readFileSync, existsSync, readdirSync, statSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {runInNewContext} from 'node:vm';
const origin='https://portfolio.test';
const dist=process.env.PORTFOLIO_DIST ? resolve(process.env.PORTFOLIO_DIST) : null,root=dist||process.cwd();
const settings={disableJavaScriptFileLoading:true,disableCSSFileLoading:true,enableImageFileLoading:false,enableIframePageLoading:false,disableJavaScriptEvaluation:true};
const win=(url='/')=>new Window({url:origin+url,settings});
const fileFor=pathname=>{let f=join(root,decodeURIComponent(pathname));if(!existsSync(f)&&!dist)f=join(root,'public',decodeURIComponent(pathname));if(existsSync(f)&&statSync(f).isDirectory())f=join(f,'index.html');return f};
const html=route=>readFileSync(fileFor(route),'utf8');
const getDoc=(w,route)=>new w.DOMParser().parseFromString(html(route),'text/html');
function script(name,w,extra={}){
 const globals={window:w,document:w.document,location:w.location,history:w.history,navigator:w.navigator,Element:w.Element,URL,URLSearchParams,
   innerHeight:800,scrollY:0,matchMedia:()=>({matches:false,addEventListener(){}}),setTimeout,clearTimeout,...extra};
 return runInNewContext(readFileSync('assets/'+name+'.js','utf8'),globals,{filename:'assets/'+name+'.js'});
}
function localURL(value,route){if(!value)return;const u=new URL(value,new URL(route,origin));return u.origin===origin?u:null}
test('43 published items have 43 real local destinations, anchors, image and video URLs; truthful families/source types',()=>{
 const w=win(),doc=getDoc(w,'/work/'),cards=[...doc.querySelectorAll('.project-tile')],paths=cards.map(c=>c.getAttribute('href'));
 assert.equal(cards.length,43);assert.equal(new Set(paths).size,43);assert.equal(paths.filter(p=>p.includes('/archive/#')).length,27);
 const docs=new Map(),docFor=route=>{if(!docs.has(route))docs.set(route,getDoc(w,route));return docs.get(route)};
 const counts=new Map();for(const c of cards)for(const label of c.dataset.cats.split(' '))counts.set(label,(counts.get(label)||0)+1);
 assert.equal(counts.get('brand-bestor'),17);assert.equal(counts.get('brand-zydus'),2);assert.equal(counts.get('brand-everyuth'),1);
 const newatoms=cards.find(c=>c.dataset.cats.split(' ').includes('brand-newatoms'));assert(newatoms.dataset.cats.split(' ').includes('shftx'));assert(!newatoms.dataset.cats.split(' ').includes('motion'));
 assert.equal(doc.querySelector('.brand-browser').querySelectorAll('.brand-logo img').length,7);assert(!cards.some(c=>c.dataset.cats.includes('max-protein')));
 assert.match(docFor('/projects/zydus/').body.textContent,/separate brands/);assert.match(docFor('/projects/zydus/').body.textContent,/No RiteBite Max Protein project is published/);
 assert.equal(docFor('/projects/newatoms/').querySelectorAll('video').length,0);
 const archive=docFor('/projects/archive/');const sheet=archive.querySelector('#chargexpert');assert(sheet);assert(sheet.querySelectorAll('img').length>=9);
 let assets=new Set(),films=new Set();
 for(const path of paths){const u=localURL(path,'/work/');assert(u);const target=docFor(u.pathname);if(u.hash)assert(target.getElementById(decodeURIComponent(u.hash.slice(1))),path+' anchor');}
 for(const route of ['/', '/work/', '/about/', '/blog/', ...new Set(paths.map(p=>p.split('#')[0]))]){
  const page=docFor(route);
  for(const node of page.querySelectorAll('img[src],video[src],source[src],video[poster]'))for(const attr of ['src','poster']){
   const value=node.getAttribute(attr);if(!value)continue;const u=localURL(value,route);if(!u){assert(value.startsWith('data:image/'),'only original local media or an inline image: '+value);continue}
   assert(existsSync(fileFor(u.pathname)),route+' '+attr+' '+u.pathname);assets.add(u.pathname);
   if(node.tagName==='VIDEO'&&attr==='src'){assert(node.hasAttribute('muted'));assert(node.hasAttribute('playsinline'));assert(!node.hasAttribute('autoplay'));assert.equal(node.preload,'none');assert(node.getAttribute('poster'));films.add(u.pathname)}
  }
 }
 assert.equal(films.size,12);assert(assets.size>160);
 console.log('Work QA: '+cards.length+' unique destinations, '+assets.size+' local media files, '+films.size+' video+poster pairs.');
 void w.happyDOM.abort();
});
test('actual Work controls restore and clear legacy links, combine search and brand, and leave no fabricated result',()=>{
 const w=win('/work/?type=films&find=Bestor&keep=1'),d=w.document;
 d.body.innerHTML=getDoc(w,'/work/').querySelector('main').outerHTML;
 script('work',w);const rows=()=>[...d.querySelectorAll('.project-tile')].filter(c=>!c.hidden);
 assert(rows().length>0);assert(rows().every(c=>c.dataset.cats.includes('motion')&&c.dataset.cats.includes('brand-bestor')));
 d.querySelector('.clear-query').click();assert.equal(rows().length,43);assert.equal(w.location.search,'?keep=1');
 w.dispatchEvent(new w.Event('pageshow'));assert.equal(rows().length,43);
 d.querySelector('[data-filter="brand-bestor"]').click();assert.equal(rows().length,17);
 const field=d.getElementById('work-search');field.value='chargexpert';field.dispatchEvent(new w.Event('input'));assert.equal(rows().length,1);
 field.value='absent-unpublished-work';field.dispatchEvent(new w.Event('input'));assert.equal(rows().length,0);assert(!d.getElementById('work-empty').hidden);
 d.querySelector('.clear-query').click();d.querySelector('[data-filter="brand-zydus"]').click();assert.deepEqual(rows().map(c=>c.getAttribute('href')).sort(),['/projects/everyuth/','/projects/zydus/']);
 void w.happyDOM.abort();
});
test('all three soundtrack shelves keep four accessible Spotify links and working shuffle; no recordings or embeds',()=>{
 const w=win();let baseline;
 for(const route of ['/','/about/','/blog/']){
  const d=getDoc(w,route),s=d.querySelector('[data-track-shuffle]');assert(s,route);assert.equal(d.querySelectorAll('audio,iframe[src*="spotify"]').length,0);
  const links=[...s.querySelectorAll('.track-card .track-footer a')].map(a=>[new URL(a.href).href,a.getAttribute('aria-label')]);
  assert.equal(links.length,4);for(const [url,label] of links){assert.match(url,/^https:\/\/open\.spotify\.com\/track\/[A-Za-z0-9]{22}$/);assert.match(label,/Spotify/)}
  if(baseline)assert.deepEqual(links,baseline);else baseline=links;
 }
 w.document.body.innerHTML=getDoc(w,'/').querySelector('[data-track-shuffle]').outerHTML;
 script('studio',w,{matchMedia:()=>({matches:true})});
 const before=[...w.document.querySelectorAll('.track-card')],shuffle=w.document.querySelector('.track-shuffle');assert(!shuffle.hidden);shuffle.click();
 const after=[...w.document.querySelectorAll('.track-card')];assert(after.every((c,i)=>c!==before[i]&&before.includes(c)));assert.equal(w.document.querySelectorAll('audio').length,0);
 if(dist){const shipped=readdirSync(root,{recursive:true});assert(!shipped.some(n=>/\.(?:mp3|m4a|ogg|oga|wav)$/i.test(n)));assert(!shipped.some(n=>n.includes('newatoms-motion')))}
 void w.happyDOM.abort();
});
test('case page IntersectionObserver never starts video; native/toggle Play works explicitly and hides pause',()=>{
 const w=win('/projects/bestor/'),d=w.document,observers=[];
 d.body.innerHTML=getDoc(w,'/projects/bestor/').querySelector('article.case').outerHTML;
 const films=[...d.querySelectorAll('.motion-film')];let plays=0;
 for(const film of films){let paused=true;Object.defineProperty(film,'paused',{get:()=>paused});film.play=()=>{plays++;paused=false;film.dispatchEvent(new w.Event('play'));return Promise.resolve()};film.pause=()=>{if(!paused){paused=true;film.dispatchEvent(new w.Event('pause'))}}}
 class Observer{constructor(cb){this.cb=cb;this.targets=[];observers.push(this)}observe(t){this.targets.push(t)}unobserve(){}}
 script('site',w,{IntersectionObserver:Observer});
 const observer=observers.find(o=>o.targets.includes(films[0]));assert(observer);
 const fire=(target,ratio)=>observer.cb([{target,isIntersecting:ratio>0,intersectionRatio:ratio}]);
 for(const film of films)fire(film,1);assert.equal(plays,0);const toggles=[...d.querySelectorAll('.turn-controls button')];
 toggles[0].click();assert(!films[0].paused);toggles[1].click();assert(films[0].paused&&!films[1].paused);
 fire(films[1],0);assert(films[1].paused);fire(films[1],1);assert.equal(plays,2,'scrolling back should not fetch or restart');
 void w.happyDOM.abort();
});
