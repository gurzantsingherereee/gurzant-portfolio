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
export const OLD_BAZAAR_LAYOUT=Object.freeze({houses,props,signs,streetWidth:12.4,width:100,length:120});
export const OLD_BAZAAR_COLLIDERS=Object.freeze([...houses.map(h=>{
 const s=h.scale||1,roof={House_2:7.86,House_3:10.51,House_4:13.16}[h.model]*s;
 // The awning projects 1.83m inward; keep a conservative whole-building envelope, centre lane remains unobstructed.
 const toward=Math.sign(h.x),minX=toward>0?h.x-5.15*s:h.x-3.36*s,maxX=toward>0?h.x+3.36*s:h.x+5.15*s;
 return {minX,maxX,minY:0,maxY:roof,minZ:h.z-4.5*s,maxZ:h.z+4.5*s};
}),{minX:-7,maxX:7,minY:11.175,maxY:13.225,minZ:55.84,maxZ:56.16},...[-1,1].map(side=>({minX:side*7.05-.18,maxX:side*7.05+.18,minY:0,maxY:12.15,minZ:55.82,maxZ:56.18}))]);
