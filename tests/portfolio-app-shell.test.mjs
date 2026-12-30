import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import config from '../vite.config.js';
import {IDENTITY_BOOT} from '../tools/portfolio-app-shell.js';

test('all actual website entries have same-origin install metadata and intact brand intro CSP',()=>{
 const plugin=config.plugins.find(p=>p.name==='identity-first-load');
 for(const path of Object.values(config.build.rollupOptions.input)){
  const html=plugin.transformIndexHtml(readFileSync(path,'utf8'));
  assert.equal((html.match(/rel="manifest"/g)||[]).length,1,path);
  assert.match(html,/rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(html,/rel="apple-touch-icon" sizes="180x180" href="\/apple-touch-icon\.png"/);
  assert.match(html,/name="apple-mobile-web-app-title" content="Gurzant"/);
  assert(html.includes('<script>'+IDENTITY_BOOT+'</script>'));
 }
 const hs=createHash('sha256').update(IDENTITY_BOOT).digest('base64');
 assert(readFileSync('public/_headers','utf8').includes("'sha256-"+hs+"'"));
 const manifest=JSON.parse(readFileSync('public/manifest.webmanifest','utf8'));
 assert.equal(manifest.display,'standalone');assert.equal(manifest.id,'/');assert.equal(manifest.start_url,'/');assert.equal(manifest.scope,'/');
 for(const n of [192,512,1024])for(const purpose of ['any','maskable']){
  const icon=manifest.icons.find(i=>i.sizes===n+'x'+n&&i.purpose===purpose);
  assert(icon&&existsSync('public'+icon.src));const png=readFileSync('public'+icon.src);assert.equal(png.readUInt32BE(16),n);assert.equal(png.readUInt32BE(20),n);assert.equal(png[25],2,'opaque RGB PNG');
 }
 const apple=readFileSync('public/apple-touch-icon.png');assert.equal(apple.readUInt32BE(16),180);assert.equal(apple.readUInt32BE(20),180);assert.equal(apple[25],2);
 assert.match(readFileSync('public/app-icons/forward-fold-animated.svg','utf8'),/prefers-reduced-motion/);
});

function run({standalone=false,ios=false,reduced=false,store=new Map(),denyStorage=false}={}){
 const classes=new Set(),events=new Map(),timers=[];let now=0;
 const scope={document:{documentElement:{classList:{add:(...c)=>c.forEach(x=>classes.add(x)),remove:(...c)=>c.forEach(x=>classes.delete(x))}}},navigator:{standalone:ios},matchMedia:q=>({matches:q.includes('reduced')?reduced:standalone}),sessionStorage:{getItem:k=>{if(denyStorage)throw Error('storage');return store.get(k)},setItem:(k,v)=>store.set(k,v)},performance:{now:()=>now},window:{addEventListener:(k,fn)=>events.set(k,fn)},setTimeout:(fn,ms)=>timers.push({fn,at:now+ms})};
 runInNewContext(IDENTITY_BOOT,scope);
 const tick=t=>{while(true){timers.sort((a,b)=>a.at-b.at);if(!timers.length||timers[0].at>t)break;const item=timers.shift();now=item.at;item.fn()}now=t};
 return{classes,events,tick};
}
test('standalone app intro is independent of load, ends at 880ms, and never repeats in same session',()=>{
 const store=new Map(),a=run({standalone:true,store});assert(a.classes.has('gs-app-intro'));assert(!a.events.has('load'));
 a.tick(699);assert(!a.classes.has('gs-intro-done'));a.tick(700);assert(a.classes.has('gs-intro-done'));a.tick(880);assert.equal(a.classes.size,0);
 assert.equal(run({ios:true,store}).classes.size,0);
 const ios=run({ios:true,denyStorage:true});assert(ios.classes.has('gs-app-intro'));ios.tick(880);assert.equal(ios.classes.size,0);
 assert.equal(run({ios:true,reduced:true}).classes.size,0);
});
test('normal browser intro still waits for existing load/minimum and uses original session key',()=>{
 const store=new Map(),a=run({store});assert(a.classes.has('gs-intro'));assert(!a.classes.has('gs-app-intro'));assert(a.events.has('load'));a.events.get('load')();a.tick(1049);assert(!a.classes.has('gs-intro-done'));a.tick(1050);assert(a.classes.has('gs-intro-done'));a.tick(1300);assert.equal(a.classes.size,0);
 assert.equal(run({store}).classes.size,0);
 assert.equal(run({reduced:true}).classes.size,0);
});
