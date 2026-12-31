// Inactive engineering candidate joining the actual Cedar eastern source
// to the already-running Sandstone–East Reach guideway. No public route is
// activated by building this plan, and no existing line or asset is changed.
import {sampleCountryRailRows as at} from './east-rail-corridor.js';
import {raisedApproach} from './sandstone-east-through.js';
import {makeMultiStopSchedule} from './multi-stop-rail.js';
const EPS=1e-6,SPACE=10.75,HALF=5.05,WIDTH=1.17,HEIGHT=2.66,LANE=3.2;
export const NATIONAL_EAST_COACH_SPACING=SPACE;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),side=(p,o)=>({x:p.x+p.dz*o,z:p.z-p.dx*o,y:p.y}),hit=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
export function planCedarSandstoneNational(network,{profile,roadSample,solidBounds=[],nearObstacles=()=>[],debug=[]}={}){
 const fail=(reason,data={})=>{debug.push({reason,...data});return null},cedar=network.cedarThrough?.plan,eastern=network.sandstoneEastThrough,west=cedar?.east?.plan,east=eastern?.plan;
 if(cedar?.longConsist?.coachCount!==3||west?.stations.length!==2||east?.stations.length!==4||west.stations[1].id!=='rail-east-country-railhead'||east.stations[0].id!=='rail-east-country-onward')return fail('exact source lines absent');
 const a=west.rows.at(-1),b=east.rows[0],D=dist(a,b),dx=b.x-a.x,dz=b.z-a.z;
 if(Math.abs(D-100)>.005||Math.hypot(a.dx-b.dx,a.dz-b.dz)>.0001||Math.abs(b.y-a.y-6.31782475994839)>.005)return fail('existing endpoint geometry changed',{a,b,D});
 const local=solidBounds.filter(b=>b.maxX>1300&&b.minX<2400&&b.maxZ>-950&&b.minZ<400),other=network.lines.filter(l=>l!==cedar.west&&l!==cedar.east&&l!==eastern),sourceRows=west.rows,raised=sourceRows.map(p=>({...p})),lev=a.y+2.5,limit=.045;
 for(let i=raised.length-1;i>=0;i--){const p=raised[i],d=a.d-p.d;if(d<=34)p.y=Math.max(p.y,lev);else p.y=Math.max(p.y,lev-(d-34)*limit);if(i<raised.length-1)p.y=Math.max(p.y,raised[i+1].y-limit*(raised[i+1].d-p.d));}
 let changed=0,firstLift=null,maxRaise=0,maxGrade=0,maxSupport=0,minClear=Infinity,probes=0;
 function probe(p){for(const o of [-5.8,-3.92,0,3.92,5.8]){const q=side(p,o),ground=profile.heightAt(q.x,q.z);probes++;if(!Number.isFinite(ground)||profile.waterAt(q.x,q.z,.35)||roadSample(q.x,q.z)||local.some(b=>hit(b,q.x,q.z,.3))||other.some(l=>l.reserve(q.x,q.z,.25))||nearObstacles(q.x,q.z,.3).some(b=>hit(b,q.x,q.z,.3)))return fail('retained road/ground/solid envelope',{p,q,ground});minClear=Math.min(minClear,p.y-ground);maxSupport=Math.max(maxSupport,p.y-ground);}return true;}
 for(let i=0;i<raised.length;i++){const p=raised[i],q=sourceRows[i],lift=p.y-q.y;if(lift>EPS){changed++;firstLift??=p.d;maxRaise=Math.max(maxRaise,lift);if(!probe(p))return null}if(i)maxGrade=Math.max(maxGrade,Math.abs(p.y-raised[i-1].y)/(p.d-raised[i-1].d));}
 if(a.d-firstLift>475||maxGrade>.045+EPS||maxSupport>8||minClear<.8)return fail('bounded old guideway regrade',{changed,metres:a.d-firstLift,maxGrade,maxSupport,minClear});
 // Exactly zero slope at both flat terminal decks; interior 80m linear
 // grade and actual curved-in-height 10m approach transitions.
 const connector=[],delta=b.y-lev,ease=10,g=delta/(D-ease);let joinGrade=0;
 for(let i=0;i<=200;i++){const d=D*i/200,t=i/200,off=d<ease?g*d*d/(2*ease):d>D-ease?delta-g*(D-d)**2/(2*ease):g*(d-ease/2),p={x:a.x+dx*t,z:a.z+dz*t,y:lev+off,dx:a.dx,dz:a.dz,d:a.d+d};if(!probe(p))return null;connector.push(p);if(i)joinGrade=Math.max(joinGrade,Math.abs(p.y-connector[i-1].y)/(p.d-connector[i-1].d));}
 if(joinGrade>.045+EPS||maxSupport>8||Math.abs(connector.at(-1).y-b.y)>EPS)return fail('physical connector grade or support',{joinGrade,maxSupport,connector});
 const offset=a.d+D,rows=[...raised.slice(0,-1),...connector,...east.rows.slice(1).map(p=>({...p,d:p.d+offset}))],length=offset+east.length,stations=[...west.stations.map((s,i)=>i?{...s,y:lev+.91,platformY:lev+.91,arrival:{...s.arrival,y:lev+.935}}:{...s}),...east.stations.map(s=>({...s,d:s.d+offset}))].map((s,index)=>({...s,index}));
 const approachContext={profile,roadSample,solidBounds:local,other,nearObstacles,fail};
 function access(s,old,preferred){const first=old.points.find(p=>p.d>=8);for(const [dir,span] of preferred){const r=raisedApproach(rows,s,old.start,[{x:first.x,z:first.z}],approachContext,s.name,dir,span);if(r&&r.survey.maxGrade<=.13+EPS)return {...r,dir,span}}return fail('no sufficient physically clear accessible overpass',{s});}
 const westWalk=access(stations[1],west.approaches[1],[[-1,41],[-1,45],[-1,50],[-1,60]]);if(!westWalk)return null;
 const eastWalk=access(stations[2],east.approaches[0],[[-1,75],[-1,80],[1,60],[1,65],[1,70],[1,75]]);if(!eastWalk)return null;
 const approaches=[west.approaches[0],westWalk,eastWalk,...east.approaches.slice(1)];
 // Real platforms remain centered on existing station coordinates; small
 // extensions accommodate the changed intermediate and final stop offsets.
 const platformRanges=[[0,28],[a.d-34,a.d], [offset-2,offset+32],...east.platformRanges.slice(1).map(([lo,hi],i)=>[offset+lo-(i===2?4:0),offset+hi])];
 const extensionChecks=[];for(const [lo,hi] of [[offset-2,offset],[offset+28,offset+32],[length-32,length-28]])for(let d=lo;d<=hi+EPS;d+=.25){const p=at(rows,d);for(const o of [-1.74,0,1.74]){const q=side(p,o),h=profile.heightAt(q.x,q.z);if(roadSample(q.x,q.z)||profile.waterAt(q.x,q.z,.2)||local.some(b=>hit(b,q.x,q.z,.1))||!Number.isFinite(h)||p.y+.91<h+.2)return fail('platform extension footprint',{d,q,h});extensionChecks.push({d,clear:p.y+.91-h})}}
 const pierDs=[...west.pierDs];for(let d=a.d+4;d<offset;d+=7.5){const p=at(rows,d);for(const x of [-1.05,0,1.05])for(const z of [-1.05,0,1.05]){const X=p.x+x,Z=p.z+z;if(profile.waterAt(X,Z,.2)||roadSample(X,Z)||local.some(b=>hit(b,X,Z,.3))||other.some(l=>l.reserve(X,Z,.25)))return fail('connector pier footprint',{p,X,Z});}pierDs.push(d)}pierDs.push(...east.pierDs.map(d=>offset+d));
 const legTravel=[west.travel,Math.ceil((stations[2].d-stations[1].d)/10),...east.multiStop.travel],period=2*(legTravel.reduce((x,y)=>x+y,0)+7*legTravel.length)+14;
 const physical={changed,changedMetres:a.d-firstLift,maxRaise,maxGrade,joinGrade,maxSupport,minClear,probes,connectorMetres:D,extensionProbes:extensionChecks.length,minExtensionClear:Math.min(...extensionChecks.map(p=>p.clear)),access:[westWalk,eastWalk].map(a=>({length:a.length,dir:a.dir,span:a.span,grade:a.survey.maxGrade,roof:a.survey.minTrain,probes:a.survey.probes,supports:a.supportBoxes.length}))};
 return{...west,rootName:'INACTIVE surveyed Cedar–Sandstone east national railway',serviceId:'cedar-east-country-rail',rows,stations,approaches,platformRanges,pierDs,streamRail:true,chunkMetres:480,length,serviceLength:length-28,travel:legTravel.reduce((x,y)=>x+y,0),period,multiStop:makeMultiStopSchedule(stations,legTravel,period),maxGrade:Math.max(maxGrade,joinGrade,east.maxGrade),maxSupport:Math.max(maxSupport,east.maxSupport),minClear:Math.min(minClear,east.minClear),maxCurvature:Math.max(west.maxCurvature,east.maxCurvature),probes:west.probes+east.probes+probes,physical,candidate:true,live:false,coachSpacing:SPACE,scope:'Inactive engineering geometry only; no new route or tickets'};
}
// Sample actual bogie chord of a rigid coach on this route. For the older
// Cedar west/connector rows, respect the exact varying lane spacing.
export function nationalEastCoachPose(rows,d,lane){
 const p=at(rows,d),track=lane?-1:1;
 function sample(s){const q=at(rows,s);let lo=0,hi=rows.length-1;while(lo+1<hi){const m=(lo+hi)>>1;if(rows[m].d<=s)lo=m;else hi=m}const a=rows[lo],b=rows[hi],k=Math.min(1,Math.max(0,(s-a.d)/(b.d-a.d||1))),o=(a.lane??LANE)+((b.lane??LANE)-(a.lane??LANE))*k;return{x:q.x-q.dz*track*o,z:q.z+q.dx*track*o,y:q.y,lane:o,q};}
 const a=sample(d-3.15),b=sample(d+3.15),q=sample(d),l=dist(a,b);return{x:(a.x+b.x)/2,z:(a.z+b.z)/2,y:(a.y+b.y)/2,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l,grade:(b.y-a.y)/l,lane:q.lane,d:p.d};
}
export const NATIONAL_EAST_BODY=Object.freeze({half:HALF,width:WIDTH,height:HEIGHT,spacing:SPACE});
