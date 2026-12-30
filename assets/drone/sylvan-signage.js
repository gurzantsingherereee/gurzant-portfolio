// Original, bilingual fictional storefront signs. Reuses the existing measured
// mounting planes and one batched draw; no extra building/road/collider geometry.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const SYLVAN_SIGN_COPY=Object.freeze({
 'River tea':{pa:'ਦਰਿਆ ਦੀ ਚਾਹ',bg:'#174d45',ink:'#fff5cc',stripe:'#d6aa5b',mark:'tea'},
 'Local supplies':{pa:'ਰੋਜ਼ਾਨਾ ਦਾ ਸਮਾਨ',bg:'#253e60',ink:'#fdf5db',stripe:'#edb728',mark:'bag'},
 'Riverside café':{pa:'ਦਰਿਆ ਕਿਨਾਰੇ ਕੈਫੇ',bg:'#713b32',ink:'#fff3db',stripe:'#e6a86b',mark:'tea'},
 'Craft workshop':{pa:'ਕਾਰੀਗਰੀ ਦੀ ਦੁਕਾਨ',bg:'#775238',ink:'#fff6d9',stripe:'#b9d7ad',mark:'craft'},
 'Travel café':{pa:'ਸਫ਼ਰ ਕੈਫੇ',bg:'#294952',ink:'#fdf4dd',stripe:'#e9ca7a',mark:'tea'},
 'Riverside books':{pa:'ਕਿਤਾਬਾਂ',bg:'#35483b',ink:'#fff7db',stripe:'#e3b376',mark:'book'},
 'Bicycle repair':{pa:'ਸਾਈਕਲ ਮੁਰੰਮਤ',bg:'#3d495d',ink:'#fff6d8',stripe:'#e7bf48',mark:'bike'},
 'Bakery':{pa:'ਬੇਕਰੀ',bg:'#893f32',ink:'#fff4cc',stripe:'#ebc47e',mark:'bread'},
 'Local textiles':{pa:'ਸਥਾਨਕ ਕੱਪੜੇ',bg:'#51385b',ink:'#fff1dd',stripe:'#d0a8b8',mark:'textile'},
 'Garden provisions':{pa:'ਬਾਗਬਾਨੀ ਦਾ ਸਮਾਨ',bg:'#3d592f',ink:'#fff6d6',stripe:'#d7c776',mark:'garden'},
 'River crafts':{pa:'ਹੱਥ ਦੀ ਕਲਾ',bg:'#386177',ink:'#fff5dc',stripe:'#a9d6cf',mark:'craft'},
 'Lunch counter':{pa:'ਦੁਪਹਿਰ ਦਾ ਖਾਣਾ',bg:'#69402f',ink:'#fff5d4',stripe:'#e9b260',mark:'meal'}
});
const FALLBACK={pa:'',bg:'#345f5b',ink:'#fff1cf',stripe:'#e7c379',mark:'craft'};
export const SYLVAN_SIGN_ATLAS=Object.freeze({width:1552,height:256,cellW:388,cellH:69,columns:4,max:12});
const FONT_FAMILY='AIR Gurmukhi Signage';
const FONT_URL=new URL('./regional-signs/air-gurmukhi.ttf',import.meta.url).href;
let fontPromise;
function loadFont(doc){
 if(!doc?.fonts||typeof globalThis.FontFace!=='function')return Promise.resolve(false);
 if(!fontPromise)fontPromise=Promise.resolve().then(()=>{
  const face=new FontFace(FONT_FAMILY,`url("${FONT_URL}")`,{weight:'600'});
  return face.load().then(loaded=>{doc.fonts.add(loaded);return doc.fonts.check('600 20px "'+FONT_FAMILY+'"','ਪੰਜਾਬੀ');});
 }).catch(()=>false);
 return fontPromise;
}
function line(c,...p){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke();}
function circle(c,x,y,r){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();}
function icon(c,kind,x,y,col){
 c.save();c.translate(x,y);c.strokeStyle=col;c.fillStyle=col;c.lineWidth=2.5;c.lineCap='round';c.lineJoin='round';
 switch(kind){
  case 'tea':c.strokeRect(-13,-7,20,16);c.beginPath();c.arc(8,0,7,-Math.PI/2,Math.PI/2);c.stroke();line(c,-18,13,16,13);line(c,-7,-12,-5,-18,-6,-22);line(c,0,-12,2,-18,1,-22);break;
  case 'bag':c.strokeRect(-15,-7,30,25);c.beginPath();c.arc(0,-8,7,Math.PI,0);c.stroke();line(c,-9,2,9,2);break;
  case 'book':line(c,0,-10,-15,-14,-15,10,0,16,15,10,15,-14,0,-10,0,16);line(c,-11,-6,-4,-3);line(c,4,-3,11,-6);break;
  case 'bike':circle(c,-12,6,9);circle(c,12,6,9);line(c,-12,6,-3,-5,12,6,0,6,-3,-5,-7,-10);line(c,8,-10,12,6,15,-10);break;
  case 'bread':c.beginPath();c.arc(0,0,17,Math.PI,2*Math.PI);c.lineTo(17,12);c.lineTo(-17,12);c.closePath();c.stroke();line(c,-9,-7,-5,1);line(c,-1,-9,3,-1);line(c,7,-7,11,1);break;
  case 'textile':c.strokeRect(-15,-16,30,32);for(const k of [-10,-2,6])line(c,-8,k-5,0,k+3,8,k-5);break;
  case 'garden':line(c,0,16,0,-14);c.beginPath();c.moveTo(0,-3);c.quadraticCurveTo(-18,-15,-13,1);c.quadraticCurveTo(-6,4,0,-3);c.moveTo(0,4);c.quadraticCurveTo(18,-8,14,7);c.quadraticCurveTo(6,11,0,4);c.stroke();line(c,-12,16,12,16);break;
  case 'meal':c.beginPath();c.arc(0,-2,16,Math.PI,0);c.stroke();line(c,-20,-2,20,-2);line(c,-18,7,18,7);line(c,0,-18,0,-21);break;
  default:line(c,-14,0,0,-15,14,0,0,15,-14,0);line(c,-6,0,0,-6,6,0,0,6,-6,0);break;
 }
 c.restore();
}
export function signUv(index,u,v){
 const a=SYLVAN_SIGN_ATLAS;if(index<0||index>=a.max||!Number.isInteger(index))throw RangeError('invalid Sylvan sign index');
 const x=index%a.columns*a.cellW,y=Math.floor(index/a.columns)*a.cellH;
 // Inset by 1.5px avoids atlas seams while retaining the complete artwork.
 return [(x+1.5+u*(a.cellW-3))/a.width,1-(y+1.5+(1-v)*(a.cellH-3))/a.height];
}
export function paintSylvanSignAtlas(canvas,labels,localized=false){
 const a=SYLVAN_SIGN_ATLAS;if(labels.length>a.max)throw RangeError('Sylvan sign budget');
 canvas.width=a.width;canvas.height=a.height;const c=canvas.getContext('2d');if(!c)return false;
 c.clearRect(0,0,a.width,a.height);
 labels.forEach((label,i)=>{
  const x=i%a.columns*a.cellW,y=Math.floor(i/a.columns)*a.cellH,w=a.cellW,h=a.cellH,d=SYLVAN_SIGN_COPY[label]||FALLBACK;
  c.fillStyle=d.bg;c.fillRect(x+1,y+1,w-2,h-2);
  c.strokeStyle=d.stripe;c.lineWidth=1.6;c.strokeRect(x+5,y+5,w-10,h-10);
  c.fillStyle=d.stripe;c.fillRect(x+9,y+10,52,h-20);
  icon(c,d.mark,x+35,y+33,d.bg);
  c.fillStyle=d.ink;c.textAlign='left';c.textBaseline='middle';
  c.font='bold 24px sans-serif';
  c.fillText(label,x+76,y+(localized?20:33),w-91);
  if(localized&&d.pa){c.font='600 19px "'+FONT_FAMILY+'"';c.fillText(d.pa,x+76,y+46,w-91);}
 });
 return true;
}
export function createSylvanSignage(parent,homes,site){
 if(typeof document==='undefined')return null;
 const homesWithSigns=homes.filter(h=>h.kind==='shop');if(!homesWithSigns.length)return null;
 const canvas=document.createElement('canvas'),labels=homesWithSigns.map(h=>h.label);
 if(!paintSylvanSignAtlas(canvas,labels,false))return null;
 const geos=[];for(const [i,h] of homesWithSigns.entries()){
  const g=new T.PlaneGeometry(3.5,.60).toNonIndexed(),uv=g.attributes.uv;for(let j=0;j<uv.count;j++)uv.setXY(j,...signUv(i,uv.getX(j),uv.getY(j)));
  g.rotateY(h.yaw);g.translate(h.x-site.x,h.y+2.75,h.z+h.face*(h.front+.07)-site.z);geos.push(g);
 }
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const material=new T.MeshStandardMaterial({map:texture,roughness:.82,side:T.FrontSide}),geometry=mergeGeometries(geos);geos.forEach(g=>g.dispose());
 const mesh=new T.Mesh(geometry,material);mesh.name='Sylvan bilingual original storefront signs · one batch';parent.add(mesh);
 let closed=false;
 const ready=loadFont(document).then(ok=>{if(!closed&&ok){paintSylvanSignAtlas(canvas,labels,true);texture.needsUpdate=true;return true}return false});
 return {mesh,texture,ready,dispose(){if(closed)return;closed=true;mesh.removeFromParent();geometry.dispose();material.dispose();texture.dispose()}};
}
