import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const CAR_CREDIT={name:'McLaren P1 GTR 2015',author:'LC Design ⓥⓘⓟ',source:'https://sketchfab.com/3d-models/mclaren-p1-gtr-2015-187bdc110d16417e8a02e71af4ebd8d8',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',changes:'Converted from the supplied USDZ, simplified geometry, resized textures, adjusted scale/orientation and wheel pivots. No sponsorship implied.'};
let sportsPromise=null;
export function loadSportsModel(){
 if(!sportsPromise)sportsPromise=import("./vehicles/mclaren.glb?url").then(m=>fetch(m.default)).then(r=>{if(!r.ok)throw Error('Sports car model unavailable');return r.arrayBuffer()}).then(b=>new GLTFLoader().parseAsync(b,'')).then(g=>g.scene).catch(e=>{sportsPromise=null;throw e});
 return sportsPromise;
}
export async function mountSportsCar(parent,lite){
 const source=await loadSportsModel(),wrapper=new T.Group(),mesh=source.clone(true);mesh.rotation.y=Math.PI;wrapper.add(mesh);wrapper.name='licensed-mclaren';
 const wheels=[];for(const name of ['front_L','front_R','rear_L','rear_R']){const wheel=mesh.getObjectByName(name);if(wheel)wheels.push(wheel)}
 mesh.traverse(o=>{if(o.isMesh){o.castShadow=!lite;o.receiveShadow=!lite}});
 parent.add(wrapper);return{root:wrapper,wheels};
}
let fleetPromise=null;
export function loadFleet(){
 if(!fleetPromise)fleetPromise=import('./vehicles/generic-fleet.glb?url').then(m=>fetch(m.default)).then(r=>{if(!r.ok)throw Error('Fleet model unavailable');return r.arrayBuffer()}).then(b=>new GLTFLoader().parseAsync(b,'')).then(g=>g.scene).catch(e=>{fleetPromise=null;throw e});
 return fleetPromise;
}
export async function mountFleetVehicle(parent,type,lite,colour){
 const src=await loadFleet(),name={sedan:'Sedan',suv:'SUV',compact:'Compact',bus:'Bus',sport:'Sedan'}[type];if(!name)return null;
 const model=src.getObjectByName(name);if(!model)throw Error('Missing fleet model '+name);
 const wrapper=new T.Group(),body=model.clone(true);body.rotation.y=Math.PI;wrapper.add(body);wrapper.name='original-vehicle-'+type;
 // Standard road lane is 3.37m wide. Scale the bus and others while preserving aspect and ground origin.
 body.scale.setScalar(type==='bus'?.76:type==='suv'?.85:type==='sedan'||type==='sport'?.86:.90);
 const gears=[];body.traverse(o=>{if(o.name.includes('_wheel_'))gears.push(o);if(o.isMesh){o.castShadow=!lite;o.receiveShadow=!lite;if(colour&&/paint|body/i.test(o.material.name)){o.material=o.material.clone();o.material.color.set(colour)}}});
 parent.add(wrapper);return{root:wrapper,wheels:gears};
}
