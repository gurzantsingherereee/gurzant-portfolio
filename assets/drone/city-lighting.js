import * as T from 'three';
import {tierBudget,makeVisualReadability} from './visual-quality.js';

// Emission multipliers apply only to authored emissive panes and vehicle lenses,
// never to campaign imagery or unlit artwork.
const LIT_PANE=/window|glass.*warm|glass.*bright|warm.*glass|lit.?pane|^street_lamp_01_glass$|^headlamp$|^tail$/i;
export function windowIntensity(time,baseline=1){return baseline*(time==='night'?2.85:time==='day'?.24:1.05)}
export function lightLevel(time){return time==='night'?1:time==='sunset'?.36:0}
function windowBase(m){
 if(!m?.isMeshStandardMaterial||!m.emissive||!LIT_PANE.test(m.name||'')||m.emissive.r+m.emissive.g+m.emissive.b<.001)return null;
 return Number.isFinite(m.emissiveIntensity)?m.emissiveIntensity:1;
}
export function collectWindowMaterials(root,registry=new Map()){
 root?.traverse(o=>{if(!o.isMesh)return;const add=m=>{if(registry.has(m))return;const base=windowBase(m);if(base!==null)registry.set(m,base)};if(Array.isArray(o.material))o.material.forEach(add);else add(o.material)});
 return registry;
}
const materialEmission=(m,time,base)=>m.name==='street_lamp_01_glass'?base*2.85*lightLevel(time):windowIntensity(time,base);
export function updateWindowMaterials(registry,time){for(const [m,base] of registry)m.emissiveIntensity=materialEmission(m,time,base)}

// Static surveyed lamp heads: query only neighbouring cells, then keep the
// nearest K in a reusable tiny buffer. A street under a high rooftop isn't
// that roof's streetlight. Stable source-order ties avoid light shimmer.
export function createLampIndex(positions,cell=32){
 const grid=new Map(),out=[],distance=[],order=[];
 positions.forEach((p,i)=>{
  const x=Math.floor(p.x/cell),z=Math.floor(p.z/cell);
  let col=grid.get(x);if(!col){col=new Map();grid.set(x,col)}
  let bucket=col.get(z);if(!bucket){bucket=[];col.set(z,bucket)}
  bucket.push({p,i});
 });
 let candidates=0;
 return{nearest(s,limit=6,radius=68){
  out.length=distance.length=order.length=0;candidates=0;
  if(limit<=0||radius<=0)return out;
  const radiusSq=radius*radius,height=Number.isFinite(s.y)?s.y:null;
  const minZ=Math.floor((s.z-radius)/cell),maxZ=Math.floor((s.z+radius)/cell);
  for(let x=Math.floor((s.x-radius)/cell);x<=Math.floor((s.x+radius)/cell);x++){
   const col=grid.get(x);if(!col)continue;
   for(let z=minZ;z<=maxZ;z++){
    const bucket=col.get(z);if(!bucket)continue;
    for(const {p,i} of bucket){
     candidates++;const dy=height===null?0:p.y-height;
     // Far enough above/below the fixture that its 13 m cutoff cannot
     // contribute to the near road. Leave a small margin on viaducts.
     if(Math.abs(dy)>20)continue;
     const dx=s.x-p.x,dz=s.z-p.z,d=dx*dx+dy*dy+dz*dz;if(d>=radiusSq)continue;
     let j=out.length;
     if(j===limit&&(d>distance[j-1]||d===distance[j-1]&&i>=order[j-1]))continue;
     if(j<limit){out.push(p);distance.push(d);order.push(i)}else j--;
     while(j>0&&(d<distance[j-1]||d===distance[j-1]&&i<order[j-1])){
      out[j]=out[j-1];distance[j]=distance[j-1];order[j]=order[j-1];j--;
     }
     out[j]=p;distance[j]=d;order[j]=i;
    }
   }
  }
  return out;
 },get candidates(){return candidates}};
}
export function nearestLampPositions(positions,s,limit=6,radius=68){return createLampIndex(positions).nearest(s,limit,radius)}

const FIXTURE_TINTS=['#ffe4bb','#ffdaa6','#f4ecd6'].map(c=>new T.Color(c));
function fixtureTint(p){
 // Neighbours on the same street share lamp temperature. No noise, flashes,
 // new lights, shadows or reflection renders; actual surface BRDF does the work.
 const k=Math.abs(Math.imul(Math.floor(p.x/38),31)+Math.imul(Math.floor(p.z/38),17));
 return FIXTURE_TINTS[k%FIXTURE_TINTS.length];
}
export function createCityLighting(scene,positions,{lite=false}={}){
 const root=new T.Group();root.name='city-lighting-nearest-pool';scene.add(root);
 const lights=Array.from({length:5},()=>{const l=new T.PointLight('#ffddb3',0,13,2);l.castShadow=false;root.add(l);return l;});
 const index=createLampIndex(positions),materials=new Map(),readability=makeVisualReadability(),seen=new WeakMap();
 let time='sunset',weather='clear',tier=lite?'low':'high',nextScan=0,lastLight=-Infinity,lastElapsed=-Infinity,depth=-1,generation=0;
 // A scan is explicitly spread over frames. Never walk the entire city twice in
 // a time/weather change or once every five seconds on a phone.
 const stack=[],nextChild=[],stats={scanLast:0,scanPeak:0,scanPasses:0,lampQueries:0,lampCandidates:0};
 const onPaneDisposal=e=>{const m=e.target;m.emissiveIntensity=materials.get(m);materials.delete(m);seen.delete(m);m.removeEventListener('dispose',onPaneDisposal)};
 const track=m=>{
  if(!m||seen.get(m)===generation)return;
  seen.set(m,generation);readability.track(m);
  if(materials.has(m))return;
  const base=windowBase(m);if(base!==null){materials.set(m,base);m.emissiveIntensity=materialEmission(m,time,base);m.addEventListener('dispose',onPaneDisposal)}
 };
 function scan(elapsed){
  stats.scanLast=0;
  if(depth<0){if(elapsed<nextScan)return;generation++;depth=0;stack[0]=scene;nextChild[0]=-1}
  const cap=tier==='low'?88:tier==='medium'?128:180;
  // Bound both node visits and stack unwinding; don't explode on a single
  // parent with thousands of children, and don't retain stale completed roots.
  for(let work=0;work<cap*2&&depth>=0&&stats.scanLast<cap;work++){
   const o=stack[depth];
   if(nextChild[depth]<0){
    stats.scanLast++;nextChild[depth]=0;
    if(o.isMesh){if(Array.isArray(o.material)){for(const m of o.material)track(m)}else track(o.material)}
   }else if(nextChild[depth]<o.children.length){
    const child=o.children[nextChild[depth]++];stack[++depth]=child;nextChild[depth]=-1;
   }else{stack.pop();nextChild.pop();if(--depth<0){stats.scanPasses++;nextScan=elapsed+3}}
  }
  stats.scanPeak=Math.max(stats.scanPeak,stats.scanLast);
 }
 function set(t,w){
  if(t!==time)updateWindowMaterials(materials,t);
  if(t!==time||w!==weather)lastLight=-Infinity;
  time=t;weather=w;
 }
 function setTier(t){if(t!==tier){tier=t;lastLight=-Infinity}}
 function update(s,elapsed){
  if(elapsed<lastElapsed)nextScan=elapsed;lastElapsed=elapsed;scan(elapsed);
  if(elapsed-lastLight<.34&&elapsed>=lastLight)return;lastLight=elapsed;
  const b=tierBudget(tier),level=lightLevel(time)*(weather==='rain'?1.10:1);
  // Keep a fixed visible light count at night, including unused zero-intensity
  // slots. No material program churn while driving across light boundaries.
  const near=level?index.nearest(s,b.lamps,b.lampRadius):null;
  if(near){stats.lampQueries++;stats.lampCandidates=index.candidates}else stats.lampCandidates=0;
  for(let i=0;i<lights.length;i++){
   const l=lights[i],p=near?.[i];l.visible=i<b.lamps&&level>.01;
   if(p){l.position.set(p.x,p.y,p.z);l.color.copy(fixtureTint(p));l.intensity=28*level}else l.intensity=0;
  }
 }
 return{set,setTier,setEnvironment(value){readability.setEnvironment(value)},update,materials,lights,stats,dispose(){
  for(const [m,base] of materials){m.removeEventListener('dispose',onPaneDisposal);m.emissiveIntensity=base}
  materials.clear();stack.length=nextChild.length=0;readability.dispose();root.removeFromParent();for(const l of lights)l.dispose?.();
 }};
}
