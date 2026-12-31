import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {attrIfChanged,textIfChanged,hideIfChanged,classIfChanged,styleIfChanged,removeAttrIfPresent} from '../assets/drone/hud-dom.js';
import {createContinentMap} from '../assets/drone/continent-map.js';
import {makeCityMap} from '../assets/drone/pedestrian.js';
test('HUD updates only changed values and never caches stale external DOM changes',()=>{
 const w=new Window(),d=w.document,n=d.createElement('button');
 assert.equal(textIfChanged(n,'Drive · 20 km/h'),true);
 const child=n.firstChild;
 assert.equal(textIfChanged(n,'Drive · 20 km/h'),false);
 assert.equal(n.firstChild,child);
 assert.equal(attrIfChanged(n,'aria-label','Drive'),true);
 assert.equal(attrIfChanged(n,'aria-label','Drive'),false);
 n.setAttribute('aria-label','Walk');
 assert.equal(attrIfChanged(n,'aria-label','Drive'),true);
 assert.equal(removeAttrIfPresent(n,'aria-label'),true);
 assert.equal(removeAttrIfPresent(n,'aria-label'),false);
 assert.equal(hideIfChanged(n,true),true);assert.equal(hideIfChanged(n,true),false);
 assert.equal(hideIfChanged(n,false),true);
 assert.equal(classIfChanged(n,'selected',true),true);assert.equal(classIfChanged(n,'selected',true),false);
 assert.equal(classIfChanged(n,'selected',false),true);
 assert.equal(styleIfChanged(n,'left','15%'),true);assert.equal(styleIfChanged(n,'left','15%'),false);
 assert.equal(styleIfChanged(n,'left','16%'),true);
 w.close();
});
test('unchanged real regional and city map guide produces zero repeated SVG attribute writes',()=>{
 const w=new Window(),d=w.document,plot=d.createElement('div'),marker=d.createElement('span');
 const city=makeCityMap(d);plot.append(city.svg,marker);d.body.append(plot);
 const map=createContinentMap({plot,cityMap:city.svg,marker,bounds:{minX:-100000,maxX:100000,minZ:-100000,maxZ:100000},cityBounds:{minX:-310,maxX:310,minZ:-575,maxZ:260},localRoads:[[{x:0,z:-600},{x:0,z:-900}]]});
 const p={x:5,z:-700,yaw:0.7},dest={x:10,z:-800};
 city.guide(p,dest);map.update(p,dest);
 let writes=0;
 for(const node of [...city.svg.querySelectorAll('*'),...map.svg.querySelectorAll('*')]){
  const set=node.setAttribute.bind(node),remove=node.removeAttribute.bind(node);
  node.setAttribute=(...args)=>{writes++;return set(...args)};
  node.removeAttribute=(...args)=>{writes++;return remove(...args)};
 }
 const initial=map.svg.querySelector('[data-map-world]').getAttribute('transform'),sameSvg=map.svg;
 for(let i=0;i<1000;i++){city.guide(p,dest);map.update(p,dest);}
 assert.equal(writes,0);
 const moved={x:p.x+1,z:p.z+3,yaw:Math.PI/2};city.guide(moved,dest);map.update(moved,dest);
 assert.notEqual(map.svg.querySelector('[data-map-world]').getAttribute('transform'),initial);
 assert.match(map.svg.querySelector('[data-regional-player]').getAttribute('transform'),/rotate\(-90.00\)/);
 assert.ok(writes>0&&writes<14);
 const after=map.svg.querySelector('[data-map-world]').getAttribute('transform');
 map.update(moved,dest,true);assert.equal(map.mapMode,'country');assert.equal(map.svg,sameSvg);
 map.update(moved,dest,false);assert.equal(map.svg.querySelector('[data-map-world]').getAttribute('transform'),after);
 map.update({x:0,z:0,yaw:0},dest);assert.equal(city.svg.style.display,'none');assert.equal(map.svg.style.display,'block');assert.equal(plot.querySelectorAll('[data-continent-map]').length,1);
 map.dispose();assert.equal(city.svg.style.display,'');w.close();
});
