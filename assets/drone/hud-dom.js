// HUD runs during every real play session. Avoid invalidating SVG/DOM style
// and recreating text nodes when the presented value has not changed.
export function textIfChanged(node,value){
 const text=String(value);
 if(node.textContent===text)return false;
 node.textContent=text;return true;
}
export function attrIfChanged(node,name,value){
 const text=String(value);
 if(node.getAttribute(name)===text)return false;
 node.setAttribute(name,text);return true;
}
export function removeAttrIfPresent(node,name){
 if(!node.hasAttribute(name))return false;
 node.removeAttribute(name);return true;
}
export function styleIfChanged(node,name,value){
 if(node.style[name]===value)return false;
 node.style[name]=value;return true;
}
export function hideIfChanged(node,hidden){
 hidden=!!hidden;if(node.hidden===hidden)return false;
 node.hidden=hidden;return true;
}
export function classIfChanged(node,name,on){
 on=!!on;if(node.classList.contains(name)===on)return false;
 node.classList.toggle(name,on);return true;
}
