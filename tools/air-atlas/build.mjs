import {build} from 'esbuild';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {resolve,dirname} from 'node:path';
const dir=dirname(fileURLToPath(import.meta.url));
const {outputFiles}=await build({entryPoints:[resolve(dir,'flight.js')],bundle:true,minify:true,format:'iife',write:false});
const three=dirname(createRequire(import.meta.url).resolve('three'));
const license=readFileSync(resolve(three,'../LICENSE'),'utf8');
const html=readFileSync(resolve(dir,'index.html'),'utf8');
const entry='<script type="module" src="./flight.js"></script>';
if(!html.includes(entry)) throw new Error('Flight entry missing');
const script='/*'+license+'*/\n'+outputFiles[0].text;
if(process.argv[2]){
 const target=dirname(process.argv[2]);
 mkdirSync(target,{recursive:true});
 // Honour the main site's script-src policy. Only offline copies inline the engine.
 writeFileSync(resolve(target,'survey.js'),script);
 writeFileSync(process.argv[2],html.replace(entry,'<script defer src="./survey.js"></script>'));
}else{
 writeFileSync('Drone-World.html',html.replace(entry,()=>'<script>'+script.replaceAll('</script','<\\/script')+'</script>'));
}
