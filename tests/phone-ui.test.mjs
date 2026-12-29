import test from 'node:test';import assert from 'node:assert/strict';import {Window} from 'happy-dom';import {buildPhoneShell,PHONE_RADIO} from '../assets/drone/phone-ui.js';
test('AIR phone uses real callbacks, accessible navigation, original radio and fictional wallet',()=>{
 const w=new Window(),doc=w.document,calls=[];let muted=false;const ledger=[{label:'Completed race',amount:50},{label:'Invalid',amount:NaN},{label:'<script>not html</script>',amount:10}];
 const shell=buildPhoneShell(doc,{points:125,stars:2,reviewed:4,balance:60,ledger,radio:'pulse',muted,onMap:()=>calls.push('map'),onCamera:()=>calls.push('camera'),onGallery:()=>calls.push('gallery'),onMessages:()=>calls.push('messages'),onCareer:()=>calls.push('career'),onFieldNotes:()=>calls.push('notes'),onRewards:()=>calls.push('rewards'),onRadio:id=>calls.push(id),onMute:()=>muted=!muted,onResetProgress:()=>calls.push('confirm-request'),onAudioSettings:()=>calls.push('audio'),onMenu:()=>calls.push('menu')});doc.body.append(shell);
 const q=s=>shell.querySelector(s),app=id=>q('[data-phone-app="'+id+'"]').click(),back=()=>q('[data-phone-back]').click();
 for(const b of shell.querySelectorAll('[data-phone-app]')){assert.equal(b.type,'button');assert(doc.getElementById(b.getAttribute('aria-describedby'))?.textContent);assert(b.getAttribute('aria-label'));}
 for(const id of ['map','camera','gallery','messages','career','notes'])app(id);assert.deepEqual(calls,['map','camera','gallery','messages','career','notes']);
 app('music');assert.equal(shell.dataset.phoneScreen,'music');assert.equal(q('[data-phone-station="pulse"]').getAttribute('aria-pressed'),'true');assert.equal(q('[data-phone-mute]').getAttribute('aria-label'),'Mute game audio');
 q('[data-phone-station="coast"]').click();assert.equal(q('[data-phone-station="coast"]').getAttribute('aria-pressed'),'true');assert.equal(q('[data-phone-station="pulse"]').getAttribute('aria-pressed'),'false');q('[data-phone-mute]').click();assert.equal(q('[data-phone-mute]').getAttribute('aria-pressed'),'true');back();assert.equal(doc.activeElement.dataset.phoneApp,'music');
 app('contacts');assert.equal(q('a').getAttribute('href'),'/contact/');back();
 app('wallet');assert(shell.textContent.includes('125'));assert(shell.textContent.includes('60'));assert(shell.textContent.includes('Separate from AIR points'));assert(shell.textContent.includes('Completed race'));assert(!shell.textContent.includes('Invalid'));assert(q('[data-phone-future]').disabled);assert.equal(q('script'),null);assert(shell.textContent.includes('<script>not html</script>'));q('.air-phone-action:not([disabled])').click();back();
 app('settings');assert.equal(q('[data-phone-reset]').disabled,false);q('[data-phone-reset]').click();q('.air-phone-action').click();assert(calls.includes('confirm-request'));assert(calls.includes('audio'));assert(calls.includes('rewards'));assert(calls.includes('coast'));assert.equal(ledger.length,3,'no direct wallet/reset mutation');back();
 assert.equal(PHONE_RADIO.length,4);w.happyDOM.cancelAsync();
});
test('Absent or invalid integrations are honestly disabled; no invented currency or contact',()=>{
 const w=new Window(),shell=buildPhoneShell(w.document,{balance:Infinity,points:-1,stars:99,contactHref:'https://not-authorized.example'});w.document.body.append(shell);
 assert(shell.querySelector('[data-phone-app=map]').disabled);
 shell.querySelector('[data-phone-app=wallet]').click();assert(shell.textContent.includes('Fictional game money is not available'));assert(!shell.textContent.includes('Infinity'));assert(shell.querySelector('[data-phone-future]').disabled);
 shell.querySelector('[data-phone-back]').click();shell.querySelector('[data-phone-app=contacts]').click();assert.equal(shell.querySelector('a'),null);assert(shell.textContent.includes('Contact page unavailable'));
 shell.querySelector('[data-phone-back]').click();shell.querySelector('[data-phone-app=settings]').click();assert(shell.querySelector('[data-phone-reset]').disabled);w.happyDOM.cancelAsync();
});
