// CPU scene proof with the original reusable room builders and local artworks.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createServer} from 'vite';
import {Window} from 'happy-dom';
const win=new Window();globalThis.document=win.document;win.HTMLCanvasElement.prototype.getContext=function(){return{fillRect(){},fillText(){}}};
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
try{
 const [{buildInterior},{VENUE_EVENTS},{projects},{CAMPAIGN_PIXELS}]=await Promise.all(['interiors','venue-events','projects','campaign-media'].map(load));
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:CAMPAIGN_PIXELS[p.id][0],height:CAMPAIGN_PIXELS[p.id][1]})])),logo=new T.Texture();
 const result=[];
 for(const e of VENUE_EVENTS){
  assert(e.projects.every(id=>projects.some(p=>p.id===id&&p.image&&p.url.startsWith('/projects/'))),'only original real project IDs');
  const m=buildInterior(e.room,textures,logo,{interactionId:e.id});
  try{
   m.enterWalk();assert(m.walkable(m.camera.position.x,m.camera.position.z));const host=m.scene.getObjectByName('Venue guide '+e.id);assert(host,'physical character '+e.room);
   assert(!m.walkable(host.position.x,host.position.z),'real body cannot be crossed');
   const before=m.camera.position.clone();const dir=(to)=>Math.atan2(to.x-m.camera.position.x,-(to.z-m.camera.position.z));
   // Find a real visible approach by trying plausible clear floor paths, not
   // teleporting camera into a scripted conversation.
   let found=null;
   for(const target of [[1.5,4.3],[2.0,5.0],[1.8,3.8],[3.8,5.0]]){
    m.enterWalk();const p={x:target[0],z:target[1]};for(let i=0;i<70;i++){const d=Math.hypot(p.x-m.camera.position.x,p.z-m.camera.position.z);if(d<.13)break;m.walkView(dir(p),Math.min(.10,d))}
    if(Math.hypot(p.x-m.camera.position.x,p.z-m.camera.position.z)>.20)continue;
    m.walkView(dir(host.position),0);
    const c=m.venueContext();if(c){found=c;break}
   }
   assert(found?.id===e.id,e.room+' no genuine walk-up encounter');assert(m.camera.position.distanceTo(before)>.65);
   m.walkView(dir(host.position)+Math.PI,0);assert.equal(m.venueContext(),null,'no interaction when looking away');
   for(let i=0;i<8;i++)m.update(i*.04);assert.equal(m.venueStats().residents,1);assert(m.venueStats().activeRig<=1&&m.venueStats().cachedSources<=2);
   assert(m.scene.children.some(o=>o.isMesh&&e.projects.some(id=>o.material.map===textures.get(id))),e.room+' actual work displayed in physical room');
   result.push({room:e.room,guide:e.id,walked:+m.camera.position.distanceTo(before).toFixed(2),residentBudget:m.venueStats().residents});
  }finally{m.dispose()}
 }
 textures.forEach(t=>t.dispose());logo.dispose();console.log(JSON.stringify(result));console.log('PASS: four actual optional original room hosts, genuine walking/collision and context view; one-resident budget; real campaign stills.');
}finally{await server.close();win.happyDOM.cancelAsync()}
