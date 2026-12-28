// Usage: node --cpu-prof --cpu-prof-name=air.cpuprofile tests/drone-mobile-runtime-proof.mjs
//        node scripts/summarize-drone-profile.mjs air.cpuprofile
// Cumulative sampled CPU under actual frame callbacks; overlapping categories
// cannot be added. Instrumented Three.js entry, not device/GPU FPS.
import {readFileSync} from 'node:fs';
const files=process.argv.slice(2);
if(!files.length)throw Error('Pass one or more Node CPU profile files.');
for(const file of files){
  const profile=JSON.parse(readFileSync(file,'utf8')),nodes=new Map(profile.nodes.map(n=>[n.id,n])),parent=new Map();
  for(const node of nodes.values())for(const child of node.children||[])parent.set(child,node.id);
  const groups=['frame:world.js','syncControlHud:world.js','controlsActive:world.js','updateGameHud:world.js','querySelector:Element.js','protectFlightCamera:camera-safety.js','resolveMovement:collision.js','checkLanding:world.js'],us=new Map(groups.map(g=>[g,0]));
  for(const [i,sample] of profile.samples.entries()){
    const path=new Set();
    for(let id=sample;id;id=parent.get(id)){
      const {functionName,url}=nodes.get(id).callFrame;path.add(functionName+':'+url.split('/').at(-1));
    }
    if(path.has(groups[0]))for(const name of groups)if(path.has(name))us.set(name,us.get(name)+profile.timeDeltas[i]);
  }
  console.log(file,JSON.stringify(Object.fromEntries([...us].map(([k,v])=>[k,Math.round(v/1000)]))));
}
