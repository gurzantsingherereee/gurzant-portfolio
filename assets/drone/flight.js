export const DISTRICTS=[
 {id:'food',name:'Old Bazaar',x:0,z:-120,color:'#ffb76c',letter:'F',description:'Food campaigns, product pages and retail creative.'},
 {id:'beauty',name:'Lakefront',x:-330,z:-350,color:'#ff9cba',letter:'B',description:'Beauty art direction, skincare and product stories.'},
 {id:'tech',name:'Downtown',x:340,z:-420,color:'#75dcf8',letter:'T',description:'Product visualization, electronics, appliances and brand systems.'},
 {id:'drinks',name:'Night District',x:-510,z:-910,color:'#c7a1ff',letter:'N',description:'Beverage creative and visual identities.'},
 {id:'studio',name:'Creative Quarter',x:480,z:-980,color:'#a4e8bf',letter:'C',description:'Motion, digital products and studio experiments.'},
 {id:'village',name:'Punjab Village',x:-690,z:-1510,color:'#f2d355',letter:'P',description:'An original Punjabi-inspired village, not a client case study.'}
];
export const CONTACT={id:'contact',name:'Hill Viewpoint',x:600,z:-1500,color:'#ff682e',letter:'H',description:'Sunset deck · Creative collaborations and new projects.'};
export const LAUNCH={id:'launch',name:'Launch pad',x:0,z:5,color:'#ff682e',letter:'L',description:'AIR departure pad'};
export const PAD=DISTRICTS[0];
export const LIMITS={x:810,near:50,far:-1800,low:2.6,high:44};
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const forwardVector=yaw=>({x:-Math.sin(yaw),z:-Math.cos(yaw)});
export const rightVector=yaw=>({x:Math.cos(yaw),z:-Math.sin(yaw)});
export function headingToward(s,p){return Math.atan2(-(p.x-s.x),-(p.z-s.z))}
export const smoothAngle=(a,b,t)=>a+wrapAngle(b-a)*t;
export function freshFlight(){return {x:LAUNCH.x,z:LAUNCH.z,y:4.4,vx:0,vz:0,vy:0,height:4.4,roll:0,pitch:0,yaw:0}}
export const distanceToPad=(s,p=PAD)=>Math.hypot(s.x-p.x,s.z-p.z);
export const canLand=(s,p=PAD)=>distanceToPad(s,p)<5.0;
export function nearestPad(s,available=DISTRICTS){return available.reduce((a,b)=>distanceToPad(s,a)<distanceToPad(s,b)?a:b)}
export function advance(s,input,dt){
 dt=clamp(dt,0,.13);
 s.yaw=(s.yaw||0)+(input.turn||0)*dt*1.95+(input.swipeYaw||0);
 const f=forwardVector(s.yaw),r=rightVector(s.yaw),x=input.forward!==undefined?f.x*input.forward+r.x*(input.strafe||0):(input.x||0),z=input.forward!==undefined?f.z*input.forward+r.z*(input.strafe||0):(input.z||0);
 const len=Math.max(1,Math.hypot(x,z)),blend=1-Math.exp(-4.7*dt),speed=input.speed||14;
 s.vx+=(x/len*speed-s.vx)*blend;s.vz+=(z/len*speed-s.vz)*blend;
 s.height=clamp(s.height+(input.height||0)*dt*4,LIMITS.low,LIMITS.high);
 s.x=clamp(s.x+s.vx*dt,-LIMITS.x,LIMITS.x);s.z=clamp(s.z+s.vz*dt,LIMITS.far,LIMITS.near);s.y+=(s.height-s.y)*blend;
 if(Math.abs(s.x)===LIMITS.x)s.vx*=-.16;
 if([LIMITS.far,LIMITS.near].includes(s.z))s.vz*=-.16;
 const strafe=s.vx*r.x+s.vz*r.z,forward=s.vx*f.x+s.vz*f.z;s.roll+=(-strafe*.012+(input.turn||0)*.13-s.roll)*blend;s.pitch+=(-forward*.014-s.pitch)*blend;return s;
}
export function routeInput(s,p){const d=distanceToPad(s,p);return {x:(p.x-s.x)/Math.max(d,1),z:(p.z-s.z)/Math.max(d,1),height:0,speed:Math.min(42,d*2.4)}}
export const CAMERA_MODES=['Follow','Close','First person'];
export function nextCamera(mode){return (mode+1)%CAMERA_MODES.length}
export function cameraPose(s,mode,lookYaw=0,lookPitch=0){
 const yaw=(s.yaw||0)+lookYaw,f=forwardVector(yaw);
 if(mode===2)return {position:[s.x+f.x*.52,s.y+.34,s.z+f.z*.52],target:[s.x+f.x*18,s.y+Math.tan(lookPitch)*10,s.z+f.z*18]};
 const back=mode===1?3.5:5.9,rise=mode===1?1.0:1.7;
 return {position:[s.x-f.x*back,s.y+rise+Math.sin(lookPitch)*back,s.z-f.z*back],target:[s.x+f.x*5.5,s.y+.22+Math.sin(lookPitch)*4,s.z+f.z*5.5]};
}
export function sweepPose(s,t){const x=clamp(t/5,0,1),a=x*Math.PI*.76;return {position:[s.x+Math.sin(a)*33,s.y+22-10*x,s.z+31*Math.cos(a)-72*x],target:[s.x,s.y*.4,s.z-100*x-14]}}
export const ROAD_LINKS=[[LAUNCH,PAD],[PAD,DISTRICTS[1]],[PAD,DISTRICTS[2]],[DISTRICTS[1],DISTRICTS[3]],[DISTRICTS[2],DISTRICTS[4]],[DISTRICTS[3],DISTRICTS[4]],[DISTRICTS[3],DISTRICTS[5]],[DISTRICTS[4],CONTACT],[DISTRICTS[5],CONTACT]];
export function zoneNear(s,range=70){const p=nearestPad(s,[LAUNCH,...DISTRICTS,CONTACT]);return distanceToPad(s,p)<=range?p:null}
