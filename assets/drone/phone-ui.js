// Original AIR city phone interface; callbacks are the existing world features.
// No invented contacts, currency, media, transaction, account or network APIs.
const SVG='http://www.w3.org/2000/svg';
const paths={
 map:['M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z','M9 3v16M15 5v16'],
 camera:['M3 7h5l2-3h4l2 3h5v13H3z','M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
 gallery:['M3 3h18v18H3z','M3 17l5-5 4 4 3-3 6 6','M16 8h.01'],
 music:['M9 18V5l11-2v13','M9 18a3 3 0 1 1-3-3h3','M20 16a3 3 0 1 1-3-3h3'],
 contacts:['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2','M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
 wallet:['M3 6a2 2 0 0 1 2-2h13v3h3v13H5a2 2 0 0 1-2-2z','M21 10h-6v6h6M17 13h.01'],
 messages:['M3 4h18v13H9l-6 4z','M7 9h10M7 13h7'],
 career:['M4 3h16v18H4z','M8 7h8M8 11h6M8 15h8'],
 notes:['M5 3h14v18H5z','M8 7h8M8 11h8M8 15h5'],
 settings:['M4 12h16M12 4v16','M8 8l-3-3M16 16l3 3M16 8l3-3M8 16l-3 3','M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0']
};
export const PHONE_RADIO=Object.freeze([['off','Radio off'],['pulse','Studio Pulse'],['coast','Coastal Chill'],['desi','Own Rhythm']]);
const number=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
const station=s=>PHONE_RADIO.some(([id])=>id===s)?s:'off';
function icon(doc,name){
 const svg=doc.createElementNS(SVG,'svg');for(const [key,value] of Object.entries({viewBox:'0 0 24 24','aria-hidden':'true',fill:'none',stroke:'currentColor','stroke-width':'1.65','stroke-linecap':'round','stroke-linejoin':'round'}))svg.setAttribute(key,value);
 for(const d of paths[name]){const p=doc.createElementNS(SVG,'path');p.setAttribute('d',d);svg.append(p);}return svg;
}
function text(doc,tag,cls,value){const e=doc.createElement(tag);if(cls)e.className=cls;e.textContent=value;return e;}
function button(doc,cls,label,fn,bind){const b=text(doc,'button',cls,label);b.type='button';if(typeof fn==='function')bind(b,fn);else b.disabled=true;return b;}
export function buildPhoneShell(doc,{points=0,stars=0,reviewed=0,radio='off',muted=false,bind=(el,fn)=>el.addEventListener('click',fn),onMap,onCamera,onGallery,onMessages,onCareer,onFieldNotes,onRewards,onRadio,onMute,balance=null,ledger=[],onResetProgress,onAudioSettings,onMenu,onGarage,onMechanic,onGameLife,lifeEnabled,contactHref='/contact/'}={}){
 const root=doc.createElement('section');root.className='air-phone-shell';root.setAttribute('aria-label','AIR city phone');root.dataset.phoneScreen='home';
 let chosen=station(radio),silent=!!muted,lastApp='music';
 const score=number(points),starCount=number(stars,5),work=number(reviewed);
 const fictional=Number.isSafeInteger(balance)&&balance>=0?balance:null;
 // Caller supplies newest-first fictional ledger records; no processing or payment.
 const entries=Array.isArray(ledger)?ledger.filter(e=>e&&Number.isSafeInteger(e.amount)&&typeof e.label==='string'&&e.label.trim()).slice(0,8).map(e=>({label:e.label.trim().slice(0,100),amount:e.amount})):[];

 const title=text(doc,'p','air-phone-kicker','AIR / CITY PHONE');title.setAttribute('aria-hidden','true');
 const body=doc.createElement('div');body.className='air-phone-body';root.append(title,body);
 const live=text(doc,'p','air-phone-live','');live.setAttribute('role','status');live.setAttribute('aria-live','polite');root.append(live);
 function setView(name){root.dataset.phoneScreen=name;body.replaceChildren();live.textContent='';}
 function back(){showHome(true);}
 function subHead(name,subtitle){const row=doc.createElement('div');row.className='air-phone-subhead';const b=button(doc,'air-phone-back','← Apps',back,bind);b.dataset.phoneBack='';b.setAttribute('aria-label','Back to phone apps');row.append(b,text(doc,'h3','air-phone-app-title',name));body.append(row,text(doc,'p','air-phone-note',subtitle));b.focus?.({preventScroll:true});}
 const apps=[
  ['map','Map','Districts & metro',onMap],
  ['camera','Camera','Take a city photo',onCamera],
  ['gallery','Gallery','Saved city photos',onGallery],
  ['music','Music','Original city radio',showMusic],
  ['contacts','Contacts','Portfolio contact',showContacts],
  ['wallet','Wallet','Virtual AIR points',showWallet],
  ['messages','Messages','Fictional game briefs',onMessages],
  ['career','Career','Real project stories',onCareer],
  ['notes','Field notes','Portfolio journal',onFieldNotes],
  ['settings','Settings','Audio & local progress',showSettings]
 ];
 function showHome(restore=false){
  setView('home');
  const h=doc.createElement('header');h.className='air-phone-header';h.append(text(doc,'h3','air-phone-home-title','City essentials'),text(doc,'p','air-phone-note','Explore Gurzant’s work, creative stories and city activities.'));
  const stats=doc.createElement('div');stats.className='air-phone-stats';for(const [label,value] of [['AIR points',score.toLocaleString('en-IN')],['Creative stars',starCount+'/5'],['Projects reviewed',String(work)]]){const s=doc.createElement('div');s.append(text(doc,'small','',label),text(doc,'b','',value));stats.append(s);}body.append(h,stats);
  const grid=doc.createElement('div');grid.className='air-phone-grid';
  for(const [id,label,desc,fn] of apps){const b=button(doc,'air-phone-app','',typeof fn==='function'?()=>{lastApp=id;fn()}:null,bind);b.dataset.phoneApp=id;b.setAttribute('aria-label',label);b.append(icon(doc,id),text(doc,'b','',''+label));const detail=text(doc,'small','',desc+(b.disabled?' · unavailable':''));detail.id='air-phone-description-'+id;b.setAttribute('aria-describedby',detail.id);b.append(detail);grid.append(b);}
  body.append(grid,text(doc,'p','air-phone-footnote','AIR progress is stored on this device. No real payment account is connected.'));
  if(restore)body.querySelector('[data-phone-app="'+lastApp+'"]')?.focus?.({preventScroll:true});
 }
 function showMusic(){
  setView('music');subHead('Music','Choose one of the original city-radio stations. No external streaming subscription.');
  const list=doc.createElement('div');list.className='air-phone-station-list';list.setAttribute('role','group');list.setAttribute('aria-label','City radio station');const toggles=[];
  const refresh=()=>{for(const [b,id] of toggles)b.setAttribute('aria-pressed',String(id===chosen));};
  for(const [id,label] of PHONE_RADIO){
   const b=button(doc,'air-phone-station',label,typeof onRadio==='function'?()=>{onRadio(id);chosen=id;refresh();live.textContent=id==='off'?'City radio off':label+' selected';}:null,bind);b.dataset.phoneStation=id;toggles.push([b,id]);list.append(b);
  }refresh();body.append(list);
  const toggle=button(doc,'air-phone-action',silent?'Sound off':'Sound on',typeof onMute==='function'?()=>{silent=!!onMute();toggle.textContent=silent?'Sound off':'Sound on';toggle.setAttribute('aria-pressed',String(silent));live.textContent=silent?'Game audio muted':'Game audio enabled';}:null,bind);toggle.dataset.phoneMute='';toggle.setAttribute('aria-label','Mute game audio');toggle.setAttribute('aria-pressed',String(silent));body.append(toggle);
  if(typeof onRadio!=='function')body.append(text(doc,'p','air-phone-note','Radio control is unavailable in this version.'));
 }
 function showContacts(){
  setView('contacts');subHead('Contacts','Open the existing public portfolio contact page. No private phone number is stored here.');
  const c=doc.createElement('div');c.className='air-phone-contact';c.append(icon(doc,'contacts'),text(doc,'h4','','Gurzant Singh'),text(doc,'p','air-phone-note','Creative portfolio contact'));
  // Deliberately allow only the known site route, not arbitrary supplied URLs.
  if(contactHref==='/contact/'){const a=text(doc,'a','air-phone-action','Open contact page');a.href=contactHref;c.append(a);}else c.append(button(doc,'air-phone-action','Contact page unavailable',null,bind));
  body.append(c);if(typeof onMechanic==='function')body.append(button(doc,'air-phone-action','AIR mechanic · recover my ride',onMechanic,bind));
 }
 function showWallet(){
  setView('wallet');subHead('Wallet preview','Fictional AIR game rewards only. No real currency, bank details or payments.');
  const card=doc.createElement('div');card.className='air-phone-wallet';card.append(text(doc,'small','','VIRTUAL AIR POINTS'),text(doc,'strong','',score.toLocaleString('en-IN')),text(doc,'p','','Earn points from the existing city challenges. Points have no monetary value.'));
  body.append(card);
  if(fictional!==null){
   const balanceCard=doc.createElement('div');balanceCard.className='air-phone-wallet';balanceCard.append(text(doc,'small','','FICTIONAL GAME MONEY · PLAY TOKENS'),text(doc,'strong','',fictional.toLocaleString('en-IN')),text(doc,'p','',typeof onGameLife==='function'?'Separate from AIR points. Virtual game tokens only; no real-world value.':'Separate from AIR points. Virtual game money only; spending is not available.'));body.append(balanceCard);
   if(entries.length){const list=doc.createElement('ul');list.className='air-phone-ledger';list.setAttribute('aria-label','Recent fictional game transactions');for(const e of entries){const li=doc.createElement('li'),label=text(doc,'span','',e.label),amount=text(doc,'b','',(e.amount>0?'+':'')+e.amount.toLocaleString('en-IN'));li.append(label,amount);list.append(li);}body.append(text(doc,'h4','air-phone-ledger-title','Recent game activity'),list);}
  }else body.append(text(doc,'p','air-phone-note','Fictional game money is not available in this version.'));
  body.append(button(doc,'air-phone-action','View existing rewards',onRewards,bind));
  if(typeof onGameLife==='function'){const b=button(doc,'air-phone-action','Game life · '+(lifeEnabled?'On':'Off')+' / collection & street feed',onGameLife,bind);b.dataset.phoneGameLife='';body.append(b);}
  const unavailable=button(doc,'air-phone-action air-phone-future','City shop · not available',null,bind);unavailable.dataset.phoneFuture='';body.append(unavailable);
 }
 function showSettings(){
  setView('settings');subHead('Settings','Adjust existing city controls. Progress is saved locally on this device.');
  body.append(button(doc,'air-phone-action','Audio settings',onAudioSettings||showMusic,bind));
  if(typeof onMenu==='function')body.append(button(doc,'air-phone-action','Open city menu',onMenu,bind));if(typeof onGarage==='function')body.append(button(doc,'air-phone-action','Garage & wardrobe',onGarage,bind));if(typeof onGameLife==='function'){const b=button(doc,'air-phone-action','Game life · wallet, collection & street feed',onGameLife,bind);b.dataset.phoneGameLife='';body.append(b);}
  const reset=button(doc,'air-phone-action air-phone-danger','Reset local game progress',onResetProgress,bind);reset.dataset.phoneReset='';body.append(reset,text(doc,'p','air-phone-note',typeof onResetProgress==='function'?'A confirmation is required before saved progress is reset.':'Reset is unavailable in this version.'));
 }
 showHome(false);return root;
}
