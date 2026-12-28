import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Window} from 'happy-dom';
import {fitMedia,mediaAspect,createBillboardMotion,createInlineMotion} from '../assets/drone/campaign-media.js';
const item={id:'bestor',name:'Bestor India',image:'still.webp',poster:'poster.webp',video:'actual.mp4'};
class FakeVideo extends EventTarget {
 constructor(){super();this.attrs={};this.assignments=0;this.plays=0;this.loads=0;this.pauses=0;this.videoWidth=800;this.videoHeight=800}
 set src(v){this.assignments++;this.attrs.src=v}get src(){return this.attrs.src||''}
 setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k]}
 pause(){this.pauses++}load(){this.loads++}play(){this.plays++;return this.reject?Promise.reject(new Error('blocked')):Promise.resolve()}
}
function mount(x){const parent=new T.Group(),face=new T.Mesh(new T.PlaneGeometry(6,4),new T.MeshBasicMaterial());parent.add(face);return {id:item.id,item,face,x,z:0,nx:1,nz:0,w:6,h:4}}
test('correct source aspect and contain fitting',()=>{assert.deepEqual(fitMedia(6,4,mediaAspect('haldirams')), {w:4,h:4});assert.equal(fitMedia(6,4,mediaAspect('bestor',true)).w,4);assert.equal(mediaAspect('everyuth'),1350/760)});
test('nearby motion is just a button: no decoder until a new explicit Play, one at a time',()=>{
 const a=mount(10),b={...mount(40),id:'bestor'},videos=[],notices=[];const controller=createBillboardMotion({getMounts:()=>[a,b],makeVideo:()=>{const v=new FakeVideo();videos.push(v);return v},onCandidate:i=>notices.push(i)});
 controller.update({x:500,z:0},true,1000);assert.equal(videos.length,0);assert.equal(controller.candidate,null);
 controller.update({x:20,z:0},true,1500);assert.equal(videos.length,0);assert.equal(controller.candidate,item);assert.equal(notices.length,1);
 assert(controller.play());assert.equal(videos.length,1);const v=videos[0],overlay=a.face.parent.children[1];assert(!overlay.visible);assert(v.muted&&v.playsInline);assert.equal(v.src,item.video);assert.equal(v.plays,1);
 v.dispatchEvent(new Event('loadeddata'));assert(overlay.visible);assert.equal(overlay.children[1].geometry.parameters.width/overlay.children[1].geometry.parameters.height,800/800);
 controller.update({x:45,z:0},true,2000);assert.equal(videos.length,1,'a different mount must not start automatically');assert.equal(v.src,'');assert.equal(a.face.parent.children.length,1);
 controller.play();assert.equal(videos.length,2);controller.update({x:45,z:0},false,2500);assert.equal(videos[1].src,'');assert.equal(b.face.parent.children.length,1);controller.dispose();
});
test('blocked mobile playback preserves original still and allows explicit retry',async()=>{
 const a=mount(10),messages=[];let v;const controller=createBillboardMotion({getMounts:()=>[a],status:s=>messages.push(s),makeVideo:()=>{v=new FakeVideo();v.reject=true;return v}});controller.update({x:20,z:0},true,1000);controller.play();await Promise.resolve();assert.equal(v.src,'');assert(!a.face.parent.children[1].visible);assert(messages.at(-1).includes('Retry'));
 controller.play();assert.equal(v.src,item.video);controller.dispose();
});
test('landing player loads only on user click and releases on close',()=>{
 const win=new Window(),doc=win.document;
 const player=createInlineMotion(item,{doc});let calls=0;player.video.play=()=>{calls++;return Promise.resolve()};player.video.pause=()=>{};player.video.load=()=>{};
 doc.body.append(player.details);assert.equal(player.video.getAttribute('src'),null);assert.equal(player.video.poster,'poster.webp');assert.equal(player.details.tagName,'DIV','direct Play, not collapsed nested details');
 player.details.querySelector('button').click();assert.equal(calls,1);assert.equal(player.video.getAttribute('src'),'actual.mp4');player.stop();assert.equal(player.video.getAttribute('src'),null);assert.equal(player.video.poster,'poster.webp');
});

test('candidate discovery writes once; mobile playing event can update a rotated screen without loadeddata',()=>{
 const a=mount(0),notices=[];let v;a.face.rotation.y=Math.PI/2;
 const controller=createBillboardMotion({getMounts:()=>[a],makeVideo:()=>v=new FakeVideo(),onCandidate:i=>notices.push(i)});
 for(let now=200;now<=20200;now+=200)controller.update({x:500,z:0},true,now);
 assert.equal(notices.length,0);controller.update({x:15,z:0},true,20800);controller.play();
 const overlay=a.face.parent.children[1];assert(!overlay.visible);v.dispatchEvent(new Event('playing'));assert(overlay.visible);
 assert(Math.abs(overlay.position.x-.013)<1e-6);assert(Math.abs(overlay.position.z)<1e-6);
 controller.update({x:500,z:0},true,21200);const length=notices.length;controller.update({x:500,z:0},true,21600);assert.equal(notices.length,length);controller.dispose();
});
test('poster tap, play-stop-play race, native finish and late data leave the correct live request in control',async()=>{
 const win=new Window(),doc=win.document,player=createInlineMotion(item,{doc,muted:false}),v=player.video,button=player.details.querySelector('button');
 doc.body.append(player.details);v.pause=()=>{};v.load=()=>{};
 let rejectOld,playing=0;v.play=()=>++playing===1?new Promise((_,reject)=>{rejectOld=reject}):Promise.resolve();
 assert.equal(v.controls,false);v.click();assert.equal(playing,1);assert(v.controls&&v.muted);button.click();assert.equal(v.getAttribute('src'),null);
 button.click();assert.equal(playing,2);rejectOld(new Error('first play interrupted'));await Promise.resolve();
 assert.equal(button.textContent,'Stop motion');assert.equal(v.getAttribute('src'),item.video);assert(v.controls);
 v.dispatchEvent(new win.Event('playing'));assert(player.details.textContent.includes('use player controls'));
 v.dispatchEvent(new win.Event('ended'));assert.equal(v.controls,false);assert.equal(v.getAttribute('src'),null);assert.equal(button.textContent,'Play motion');assert(player.details.textContent.includes('watch again'));
 await win.happyDOM.abort();
});

test('trusted-gesture-shaped DOM click attaches native video before source and play; release removes it',()=>{
 const win=new Window(),doc=win.document,a=mount(10),notices=[],button=doc.createElement('button'),player=doc.createElement('aside');
 player.hidden=true;doc.body.append(button,player);let inClick=false,plays=0,v;
 const controller=createBillboardMotion({getMounts:()=>[a],onCandidate:i=>notices.push(i),makeVideo:()=>{
  v=doc.createElement('video');v.pause=()=>{};v.load=()=>{};
  v.play=()=>{assert(inClick,'play must occur in click stack');assert(v.isConnected&&!v.closest('[hidden]'));assert(v.muted&&v.playsInline);assert(v.controls);assert.equal(v.getAttribute('src'),item.video);plays++;return Promise.resolve()};return v;},
  present:(video)=>{assert.equal(video.getAttribute('src'),null);player.append(video);player.hidden=false;video.controls=true;return ()=>{video.remove();player.hidden=true;}}
 });
 button.addEventListener('click',()=>{inClick=true;controller.play();inClick=false});
 controller.update({x:20,z:0},true,1000);assert.equal(player.children.length,0);assert.equal(notices.length,1);
 button.click();assert.equal(plays,1);assert(!player.hidden);controller.clear();assert(player.hidden);assert.equal(v.getAttribute('src'),null);assert(!v.isConnected);controller.dispose();
 void win.happyDOM.abort();
});
