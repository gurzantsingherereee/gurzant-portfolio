// Optional radial speed impression, NOT true per-object or velocity-buffer
// motion blur. Only active during boosted high-tier outdoor vehicle flight.
// Composer skips the entire fullscreen pass when disabled (including default).
import {Vector2} from 'three';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const BOOST_BLUR_MAX=.012;
const modeSpeed=Object.freeze({drone:[13,35],car:[7,18],jeep:[7,18],dirtbike:[6,15],bike:[6,15],cycle:[5,10],boat:[5,13]});
export function boostBlurTarget({enabled=false,boost=false,speed=0,mode='drone',quality='low',reducedMotion=false,interior=false}={}){
 if(!enabled||!boost||quality!=='high'||reducedMotion||interior||!Number.isFinite(speed)||!modeSpeed[mode])return 0;
 const [min,max]=modeSpeed[mode],u=clamp((Math.abs(speed)-min)/(max-min),0,1);
 return BOOST_BLUR_MAX*u*u*(3-2*u);
}
export const BOOST_BLUR_SHADER={name:'AIR optional radial boost blur',uniforms:{tDiffuse:{value:null},strength:{value:0},resolution:{value:new Vector2(1,1)}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 resolution;uniform float strength;varying vec2 vUv;
 void main(){
   vec4 source=texture2D(tDiffuse,vUv);
   vec2 pos=vUv-vec2(0.5);vec2 metric=vec2(resolution.x/max(resolution.y,1.0),1.0);
   float radius=length(pos*metric)/max(length(vec2(0.5)*metric),0.001);
   float edge=smoothstep(0.20,0.80,radius);
   // Preserve focus near center and the original exposure. Symmetric five-tap
   // blur, bounded UV and no history/flicker or artificial flashes.
   vec2 dir=pos*strength*edge;
   vec2 lo=vec2(0.5)/max(resolution,vec2(1.0)),hi=vec2(1.0)-lo;
   vec4 blur=source*0.36;
   blur+=texture2D(tDiffuse,clamp(vUv-dir,lo,hi))*0.19;
   blur+=texture2D(tDiffuse,clamp(vUv+dir,lo,hi))*0.19;
   blur+=texture2D(tDiffuse,clamp(vUv-dir*2.0,lo,hi))*0.13;
   blur+=texture2D(tDiffuse,clamp(vUv+dir*2.0,lo,hi))*0.13;
   gl_FragColor=vec4(blur.rgb,source.a);
 }`
};
export function createBoostMotionBlurPass(){
 const pass=new ShaderPass(BOOST_BLUR_SHADER);pass.enabled=false;pass.material.depthWrite=false;pass.material.depthTest=false;
 let amount=0,disposed=false;const originalDispose=pass.dispose.bind(pass);
 function off(){amount=0;pass.uniforms.strength.value=0;pass.enabled=false;return 0;}
 pass.update=(options={})=>{
  if(disposed)return 0;const target=boostBlurTarget(options);if(target<=0)return off();
  const dt=clamp(Number.isFinite(options.dt)?options.dt:1/60,0,.13);
  amount+=(target-amount)*(1-Math.exp(-10*dt));pass.uniforms.strength.value=clamp(amount,0,BOOST_BLUR_MAX);pass.enabled=amount>.0001;return amount;
 };
 // Composer forwards its real physical render-target dimensions here.
 pass.setSize=(width,height)=>{if(disposed)return;pass.uniforms.resolution.value.set(Math.max(1,Number.isFinite(width)?width:1),Math.max(1,Number.isFinite(height)?height:1));};
 pass.setStrength=(strength)=>{if(disposed)return 0;amount=clamp(Number.isFinite(strength)?strength:0,0,BOOST_BLUR_MAX);pass.uniforms.strength.value=amount;pass.enabled=amount>.0001;return amount;};
 pass.disable=()=>{if(!disposed)return off();return 0;};
 pass.dispose=()=>{if(disposed)return;off();disposed=true;originalDispose();};
 return pass;
}
