// Existing assets only. This is a cosmetic adapter: no collision, ground
// sampling or pose translation changes. Original local axle orientation is
// retained, including the sports model's parent 180-degree facing correction.
const TAU=2*Math.PI,MAX_LEAN=Math.PI/22.5;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const RIDE_ROSTER=Object.freeze({
 car:Object.freeze({label:'Sports car',asset:'Existing licensed McLaren P1 GTR',drive:'Four-wheel road vehicle',license:'CC BY 4.0 (see CAR_CREDIT)'}),
 bike:Object.freeze({label:'Personal motorcycle',asset:'Original reference-inspired Ronin',drive:'Two-wheel motorcycle',license:'Original portfolio geometry'}),
 cycle:Object.freeze({label:'City bicycle',asset:'Existing original bicycle',drive:'Pedal bicycle',license:'Original portfolio geometry'}),
 jeep:Object.freeze({label:'Off-road 4×4',asset:'Original off-road utility SUV',drive:'Four-wheel all-terrain utility',license:'Original portfolio geometry'}),
 dirtbike:Object.freeze({label:'Trail motorcycle',asset:'Original off-road dirt bike',drive:'Two-wheel trail motorcycle',license:'Original portfolio geometry'}),
 boat:Object.freeze({label:'Motor launch',asset:'Existing small launch',drive:'Water-only hull and rudder',license:'See existing boat asset credits'})
});
export function rideVisualLean(state,mode,parked=false){
 return !parked&&(['bike','cycle','dirtbike'].includes(mode))?clamp(Number(state?.rideLean)||0,-MAX_LEAN,MAX_LEAN):0;
}
// Only sports model exposes front wheel pivots separated from suspension.
// On the motorcycle the front forks and brake assembly are fixed; don't
// visibly detach the front tyre from them by pretending they are rigged.
export function createRideVisualMotion({sportsWheels=[],bikeWheels=[],cycleWheels=[]}={}){
 const wheels=[
  ...sportsWheels.map(w=>({w,mode:'car',axis:'x',radius:.33,front:/^front_/i.test(w.name),sign:1})),
  ...bikeWheels.map(w=>({w,mode:'bike',axis:'x',radius:w.userData.radius||.3,sign:-1})),
  ...cycleWheels.map(w=>({w,mode:'cycle',axis:'y',radius:.42,sign:-1}))
 ].map(a=>({...a,rest:a.w.quaternion.clone(),spin:0}));
 function update(state,mode,dt,parked=false){
  const speed=parked?0:Number(state?.groundSpeed)||0,steer=parked?0:clamp(Number(state?.rideSteer)||0,-1,1);
  dt=clamp(Number(dt)||0,0,.14);
  for(const a of wheels){if(a.mode!==mode)continue;
   a.spin=(a.spin+speed*dt*a.sign/a.radius)%TAU;
   // Euler YXZ applies tyre roll about its local axle then steering yaw.
   // Bicycle cylinders use native Y axle, with authored rest quaternion.
   a.w.rotation.set(0,0,0,'YXZ');
   a.w.rotation[a.axis]=a.spin;
   if(a.front)a.w.rotation.y=steer*.36;
   a.w.quaternion.premultiply(a.rest);
  }
 }
 return {update};
}
