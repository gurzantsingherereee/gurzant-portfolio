// The actual dry continental link from the Sylvan west-bank terminus to the
// existing Harvest residential street. No atlas pins or teleport substitute.
import * as T from 'three';
import {HARVEST_VILLAGE as H} from './harvest-village-site.js';
import {SYLVAN_WESTBANK as S} from './sylvan-westbank-road.js';
import {planCountryCorridor,createCountryCorridor} from './country-corridor.js';
import {planHarvestHighwayFields,createHarvestHighwayFields} from './harvest-highway-fields.js';
export const HARVEST_TRUNK_ID='sylvan-harvest-trunk';
export const HARVEST_TRUNK_GATE=Object.freeze({id:'harvest-trunk-gateway',name:'Harvest Town · northern road entrance',x:H.x,z:H.z-284});
const V=(x,z)=>new T.Vector2(x,z),smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
export function harvestTrunkPoints(){
 const start=V(S.x,S.z),goal=V(HARVEST_TRUNK_GATE.x,HARVEST_TRUNK_GATE.z),endNorth=V(goal.x,goal.y-230),bend=V(goal.x+3300,goal.y-1800),dir=bend.clone().sub(start).normalize();
 const curves=[new T.LineCurve(start,bend),new T.CubicBezierCurve(bend,bend.clone().addScaledVector(dir,1000),V(goal.x,goal.y-1800),endNorth),new T.LineCurve(endNorth,goal)],out=[];
 for(const curve of curves){curve.arcLengthDivisions=800;curve.updateArcLengths();const n=Math.ceil(curve.getLength()/8);for(let i=out.length?1:0;i<=n;i++){const q=curve.getPointAt(i/n),p=out.at(-1);out.push({x:q.x,z:q.y,d:p?p.d+Math.hypot(q.x-p.x,q.y-p.z):0});}}
 return out;
}
export function planHarvestTrunkRoad(base,sylvan,harvest,{railReserve=()=>false,oldSolids=[]}={}){
 if(!sylvan?.sample||!harvest?.plan)return null;const points=harvestTrunkPoints(),length=points.at(-1).d,terminal=points.at(-1),target=harvest.profile.heightAt(terminal.x,terminal.z)+.078;
 // Stay clear of all actual surveyed occupied plots and transported rail;
 // terminal street is the only intended merge. Include the entire 8m width.
 oldSolids=[...oldSolids,...(harvest.plan.landscape?.vegetation||[]).map(p=>p.solid)];const ext=oldSolids.reduce((a,b)=>({minX:Math.min(a.minX,b.minX),maxX:Math.max(a.maxX,b.maxX),minZ:Math.min(a.minZ,b.minZ),maxZ:Math.max(a.maxZ,b.maxZ)}),{minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity});const hitsPlot=(x,z)=>x>=ext.minX-.5&&x<=ext.maxX+.5&&z>=ext.minZ-.5&&z<=ext.maxZ+.5&&oldSolids.some(k=>x>k.minX-.5&&x<k.maxX+.5&&z>k.minZ-.5&&z<k.maxZ+.5);let clearanceChecks=0;
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],l=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l,n=Math.ceil(l/4);
 for(let j=0;j<=n;j++){const t=j/n;for(const o of [-4.5,0,4.5]){const x=a.x+(b.x-a.x)*t+dz*o,z=a.z+(b.z-a.z)*t-dx*o;if(railReserve(x,z,.45)||hitsPlot(x,z))return null;clearanceChecks++;}}}
 const plan=planCountryCorridor(base,sylvan,{points,routeId:HARVEST_TRUNK_ID,endHeight:target,terminalTurnaround:false,cutFade:(x,z,q)=>smooth((q.d-9)/30)*smooth((length-q.d-5)/40)});
 if(!plan||Math.abs(plan.terminal.y-target)>.025)return null;
 // Preserve precise curve samples and use a sparse map path of the straight
 // trunk; no giant SVG strings on the overview. Vertical bends are unchanged.
 const mapPaths=[plan.sections.filter((p,i)=>i===0||i===plan.sections.length-1||length-p.d<3700||i%64===0)];
 return {...plan,mapPaths,stats:{...plan.stats,clearanceChecks}};
}
export function createHarvestTrunkRoad(scene,{base,sylvan,harvest,railReserve,oldSolids,material=null}={}){
 const plan=planHarvestTrunkRoad(base,sylvan,harvest,{railReserve,oldSolids});if(!plan)return null;const road=createCountryCorridor(scene,{plan,material,rootName:'Actual Sylvan–Harvest continental trunk',destination:HARVEST_TRUNK_GATE});
 const agriculture=planHarvestHighwayFields(road,{railReserve,oldSolids});if(!agriculture)return road;const fields=createHarvestHighwayFields(road.root,agriculture),update=road.update,dispose=road.dispose;road.profile=agriculture.profile;road.agriculture=agriculture;road.update=p=>{update(p);fields.update(p);};road.dispose=()=>{fields.dispose();dispose();};Object.defineProperty(road.stats,'agriculture',{get:()=>({...agriculture.stats,...fields.stats})});return road;
}
