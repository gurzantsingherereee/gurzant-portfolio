import * as T from 'three';
import {createSylvanSignage,SYLVAN_SIGN_COPY} from '../assets/drone/sylvan-signage.js';
const labels=Object.keys(SYLVAN_SIGN_COPY),parent=new T.Group(),site={x:-23100,z:-8090};
const homes=labels.map((label,i)=>({label,kind:'shop',x:site.x+i*6,z:site.z+(i%2?8:-8),y:93,front:4,face:i%2?-1:1,yaw:i%2?Math.PI:0}));
const sign=createSylvanSignage(parent,homes,site);
const ok=await sign.ready;
document.querySelector('#view').append(sign.texture.image);
document.querySelector('#status').textContent=ok?'Local Gurmukhi font loaded · 12 signs · one mesh · English / ਪੰਜਾਬੀ':'Font failed · English fallback';
window.sylvanSignProof={ok,labels:labels.length,draws:parent.children.length,w:sign.texture.image.width,h:sign.texture.image.height,loaded:document.fonts.check('600 19px "AIR Gurmukhi Signage"','ਪੰਜਾਬੀ')};
