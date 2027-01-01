// Presentation only: distances/heights are metres, FOVs are vertical
// degrees. Controllers and collision protection remain authoritative.
const make=(follow,close,eye,fovs,portrait,boost)=>Object.freeze({
 follow:Object.freeze(follow),close:Object.freeze(close),eye:Object.freeze(eye),
 fovs:Object.freeze(fovs),portrait:Object.freeze(portrait),boost:Object.freeze(boost)
});
export const CAMERA_PROFILES=Object.freeze({
 walk:make([3.5,1.7],[3.2,1.6],[.28,1.60],[60,64,64],[70,74,70],[3,.5,0,0]),
 car:make([6,2.2],[3.55,1.85],[.20,1.02],[62,62,65],[69,70,70],[13,.45,1.15,.05]),
 jeep:make([6.8,2.8],[4.45,2.5],[.2,1.55],[64,65,67],[71,72,72],[12,.40,1.1,.06]),
 dirtbike:make([4.9,2.15],[3.0,1.85],[.10,1.78],[65,66,69],[72,73,73],[10,.38,.95,.05]),
 bike:make([4.5,1.8],[2.85,1.65],[.10,1.48],[65,65,68],[72,72,73],[8,.30,.85,.045]),
 cycle:make([4.1,1.9],[2.85,1.65],[.10,1.54],[64,64,67],[70,70,72],[5,.38,.6,.06]),
 boat:make([6.5,2.5],[3.8,1.85],[.10,1.31],[65,65,68],[72,72,73],[8,.30,1.0,.045]),
 drone:make([7,3],[3.65,1.45],[.52,.34],[65,64,68],[72,70,74],[8,.30,0,0]),
 interior:make([2,1.6],[1.4,1.6],[.20,1.60],[70,70,70],[74,74,74],[0,0,0,0])
});
const clamp=(v,a,b)=>Math.min(b,Math.max(a,Number.isFinite(v)?v:a));
export const cameraProfile=mode=>CAMERA_PROFILES[mode]||CAMERA_PROFILES.car;
export const cameraModeIndex=i=>i===2?2:i===1?1:0;
export function cameraBoom(mode,index,speed=0){
 const p=cameraProfile(mode),i=cameraModeIndex(index),v=clamp(speed,0,100);
 const [distance,height]=i===1?p.close:i===2?p.eye:p.follow;
 return {distance:distance+(i===2?0:Math.min(p.boost[2],v*p.boost[3])*(i===1?.45:1)),height};
}
export function cameraFov(mode,index,{portrait=false,speed=0}={}){
 const p=cameraProfile(mode),i=cameraModeIndex(index),v=clamp(speed,0,100);
 const base=(portrait?p.portrait:p.fovs)[i],gain=Math.min(p.boost[0],p.boost[1]*v)*(i===2?.45:i===1?.7:1);
 return Math.min(portrait?80:75,base+gain);
}
// Rate-independent exponential smoothing. 5.55/s reaches 93.8% within
// the 0.5s local transition. Keep the ordinary follow lag unchanged.
export function cameraSmoothing(dt,{transitioning=false,firstFrame=false,highwaySpeed=0}={}){
 const speed=Math.abs(Number.isFinite(highwaySpeed)?highwaySpeed:0);
 // Avoid a long world-position camera lag behind the faster free-roam ride.
 // Keep normal-speed and transition interpolation exactly as before.
 const rate=transitioning?5.55:speed>24?Math.max(5.5,Math.min(30,speed/3.5)):5.5;
 return firstFrame?1:1-Math.exp(-rate*clamp(dt,0,.13));
}
