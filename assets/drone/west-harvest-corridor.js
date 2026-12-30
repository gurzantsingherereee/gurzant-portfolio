// First surveyed westward continental connection toward existing Harvest Village.
// The terminal is a new local market junction, not the distant Harvest village.
import * as T from 'three';
import {planCountryCorridor,createCountryCorridor} from './country-corridor.js';
export const WEST_HARVEST_ID='north-west-harvest-approach';
export const WEST_MARKET=Object.freeze({id:'west-ridge-market',name:'West Ridge Market junction',x:-18500,z:-8000});
const V=(x,z)=>new T.Vector2(x,z),smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
export function westHarvestRoutePoints(){const a=V(0,-1272),b=V(0,-2500),c=V(-2200,-3800),d=V(WEST_MARKET.x,WEST_MARKET.z),curves=[new T.CubicBezierCurve(a,V(0,-1800),V(0,-2140),b),new T.CubicBezierCurve(b,V(0,-3040),V(-1500,-3620),c),new T.LineCurve(c,d)],out=[];for(const curve of curves){curve.arcLengthDivisions=900;curve.updateArcLengths();const n=Math.ceil(curve.getLength()/8);for(let i=out.length?1:0;i<=n;i++){const q=curve.getPointAt(i/n),p=out.at(-1);out.push({x:q.x,z:q.y,d:p?p.d+Math.hypot(q.x-p.x,q.y-p.z):0});}}return out;}
export function planWestHarvestCorridor(base,highway){return planCountryCorridor(base,highway,{points:westHarvestRoutePoints(),routeId:WEST_HARVEST_ID,terminalTurnaround:false,cutFade:(x,z)=>smooth((-z-1274)/22)});}
export function createWestHarvestCorridor(scene,{base,highway,material=null}={}){const plan=planWestHarvestCorridor(base,highway);if(!plan)return null;return createCountryCorridor(scene,{plan,material,rootName:'Actual western regional route toward Harvest',destination:WEST_MARKET});}
