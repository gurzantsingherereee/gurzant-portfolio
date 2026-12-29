// District-local layout in metres. Kit façades face +Z, drone approaches along -Z.
const houses=[],props=[],signs=[];
const names=[
 ['चाय और लस्सी','ਚਾਹ ਤੇ ਲੱਸੀ','CHAI & LASSI'],
 ['पुरानी मिठाई','ਪੁਰਾਣੀ ਮਿਠਾਈ','MITHAI'],
 ['नमकीन भंडार','ਨਮਕੀਨ ਭੰਡਾਰ','NAMKEEN'],
 ['किराना दुकान','ਕਿਰਾਣਾ ਦੁਕਾਨ','KIRANA'],
 ['गरम समोसे','ਗਰਮ ਸਮੋਸੇ','SAMOSA'],
 ['फूल और फल','ਫੁੱਲ ਤੇ ਫਲ','FRUIT'],
 ['पंजाबी कपड़ा','ਪੰਜਾਬੀ ਕੱਪੜਾ','TEXTILES'],
 ['मसाला बाजार','ਮਸਾਲਾ ਬਜ਼ਾਰ','SPICES'],
 ['कुल्फी ठेला','ਕੁਲਫ਼ੀ ਠੇਲਾ','KULFI'],
 ['ताज़ा सब्ज़ी','ਤਾਜ਼ੀ ਸਬਜ਼ੀ','SABZI'],
 ['हलवाई','ਹਲਵਾਈ','HALWAI']
];
for(const side of [-1,1]){
 for(let i=0;i<12;i++){
  const z=50.1-i*9.10+(side===1?.21:0),x=side*(12.25+(i%3===0?.12:0)),yaw=side===-1?Math.PI/2:-Math.PI/2;
  const model=['House_2','House_3','House_4'][(i*2+(side===1?1:0))%3];
  houses.push({model,x,y:0,z,yaw,scale:1});
  const board=names[(i+(side===1?4:0))%names.length];
  signs.push({x:x-side*3.56,y:2.89,z,yaw,primary:i%2?board[0]:board[1],secondary:board[2],color:['#704835','#35584d','#826340','#764139'][i%4]});
  if(i%3===1){props.push({model:'MarketStall',x:side*8.03,y:.14,z:z+2.62,yaw,scale:.92});props.push({model:'Crates',x:side*7.6,y:.14,z:z+4.05,yaw,scale:.9})}
  if(i%4===2)props.push({model:'TeaCart',x:side*7.60,y:.14,z:z-2.65,yaw,scale:.92});
  if(i%3===0)props.push({model:i%2?'ScooterRed':'ScooterBlue',x:side*6.90,y:.04,z:z+1.2,yaw:side*.25,scale:1});
  if(i%4===1)props.push({model:'Sacks',x:side*8.45,y:.14,z:z-2.9,yaw,scale:.82});
  if(i%3===0)props.push({model:'StreetLamp',x:side*7.30,y:.14,z:z-4.25,yaw,scale:1});
  if(i%5===3)props.push({model:'Tree',x:side*7.55,y:.14,z:z+3.55+(side===-1&&i===8?2.65:0),yaw,scale:.93});
 }
 // Receding back frontage and narrow side alleys continue the view from above; all are commissioned modules.
 for(let i=0;i<6;i++){
  houses.push({model:['House_3','House_4','House_2'][(i+(side===1?2:0))%3],x:side*25.5,y:0,z:42-i*17,yaw:side===-1?Math.PI/2:-Math.PI/2,scale:1.03});
  props.push({model:'Tree',x:side*(21+(i%2)*.9),y:.12,z:41-i*17,yaw:side,scale:1.18});
 }
}
props.push({model:'Rickshaw',x:-5.88,y:0,z:33,yaw:.11,scale:1},{model:'Rickshaw',x:5.92,y:0,z:-31,yaw:Math.PI-.21,scale:1});

// Actual extents measured from the checked-in street-props GLB. A pole/canopy is
// not a solid full-height box at head level; retain separate pedestrian extents.
export const BAZAAR_PROP_EXTENTS=Object.freeze({
 MarketStall:[[-1.56,.05,-.82],[1.56,2.85,.965]],TeaCart:[[-1.17,.001,-.61],[1.565,2.34,.725]],
 Crates:[[-.765,.005,-.45],[.785,1.073,.353]],Sacks:[[-.601,0,-.487],[.61,.785,.507]],
 ScooterRed:[[-.555,.01,-1.07],[.555,1.617,1.06]],ScooterBlue:[[-.555,.01,-1.07],[.555,1.617,1.06]],
 Rickshaw:[[-.856,.01,-1.37],[.856,2.19,1.44]],StreetLamp:[[-.20,0,-.28],[.947,4.763,.28]],
 Tree:[[-1.797,0,-1.783],[1.893,4.81,1.783]]
});
const WALK_EXTENTS={StreetLamp:[[-.20,0,-.20],[.20,4.763,.20]],Tree:[[-.94,0,-.94],[.94,4.81,.94]]};
export function bazaarPropEnvelope(p,walk=false){
 const [a,b]=walk&&WALK_EXTENTS[p.model]||BAZAAR_PROP_EXTENTS[p.model],s=p.scale||1,c=Math.cos(p.yaw||0),n=Math.sin(p.yaw||0);
 const pts=[[a[0],a[2]],[b[0],a[2]],[b[0],b[2]],[a[0],b[2]]].map(([x,z])=>({x:p.x+s*(x*c+z*n),z:p.z+s*(-x*n+z*c)}));
 return {minX:Math.min(...pts.map(v=>v.x)),maxX:Math.max(...pts.map(v=>v.x)),minY:p.y+a[1]*s,maxY:p.y+b[1]*s,minZ:Math.min(...pts.map(v=>v.z)),maxZ:Math.max(...pts.map(v=>v.z)),corners:pts};
}
const overlap=(a,b,g=.10)=>a.minX<b.maxX+g&&a.maxX>b.minX-g&&a.minZ<b.maxZ+g&&a.maxZ>b.minZ-g;
export const BAZAAR_WALK_BAND=Object.freeze({inner:6.29,outer:7.24,center:6.77});
export const BAZAAR_PARK_BAND=Object.freeze({inner:4.40,outer:6.225});
// Dense street, but preserve the real 12.45m road's two moving lanes, the
// continuous 0.95m clear sidewalk strip, and both 2.3m zebra approaches.
function arrangeBazaarProps(input){
 const result=[],bounds=[],rank=p=>p.model==='Tree'?0:p.model==='Rickshaw'?1:p.model.startsWith('Scooter')?2:p.model==='MarketStall'?3:p.model==='TeaCart'?4:p.model==='StreetLamp'?5:6;
 const sorted=input.map((p,i)=>({...p,order:i})).sort((a,b)=>rank(a)-rank(b)||a.order-b.order);
 for(const src of sorted){
  const side=Math.sign(src.x),p={...src};let inner,outer;
  if(src.model==='Tree'){
   // Existing back-courtyard trees remain there; move the four front planters
   // behind the building row instead of leaving a 1.8m planter in a 2.12m walk.
   if(Math.abs(src.x)<10){p.x=side*18.9;p.scale=.69;p.y=-.02}
   else {p.y=Math.abs(Math.abs(p.x)-21.5)<=1.6?.012:-.02;}
  }else if(src.model==='Rickshaw'||src.model.startsWith('Scooter')){
   p.x=side*(src.model==='Rickshaw'?5.30:5.54);p.y=-.006;p.yaw=src.yaw>Math.PI/2?Math.PI:0;p.parking=true;
   ({inner,outer}=BAZAAR_PARK_BAND);
  }else{
   p.x=side*({MarketStall:7.94,TeaCart:7.94,StreetLamp:8.13,Crates:7.98,Sacks:7.98}[src.model]||7.98);
   p.scale=({MarketStall:.70,TeaCart:.78,StreetLamp:1,Crates:.82,Sacks:.82}[src.model]||src.scale);
   if(p.model==='StreetLamp')p.yaw=side>0?Math.PI:0;
   p.y=.129-BAZAAR_PROP_EXTENTS[p.model][0][1]*p.scale;
   inner=BAZAAR_WALK_BAND.outer;outer=8.60;
  }
  const shifts=[0];for(let k=1;k<=15;k++)shifts.push(k*.45,-k*.45);
  let picked=null;
  for(const shift of shifts){
   const q={...p,z:src.z+shift},b=bazaarPropEnvelope(q,true),full=bazaarPropEnvelope(q);
   const near=Math.min(Math.abs(b.minX),Math.abs(b.maxX)),far=Math.max(Math.abs(b.minX),Math.abs(b.maxX));
   if(b.minZ<-55.5||b.maxZ>55.5)continue;
   if(inner!=null&&(near<inner-.005||far>outer+.005))continue;
   if(Math.abs(q.x)<10&&[-42,42].some(z=>b.minZ<z+2.0&&b.maxZ>z-2.0))continue;
   if(bounds.some(v=>overlap(v.b,b,.12)||overlap(v.full,full,.04)))continue;
   // Courtyard planters must not intersect the actual frontage or back-row
   // building bodies. Existing trees occupy the 21m-side alley clearance.
   if(src.model==='Tree'&&Math.abs(src.x)<10&&(near<16.5||far>20.05))continue;
   picked={q,b,full};break;
  }
  if(!picked)throw Error('No clear Old Bazaar furnishing slot: '+src.model+' '+src.order);
  result.push(picked.q);bounds.push(picked);
 }
 return result.sort((a,b)=>a.order-b.order).map(({order,...p})=>p);
}

export const OLD_BAZAAR_LAYOUT=Object.freeze({houses,props:arrangeBazaarProps(props),signs,streetWidth:12.4,width:100,length:120});
export const OLD_BAZAAR_COLLIDERS=Object.freeze([...houses.map(h=>{
 const s=h.scale||1,roof={House_2:7.86,House_3:10.51,House_4:13.16}[h.model]*s;
 // The awning projects 1.83m inward; keep a conservative whole-building envelope, centre lane remains unobstructed.
 const toward=Math.sign(h.x),minX=toward>0?h.x-5.15*s:h.x-3.36*s,maxX=toward>0?h.x+3.36*s:h.x+5.15*s;
 return {minX,maxX,minY:0,maxY:roof,minZ:h.z-4.5*s,maxZ:h.z+4.5*s};
}),{minX:-7,maxX:7,minY:11.175,maxY:13.225,minZ:55.84,maxZ:56.16},...[-1,1].map(side=>({minX:side*7.05-.18,maxX:side*7.05+.18,minY:0,maxY:12.15,minZ:55.82,maxZ:56.18}))]);
