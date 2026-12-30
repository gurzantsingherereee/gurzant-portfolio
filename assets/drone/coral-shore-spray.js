// One tiny GPU point batch, only physically clipped shore coordinates.
// Low tier has no allocation or draw; no collision, terrain or water edits.
import * as T from 'three';
import {CORAL_COVE,inCoralCove} from './coral-coast-geography.js';
export function createCoralShoreSpray(root){
 let points=null,count=0,lastKey='',ox=0,oz=0;const clock={value:0};
 const hide=()=>{if(points)points.visible=false;count=0;lastKey='';};
 function build(){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(96*3),3));g.setAttribute('aPhase',new T.Float32BufferAttribute(new Float32Array(96),1));g.setDrawRange(0,0);
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock},vertexShader:`
   attribute float aPhase;uniform float clock;varying float airAlpha;
   void main(){float t=fract(clock*.58+aPhase);vec3 p=position;float life=sin(t*3.14159265);
   p.y+=.12+life*.92;p.x+=sin(aPhase*61.)*t*.65;p.z+=cos(aPhase*43.)*t*.70;
   vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp(140./max(1.,-mv.z)*life,1.,7.);airAlpha=.20*life*(1.-smoothstep(40.,95.,-mv.z));}
   `,fragmentShader:`varying float airAlpha;void main(){float d=length(gl_PointCoord-.5);float a=airAlpha*(1.-smoothstep(.15,.5,d));if(a<.005)discard;gl_FragColor=vec4(.90,.96,.93,a);}`});
  points=new T.Points(g,material);points.name='Coral Haven shore spray · tiered particles';points.frustumCulled=false;points.visible=false;root.add(points);
 }
 function setOrigin(x,z){ox=x;oz=z;if(points)points.position.set(CORAL_COVE.x-ox,0,CORAL_COVE.z-oz);}
 function update(tiles,p,tier,time,version){
  if(tier==='low'||!inCoralCove(p.x,p.z)||Math.abs(p.y)>120){hide();return;}
  if(!points){build();setOrigin(ox,oz);}
  clock.value=Number.isFinite(time)?time:0;
  const k=[tier,version,Math.floor(p.x/24),Math.floor(p.z/24)].join(':');
  if(lastKey===k){points.visible=count>0;return;}lastKey=k;
  const slots=new Map(),limit=tier==='high'?96:48;
  for(const tile of tiles.values()){
   const d=tile.water?.geometry.attributes.airCoastDepth,a=tile.water?.geometry.attributes.position;if(tile.lod!==1||!d||!a)continue;
   for(let i=0;i<d.count;i++){if(d.getX(i)<0||d.getX(i)>.0001)continue;
    const x=tile.ox+a.getX(i),z=tile.oz+a.getZ(i),dist=Math.hypot(x-p.x,z-p.z);
    if(dist>90||!inCoralCove(x,z))continue;const key=Math.floor(x/4)+':'+Math.floor(z/4);if(!slots.has(key)||slots.get(key).dist>dist)slots.set(key,{x,z,y:a.getY(i),dist});
   }
  }
  const candidates=[...slots.values()].sort((a,b)=>a.dist-b.dist).slice(0,limit),a=points.geometry.attributes.position,b=points.geometry.attributes.aPhase;count=candidates.length;
  for(let i=0;i<count;i++){const s=candidates[i];a.setXYZ(i,s.x-CORAL_COVE.x,s.y,s.z-CORAL_COVE.z);b.setX(i,((i*17)%97)/97);}
  a.needsUpdate=b.needsUpdate=true;points.geometry.setDrawRange(0,count);points.visible=count>0;
 }
 return {update,setOrigin,hide,get count(){return count},dispose(){if(points){points.removeFromParent();points.geometry.dispose();points.material.dispose();points=null;}count=0;}};
}
