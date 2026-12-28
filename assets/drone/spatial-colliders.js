// Spatial broad phase for the portfolio city. The existing contact/landing
// algorithms still make every final decision, using original source order.
export class SceneColliderList extends Array {
  static get [Symbol.species](){return Array}
  // Bounds are immutable once registered. Streaming appends via push; for an
  // edited/replaced bound use splice. Destructive operations invalidate indexes
  // even if the collection returns to its old length between rendered frames.
  revision=0;
  splice(...args){this.revision++;return super.splice(...args)}
  pop(){this.revision++;return super.pop()}
  shift(){this.revision++;return super.shift()}
  unshift(...args){this.revision++;return super.unshift(...args)}
  sort(compare){this.revision++;return super.sort(compare)}
  reverse(){this.revision++;return super.reverse()}
  copyWithin(...args){this.revision++;return super.copyWithin(...args)}
  fill(...args){this.revision++;return super.fill(...args)}
}

export function createColliderQuery({cell=12,projectBatch=null}={}){
  let source=null,revision=-1,count=0,serial=0;
  const cells=new Map(),large=[],entries=[],seen=[];
  function reset(){
    cells.clear();large.length=entries.length=seen.length=0;count=0;serial=0;
  }
  function sync(boxes){
    if(boxes!==source||boxes.revision!==revision||boxes.length<count){
      reset();source=boxes;revision=boxes.revision;
    }
    // Most frame calls hit this branch without walking the city.
    if(count===boxes.length)return;
    const from=count,projected=projectBatch?projectBatch(boxes.slice(from)):null;
    for(;count<boxes.length;count++){
      const b=projected?projected[count-from]:boxes[count];
      entries[count]=b;
      if(!b||!Number.isFinite(b.minX)||!Number.isFinite(b.maxX)||!Number.isFinite(b.minZ)||!Number.isFinite(b.maxZ))continue;
      const x0=Math.floor(b.minX/cell),x1=Math.floor(b.maxX/cell),z0=Math.floor(b.minZ/cell),z1=Math.floor(b.maxZ/cell);
      // A city-sized collider is checked on each query rather than exploding the grid.
      if((x1-x0+1)*(z1-z0+1)>256){large.push(count);continue}
      for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
        const key=x+','+z;let bucket=cells.get(key);if(!bucket){bucket=[];cells.set(key,bucket)}
        bucket.push(count);
      }
    }
  }
  function rect(x0,z0,x1,z1){
    const ids=[],stamp=++serial;
    const collect=id=>{
      if(seen[id]===stamp)return;seen[id]=stamp;
      const b=entries[id];
      if(b&&b.minX<=x1&&b.maxX>=x0&&b.minZ<=z1&&b.maxZ>=z0)ids.push(id);
    };
    const loX=Math.floor(x0/cell),hiX=Math.floor(x1/cell),loZ=Math.floor(z0/cell),hiZ=Math.floor(z1/cell);
    // During a teleport/long cinematic blend, bounded linear work is cheaper and
    // safer than iterating an arbitrarily large, mostly empty cell rectangle.
    if((hiX-loX+1)*(hiZ-loZ+1)>1024){
      for(let i=0;i<count;i++)collect(i);
    }else{
      for(let x=loX;x<=hiX;x++)for(let z=loZ;z<=hiZ;z++){
        const bucket=cells.get(x+','+z);if(bucket)for(const id of bucket)collect(id);
      }
      for(const id of large)collect(id);
      ids.sort((a,b)=>a-b);
    }
    return ids.map(id=>entries[id]);
  }
  function near(x,z,r){return rect(x-r,z-r,x+r,z+r)}
  function movement(a,b,r){return rect(Math.min(a.x,b.x)-r,Math.min(a.z,b.z)-r,Math.max(a.x,b.x)+r,Math.max(a.z,b.z)+r)}
  function camera(state,wanted,previous,pad){
    const x=previous?.[0]??state.x,z=previous?.[2]??state.z;
    return rect(Math.min(state.x,wanted[0],x)-pad,Math.min(state.z,wanted[2],z)-pad,Math.max(state.x,wanted[0],x)+pad,Math.max(state.z,wanted[2],z)+pad);
  }
  return{sync,rect,near,movement,camera};
}
