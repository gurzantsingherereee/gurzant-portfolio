import test from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

function setup(route) {
  const w = new Window({url:'https://portfolio.test/' + route, settings:{
    disableJavaScriptFileLoading:true, disableCSSFileLoading:true,
    enableImageFileLoading:false, disableJavaScriptEvaluation:true
  }});
  const doc = new w.DOMParser().parseFromString(readFileSync(route.split('?')[0]+'index.html','utf8'),'text/html');
  w.document.body.innerHTML = doc.body.innerHTML;
  return {w, d:w.document, run:script=>runInNewContext(readFileSync('assets/'+script+'.js','utf8'), {
    window:w, document:w.document, history:w.history, location:w.location,
    matchMedia:()=>({matches:true}), innerHeight:800, URL, URLSearchParams, setTimeout
  })};
}

test('campaign thumb, live note, caption and case URL always describe the same work', () => {
  const {w,d,run} = setup('');
  run('focus-hero');
  const slides = d.querySelectorAll('[data-focus-slide]');
  assert.equal(slides.length,7);
  slides.forEach(slide => {
    assert.equal(slide.hidden,false);
    assert.equal(d.querySelector('[data-spotlight]').href,slide.href);
    assert.equal(d.querySelector('[data-story]').textContent,slide.dataset.note);
    assert.equal(d.querySelector('[data-editorial-project]').textContent,slide.dataset.project);
    assert.equal(d.querySelector('[data-focus-index][aria-pressed=true]').dataset.focusIndex,slide.dataset.focusSlide);
    d.querySelector('[data-step="1"]').click();
  });
  assert(!slides[0].hidden);
  d.querySelector('[data-step="-1"]').click();
  assert(!slides[6].hidden);
  d.querySelector('[data-focus-index="3"]').click();
  assert(!slides[3].hidden);
  void w.happyDOM.abort();
});

test('reel stays unloaded until a click, advances through existing work and stops on close', () => {
  const {w,d,run} = setup('');
  const dialog = d.querySelector('.cut-player'), player = dialog.querySelector('video');
  let plays = 0;
  player.play = () => { plays++; return Promise.resolve(); };
  run('showreel');
  assert(!player.hasAttribute('src'));
  assert.equal(plays,0);
  d.querySelector('.reel-launch').click();
  assert(dialog.open);
  const takes = d.querySelectorAll('.take');
  takes.forEach((take,index) => {
    assert.equal(plays,index+1);
    assert.equal(player.src,take.querySelector('video').src);
    assert.equal(dialog.querySelector('a').href,take.querySelector('a').href);
    player.dispatchEvent(new w.Event('ended'));
  });
  assert.equal(plays,takes.length);
  dialog.close();
  dialog.dispatchEvent(new w.Event('close'));
  assert(!player.hasAttribute('src'));
  void w.happyDOM.abort();
});

test('brand, format and list view survive sharing without leaking other query values', async () => {
  const {w,d,run} = setup('work/?utm_source=example&keep=1');
  run('work');
  const click = s => d.querySelector(s).click();
  click('.brand-switch');
  assert(!d.getElementById('brand-panel').hidden);
  for (const b of d.querySelectorAll('.team-row [data-filter^=brand-]')) {
    b.click();
    assert.equal(d.querySelectorAll('.project-tile:not([hidden])').length,1);
    b.click();
  }
  click('[data-filter="brand-lloyd"]');
  click('[data-format="pdp"]');
  click('[data-view="list"]');
  assert.equal(d.querySelector('.project-tile:not([hidden])').pathname,'/projects/lloyd/');
  assert.equal(d.querySelector('.work-groups').dataset.layout,'list');
  let url;
  w.navigator.clipboard.writeText = async text => { url = new URL(text); };
  click('.copy-view');
  await Promise.resolve();
  assert.equal(url.searchParams.get('category'),'pdp');
  assert.equal(url.searchParams.get('scope'),'brand-lloyd');
  assert.equal(url.searchParams.get('view'),'list');
  assert(!url.searchParams.has('utm_source') && !url.searchParams.has('keep'));
  click('.clear-query');
  assert.equal(d.querySelectorAll('.project-tile:not([hidden])').length,43);
  w.history.replaceState(null,'',url.href);
  w.dispatchEvent(new w.Event('pageshow'));
  assert.equal(d.querySelectorAll('.project-tile:not([hidden])').length,1);
  assert.equal(d.querySelector('.project-tile:not([hidden])').pathname,'/projects/lloyd/');
  void w.happyDOM.abort();
});
