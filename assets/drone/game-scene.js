import * as T from 'three';
import {RINGS} from './games.js';
export function createGameScene(scene,drone,textures){
 const group=new T.Group();scene.add(group);group.visible=false;const rings=[];
 for(let i=0;i<RINGS.length;i++){const p=RINGS[i],m=new T.MeshStandardMaterial({color:'#ffa65e',emissive:'#ff8138',emissiveIntensity:.6,roughness:.5});const r=new T.Mesh(new T.TorusGeometry(3.7,.15,8,40),m);r.position.set(p.x,p.y,p.z);group.add(r);rings.push(r)}
 const trailGeo=new T.BufferGeometry();const verts=new Float32Array(120*3);trailGeo.setAttribute('position',new T.BufferAttribute(verts,3));trailGeo.setDrawRange(0,0);const trail=new T.Line(trailGeo,new T.LineBasicMaterial({color:'#ff763a',transparent:true,opacity:.63}));trail.frustumCulled=false;scene.add(trail);trail.visible=false;let n=0;let parcel=null,last=0;
 const original=drone.children[0]?.material?.color?.clone();
 function update(state,race,delivery,progress,t){
  group.visible=!!race&&!race.done;rings.forEach((r,i)=>{r.visible=!race||i>=race.index;r.material.emissiveIntensity=race?.index===i?1.4:.4});
  if(delivery&&!delivery.done&&!parcel){const item=textures.get(delivery.item.id),m=item?new T.MeshBasicMaterial({map:item}):new T.MeshStandardMaterial({color:'#dbad61'});parcel=new T.Mesh(new T.BoxGeometry(.65,.7,.5),m);parcel.position.set(0,-.65,0);drone.add(parcel)}
  if(parcel&&(!delivery||delivery.done)){drone.remove(parcel);parcel.material.dispose();parcel.geometry.dispose();parcel=null}
  const color=progress.colour==='orange'?'#ff682e':progress.colour==='mint'?'#43a996':progress.colour==='black'?'#202930':null;const material=drone.children[0]?.material;if(material?.color){if(color)material.color.set(color);else if(original)material.color.copy(original)}
  trail.visible=progress.trail;if(progress.trail&&t-last>.045){last=t;if(n>=120){verts.copyWithin(0,3);n=119}verts.set([state.x,state.y-.15,state.z+.35],n*3);n++;trailGeo.attributes.position.needsUpdate=true;trailGeo.setDrawRange(0,n)}else if(!progress.trail){n=0;trailGeo.setDrawRange(0,0)}
 }
 return {update,reset(){n=0;trailGeo.setDrawRange(0,0)}}
}
