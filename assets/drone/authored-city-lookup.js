// Resolve the two authored city districts through their actual owner.
// Both groups are created lazily by scene's district stream and removed on
// disposal. Their GLB host is mounted later by the original decode. Re-read
// live owner references and ancestry each update: no cached miss, no stale
// detached object and no recursive whole-city lookup while waiting.
export function createAuthoredCityLookup(scene,owners=null){
 function ownerRoot(get){
  const node=get();
  if(!node)return undefined;
  // The current authored roots are direct scene children; follow ancestry
  // so a correctly reparented root remains available, but a detached
  // subtree cannot supply traffic surfaces or ambient-walker geometry.
  for(let parent=node.parent;parent;parent=parent.parent)if(parent===scene)return node;
  return undefined;
 }
 function mounted(name,get){
  if(typeof get!=='function')return scene.getObjectByName(name);
  const node=ownerRoot(get);return node?.name===name?node:undefined;
 }
 const bazaar=()=>mounted('old-bazaar-original-art',owners?.bazaar);
 const downtown=()=>mounted('coastal-downtown-stage1',owners?.downtown);
 function downtownHost(){
  const name='original-downtown-glb-host';
  if(typeof owners?.downtown!=='function')return scene.getObjectByName(name);
  const root=ownerRoot(owners.downtown);
  // createDowntown mounts the named GLB host directly under its own group.
  // Search that live group only; before decode it is small. A nested host
  // remains supported, and removed/replaced children are discovered anew.
  return root?.children.find(o=>o.name===name)||root?.getObjectByName(name);
 }
 return {bazaar,downtown,downtownHost};
}
