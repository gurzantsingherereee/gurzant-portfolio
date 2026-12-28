// Mount the *flight* on the actual visible viewport. The normal portfolio's meta,
// page scroll and inline styles are restored byte-for-byte on Exit.
export function viewportRect(win,doc){
 const vv=win.visualViewport,root=doc.documentElement;
 const positive=(...v)=>v.find(x=>Number.isFinite(x)&&x>0)||1;
 return {width:Math.floor(positive(vv?.width,win.innerWidth,root.clientWidth)),height:Math.floor(positive(vv?.height,win.innerHeight,root.clientHeight)),
  left:Math.max(0,Number.isFinite(vv?.offsetLeft)?vv.offsetLeft:0),top:Math.max(0,Number.isFinite(vv?.offsetTop)?vv.offsetTop:0)};
}
export function lockFlightViewport(overlay,win=window,doc=document){
 const body=doc.body,html=doc.documentElement,meta=doc.querySelector('meta[name="viewport"]'),priorMeta=meta?.getAttribute('content');
 const scroll={x:win.scrollX||0,y:win.scrollY||0};
 const save=(s,keys)=>keys.map(k=>[k,s[k]]),restore=(s,items)=>items.forEach(([k,v])=>{s[k]=v});
 const b=save(body.style,['position','top','left','width','height','overflow','overscrollBehavior']),h=save(html.style,['overflow','overscrollBehavior']);
 Object.assign(body.style,{position:'fixed',top:-scroll.y+'px',left:-scroll.x+'px',width:'100%',height:'100%',overflow:'hidden',overscrollBehavior:'none'});
 Object.assign(html.style,{overflow:'hidden',overscrollBehavior:'none'});
 // viewport-fit=cover is only active under the simulator, enabling accurate iOS notch insets.
 if(meta&&!/(?:^|,)\s*viewport-fit\s*=/i.test(priorMeta||''))meta.setAttribute('content',(priorMeta?priorMeta+', ':'')+'viewport-fit=cover');
 else if(meta&&priorMeta)meta.setAttribute('content',priorMeta.replace(/(viewport-fit\s*=\s*)[^,]+/i,'$1cover'));
 let last=null;
 function sync(){
  const r=viewportRect(win,doc);
  if(!last||Object.keys(r).some(k=>Math.abs(r[k]-last[k])>.25)){
   overlay.style.setProperty('--flight-vp-width',r.width+'px');overlay.style.setProperty('--flight-vp-height',r.height+'px');
   overlay.style.setProperty('--flight-vp-left',r.left+'px');overlay.style.setProperty('--flight-vp-top',r.top+'px');last=r;
  }
  return r;
 }
 sync();
 return{sync,restore(){restore(body.style,b);restore(html.style,h);if(meta){if(priorMeta===null)meta.removeAttribute('content');else meta.setAttribute('content',priorMeta)}try{win.scrollTo(scroll.x,scroll.y)}catch{}}};
}
