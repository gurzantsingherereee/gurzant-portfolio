// Share the source tracks between all clones; only the retargeted pelvis translation
// is modified. The gameplay root owns world coordinates, not the downloaded motion.
import {AnimationClip} from 'three';
export function fitHumanGait(clip,root){
 const pelvis=root.getObjectByName('Bip01_Pelvis')||root.getObjectByName('Bip01 Pelvis');
 const tracks=clip.tracks.filter(t=>!/^(Bip01|Root)\.position$/i.test(t.name)).map(t=>{
  if(!pelvis||!/Bip01[_ ]Pelvis\.position$/i.test(t.name))return t;
  const copy=t.clone(),v=copy.values,y0=v[1];for(let i=0;i<v.length;i+=3){v[i]=pelvis.position.x;v[i+1]=pelvis.position.y+v[i+1]-y0;v[i+2]=pelvis.position.z}return copy;
 });
 return new AnimationClip(clip.name,clip.duration,tracks,clip.blendMode)
}
// Values are millimetres, sampled on the actual skinned shoes, not the joint
// origins. A diagnostic/animation update never needs to scan a person's mesh.
export function soleOffset(samples,phase){
 if(!samples||samples.length<2)return 0;const t=Math.max(0,Math.min(1,phase))*(samples.length-1),i=Math.floor(t),a=samples[i],b=samples[Math.min(samples.length-1,i+1)];return (a+(b-a)*(t-i))*.001
}
