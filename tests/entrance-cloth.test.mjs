import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('home opens with normal portfolio and no secondary cloth gate',()=>{
 const html=read('index.html');
 assert(!/entrance-cloth|entrance-instructions|entrance-skip|entrance-locked/.test(html));
 assert.match(html,/<a href="#main" class="skip">/);
 assert.match(html,/<main\b[^>]*id="main"/);
 assert.match(html,/<script type="module" src="\/assets\/site\.js"><\/script>/);
 assert.match(html,/<script type="module" src="\/assets\/drone\/entry\.js"><\/script>/);
});
test('original identity preloader is unchanged and injected by the existing build plugin',()=>{
 const vite=read('vite.config.js');
 assert.match(vite,/identity-first-load/);
 assert.match(vite,/identity-preloader-mark/);
 assert.match(vite,/addPortfolioAppShell\(html\)/);
 assert(!existsSync(new URL('../assets/entrance-cloth.js',import.meta.url)));
 assert(!existsSync(new URL('../assets/entrance-cloth.css',import.meta.url)));
});
