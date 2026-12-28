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
test('outdoor motion does not allocate until explicit opt-in and nearby; only one decoder; original poster persists until first frame',async()=>{
 const a=mount(10),b={...mount(40),id:'bestor'};const videos=[];const controller=createBillboardMotion({getMounts:()=>[a,b],makeVideo:()=>{const v=new FakeVideo();videos.push(v);return v}});
 controller.update({x:20,z:0},true,500);assert.equal(videos.length,0);controller.setEnabled(true);controller.update({x:500,z:0},true,1000);assert.equal(videos.length,0);
 controller.update({x:20,z:0},true,1500);assert.equal(videos.length,1);const v=videos[0],overlay=a.face.parent.children[1];assert(!overlay.visible);assert(v.muted&&v.playsInline);assert.equal(v.src,item.video);assert.equal(v.plays,1);
 v.dispatchEvent(new Event('loadeddata'));assert(overlay.visible);assert.equal(overlay.children[1].geometry.parameters.width/overlay.children[1].geometry.parameters.height,800/800);
 controller.update({x:45,z:0},true,2000);assert.equal(videos.length,2);assert.equal(v.src,'');assert.equal(a.face.parent.children.length,1);
 controller.update({x:45,z:0},false,2500);assert.equal(videos[1].src,'');assert.equal(b.face.parent.children.length,1);controller.dispose();
});
test('blocked mobile playback retains still and releases failed stream',async()=>{
 const a=mount(10);let v;const controller=createBillboardMotion({getMounts:()=>[a],makeVideo:()=>{v=new FakeVideo();v.reject=true;return v}});controller.setEnabled(true);controller.update({x:20,z:0},true,1000);await Promise.resolve();assert.equal(v.src,'');assert(!a.face.parent.children[1].visible);controller.dispose();
});
test('landing player loads only on user click and releases on close',()=>{
 const win=new Window(),doc=win.document;
 const player=createInlineMotion(item,{doc});let calls=0;player.video.play=()=>{calls++;return Promise.resolve()};player.video.pause=()=>{};player.video.load=()=>{};
 doc.body.append(player.details);assert.equal(player.video.getAttribute('src'),null);assert.equal(player.video.poster,'poster.webp');
 player.details.querySelector('button').click();assert.equal(calls,1);assert.equal(player.video.getAttribute('src'),'actual.mp4');player.stop();assert.equal(player.video.getAttribute('src'),null);assert.equal(player.video.poster,'poster.webp');
});
