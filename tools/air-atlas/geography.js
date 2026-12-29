// Reference plate in the author's map coordinates, projected into a fictional
// 2000 x 1125 km local grid. X east, Z south. Not a geodetic projection.
export const W=2000,H=1125,S=2000/1300,kmX=x=>(x-100)*S,kmZ=z=>(z-80)*S;
export const sites=[
 ["Capital Metro District",966,455,"Central rail terminal",18500000,100],
 ["The Grand Mansion Estate",1076,254,"Ridge landing pad",120,0],
 ["Great Central Woodland Reserve",969,165,"Woodland survey",1800000,0],
 ["Tech & Commerce Hub",1119,361,"Drone sky-port",3800000,49],
 ["Eastern Coastal Terminal & Metro",1261,510,"Deepwater docks",11400000,68],
 ["Southern Forest & Coast",1110,697,"Coastal survey",4400000,0],
 ["Riverfront Market & Port",915,677,"Delta freight",380000,34],
 ["Central Agricultural Basin",695,404,"Crop survey",5800000,0],
 ["Central Harvest Market Town",729,550,"Grain silos",1100000,26],
 ["Riverside Trade Metro",470,673,"River docks",2500000,37],
 ["West Coast Port & Hub",276,607,"Freight terminal",4600000,49],
 ["Western Coast Territory",219,350,"Golden Sands",7500000,38],
 ["Ancient Whispering Forest",399,365,"Old-growth survey",350000,0],
 ["Forest Trade Bazaar",586,340,"Trading post",320000,20],
 ["Dense Primeval Boreal Forest",422,189,"Boreal pass",1200000,0],
 ["Northern Forest District",744,137,"Fire lookout",2100000,0],
 ["Grand Trade Bazaar",781,214,"Market crossing",398000,25],
 ["West Valley Farmlands",364,554,"Orchard survey",null,0],
 ["River Delta Crop Lands",655,631,"Irrigation channels",null,0],
 ["Southern Canopy Rainforest",771,735,"Canopy survey",null,0],
 ["Deepwood Wilderness",1057,621,"Woodland survey",null,0],
 ["Coral Haven Beach",1238,638,"Coastal survey",null,0],
 ["Sunset Surf Beach",1201,422,"Eastern shore",null,0],
 ["Golden Sands Beach",197,329,"Western shore",null,0]
].map(([name,u,v,role,pop,r],i)=>({name,u,v,role,pop,r,i,x:kmX(u),z:kmZ(v)}));
export const rail=[
 [[276,607],[348,635],[467,625],[529,612],[590,571],[729,550],[815,526],[966,455],[1021,484],[1110,521],[1199,520],[1261,510]],
 [[966,455],[910,367],[843,310],[781,214],[706,180],[655,148],[626,96]],
 [[966,455],[940,556],[888,611],[915,677],[831,715],[771,735]],
 [[276,607],[212,521],[205,415],[219,350],[197,285],[137,241],[157,165],[114,103]]
];
export const rivers=[
 [[404,95],[557,125],[670,177],[744,201],[798,240],[825,297],[862,345],[871,375],[927,423],[967,472],[944,523],[884,555],[831,599],[850,642],[897,698],[891,813]],
 [[171,212],[241,232],[289,294],[315,403],[425,443],[544,477],[561,530],[510,580],[490,632],[543,670],[643,702],[711,820]],
 [[831,599],[785,648],[789,700],[770,760],[756,818]],[[831,599],[828,679],[864,770]],
 [[510,580],[467,615],[425,657],[443,763]],[[167,212],[162,144],[250,128],[404,95]]
];
export const coast=[[100,80],[1192,80],[1188,98],[1132,195],[1159,238],[1120,283],[1167,324],[1151,366],[1184,398],[1228,421],[1273,391],[1311,406],[1358,351],[1376,376],[1350,422],[1391,466],[1400,486],[1383,498],[1361,486],[1305,511],[1297,568],[1343,586],[1311,604],[1326,657],[1265,603],[1242,651],[1188,684],[1163,750],[1101,719],[1057,757],[973,737],[926,705],[862,760],[769,797],[697,755],[640,708],[577,751],[511,703],[420,721],[393,683],[336,706],[243,740],[220,769],[263,641],[196,555],[127,495],[205,432],[201,361],[195,301],[122,248],[140,184],[125,139]];
const clamp=(t)=>Math.max(0,Math.min(1,t)),smooth=t=>t*t*(3-2*t);
export function rand(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
const rng=rand(31),noise=Float32Array.from({length:65536},()=>rng());
function n(x,y){let i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j),a=(i+j*256)&65535;return ((1-u)*noise[a]+u*noise[(a+1)&65535])*(1-v)+v*((1-u)*noise[(a+256)&65535]+u*noise[(a+257)&65535])}
export function surface(){
 const nx=2017,nz=1135;
 function canvas(){let c=document.createElement('canvas');c.width=nx;c.height=nz;return c.getContext('2d',{willReadFrequently:true})}
 const m=canvas(),p=canvas(),out=canvas(),seed=rand(275);
 function grid(c){c.setTransform((nx-1)/1300,0,0,(nz-1)/(H/S),-100*(nx-1)/1300,-80*(nz-1)/(H/S))}
 function line(c,pts,color,w,fill=false){c.beginPath();c.lineJoin='round';c.lineCap='round';for(let [x,y] of pts)c.lineTo(x,y);if(fill){c.closePath();c.fillStyle=color;c.fill()}else{c.lineWidth=w;c.strokeStyle=color;c.stroke()}}
 grid(m);line(m,coast,'white',1,true);
 const shape=m.getImageData(0,0,nx,nz).data;
 for(let [i,r] of rivers.entries())line(m,r,'#000',i<2?7:4);
 const land=m.getImageData(0,0,nx,nz).data;
 grid(p);
 for(let i=0;i<2;i++){
  p.save();p.translate(i?403:688,i?584:479);p.rotate(i?.19:-.28);
  for(let x=-250;x<=240;x+=13)for(let y=-265;y<=281;y+=9){
   if((x/(i?147:192))**2+(y/(i?119:235))**2>1+seed()*.3)continue;
   p.fillStyle=['#9eaa52','#85a353','#c6b758','#edc76c','#70984e','#caa761','#b2b15d','#84934c'][Math.floor(seed()*8)];
   p.fillRect(x,y,12.5,8.6);
  }p.restore()
 }
 const farms=p.getImageData(0,0,nx,nz).data;
 const pixels=out.createImageData(nx,nz),colors=pixels.data,h=new Float32Array(nx*nz);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const k=j*nx+i,x=i*W/(nx-1),z=j*H/(nz-1),f=n(x*.031,z*.031),d=n(x*.105,z*.105),b=n(x*.006,z*.006),a=n(x*.011,z*.011);
  const xx=Math.max(0,Math.min(nx-1,i+Math.round((f-.5)*7+(d-.5)*3))),zz=Math.max(0,Math.min(nz-1,j+Math.round((d-.5)*4+(f-.5)*7)));
  const pos=(zz*nx+xx)*4,off=k*4,sea=shape[pos+3]<128,water=sea||land[pos]<125;
  const peak=clamp(1.15-z/435+.6*(b-.5)),ridge=1-Math.abs(2*a-1);
  let v=water?-1:.1+(.25*f+.13*d+.54*b+peak*(1.85*ridge+.6*f+1.05*b)**2)*(farms[off+3]?.18:1);
  h[k]=v;
  const l=seed()*18+f*34+a*21;
  let r,g,bl;
  if(water){r=sea?17:33;g=sea?76+17*b:129;bl=sea?100+22*b:152}
  else if(farms[off+3]){r=farms[off];g=farms[off+1];bl=farms[off+2]}
  else {r=25+l;g=67+l;bl=42+l*.56;if(v>4){r+=v*9;g+=v*5;bl+=v*11}}
  colors[off]=r;colors[off+1]=g;colors[off+2]=bl;colors[off+3]=255
 }
 // A separable low-pass pass forms beach shelves and continuous river banks.
 const tmp=new Float32Array(h.length);
 for(let pass=0;pass<3;pass++){
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){let k=j*nx+i;tmp[k]=(h[k-(i>0)]+2*h[k]+h[k+(i<nx-1)])*.25}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){let k=j*nx+i;h[k]=(tmp[k-(j>0?nx:0)]+2*tmp[k]+tmp[k+(j<nz-1?nx:0)])*.25}
 }
 for(const s of sites)if(s.r||s.i===1){
  let r=s.r||8,base=s.i===1?3.4:.21;
  for(let j=Math.max(0,Math.floor(s.z-r*2));j<Math.min(nz,s.z+r*2+12);j++)for(let i=Math.max(0,Math.floor(s.x-r*2));i<Math.min(nx,s.x+r*2+20);i++){
   const q=Math.hypot(i*W/(nx-1)-s.x,j*H/(nz-1)-s.z)/(r*S),k=j*nx+i;
   if(q<1.16&&h[k]>-.55)h[k]+=(base-h[k])*smooth(clamp((1.16-q)*3.6));
  }
 }
 for(let k=0;k<h.length;k++){
  if(h[k]>-.45&&h[k]<.036){colors.set([202,189,143],4*k)}
  if(h[k]<=-.45&&k>nx*8&&k<h.length-nx*8&&(h[k+nx*7]>0||h[k-nx*7]>0||h[k+7]>0||h[k-7]>0))colors.set([40,138,147],4*k);
 }
 out.putImageData(pixels,0,0);grid(out);
 for(let s of sites.filter(s=>s.r)){
  out.save();out.translate(s.u,s.v);
  out.beginPath();out.arc(0,0,s.r,0,2*Math.PI);out.clip();
  for(let i=-s.r;i<s.r;i+=3)for(let j=-s.r;j<s.r;j+=3){
   if(seed()<.14)continue;
   out.fillStyle=['#8a8d83','#999885','#b8ac8f','#969d93','#8e8e78'][Math.floor(seed()*5)];out.fillRect(i,j,2.65,2.65)
  }
  for(let i=9;i<s.r;i+=12){out.beginPath();out.arc(0,0,i,0,Math.PI*2);out.strokeStyle='#ded6b9';out.lineWidth=1.25;out.stroke()}
  for(let i=0;i<16;i++){out.rotate(Math.PI/8);line(out,[[0,0],[s.r,0]],'#e7d9bc',1.3)}
  out.restore()
 }
 for(const r of rail){line(out,r,'#262f2e',3);line(out,r,'#d8d3bc',1.4);line(out,r,'#343936',.55)}
 function height(x,z){
   const u=clamp(x/W)*(nx-1),v=clamp(z/H)*(nz-1),i=Math.min(nx-2,Math.floor(u)),j=Math.min(nz-2,Math.floor(v)),k=j*nx+i;
   return (h[k]*(i+1-u)+h[k+1]*(u-i))*(j+1-v)+(h[k+nx]*(i+1-u)+h[k+nx+1]*(u-i))*(v-j)
 }
 // Coarse vegetation mask stays separate from the cartographic paint.
 function woodland(x,z){
   if(x<0||z<0||x>W||z>H)return false;
   const k=Math.round(x*(nx-1)/W)+nx*Math.round(z*(nz-1)/H);
   return h[k]>.07&&h[k]<5.7&&!farms[k*4+3]&&!sites.some(s=>(s.r||s.i===1)&&Math.hypot(x-s.x,z-s.z)<(s.r?s.r*S:10))
 }
 return {canvas:out.canvas,h,nx,nz,height,woodland};
}
