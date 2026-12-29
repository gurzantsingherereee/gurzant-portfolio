// No game controller or storage is owned here. A host supplies the exact local
// controller, verifies house context, and persists after explicit actions.
const action=(doc,label,fn,bind)=>{const b=doc.createElement('button');b.type='button';b.textContent=label;bind(b,fn);return b};
const text=(doc,tag,value)=>{const el=doc.createElement(tag);el.textContent=value;return el};
export function buildLocalLifePanel(doc,{life,save=()=>false,bind=(el,fn)=>el.addEventListener('click',fn),canRest=()=>false,close=()=>{}}={}){
 const root=doc.createElement('section');root.dataset.airLocalLife='';root.setAttribute('aria-label','Optional AIR game life');
 const content=doc.createElement('div'),status=text(doc,'p','');status.dataset.lifeOutcome='';status.setAttribute('role','status');status.tabIndex=-1;root.append(content,status);
 const showOutcome=(r,yes,persist=false)=>{status.textContent=r?.ok?(r.duplicate?'Already recorded.':yes+(persist?(save()?' · device saved':' · session only'):' · session only')):({ 'not-enough-play-tokens':'Not enough play tokens.', 'fictional-wallet-disabled':'Enable optional game life first.', 'verified-safe-house-required':'Rest is available inside the fictional house.', 'optional-game-life-unavailable':'Optional economy is unavailable with this save. Your original progress is preserved.'}[r?.reason]||'Action unavailable.');render();};
 function render(){
  const active=doc.activeElement,focusKey=active?.dataset?.lifeToggle!==undefined?'[data-life-toggle]':active?.dataset?.lifeRest!==undefined?'[data-life-rest]':active?.dataset?.lifeCollect?'[data-life-collect=\"'+active.dataset.lifeCollect+'\"]':null;
  const s=life.snapshot();content.replaceChildren(text(doc,'p','Optional game life is fictional. Play tokens are not money. Collection cards never unlock, remove or restrict the real portfolio, normal rewards or vehicles.'));
  const toggle=action(doc,s.enabled?'Disable game life':'Enable optional game life',()=>{const result=life.setEnabled(!s.enabled,{fictionalConsent:true});if(result.ok)save();showOutcome(result,s.enabled?'Game life disabled':'Game life enabled')},bind);toggle.dataset.lifeToggle='';toggle.setAttribute('aria-pressed',String(s.enabled));toggle.disabled=!s.wallet.available&&!s.enabled;content.append(toggle);
  const summary=text(doc,'p',s.wallet.available?('Play tokens: '+s.wallet.balance+' · Earned '+s.wallet.earned+' · Spent '+s.wallet.spent):'Token balance unavailable; save preserved.');summary.dataset.lifeBalance='';content.append(summary);
  const meter=doc.createElement('meter');meter.min=0;meter.max=100;meter.value=s.stamina;meter.setAttribute('aria-label','Walking stamina');const stamina=text(doc,'p','Walking stamina: '+s.stamina+'%'+(s.canSprint?'':' · rest or walk to recover'));stamina.append(meter);content.append(stamina);
  const rest=action(doc,'Rest at fictional house',()=>showOutcome(life.rest(),'Stamina restored'),bind);rest.dataset.lifeRest='';rest.disabled=!s.enabled||!canRest();content.append(rest);
  content.append(text(doc,'h4','Garage source-finish collection'),text(doc,'p','These are digital finish cards from existing ride styles. Actual repaint and additional custom vehicle finishes are not available.'));
  for(const item of s.catalog){const row=doc.createElement('div');row.append(text(doc,'p',item.name+' · '+item.description));const b=action(doc,item.owned?'Collected':'Collect · '+item.cost+' play tokens',()=>showOutcome(life.collect(item.id),'Source-finish card collected',true),bind);b.dataset.lifeCollect=item.id;b.disabled=item.owned||!s.wallet.enabled||s.wallet.balance<item.cost;row.append(b);content.append(row);}
  const feed=text(doc,'h4','Street feed · fictional session events');content.append(feed);
  if(s.feed.length){const list=doc.createElement('ul');list.dataset.lifeFeed='';for(const event of s.feed)list.append(text(doc,'li',event.text));content.append(list);}else content.append(text(doc,'p','No events in this session yet.'));
  content.append(action(doc,'Return to game',close,bind));if(focusKey){const next=content.querySelector(focusKey);(next&&!next.disabled?next:status).focus?.({preventScroll:true});}
 }
 render();return root;
}
