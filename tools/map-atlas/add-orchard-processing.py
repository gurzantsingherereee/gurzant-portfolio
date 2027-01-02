"""Append only actual runtime Orchard Processing compound, retaining approved atlas.
Usage: python tools/map-atlas/add-orchard-farm.py <actual runtime SVG> <new folder> <offline HTML>
"""
import gzip, hashlib, json, re, sys, collections
from pathlib import Path
from xml.etree import ElementTree as ET
from html import escape
root=Path(__file__).resolve().parents[2]; old=root/'public/atlas'
svg_path,out,offline=map(Path,sys.argv[1:])
manifest=json.loads((old/'manifest.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
old_body=gzip.decompress(b''.join((old/ch['name']).read_bytes() for ch in manifest['chunks']))
assert sha(old_body)==manifest['bodySha256'];body=old_body.decode()
viewer=(old/manifest['viewerFile']).read_text();m=re.search(r'const DATA=',viewer);assert m
data,end=json.JSONDecoder().raw_decode(viewer[m.end():]);rest=viewer[m.end()+end:]
assert len(data['places'])==130 and data['counts']['roads']==305
centres=[-22205]
xml=ET.parse(svg_path).getroot()
def find(attr):
 nodes=[n for n in xml.iter() if attr in n.attrib];assert len(nodes)==1,attr;return nodes[0]
roads=find('data-local-physical-roads')
old_paths=collections.Counter(re.findall(r'<polyline[^>]*points="([^"]+)"[^>]*data-map-physical-road="[^"]+"',body))
actual=collections.Counter(n.attrib['points'] for n in roads if 'data-map-physical-road' in n.attrib)
assert sum(old_paths.values())==305 and sum(actual.values())==318 and not old_paths-actual
diff=actual-old_paths;assert sum(diff.values())==13
new=[]
for j,n in enumerate(roads):
 if 'data-map-physical-road' not in n.attrib or n.attrib['points'] not in diff:continue
 assert 'data-map-physical-highway' not in n.attrib and j>0
 coords=[tuple(map(float,p.split(','))) for p in n.attrib['points'].split()]
 assert all(any(c-65.05<=x<=c+65.05 for c in centres) and -8190.05<=z<=-8019.95 for x,z in coords)
 assert roads[j-1].attrib['points']==n.attrib['points']
 new.extend([roads[j-1],n])
assert len(new)==26
def serialize(n,attrs):
 return '<'+n.tag.split('}')[-1]+''.join(' '+k+'="'+escape(str(v),quote=True)+'"' for k,v in attrs.items())+'></'+n.tag.split('}')[-1]+'>'
markup=[]
for i,n in enumerate(new):
 attrs={**n.attrib,'vector-effect':'non-scaling-stroke','stroke-width':str(float(n.attrib['data-map-stroke'])*1.65)}
 if 'data-map-physical-road' in attrs:attrs['data-map-physical-road']=str(305+i//2)
 markup.append(serialize(n,attrs))
pat=re.compile(r'<g[^>]*data-local-physical-roads[^>]*>.*?</g>',re.S)
a=pat.search(body);assert a and not pat.search(body,a.end());body=body[:a.end()-4]+''.join(markup)+body[a.end()-4:]
for i,c in enumerate(centres,2):
 id='orchard-processing-yard'
 node=[n for n in xml.iter() if n.attrib.get('data-map-site')==id];assert len(node)==1 and node[0].attrib.get('data-planned')=='false'
 assert not any(p['id']==id for p in data['places'])
 data['places'].append(dict(id=id,name='Orchard Grain & Produce Works',x=c,z=-8123,category='industry',status='built',detail='Physical grain mill, produce cold store and dispatch office; two silos, four delivery trucks, loading yards and 828 metres of actual connected asphalt lanes. No factory interior, scheduled freight or new teleport claimed.'))
data['counts']['roads']=318
data['source']='Actual merged physical map registry: Southeast country, Sunset Harbour Town, Astra summit and Orchard agricultural belt and physical grain and produce works'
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
print(json.dumps({'places':len(data['places']),'roads':data['counts']['roads'],'addedRoads':13,'manifest':next_manifest},indent=2))
