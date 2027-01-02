// Update only verified route descriptions, preserving the actual atlas geometry and compressed body.
import fs from 'node:fs';import path from 'node:path';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
import {CHARTER_VERIFIED_ROUTES} from '../../assets/drone/civil-charter.js';
const [folder,offline]=process.argv.slice(2);assert(folder&&offline);
const p=f=>path.join(folder,f),m=JSON.parse(fs.readFileSync(p('manifest.json'),'utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
const body=gunzipSync(Buffer.concat(m.chunks.map(c=>fs.readFileSync(p(c.name)))));assert.equal(sha(body),m.bodySha256);
const oldViewer=fs.readFileSync(p(m.viewerFile),'utf8'),match=oldViewer.match(/const DATA=(.*);/);assert(match);
const d=JSON.parse(match[1]),airports=d.places.filter(x=>x.category==='airport'&&x.status==='built');assert.equal(airports.length,3);
for(const a of airports){
 const destinations=CHARTER_VERIFIED_ROUTES.filter(r=>r.from===a.id).map(r=>{const q=airports.find(x=>x.id===r.to);assert(q);return q.name});
 assert(destinations.length>0);
 const detail=a.detail.replace(/Passenger charter available to [^.]+\./,'Passenger charter available to '+destinations.join(', ')+'.');assert(detail.includes(destinations.join(', ')));a.detail=detail;
}
const viewer=oldViewer.replace(match[0],()=>('const DATA='+JSON.stringify(d)+';')),name='viewer-'+sha(viewer).slice(0,12)+'.js';
const html=fs.readFileSync(p('index.html'),'utf8'),head=html.split('</head>')[0]+'</head>',out=head+'<body>'+body.toString()+'<script>'+viewer+'</script></body></html>';
fs.writeFileSync(offline,out);fs.writeFileSync(p(name),viewer);fs.unlinkSync(p(m.viewerFile));m.viewerFile=name;m.viewerSha256=sha(viewer);m.offlineSha256=sha(out);
const oldBoot=m.bootFile;delete m.bootFile;const boot=fs.readFileSync(p(oldBoot),'utf8').replace(/const expected=.*?;\n/,()=>('const expected='+JSON.stringify(m)+';\n'));m.bootFile='boot-'+sha(boot).slice(0,12)+'.js';fs.writeFileSync(p(m.bootFile),boot);fs.unlinkSync(p(oldBoot));
fs.writeFileSync(p('index.html'),html.replace(oldBoot,m.bootFile));fs.writeFileSync(p('manifest.json'),JSON.stringify(m,null,2)+'\n');
console.log(JSON.stringify({airports:airports.map(a=>({id:a.id,detail:a.detail})),bodySha:m.bodySha256,offlineSha:m.offlineSha256}));
