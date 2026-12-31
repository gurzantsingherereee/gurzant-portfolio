// Surveyed physical mountain spring, descending into the retained north river.
// Coordinates are authored world metres; widths are z-axis half-widths.
// Water grade is piecewise-linear and monotone, reaching the existing river
// level well before the confluence. No independent fake lake sheet.
export const TRIBUTARY_SECTIONS=Object.freeze([
 [268,-450,0,25.5],[271,-450,6.5,25.5],[277,-450,10,25.5],[283,-450,10,25.5],
 [289,-451,6.0,25.5],[290,-452,5.5,25.5],[296,-455.18,5.32,20.5],[307,-461,5,18.3],
 [320,-470,4.5,12.1],[340,-476,4,6.2],[367,-475,4,1.5],
 [397,-464,4.5,.65],[410,-459,4.84,-.04],[416,-456.7,5,-.04],[434,-450.5,6,-.04]
]);
export const TRIBUTARY_JOIN_X=410,TRIBUTARY_CLIP_PAD=10;
export const TRIBUTARY_BOUNDS=Object.freeze({minX:260,maxX:442,minZ:-499,maxZ:-425});
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function tributarySection(x){
 const p=TRIBUTARY_SECTIONS;let j=1;while(j<p.length-1&&p[j][0]<x)j++;
 const a=p[j-1],b=p[j],t=clamp((x-a[0])/(b[0]-a[0]),0,1);
 return [x,lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3],b[3],t)];
}
export const tributaryLevel=x=>tributarySection(x)[3];
const polygon=[...TRIBUTARY_SECTIONS.map(([x,z,w])=>[x,z-w]),...TRIBUTARY_SECTIONS.slice().reverse().map(([x,z,w])=>[x,z+w])];
export function tributaryDistance(x,z){
 // Distance subtraction only in a truly local corridor. Distant terrain,
 // road planning and old lane-cache fingerprints remain exactly unchanged.
 if(x<248||x>454||z<-510||z>-416)return Infinity;
 let inside=false,best=Infinity;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const a=polygon[j],b=polygon[i],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz;
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  const t=l2?clamp(((x-a[0])*dx+(z-a[1])*dz)/l2,0,1):0;
  best=Math.min(best,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));
 }
 return inside?-best:best;
}
export const tributaryScope=(x,z,pad=0)=>x>=TRIBUTARY_BOUNDS.minX-pad&&x<=TRIBUTARY_BOUNDS.maxX+pad&&z>=TRIBUTARY_BOUNDS.minZ-pad&&z<=TRIBUTARY_BOUNDS.maxZ+pad;
export function tributaryGeometrySections(){
 const p=[[260,-450,0,25.5],...TRIBUTARY_SECTIONS.filter(q=>q[0]<=TRIBUTARY_JOIN_X)];
 // End cap lies in the natural high dry rim; the terminal x416 slice is
 // the common physical plane with the main river and must not have a cap.
 return p;
}
