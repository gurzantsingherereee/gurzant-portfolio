// Fictional, bounded local dialogue. Existing real portfolio case-study IDs
// are linked only after host catalogue lookup; no invented career claims.
import {RESIDENTS,registerVisit} from './npc-characters.js';
const role=(key,title,variant,looks,lines,answer,topic,project=null)=>Object.freeze({key,title,variant,looks:Object.freeze(looks),lines:Object.freeze(lines),answer:Object.freeze(answer),topic,project});
export const RESIDENT_ROLES=Object.freeze([
 role('chai','Chai seller','chai',['#dfb880','#b89572','#ddd9a8'],['Sat Sri Akal! Chai ke saath design dekhen?','Food ka pack pehle nazar aata hai.','Rang aur headline dono ko jagah do.','Phir se milkar achha laga.','Aaj ek naya detail notice karo.'],['Food gallery mein asli campaign dekh sakte ho.','Aaraam se city explore karo.'], 'Food storytelling','haldirams'),
 role('shop','Shopkeeper','curator',['#176f73','#4f765d','#895681'],['Namaste! Product display dekha?','Clear hierarchy se product jaldi samajh aata hai.','Shelf par negative space bhi kaam karta hai.','Vapas aaye, achha laga.','Aaj rangon par dhyan do.'],['Khoob ki asli case study dekho.','Street aur shopfront ka comparison karo.'],'Product attention','khoob'),
 role('photo','Street photographer','photographer',['#5a7081','#b48e63','#4e6d70'],['Hello! Light aur angle try karo.','Frame ka edge bhi important hai.','Silhouette check karna na bhoolo.','Phir se milkar achha laga.','Aaj ek aur perspective choose karo.'],['Bestor ke actual product visuals dekho.','Photo Mode se apna angle record karo.'],'Product perspective','bestor'),
 role('post','Postman','post',['#bca46c','#899b73','#a49f72'],['Sat Sri Akal! Main is fictional city ka postman hoon.','Yahan har gali ka alag character hai.','Safar mein chhote details bhi dekho.','Achha laga phir mile.','Aaj ek aur district explore karo.'],['Actual career timeline About page mein hai.','Map se next district choose kar lo.'],'Creative journey'),
 role('performer','Street performer','performer',['#b2475e','#695b98','#397b70'],['Hello! Creative energy feel karo.','Visual rhythm sirf motion mein nahi hoti.','Contrast ko ek clear focus do.','Vapas aaye, welcome!','Aaj ek poster par nazar daalo.'],['28 BLACK ki real artwork dekho.','City explore karte hue color contrast notice karo.'],'Brand energy','28-black'),
 role('officer','Traffic officer','officer',['#c7af76','#ad9c75','#b79b78'],['Namaste! Sadak par sabka khayal rakho.','Pedestrian ko jagah do.','Park karne ke baad gallery dekho.','Phir mile, welcome.','City ko shaanti se explore karo.'],['Map se clear raasta choose karo.','Paidal explore karna bhi achha hai.'],'Road courtesy'),
 role('studio-guide','Studio gallery guide','gallery',['#7863a0','#477b85','#9c6874'],['Welcome! Gallery mein kaafi alag visual approach hain.','Process aur final image dono notice karo.','Ek piece mein focal point chuno.','Phir se aaye, achha laga.','Aaj alag case study compare karo.'],['Original documented portfolio case study dekho.','City mein aur galleries explore karo.'],'Creative process','studies'),
 role('student','Student','ambient',['#247c81','#c4ab72','#745a9c'],['Namaste! Main fictional visual-design student hoon.','Main hierarchy aur composition practice karta hoon.','Ek frame mein sabse pehle kya dikha?','Achha laga phir mile.','Aaj ek naya poster study karna hai.'],['Actual Work page par projects compare karo.','Gallery mein ek focal point chuno.'],'Visual hierarchy'),
 role('office','Office worker','gallery',['#5a6787','#506e72','#a09983'],['Hello! Main yahan fictional office worker hoon.','Clear visuals presentation ko aasaan banate hain.','Typography ko kam shabdon mein strong rakho.','Phir mile!','Aaj kuch fresh visuals explore karo.'],['Portfolio mein real projects inspect karo.','Tech district ke artwork boards dekho.'],'Visual clarity'),
 role('farmer','Farmer','chai',['#9cbb79','#b8a77a','#887b53'],['Sat Sri Akal! Main fictional farmer hoon.','Mitti aur seasonal rangon mein bahut variety hai.','Nature ki texture bhi inspiration hoti hai.','Phir aaye, welcome.','Aaj village ki taraf ghoomna.'],['Village aur fields mein original scenery dekho.','Rang aur natural light ka comparison karo.'],'Cultural detail'),
 role('elder','Elder','post',['#aaa7a0','#ad9278','#899a94'],['Sat Sri Akal ji! Aaraam se ghoomo.','Galiyon ke chhote details ki apni kahani hoti hai.','Purane aur naye design saath dekh sakte ho.','Phir milkar khushi hui.','Aaj koi naya raasta chuno.'],['Bazaar ki architecture dekho.','Actual creative journey About page par hai.'],'Place and memory'),
 role('doctor','Doctor','ambient',['#b7d3ce','#bfc0c8','#8fa4b0'],['Namaste! Main fictional doctor character hoon.','Yahan bas virtual city exploration chal rahi hai.','Clear signage sabke liye useful hota hai.','Achha laga phir mile.','Aaj map aur landmark dekho.'],['Readable visual direction ko observe karo.','City explore karo, map saath hai.'],'Readable signage'),
 role('teacher','Teacher','curator',['#b08dc0','#718d7c','#bf9b65'],['Namaste! Main fictional teacher hoon.','Ek visual dekho aur apni observation batao.','Hierarchy aur space se message clear hota hai.','Phir aaye, welcome.','Aaj alag brand style compare karo.'],['Portfolio ke real examples compare karo.','Gallery se ek detail note karo.'],'Learning by observing'),
 role('barista','Barista','curator',['#b07869','#6d8f83','#a99871'],['Hi! Main game-fiction barista hoon.','Warm aur cool colors ka alag mood hota hai.','Cafe ambience mein lighting notice karo.','Phir se milkar achha laga.','Aaj thoda break bhi le lo.'],['Existing cafe ka interior explore karo.','Warm light aur shadow ko dekho.'],'Atmosphere'),
 role('dj','DJ','performer',['#644f8e','#4f9696','#994a64'],['Hello! Main fictional DJ character hoon.','Rhythm visual motion mein bhi hoti hai.','Neon contrasts ko dhyan se dekho.','Phir mile, welcome.','Aaj Night District ki vibe dekho.'],['Existing motion work ke visual effects notice karo.','Radioplay controls game menu mein hain.'],'Visual rhythm'),
 role('driver','Driver','post',['#54687e','#99775c','#84996d'],['Namaste! Main fictional city driver hoon.','Junction par sabko space dena zaroori hai.','City ke different viewpoints dekho.','Phir mile!','Aaj ek nayi road explore karo.'],['Park kar ke creative boards dekho.','Game map se apna route choose karo.'],'Urban movement'),
 role('delivery','Delivery rider','photographer',['#a36d45','#4d8991','#9a645f'],['Namaste! Main fictional delivery rider hoon.','Pack design aur clear labels notice karo.','City mein har route alag lagta hai.','Welcome back!','Aaj ek product artwork dekhna.'],['Existing delivery game try karo.','Original product designs Work page mein hain.'],'Packaging'),
 role('fisherman','Fisherman','ambient',['#537d98','#858d65','#ad854f'],['Sat Sri Akal! Main fictional fisherman hoon.','Waterfront ki light alag mood banati hai.','Paani mein reflection observe karo.','Phir se milkar achha laga.','Aaj shoreline ki taraf ghoomna.'],['Lake aur coast ki scenery explore karo.','Photo Mode se ek view frame karo.'],'Waterfront detail'),
 role('desert-artisan','Stone artisan','chai',['#cbb18a','#a88a62','#ded0ad'],['Namaste! Main fictional sandstone artisan hoon.','Pathar ke arches aur sunlight ko dekho.','Jali ka shadow har samay badalta hai.','Phir mile, welcome.','Aaj court ke sandstone rang notice karo.'],['Sandstone ki arch aur relief detail dekho.','Photo Mode mein courtyard ko frame karo.'],'Sandstone craft'),
 role('desert-host','Courtyard host','curator',['#d5ba8b','#b69a79','#a7a17b'],['Namaste! Chhaon mein aaram karo.','Thandi hawa ke liye courtyard khula rakha hai.','Ghar ki jali se roshni filter hoti hai.','Welcome back!','Aaj alag shadow dekho.'],['Ghar ke architectural details observe karo.','Dhoop aur chhaon ke contrast ko dekho.'],'Climate and architecture'),
 role('cedar-market','Market guide','curator',['#687965','#a19e7e','#a27666'],['Namaste! Main fictional Cedar market guide hoon.','Market ki shelves aur packaging ka focal point dekho.','Product display mein hierarchy zaroori hai.','Phir mile, welcome.','Aaj ek local storefront dekho.'],['Real campaigns Work page mein milenge.','Cedar market ke paved footpath se explore karo.'],'Market storytelling'),
 role('cedar-commuter','Cedar commuter','post',['#81746b','#627e8a','#b6a68a'],['Namaste! Main fictional Cedar commuter hoon.','Yahan shehar ka safar connected roads par hota hai.','Station aur town ko footpath se explore karo.','Phir aaye, achha laga.','Aaj ek naya nazariya dekho.'],['Portfolio Work page par original designs dekho.','Connected roads aur station access dekho.'],'Connected travel'),
 role('cedar-park','Park keeper','chai',['#7d9169','#a88a65','#899c82'],['Sat Sri Akal! Main fictional park keeper hoon.','Pedon ke beech ka negative space dekho.','Natural shade aur texture design ko inspire karte hain.','Phir mile!','Aaj park ki roshni dekho.'],['Original creative portfolio se colours compare karo.','Park aur town ke footpaths par walk karo.'],'Green public spaces'),
 role('harvest-market','Harvest market keeper','curator',['#687965','#a19e7e','#a27666'],['Sat Sri Akal! Main fictional Harvest market keeper hoon.','Is mandi se gaon aur northern colony dono sadak se judte hain.','Grain Exchange ke display aur sign dekho.','Phir mile, welcome.','Aaj kheton se fresh produce aaya.'],['Market square aur kheton tak asli sadak par jao.','Food packaging ka visual hierarchy portfolio mein dekho.'],'Market and agriculture'),
 role('harvest-workshop','Village craftsman','chai',['#b29867','#979b75','#a77648'],['Sat Sri Akal! Main fictional gaon ka karigar hoon.','Yahan cycle repair, weaving aur carpenter ki dukaan hai.','Haath ke kaam ki texture design ko inspire karti hai.','Phir mile, welcome.','Aaj workshop wali gali dekho.'],['North residential loop se workshop tak walk karo.','Original portfolio mein material details compare karo.'],'Village craftsmanship'),
 role('harvest-resident','Harvest neighbour','post',['#889b99','#a39575','#b8ad8e'],['Sat Sri Akal ji! Main fictional Harvest neighbour hoon.','Yeh gaon ka shaant residential hissa hai.','Community green mein ped aur baithne ki jagah hai.','Phir milkar khushi hui.','Aaj gharon ke alag designs dekho.'],['Market aur village ki connected lanes explore karo.','Shade aur natural light observe karo.'],'Neighbourhood life'),
 role('woodland-cafe-host','Lake café host','curator',['#a68367','#719389','#d3c2a3'],['Welcome to Willow Bay! Main is lake village ki fictional café host hoon.','Lake ki roshni aur timber textures ko notice karo.','Pinewatch tak real road se ja sakte ho.','Phir mile, achha laga.','Aaj lake aur forest views compare karo.'],['Timber, warm light aur window framing observe karo.','Connected gravel lane se Pinewatch Ranger Station explore karo.'],'Lakeside hospitality'),
 role('forest-guard','Forest guard','photographer',['#647c55','#868d62','#ad9678'],['Sat Sri Akal! Main fictional forest guard hoon.','Wildlife ko shaanti se door se dekho.','Jaanwar ko chase karne ki zaroorat nahi.','Phir mile, achha laga.','Aaj wildlife journal try kar sakte ho.'],['Woodland observer ke paas virtual photo journal hai.','Forest paths par scenery enjoy karo.'],'Respectful observation')
]);
const profiles=new Map(RESIDENT_ROLES.map(o=>[o.key,o]));
// Only existing adult models are used: no fabricated child likeness or services.
const adultRoles=['student','office','farmer','elder','doctor','teacher','barista','dj','driver','delivery','fisherman','forest-guard'];
export function walkerIdentity(index,part=0){
 const profile=profiles.get(adultRoles[(index+part*3)%adultRoles.length]),look=(Math.floor(index/adultRoles.length)+part)%3;
 return {roleKey:profile.key,role:profile.title,name:profile.title,variant:profile.variant,clothing:profile.looks[look],project:profile.project,topic:profile.topic};
}
const validChoice=new Set(['work','city']),validState=new Set(['friendly','focused','reflective']);
const baseIds=new Set(RESIDENTS.map(r=>r.id));
const regionalId=id=>typeof id==='string'&&(/^regional-resident:-?\d{1,5}:-?\d{1,5}:[012]$/.test(id)||/^cedar-resident:(market|station|park)$/.test(id)||/^harvest-resident:(market|workshop|residential)$/.test(id)||/^(pinewatch-ranger|willow-host)$/.test(id));
const validKey=id=>typeof id==='string'&&(baseIds.has(id)||/^transit-walker-\d{1,3}-[01]$/.test(id)||regionalId(id));
const own=(o,k)=>Object.hasOwn(o,k);
const record=o=>o&&typeof o==='object'&&!Array.isArray(o);
export function validateResidentMemory(value){
 if(value===undefined)return {};
 if(!record(value)||Object.keys(value).length>96||Object.keys(value).filter(regionalId).length>24)return null;
 const out={};for(const [id,r] of Object.entries(value)){
  if(!validKey(id)||!record(r)||Object.keys(r).some(k=>!['visits','last','state'].includes(k))||!Number.isInteger(r.visits)||r.visits<1||r.visits>999||r.last!==null&&!validChoice.has(r.last)||!validState.has(r.state))return null;
  out[id]={visits:r.visits,last:r.last,state:r.state};
 }return out;
}
function memory(progress){let m=validateResidentMemory(progress.residentmemory);if(!m)m={};progress.residentmemory=m;return m}
function profileFor(resident){return profiles.get(resident.roleKey)||profiles.get(resident.id)||profiles.get('student')}
export function beginResidentConversation(resident,progress){
 if(!resident||!validKey(resident.id)||!record(progress))return null;
 const p=profileFor(resident),memoryMap=memory(progress);
 if(!own(memoryMap,resident.id)){
  const regional=Object.keys(memoryMap).filter(regionalId);
  if(regionalId(resident.id)&&regional.length>=24)delete memoryMap[regional[0]];
  if(Object.keys(memoryMap).length>=96&&regional.length)delete memoryMap[regional.find(id=>own(memoryMap,id))];
  if(Object.keys(memoryMap).length>=96)return null;
 }
 const old=memoryMap[resident.id],named=baseIds.has(resident.id),count=named?registerVisit(progress,resident.id):Math.min(999,(old?.visits||0)+1),state=old?.last==='work'?'focused':old?.last==='city'?'reflective':'friendly',last=old?.last??null;
 memoryMap[resident.id]={visits:count,last,state};
 const text=count===1?p.lines[0]:p.lines[1+((count-2)%4)],remember=last==='work'?'Pichhli baar humne creative work dekha tha. ':last==='city'?'Pichhli baar humne city explore ki thi. ':'';
 return {id:resident.id,name:resident.name||p.title,role:resident.role||p.title,caption:'GAME FICTION · Original AIR resident',greeting:count>1?'Phir milkar achha laga. ':'',text:remember+text,topic:p.topic,projectId:named?resident.project??null:p.project,visits:count,state,choices:[{id:'work',label:'Creative work ke baare mein batao'},{id:'city',label:'City explore karne ka idea do'}],profileKey:p.key};
}
export function answerResidentConversation(conversation,choice,progress){
 if(!conversation||!validKey(conversation.id)||!validChoice.has(choice)||!record(progress))return {ok:false};
 const m=memory(progress),r=m[conversation.id],p=profiles.get(conversation.profileKey);
 if(!r||r.visits!==conversation.visits||!p)return {ok:false};
 r.last=choice;r.state=choice==='work'?'focused':'reflective';
 return {ok:true,text:p.answer[choice==='work'?0:1],state:r.state};
}
export function buildResidentDialogue(doc,conversation,{project=null,onChoose=()=>({ok:false})}={}){
 const wrap=doc.createElement('div'),label=doc.createElement('small'),p=doc.createElement('p'),topic=doc.createElement('p'),response=doc.createElement('p');
 wrap.dataset.residentDialogue=conversation.id;label.textContent=conversation.caption+' · '+conversation.role;p.textContent=conversation.greeting+conversation.text;topic.textContent=conversation.topic+' · visit '+conversation.visits;response.setAttribute('role','status');response.setAttribute('aria-live','polite');wrap.append(label,p,topic);
 for(const c of conversation.choices){const b=doc.createElement('button');b.type='button';b.dataset.residentChoice=c.id;b.textContent=c.label;b.addEventListener('click',()=>{const result=onChoose(c.id);if(result?.ok){response.textContent=result.text;b.setAttribute('aria-pressed','true');for(const other of wrap.querySelectorAll('[data-resident-choice]'))if(other!==b)other.setAttribute('aria-pressed','false')}});b.setAttribute('aria-pressed','false');wrap.append(b)}
 wrap.append(response);if(project?.url){const a=doc.createElement('a');a.textContent='Open '+project.name+' case study';a.href=project.url;a.target='_blank';a.rel='noopener';wrap.append(a)}else{const a=doc.createElement('a');a.textContent='See actual career timeline';a.href='/about/';a.target='_blank';a.rel='noopener';wrap.append(a)}return wrap;
}
