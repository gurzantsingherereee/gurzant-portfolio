"""Refresh hosted atlas using actual integrated runtime SVG + accepted port registry.

Usage:
 python tools/map-atlas/add-sunset-port.py <runtime country SVG> <runtime registry JSON> <new hosted directory> <offline HTML>
Requires previous verified public/atlas payload. Pure deterministic local update;
never use fabricated routes or rewrite the original canonical geography.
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
registry=json.loads(registry_path.read_text())
assert registry['nationalTransport'] is False and registry['localRoadLength']==2730
assert len(registry['roads'])==5 and len(registry['walks'])==2 and len(registry['decks'])==5
assert len(registry['locations'])==6
xml=ET.parse(svg_path).getroot()
def find(attr):
 nodes=[n for n in xml.iter() if attr in n.attrib]
 assert len(nodes)==1,attr
 return nodes[0]
roads=find('data-local-physical-roads')
assert len([q for q in roads if 'data-map-physical-road' in q.attrib])==201
assert len([q for q in roads if 'data-map-physical-highway' in q.attrib])==22
walks=find('data-physical-walks');decks=find('data-map-physical-facility-decks')
# Compare actual line endpoints to accepted registry, preserving all old route
# paths. Runtime roads are downsampled for SVG display, not physically rerouted.
point=lambda q:(float(q['x']),float(q['z']))
def coords(n):return [tuple(map(float,p.split(','))) for p in n.attrib['points'].split()]
def near(a,b,t=.03): return abs(a[0]-b[0])<t and abs(a[1]-b[1])<t
def matches(n,run):
 p=coords(n);return near(p[0],point(run[0])) and near(p[-1],point(run[-1]))
new_roads=[]
for i,run in enumerate(registry['roads']):
 matches_i=[j for j,n in enumerate(roads) if 'data-map-physical-road' in n.attrib and matches(n,run)]
 assert len(matches_i)==1
 j=matches_i[0];n=roads[j]
 assert 'data-map-physical-highway' not in n.attrib and j>0
 outline=roads[j-1];assert outline.attrib['points']==n.attrib['points']
 new_roads.extend([outline,n])
new_walks=[]
for run in registry['walks']:
 matching=[n for n in walks if matches(n,run)];assert len(matching)==1;new_walks.append(matching[0])
assert len(decks)==len(registry['decks'])==5
for n,run in zip(decks,registry['decks']):
 assert len(coords(n))==len(run)==4 and all(near(a,point(b)) for a,b in zip(coords(n),run))
# Each location must be independently registered as built on the actual map.
for site in registry['locations']:
 node=[n for n in xml.iter() if n.attrib.get('data-map-site')==site['id']]
 assert len(node)==1 and node[0].attrib.get('data-planned')=='false'
 assert not any(p['id']==site['id'] for p in data['places'])
 if site.get('majorBuiltSite'):
  assert 'data-map-major-built-site' in node[0].attrib
  assert node[0].attrib.get('display')=='inline'
 detail=('Physical local cargo harbour: 2.73 km of connected service roads, two supported berths, cargo cranes, warehouses and two moored civil freighters. National road/rail connections remain unbuilt; this is not a complete metropolis.' if site.get('majorBuiltSite') else 'Physical local harbour location from actual runtime registry. No national connection is implied.')
 data['places'].append({'id':site['id'],'name':site['name'],'x':site['x'],'z':site['z'],'category':'industry','status':'built','detail':detail,**({'majorBuiltSite':True} if site.get('majorBuiltSite') else {})})
assert any(p['id']=='sunset-surf' and p['status']=='planned' for p in data['places'])
def serialize(n,attrib=None):
 tag=n.tag.split('}')[-1]
 from html import escape
 attrs=attrib or n.attrib
 return '<'+tag+''.join(' '+k+'="'+escape(str(v),quote=True)+'"' for k,v in attrs.items())+'></'+tag+'>'
road_markup=[]
for i,n in enumerate(new_roads):
 attrs=dict(n.attrib)
 attrs['vector-effect']='non-scaling-stroke'
 attrs['stroke-width']=str(float(attrs['data-map-stroke'])*1.65)
 if 'data-map-physical-road' in attrs:attrs['data-map-physical-road']=str(196+i//2)
 road_markup.append(serialize(n,attrs))
def replace_group(body,attr,append='',prefix=''):
 pat=re.compile(r'<g[^>]*'+re.escape(attr)+r'[^>]*>.*?</g>',re.S)
 m=pat.search(body);assert m and not pat.search(body,m.end())
 value=m.group(0);return body[:m.start()]+prefix+value[:-4]+append+'</g>'+body[m.end():]
deck_markup='<g data-map-physical-facility-decks="" display="none">'+''.join(serialize(n,{**n.attrib,'vector-effect':'non-scaling-stroke','stroke-width':'.5'}) for n in decks)+'</g>'
body=replace_group(body,'data-local-physical-roads',''.join(road_markup),deck_markup)
body=replace_group(body,'data-physical-walks',''.join(serialize(n) for n in new_walks))
data['counts']['roads']=201
data['source']='Actual merged physical map registry: Southeast country, Sunset cargo harbour local-only access'
rest=rest.replace("p.id==='capital'?100:p.category==='airport'?90:","p.id==='capital'?100:p.majorBuiltSite?95:p.category==='airport'?90:")
rest=rest.replace("group('[data-physical-walks]',v.span<12000);","group('[data-physical-walks]',v.span<12000);group('[data-map-physical-facility-decks]',v.span<12000);")
rest=rest.replace("c.category==='airport'?1.8:c.category==='station'?1.45", "c.majorBuiltSite?2.2:c.category==='airport'?1.8:c.category==='station'?1.45")
assert 'majorBuiltSite?95' in rest and 'data-map-physical-facility-decks' in rest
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
print(json.dumps({'places':len(data['places']),'roads':data['counts']['roads'],'decks':len(registry['decks']),'walks':len(registry['walks']),'manifest':next_manifest},indent=2))
