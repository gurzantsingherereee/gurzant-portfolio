// Original bounded Coral Haven coastal composition; all dimensions in metres.
// Real physical terrain vertices, not decorative terrain behind a fake floor.
// Two limestone headlands frame the unchanged swimming beach, a small offshore
// rocky island, and a forested ridge inland. All existing hotel, dry walk, and
// free-swimming access runs through a protected central opening.
export const CORAL_COVE=Object.freeze({x:431102.54197708465,z:287979.7971784627,span:650});
const {x:X,z:Z}=CORAL_COVE;
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const blend=(a,b,t)=>a+(b-a)*t;
const noise=(u,v)=>.58*Math.sin(u*.095+v*.071)+.27*Math.sin(u*.219-v*.103)+.15*Math.sin(u*.287+v*.231);
export function coralCoastCoords(x,z){const dx=x-X,dz=z-Z;return {u:dx*.432-dz*.901,v:-dx*.901-dz*.432};}
export function inCoralCove(x,z){const dx=x-X,dz=z-Z;return Math.abs(dx)<650&&Math.abs(dz)<650;}
function mound(u,v,cu,cv,ru,rv,peak){
 const a=(u-cu)/ru,b=(v-cv)/rv;
 const angle=Math.atan2(b,a),r=Math.hypot(a,b)/(1+.105*Math.sin(angle*5+.63)+.055*Math.cos(angle*9+1.2));
 if(r>=1.13)return 0;
 // Rocky outer apron, then steep escarpment and rounded wooded crown.
 const edge=1-smooth((r-.84)/.29);
 const top=.25+.75*(1-smooth((r-.32)/.84));
 return peak*edge*(.48+.52*top)*(.98+.10*noise(u,v));
}
export function sculptCoralCoast(sample,x,z){
 if(!inCoralCove(x,z)||!sample)return sample;
 const {u,v}=coralCoastCoords(x,z);
 // Physical dry bank and forecourt / hotel survey are never regraded.
 const protectedPath=Math.abs(u)<105&&v<83;
 // Inland flank backs the hotel, never blocks its front approach.
 const ridge=mound(u,v,-15,158,310,94,45);
 const north=mound(u,v,196,-1,86,123,52);
 const south=mound(u,v,-195,11,105,129,58);
 const island=mound(u,v,287,-201,61,53,28);
 const relief=protectedPath?0:Math.max(ridge,north,south,island);
 // Terrain bed in the central swimming corridor and beyond the cove remains
 // byte-for-byte unchanged. Only real physical heights can create dry land.
 const raised=relief>0.08?Math.max(sample.height,sample.level-2.65+relief):sample.height;
 if(raised===sample.height){
  if(sample.distance>=0&&Math.abs(u)<107&&v<85&&v>-14)return {...sample,coastStyle:'sand'};
  return sample;
 }
 const wet=raised<sample.level,above=raised-sample.level;
 // Rocky lower cliffs and strata, dense wooded crest reserved for actual
 // existing terrain tree streaming which handles their physical obstacles.
 const green=above>18&&noise(u,v)*.5+.5>blend(.75,.12,smooth((above-18)/24));
 const style=wet?null:above<1.4?'sand':green?'canopy':'cliff';
 const distance=(wet?-1:1)*Math.max(.001,Math.abs(above)*5);
 return {...sample,height:raised,distance,kind:wet?sample.kind||'sea':null,
   biome:wet?'ocean':green?'forest':'coast',coastStyle:style};
}
export function coralCoastDepth(x,z,bed,level){
 // Restrict beach water treatment to this one local region. Negative
 // sentinel keeps previous water visuals unmodified outside this coast.
 return inCoralCove(x,z)?Math.max(0,level-bed):-1;
}
