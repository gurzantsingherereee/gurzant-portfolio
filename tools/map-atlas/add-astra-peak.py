"""Add only the surveyed physical Astra peak to the previously accepted atlas.
Usage: python tools/map-atlas/add-astra-peak.py <runtime country SVG> <peak registry JSON> <new hosted directory> <offline HTML>
"""
import gzip, hashlib, json, re, sys
from pathlib import Path
from xml.etree import ElementTree as ET

root=Path(__file__).resolve().parents[2]
old=root/'public/atlas'
svg_path,registry_path,out,offline=map(Path,sys.argv[1:])
manifest=json.loads((old/'manifest.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
old_body=gzip.decompress(b''.join((old/ch['name']).read_bytes() for ch in manifest['chunks']))
assert sha(old_body)==manifest['bodySha256']
body=old_body.decode()
viewer=(old/manifest['viewerFile']).read_text();m=re.search(r'const DATA=',viewer);assert m
data,end=json.JSONDecoder().raw_decode(viewer[m.end():]);rest=viewer[m.end()+end:]
assert len(data['places'])==116 and data['counts']['roads']==201
registry=json.loads(registry_path.read_text())
assert [s['id'] for s in registry['sites']]==['astra-snow-peak','astra-peak-trailhead']
xml=ET.parse(svg_path).getroot()
def find(attr):
 nodes=[n for n in xml.iter() if attr in n.attrib];assert len(nodes)==1,attr;return nodes[0]
def serialize(n):
 from html import escape
 return '<'+n.tag.split('}')[-1]+''.join(' '+k+'="'+escape(str(v),quote=True)+'"' for k,v in n.attrib.items())+'></'+n.tag.split('}')[-1]+'>'
for s in registry['sites']:
 nodes=[n for n in xml.iter() if n.attrib.get('data-map-site')==s['id']]
 assert len(nodes)==1 and nodes[0].attrib.get('data-planned')=='false'
 assert not any(p['id']==s['id'] for p in data['places'])
 detail=('Physical 1,450 m snow-capped summit on the existing country heightfield. Local snowfall and a shared-surface walking trail from the West Ridge road shoulder. No teleport, drivable road or railway to the summit.' if s['id']=='astra-snow-peak' else 'Physical pedestrian access from the existing West Ridge roadway via a short shoulder ramp. The roughly 10.3 km total approach and summit route is walking-only; local snow starts high on the mountain.')
 data['places'].append({**s,'category':'mountain','status':'built','detail':detail})
walks=find('data-physical-walks');matches=[n for n in walks if n.attrib['points'].endswith('-11004.00,-9800.00')]
assert len(matches)==1 and len(matches[0].attrib['points'].split())==registry['trailPoints']
relief=find('data-atlas-summit-relief');assert [int(n.attrib['data-map-contour-metres']) for n in relief]==registry['contours']==[250,500,800,1050,1280,1410]
assert not 'data-atlas-summit-relief' in body
# Add vector relief after the existing regional relief, before authored hydrography.
pat=re.compile(r'<g[^>]*data-map-atlas-hydro[^>]*>');m2=pat.search(body);assert m2 and not pat.search(body,m2.end())
relief_markup='<g data-atlas-summit-relief="" aria-label="Surveyed physical summit relief">'+''.join(serialize(n) for n in relief)+'</g>'
body=body[:m2.start()]+relief_markup+body[m2.start():]
pat=re.compile(r'<g[^>]*data-physical-walks[^>]*>.*?</g>',re.S);m2=pat.search(body);assert m2 and not pat.search(body,m2.end())
body=body[:m2.end()-4]+serialize(matches[0])+body[m2.end()-4:]
data['source']='Actual merged physical map registry: Southeast country, Sunset cargo harbour local-only access, surveyed Astra walking summit'
assert len(data['places'])==118
viewer=viewer[:m.end()]+json.dumps(data,ensure_ascii=False,separators=(',',':'))+rest
viewer_b=viewer.encode();body_b=body.encode();head=(old/'index.html').read_text().split('</head>')[0]+'</head>'
offline_b=(head+'<body>'+body+'<script>'+viewer+'</script></body></html>').encode()
offline.parent.mkdir(parents=True,exist_ok=True);offline.write_bytes(offline_b)
out.mkdir(parents=True,exist_ok=True)
# Explicit clean output directory prevents stale chunk uploads.
assert not any(out.iterdir()),'Use a new empty output directory'
compressed=gzip.compress(body_b,compresslevel=9,mtime=0)
vfile='viewer-'+sha(viewer_b)[:12]+'.js'; (out/vfile).write_bytes(viewer_b)
chunks=[]
for i in range(0,len(compressed),320000):
 chunk=compressed[i:i+320000];name=f'atlas-body-{sha(body_b)[:12]}-{i//320000:02d}.bin';(out/name).write_bytes(chunk);chunks.append({'name':name,'bytes':len(chunk)})
next_manifest={'schema':1,'offlineSha256':sha(offline_b),'bodySha256':sha(body_b),'bodyBytes':len(body_b),'viewerSha256':sha(viewer_b),'viewerFile':vfile,'compressedSha256':sha(compressed),'compressedBytes':len(compressed),'chunks':chunks}
boot=(old/manifest['bootFile']).read_text();boot=re.sub(r'const expected=.*?;\n',lambda _: 'const expected='+json.dumps(next_manifest,separators=(',',':'))+';\n',boot,count=1)
boot_b=boot.encode();boot_name='boot-'+sha(boot_b)[:12]+'.js';(out/boot_name).write_bytes(boot_b)
next_manifest['bootFile']=boot_name;(out/'manifest.json').write_text(json.dumps(next_manifest,indent=2)+'\n')
index=(old/'index.html').read_text().replace(manifest['bootFile'],boot_name);(out/'index.html').write_text(index)
print(json.dumps({'places':len(data['places']),'roads':data['counts']['roads'],'summitContours':registry['contours'],'trailPoints':registry['trailPoints'],'manifest':next_manifest},indent=2))
