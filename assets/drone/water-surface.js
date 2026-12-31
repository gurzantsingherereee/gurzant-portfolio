// Original bounded analytic water shading. Reflects the same real sky texture
// (when High HDR is available), never a second render of the entire city.
import * as T from 'three';
import {createCoastLookup} from './environment-vista.js';
export const WATER_VERTEX=`varying vec3 p;
void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const WATER_FRAGMENT=`
varying vec3 p;uniform float time,weather,rain,night,detail;uniform vec3 base,horizon,haze,sun,skyTop;
uniform sampler2D hdrSky,coastLookup;uniform float hdrMix,hdrRotation,hdrExposure;
float coastCoord(vec2 encoded){return -400.+dot(encoded,vec2(65280.,255.))*(920./65535.);}
vec4 coastSample(float v){return texture2D(coastLookup,vec2((clamp((v+450.)/900.,0.,1.)*1023.+.5)/1024.,.5));}
float waterHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float waterNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(waterHash(i),waterHash(i+vec2(1,0)),f.x),mix(waterHash(i+vec2(0,1)),waterHash(i+vec2(1,1)),f.x),f.y);}
void wave(vec2 q,vec2 d,float k,float omega,float amplitude,float footprint,inout vec2 slope,inout float elevation){
 float phase=dot(q,d)*k-time*omega;float band=1.-smoothstep(.55,2.15,footprint*k);
 float phaseCos=cos(phase);slope+=d*(amplitude*k*phaseCos)*band;
 // Low uses the same two normal waves but does no separate elevation sine.
 if(detail>.5)elevation+=amplitude*sin(phase)*band;
}
void main(){
 vec2 q=p.xz;vec3 dpdx=dFdx(p),dpdy=dFdy(p);float pixel=max(length(dpdx.xz),length(dpdy.xz));vec2 slope=vec2(0.);float elevation=0.;
 // Directional wave train plus a crossing wind wave. Metric wavelengths are
 // deliberately irregular so the surface never reads as identical sine stripes.
 if(detail>.5){
  // Broad overlapping wind systems bend the wave phase; two axes instead
  // of one repeating stripe. The extra cross-ripple is nearby High only.
  vec2 drift=vec2(sin(dot(q,vec2(.17,.27))+time*.19)*1.85+sin(dot(q,vec2(-.41,.12)))*.78,
    sin(dot(q,vec2(.13,-.23))-time*.23)*1.72+sin(dot(q,vec2(.34,.39)))*.63);q+=drift;
 }
 wave(q,vec2(.894,.448),.94,1.95,detail>.5?.015:.026,pixel,slope,elevation);
 wave(q,vec2(-.346,.938),2.74,3.3,detail>.5?.008:.012,pixel,slope,elevation);
 if(detail>.5){wave(q,vec2(.613,-.790),5.1,4.2,.006,pixel,slope,elevation);
  wave(q,vec2(.12,.993),1.69,2.2,.016,pixel,slope,elevation);}
 if(detail>1.5&&pixel<.36){
  wave(q,vec2(-.817,-.577),10.9,5.8,.0022,pixel,slope,elevation);
  wave(q,vec2(.977,-.213),7.89,5.2,.0028,pixel,slope,elevation);
  if(rain>.01)wave(q,vec2(.946,.324),16.1,7.2,.0018*rain,pixel,slope,elevation);
 }
 // Inland basin is sheltered: calmer, lower-amplitude capillary ripples
 // than the open coast. Keep the exact inexpensive Low fallback unchanged.
 if(detail>.5&&p.y>.02){slope*=.39+rain*.25;elevation*=.48;}
 slope*=1.+rain*.36;vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
 // Genuine sloped water: only in the surveyed upper cascade or tributary. Recover the
 // geometric normal from world position derivatives, then add wave slope.
 // Flow is downstream (negative longitudinal coordinate). No extra draw.
 vec2 cap=p.xz-vec2(550.,-537.);
 float capS=dot(cap,vec2(.7808688,-.6246950)),capW=dot(cap,vec2(.6246950,.7808688));
 float cascade=0.;
 if(capS>13.95&&capS<20.05&&abs(capW)<16.&&p.y>-.08&&p.y<5.35){
  vec3 gN=normalize(cross(dpdx,dpdy));
  if(gN.y<0.)gN=-gN;
  if(gN.y<.95&&gN.y>.25){slope+=-gN.xz/max(.25,gN.y);n=normalize(vec3(-slope.x,1.,-slope.y));cascade=1.;}
 }
 // The separate spring is flat; only its genuine graded downstream mesh
 // receives current-oriented shading. Keep the existing directional normal hook.
 float rapid=0.;
 if(p.x>289.95&&p.x<410.05&&p.z>-492.&&p.z< -438.&&p.y>-.08&&p.y<25.55){
  vec3 gN=normalize(cross(dpdx,dpdy));if(gN.y<0.)gN=-gN;
  if(gN.y<.993&&gN.y>.25){slope+=-gN.xz/max(.25,gN.y);n=normalize(vec3(-slope.x,1.,-slope.y));rapid=smoothstep(.007,.09,1.-gN.y);}
 }
 // Measured western spillway: same shader and no extra pass. The
 // physical gorge descends toward the coast; the actual geometric normal
 // drives reflection, and filtered foam travels along the outlet direction.
 vec2 ds=p.xz-vec2(-176.72304,-391.38254);
 float damS=dot(ds,vec2(-.72644531,.68722428)),damN=dot(ds,vec2(-.68722428,-.72644531)),damFlow=0.;
 if(damS> -8.05&&damS<67.6&&abs(damN)<5.55&&p.y>-.36&&p.y<6.02){
  vec3 gN=normalize(cross(dpdx,dpdy));if(gN.y<0.)gN=-gN;
  if(gN.y<.9998&&gN.y>.25){slope+=-gN.xz/max(.25,gN.y);n=normalize(vec3(-slope.x,1.,-slope.y));damFlow=smoothstep(.0003,.008,1.-gN.y);}
 }
 vec3 view=normalize(cameraPosition-p);
 // Schlick dielectric Fresnel: 2% reflectance face-on, approaching full sky
 // reflection at grazing angles. Transmitted water colour is a separate term.
 float NoV=max(.015,dot(n,view)),grazing=1.-NoV,g2=grazing*grazing,fresnel=.0204+.9796*g2*g2*grazing;
 vec3 refl=reflect(-view,n);vec3 environment=mix(horizon*.80,skyTop*.83,smoothstep(0.,.78,max(0.,refl.y)));
 if(detail>1.5&&hdrMix>.01){vec2 uv=vec2(fract((atan(refl.z,refl.x)+hdrRotation)*.159154943+.5),asin(clamp(refl.y,-1.,1.))*.318309886+.5);vec3 image=texture2D(hdrSky,uv).rgb*hdrExposure;environment=mix(environment,image,hdrMix*.74*smoothstep(-.06,.07,refl.y));}
 // Weather mutes the reflected sky but preserves real warm/cool colour.
 environment=mix(environment,horizon*.62,weather*.33);
 vec3 transmission=base*(.67+clamp(elevation*1.3,-.065,.065));
 float surf=0.,daylight=smoothstep(.12,.60,sun.y)*(1.-night)*(1.-weather*.64);
 // Two coast spline samples return the actual shoreline distances. This
 // applies to the ocean plane, NOT the inland lake or raised river reaches.
 // Low skips both fetches and retains V495's original inexpensive fallback.
 if(detail>.5&&p.y<-.31&&max(abs(p.x),abs(p.z))<445.){
  float depth=max(coastCoord(coastSample(p.z).rg)-p.x,p.z-coastCoord(coastSample(p.x).ba));
  if(depth>-.30&&depth<42.){
   float shore=1.-smoothstep(1.,35.,depth),shallow=1.-smoothstep(1.5,9.5,depth);
   vec3 aqua=mix(vec3(.018,.285,.31),vec3(.065,.455,.37),shallow);
   transmission=mix(transmission,aqua,shore*(.28+.57*daylight)*(1.-night*.84));
   // Wind-broken white breakers travel gently toward the surveyed shore.
   // Derivatives fade subpixel foam instead of shimmering at high altitude.
   if(depth>0.&&depth<8.){
    float band=(1.-smoothstep(4.,8.,depth))*smoothstep(.03,.34,depth);
    float rough=waterNoise(p.xz*.42+vec2(time*.06,-time*.04));
    float broken=waterNoise(p.xz*2.35+vec2(time*.13,-time*.07));
    float breaker=.5+.5*sin(depth*1.95+rough*3.4+time*1.45);
    float ribbon=smoothstep(.80,.97,breaker)*smoothstep(.25,.67,broken);
    float lace=smoothstep(.45,.82,rough)*smoothstep(.28,.72,broken);
    float shoreWash=(1.-smoothstep(.18,1.5,depth))*lace;
    surf=band*(ribbon*.55+shoreWash*.45)*(1.-smoothstep(.4,2.0,pixel));
   }
  }
 }
 if(detail>.5&&p.y>.02)transmission=mix(transmission,vec3(.025,.27,.25),daylight*.36);
 // Near crest and trough contrast from the existing physical wave model.
// No extra texture read or geometry; distance/Low suppress capillary detail.
 if(detail>1.5&&pixel<.45){
  float nearBand=1.-smoothstep(.12,.45,pixel);
  float waveTrough=smoothstep(-.035,.02,elevation);
  float grazingAbsorption=.91+.09*NoV;
  transmission*=mix(1.,grazingAbsorption*(.91+.18*waveTrough),nearBand);
 }
 vec3 col=mix(transmission,environment,fresnel);
 // Broad direct sheen and a tightly bounded sun glint; footprint filtering
 // widens instead of sparkling individual subpixel waves at flight altitude.
 vec3 halfv=normalize(sun+view);float NoH=max(0.,dot(n,halfv)),NoL=max(0.,dot(n,sun));
 float attenuation=(1.-night*.78)*(1.-weather*.72),spec=pow(NoH,mix(48.,21.,smoothstep(.2,2.,pixel)))*.23;
 if(detail>1.5)spec+=pow(NoH,mix(170.,58.,smoothstep(.08,.65,pixel)))*.66;
 col+=mix(vec3(1.,.79,.54),vec3(1.,.98,.89),daylight)*spec*NoL*attenuation;
 col=mix(col,vec3(.91,.97,.93),surf*(.43+.31*daylight)*(1.-night*.84));
 // Turbulent, softly filtered foam streaks on the actual chute only.
 if(cascade>.5){
  float advect=capS+time*2.3;
  float streak=waterNoise(vec2(capW*1.9,advect*.48));
  float lace=waterNoise(vec2(capW*3.1+streak*.7,advect*1.35));
  float foam=smoothstep(.28,.86,streak*.73+lace*.27);
  float toe=1.-smoothstep(14.05,16.0,capS);
  col=mix(col,vec3(.86,.94,.92),(.40+.35*foam+.16*toe)*(1.-night*.65)*(1.-.35*smoothstep(.6,2.0,pixel)));
 }
 if(rapid>.01){
  float drift=p.x-time*3.2;
  float streak=waterNoise(vec2(p.z*.98,drift*.54));
  float lace=waterNoise(vec2(p.z*2.9+streak*.7,drift*1.25));
  float foam=smoothstep(.37,.87,streak*.72+lace*.28);
  col=mix(col,vec3(.86,.94,.92),rapid*(.12+.47*foam)*(1.-night*.6)*(1.-.45*smoothstep(.5,1.8,pixel)));
 }
 if(damFlow>.01){
  float stream=damS-time*2.8,streak=waterNoise(vec2(damN*1.8,stream*.52));
  float foam=smoothstep(.40,.88,streak*.76+waterNoise(vec2(damN*3.8,stream*1.6))*.24);
  col=mix(col,vec3(.88,.94,.92),damFlow*(.08+.38*foam)*(1.-night*.62)*(1.-.4*smoothstep(.5,1.8,pixel)));
 }
 // Match Three's standard fog stage in the current render target's colour
 // space. Direct sRGB output must not tone-map the terminal haze a second
 // time; linear composer/reflection targets retain the original blend.
 float dist=length(cameraPosition-p),airHazeAmount=smoothstep(105.,800.-weather*370.,dist);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 if(airHazeAmount>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(haze,1.)).rgb,airHazeAmount);
}`;
export function createWaterSurface(skyUniform,lite=false){
 // References follow the actual sky continuously; no copied or extra sky resource.
 const coast=createCoastLookup();
 const uniforms={coastLookup:{value:coast.texture},time:{value:0},sun:{value:new T.Vector3(0,1,0)},base:{value:new T.Color()},horizon:{value:new T.Color()},haze:skyUniform.haze||skyUniform.top,weather:{value:0},rain:{value:0},night:{value:0},detail:{value:lite?0:2},skyTop:skyUniform.top,hdrSky:skyUniform.hdrSky,hdrMix:skyUniform.hdrMix,hdrRotation:skyUniform.hdrRotation,hdrExposure:skyUniform.hdrExposure};
 const material=new T.ShaderMaterial({name:'AIR physically motivated water',uniforms,vertexShader:WATER_VERTEX,fragmentShader:WATER_FRAGMENT});return{material,uniforms,dispose(){coast.texture.dispose();material.dispose()}};
}
