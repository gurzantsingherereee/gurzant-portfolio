import {fitVehicleDriver,BOAT_DRIVER} from './seated-driver.js';
// Lazy optional boat loop; only instantiated by a visitor choosing Marina in
// AIR's ride menu. The source-verified water route and actual dock are shared.
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import nearURL from './boats/motor-launch-near.glb?url';import farURL from './boats/motor-launch-far.glb?url';
import {MARINA_DECKS} from './planning/organic-geography-v3.js';
import {createBoatWaterQuery,marinaBoatObstacles,SMALL_LAUNCH} from './boat-navigation.js';
import {createBoatRideState,stepBoatRide,canDisembarkBoat} from './boat-ride.js';
import {createWaterLife} from './water-life.js';
import {installDirectionalWater} from './water-flow-material.js';

export const MARINA_NAME='West Marina';
export function marinaLayout(terrain){
 const boat={x:terrain.coastX(84.8)-10.05,z:84.8,yaw:Math.PI/2},walk={x:boat.x,z:83.27,y:.08},shore={x:terrain.coastX(82)+5.5,z:82,id:'marina',name:MARINA_NAME};
 const gangway={id:'marina-boardwalk',minX:boat.x-.79,maxX:boat.x+.79,minZ:82.87,maxZ:83.59,minY:-.10,maxY:.08};
 return{boat,walk,shore,gangway,route:[[boat.x,boat.z],[-264,84.8],[-273,100],[-265,145],[-243,200],[-214,245],[-194,280],[-167,325],[-147,372],[-100,380],[0,360],[100,339],[165,318],[220,282],[264,253],[294,237],[283,210],[272,188],[259,148],[246,105],[225,65],[222,54]]};
}
function bedSampler(terrainMesh,grid,original){
 const at=terrainMesh?.geometry?.attributes?.position;if(!at||!grid)return original.heightAt;
 const [nx,nz]=grid,xs=Array.from({length:nx},(_,i)=>at.getX(i)),zs=Array.from({length:nz},(_,i)=>at.getZ(i*nx));
 const cell=(axis,v)=>{let a=0,b=axis.length-1;while(b-a>1){const n=(a+b)>>1;if(axis[n]<=v)a=n;else b=n}return a};
 return(x,z)=>{const i=cell(xs,x),j=cell(zs,z),u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j]),id=j*nx+i,a=at.getY(id),b=at.getY(id+1),c=at.getY(id+nx),d=at.getY(id+nx+1),y=u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
 return Math.max(original.heightAt(x,z),y)};
}
function release(root){const g=new Set(),m=new Set();root?.traverse(o=>{if(o.isMesh){g.add(o.geometry);for(const a of [].concat(o.material))m.add(a)}});g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());root?.removeFromParent()}
export function createBoatRuntime(model,{tier='low',queryBoxes=()=>[],load=null,waterDomain=null,regionalCeilingAt=()=>Infinity}={}){
 const physical=model.terrainProfile,layout=marinaLayout(physical),terrain=waterDomain?.terrain||{...physical,heightAt:bedSampler(model.organicTerrain.ground,model.organicTerrain.stats.grid,physical)},dockBoxes=[...marinaBoatObstacles(MARINA_DECKS,physical.cfg.waterLevels.sea),layout.gangway],berths=[{id:'marina',name:MARINA_NAME,boat:layout.boat,walk:layout.walk},...(model.villa?.berth?[model.villa.berth]:[])];
 const ceilingAt=(x,z,level)=>{const a=model.cityLife.roadSurface?.sampleLayers(x,z,true)||[];let h=Infinity;for(const q of a)h=Math.min(h,q.y-.58);return Math.min(h,regionalCeilingAt(x,z,level))};
 const nav=createBoatWaterQuery({terrain,bounds:waterDomain?.bounds,ceilingAt,queryBoxes:b=>[...queryBoxes(b),...dockBoxes]}),initial=createBoatRideState(layout.boat,nav);
 if(!initial)throw Error('The Marina berth has no clear water');
 const root=new T.Group();root.name='Original AIR Marina boarding point';model.scene.add(root);
 const boatRoot=new T.Group();boatRoot.name='Original AIR motor launch';root.add(boatRoot);
 const driverGroup=new T.Group();driverGroup.name='Motor launch · driver';driverGroup.userData.character={variant:'player'};boatRoot.add(driverGroup);
 const driverSlot={group:driverGroup,seat:model=>fitVehicleDriver(model,boatRoot,BOAT_DRIVER)};
 const g=layout.gangway,platform=new T.Mesh(new T.BoxGeometry(g.maxX-g.minX,g.maxY-g.minY,g.maxZ-g.minZ),new T.MeshStandardMaterial({color:'#ac977d',roughness:.85}));platform.name='Measured boarding gangway';platform.position.set((g.minX+g.maxX)/2,(g.minY+g.maxY)/2,(g.minZ+g.maxZ)/2);root.add(platform);
 const life=createWaterLife(model.scene,{terrain,tier}),flow=installDirectionalWater(model.organicTerrain.root.getObjectByName('Western sea')?.material,physical);let closed=false,near=null,far=null,spin=0,state=initial,active=false,assetReady=false,shipYaw=state.yaw;
 let error=null,props=[],wheel=null,prop=null,shadowTier=null;
 const loading=Promise.all([nearURL,farURL].map((url,i)=>load?load(url,i):fetch(url).then(r=>{if(!r.ok)throw Error('Boat asset unavailable');return r.arrayBuffer()}).then(b=>new GLTFLoader().parseAsync(b,'')))).then(([a,b])=>{
  if(closed){release(a.scene);release(b.scene);return false}
  near=a.scene;far=b.scene;boatRoot.add(near,far);near.visible=false;far.visible=true;near.traverse(o=>{if(o.isMesh)props.push(o)});prop=near.getObjectByName('MotorPropellerPivot');wheel=near.getObjectByName('SteeringWheelPivot');assetReady=true;return true;
 }).catch(e=>{error=e;return false});
 function walkSurface(x,z,opts={}){
  const f=opts.priorY,h=opts.spawnFromY;if(x<g.minX+.20||x>g.maxX-.20||z<g.minZ-.25||z>g.maxZ-.20||Number.isFinite(f)&&Math.abs(f-g.maxY)>.43||Number.isFinite(h)&&h<g.maxY-.025)return null;
  return{y:g.maxY,kind:'marina pier'};
 }
 function dockForBoat(p,radius=3){return berths.find(b=>Math.hypot(p.x-b.boat.x,p.z-b.boat.z)<radius)||null}
 function dockForWalker(p){if(active||!assetReady||!p.walking)return null;return berths.find(b=>Math.abs(p.y-b.walk.y)<.4&&Math.hypot(p.x-b.walk.x,p.z-b.walk.z)<1.55&&Math.hypot(state.x-b.boat.x,state.z-b.boat.z)<.65)||null}
 function board(p){if(!dockForWalker(p))return null;active=true;shipYaw=state.yaw;return{...state,rideMode:'boat',walking:false,height:4.4};}
 function disembark(s,floor){const dock=berths.find(b=>canDisembarkBoat(s,b,floor,nav,SMALL_LAUNCH));if(!active||!dock)return null;active=false;state={...s,speed:0,vx:0,vz:0};return{...dock.walk,y:dock.walk.y+.025,yaw:-Math.PI/2,kind:'marina pier',walking:true,rideMode:'walk',height:4.4,vx:0,vz:0,pitch:0,roll:0,groundSpeed:0};}
 function advance(s,input,dt,time){stepBoatRide(s,input,dt,nav,{time,nearBerth:berths.some(b=>Math.hypot(s.x-b.boat.x,s.z-b.boat.z)<15)});state=s;return s;}
 function reset(){state={...initial};active=false;life.reset();}
 function update(player,mode,time,dt,camera,quality,hide=false){
  life.setTier(quality); // setTier is cheap/no-op at unchanged tier (below).
  const distance=Math.hypot(player.x-state.x,player.z-state.z),ridden=mode==='boat'&&active;
  root.visible=assetReady&&(distance<170||ridden);boatRoot.visible=(!ridden||!hide)&&distance<160;
  boatRoot.position.set(state.x,state.waterline+(ridden?state.bob:0),state.z);boatRoot.rotation.set(ridden?state.pitch:0,state.yaw,ridden?state.roll:0,'YXZ');
  if(near&&far){near.visible=distance<55||ridden;far.visible=!near.visible;if(shadowTier!==quality){shadowTier=quality;for(const o of props)o.castShadow=quality!=='low'}
   spin+=dt*(ridden?Math.abs(state.speed)*8:0);if(prop)prop.rotation.z=spin;if(wheel)wheel.rotation.z=-state.rudder*.65;
  }
  // Only run water-life simulation while close enough to water, or riding;
  // offshore fish should not cost CPU while a visitor is deep in the city.
  const aquatic=ridden||distance<50||!!terrain.waterAt(player.x,player.z,18);if(aquatic){life.root.visible=true;life.update(player,time,{boat:ridden?state:null})}else if(life.root.visible){life.reset();life.root.visible=false;}
 }
 return{layout,berths,dockForWalker,dockForBoat,nav,ready:loading,board,disembark,walkSurface,advance,reset,update,get driverSlot(){return active&&assetReady?driverSlot:null},get active(){return active},get loaded(){return assetReady},get error(){return error},get boatState(){return state},dispose(){closed=true;life.dispose();flow.dispose();driverGroup.removeFromParent();release(root);}};
}
