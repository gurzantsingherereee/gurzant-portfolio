export const DISTRICTS=[
 {id:'food',name:'Food',x:0,z:-27,color:'#ffb76c',letter:'F',description:'Food campaigns, product pages and retail creative.'},
 {id:'beauty',name:'Beauty',x:-36,z:-29,color:'#ff9cba',letter:'B',description:'Beauty art direction, skincare and product stories.'},
 {id:'tech',name:'Home & tech',x:36,z:-29,color:'#75dcf8',letter:'H',description:'Product visualization, electronics, appliances and brand systems.'},
 {id:'drinks',name:'Drinks & identity',x:-22,z:-70,color:'#c7a1ff',letter:'D',description:'Beverage creative and visual identities.'},
 {id:'studio',name:'Studio',x:22,z:-70,color:'#a4e8bf',letter:'S',description:'Motion, digital products and studio experiments.'}
];
export const CONTACT={id:'contact',name:"Let's talk",x:0,z:5,color:'#ff682e',letter:'✦',description:'Creative collaborations and new projects.'};
export const PAD=DISTRICTS[0];
export const LIMITS={x:59,near:18,far:-91,low:7,high:23};
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function freshFlight(){return {x:0,z:5,y:7,vx:0,vz:0,vy:0,height:8,roll:0,pitch:0}}
export const distanceToPad=(s,p=PAD)=>Math.hypot(s.x-p.x,s.z-p.z);
export const canLand=(s,p=PAD)=>distanceToPad(s,p)<5.0;
export function nearestPad(s,available=DISTRICTS){return available.reduce((a,b)=>distanceToPad(s,a)<distanceToPad(s,b)?a:b)}
export function advance(s,input,dt){
 dt=clamp(dt,0,.13);
 const len=Math.max(1,Math.hypot(input.x,input.z)),blend=1-Math.exp(-4.7*dt),speed=input.speed||14;
 s.vx+=(input.x/len*speed-s.vx)*blend;s.vz+=(input.z/len*speed-s.vz)*blend;
 s.height=clamp(s.height+input.height*dt*5,LIMITS.low,LIMITS.high);
 s.x=clamp(s.x+s.vx*dt,-LIMITS.x,LIMITS.x);s.z=clamp(s.z+s.vz*dt,LIMITS.far,LIMITS.near);
 s.y+=(s.height-s.y)*blend;
 if(Math.abs(s.x)===LIMITS.x)s.vx=0;
 if([LIMITS.far,LIMITS.near].includes(s.z))s.vz=0;
 s.roll+=(-s.vx*.018-s.roll)*blend;s.pitch+=(s.vz*.018-s.pitch)*blend;return s;
}
export function routeInput(s,p){const d=distanceToPad(s,p);return {x:(p.x-s.x)/Math.max(d,1),z:(p.z-s.z)/Math.max(d,1),height:0,speed:Math.min(22,d*2.4)}}
