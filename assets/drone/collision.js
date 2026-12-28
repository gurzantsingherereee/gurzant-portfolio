// Conservative virtual obstacle bounds, used only by the portfolio flight simulation.
export const aabb=(x,y,z,w,h,d)=>({minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-d/2,maxZ:z+d/2});
function overlaps(s,b,r){return s.x>b.minX-r&&s.x<b.maxX+r&&s.y>b.minY-r&&s.y<b.maxY+r&&s.z>b.minZ-r&&s.z<b.maxZ+r}
export function canOccupy(s,boxes,r=.50){return s.y>=.62&&!boxes.some(b=>overlaps(s,b,r))}
export function resolveMovement(s,prev,boxes,r=.50){
 if(canOccupy(s,boxes,r))return false;
 const axes=['x','z','y'];const desired={x:s.x,y:s.y,z:s.z};s.x=prev.x;s.y=Math.max(.62,prev.y);s.z=prev.z;
 for(const a of axes){const old=s[a];s[a]=desired[a];if(!canOccupy(s,boxes,r)){s[a]=old;if(a==='x')s.vx*= -.16;if(a==='z')s.vz*= -.16;if(a==='y')s.height=Math.max(2.6,old)}}
 return true
}
export function segmentHit(a,b,box,pad=.18){
 let lo=0,hi=1;
 for(const [axis,min,max] of [[0,'minX','maxX'],[1,'minY','maxY'],[2,'minZ','maxZ']]){const d=b[axis]-a[axis],lower=box[min]-pad,upper=box[max]+pad;if(Math.abs(d)<1e-9){if(a[axis]<lower||a[axis]>upper)return null;continue}const t1=(lower-a[axis])/d,t2=(upper-a[axis])/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(hi<lo)return null}
 return lo>=0&&lo<=1?lo:null
}
export function safeCamera(from,wanted,boxes){
 const target=[...wanted];target[1]=Math.max(1.0,target[1]);let t=1;for(const b of boxes){const hit=segmentHit(from,target,b,.25);if(hit!==null)t=Math.min(t,Math.max(.03,hit-.055))}
 return from.map((v,i)=>v+(target[i]-v)*t)
}
