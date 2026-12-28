#!/usr/bin/env python3
"""Reproduce V3 repair from the ORIGINAL 2aff9f2 graph.
Usage: python scripts/repair-v3-road-grades.py original-graph.json output-graph.json
Do not pass an already repaired graph; the east ramp is intentionally offset once.
"""
import json,math,collections,sys
if len(sys.argv)!=3:
 raise SystemExit("Usage: repair-v3-road-grades.py ORIGINAL_GRAPH OUTPUT_GRAPH")
g=json.load(open(sys.argv[1]))
roads=g["roads"]; byid={r['id']:r for r in roads}; nodes=collections.defaultdict(list)
# Existing eastbound motorway entrance and a parallel ground collector overlapped for 39m.
# Separate the motorway centreline toward the vacant east-side verge before climbing;
# preserve the exact two route endpoints and all other plan coordinates.
r=byid['east-access-north']; path=r['path']; points=path['points']
for d,q in zip(path['cumulative'],points):
 if 0<d<63:
  offset=12*math.sin(math.pi*d/30) if d<15 else 12 if d<25 else 6*(1+math.cos(math.pi*(d-25)/38))
  q['x']=round(q['x']+offset,6)
c=[0]
for a,b in zip(points,points[1:]):c.append(c[-1]+math.hypot(a['x']-b['x'],a['z']-b['z']))
path['cumulative']=c;path['length']=c[-1]

def distseg(p,a,b):
 dx=b['x']-a['x'];dz=b['z']-a['z'];f=max(0,min(1,((p['x']-a['x'])*dx+(p['z']-a['z'])*dz)/(dx*dx+dz*dz or 1)))
 return math.hypot(p['x']-a['x']-dx*f,p['z']-a['z']-dz*f),f
for r in roads:
 for e in [0,-1]:
  p=r['path']['points'][e]; nodes[(round(p['x'],4),round(p['z'],4),round(p['y'],3))].append((r,e))
plateaus={}
for n,rs in nodes.items():
 if len(rs)<2 or not any(r['kind']=='expressway' for r,e in rs):continue
 for r,e in rs:
  if r['kind']!='expressway':continue
  pts=r['path']['points'][::1 if e==0 else -1]; ds=r['path']['cumulative'][::1 if e==0 else -1];ds=[abs(d-ds[0]) for d in ds]
  last=0
  for k,p in enumerate(pts):
   if ds[k]>50 or ds[k]>last+10:break
   for o,oe in rs:
    if o is r:continue
    pp=o['path']['points'][::1 if oe==0 else -1]
    for a,b in zip(pp,pp[1:]):
     if distseg(p,a,b)[0]<(r['width']+o['width'])/2+1.5:last=ds[k]
  # Extend beyond the final overlap point, preserving the entire verge and lane sweep.
  span=last+1.75
  if n[2]<.2: span=min(span,28.5 if r['id']=='organic-downtown-west-ramp' else 10.5)
  if span>0:plateaus[(r['id'],e)]=(span,n[2])
print('plateaus',plateaus)
def smooth(t):t=max(0,min(1,t)); return t*t*(3-2*t)
maxslope=(0,None)
for r in roads:
 path=r['path']; L=path['length']; p=path['points']; old=[v['y'] for v in p]
 if not any((r['id'],e) in plateaus for e in [0,-1]):continue
 for i,q in enumerate(p):
  d=path['cumulative'][i]; v=old[i]
  for e in [0,-1]:
   if (r['id'],e) not in plateaus:continue
   flat,_=plateaus[r['id'],e]; y=old[0 if e==0 else -1]; dd=d if e==0 else L-d
   # Smooth transition, longer on rings where enough road length is available.
   span=22 if r['id'].startswith('ring-') else 18
   factor=smooth((dd-flat)/span)
   v=y+(v-y)*factor
  # Ramps with two endpoints: smooth piecewise-linear grade between physical merge plateaus.
  if r['kind']=='expressway' and not r['id'].startswith('ring-') and abs(old[-1]-old[0])>1 and all((r['id'],e) in plateaus for e in [0,-1]):
   A=plateaus[r['id'],0][0];B=L-plateaus[r['id'],-1][0];D=B-A;f=max(0,min(D,d-A));ease=min(4,D*.1)
   if f<ease: prog=f*f/(2*ease)
   elif f>D-ease: prog=D-ease-(D-f)**2/(2*ease)
   else: prog=f-ease/2
   v=old[0]+(old[-1]-old[0])*prog/(D-ease)
  if r['id'].startswith('ring-'):
   # Minimum elevation correction required for the full width of a join. Keep original valley profiles,
   # but enforce a max 12% envelope and ease the grade out of the flat landing.
   v=old[i]
   for e in [0,-1]:
    if (r['id'],e) not in plateaus:continue
    A,_=plateaus[r['id'],e]; y=old[0 if e==0 else -1]; df=max(0,(d if e==0 else L-d)-A); delta=.12*(df*df/8 if df<4 else df-2)
    v=max(y-delta,min(y+delta,v))
  q['y']=round(v,5)
 for a,b in zip(p,p[1:]):
  slope=abs(a['y']-b['y'])/max(.0001,math.hypot(a['x']-b['x'],a['z']-b['z']))
  if slope>maxslope[0]:maxslope=(slope,r['id'])
 print(r['id'],'maxΔy',round(max(abs(q['y']-y) for q,y in zip(p,old)),3))
# Dry bank approaches: keep final 8m level through the complete shared turn footprint.
# Shift descent before the actual incident-road overlap; retain measured water deck heights.
# East-exit dry approach retains a level final 9.2 m. Start its descent at the dry bank.
r=byid['east-exit-ground-approach'];path=r['path'];L=path['length'];p=path['points'];y=p[-1]['y']
for d,q in zip(path['cumulative'],p):
 f=smooth((L-d-9.2)/6.5);q['y']=round(y+(q['y']-y)*f,5)
# North river tie and east-bank street share a mildly raised (.38m) landing apron.
# Avoid plunging the narrow bridge deck through its own curve to hit ground level.
r=byid['existing-downtown-north-bank-tie'];path=r['path'];L=path['length'];p=path['points']
for d,q in zip(path['cumulative'],p):
 if d>L-15:
  q['y']=round(.38+(.82-.38)*(1-smooth((d-(L-15))/8)),5)
r=byid['existing-downtown-east-bank'];path=r['path'];a,b=path['points'];L=path['length'];oldY=b['y'];points=[];c=[]
for d in [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,L]:
 f=d/L;points.append({'x':a['x']+(b['x']-a['x'])*f,'z':a['z']+(b['z']-a['z'])*f,'y':round(oldY+(.38-oldY)*(1-smooth((d-7)/9)),5)});c.append(d)
path['points']=points;path['cumulative']=c;r['widthSamples']=[r['width']]*len(points)
def sample(r,x,z):
 p=r['path']['points']; row=min(((distseg({'x':x,'z':z},a,b),a,b) for a,b in zip(p,p[1:])),key=lambda v:v[0][0]);(_,f),a,b=row
 return a['y']+f*(b['y']-a['y'])
for q in g['audit']['crossings']:
 q['y1']=sample(byid[q['a']],q['x'],q['z']);q['y2']=sample(byid[q['b']],q['x'],q['z'])
 if q['kind']=='grade-separated':q['clearance']=abs(q['y1']-q['y2'])-.58
 if q['kind'] in ['join','at-grade'] and abs(q['y1']-q['y2'])>.19: print('ERROR changed joined grade',q)
 if q['kind']=='grade-separated' and q['clearance']<4.0:print('ERROR clearance',q)
# Exact two-dimensional line intersection audit for the only edited horizontal route.
# Other roads retain all XY vertices, so their intersection positions are unchanged;
# their recorded grade elevations have already been recomputed above.
edited=byid['east-access-north'];hits={}
def cross(x,z,u,v):return x*v-z*u
for b in roads:
 if edited is b:continue
 for p,q in zip(edited['path']['points'],edited['path']['points'][1:]):
  for r,t in zip(b['path']['points'],b['path']['points'][1:]):
   dx=q['x']-p['x'];dz=q['z']-p['z'];ex=t['x']-r['x'];ez=t['z']-r['z'];det=cross(dx,dz,ex,ez)
   if abs(det)<1e-10:continue
   X=r['x']-p['x'];Z=r['z']-p['z'];u=cross(X,Z,ex,ez)/det;v=cross(X,Z,dx,dz)/det
   if -.000001<=u<=1.000001 and -.000001<=v<=1.000001:
    x=p['x']+dx*u;z=p['z']+dz*u;y1=p['y']+(q['y']-p['y'])*u;y2=r['y']+(t['y']-r['y'])*v
    hits[b['id'],round(x,5),round(z,5)]=(y1,y2)
old=[q for q in g['audit']['crossings'] if edited['id'] in [q['a'],q['b']]]
assert len(old)==len(hits)
for q in old:
 b=q['a'] if q['b']==edited['id'] else q['b']; key=b,round(q['x'],5),round(q['z'],5);assert key in hits
 y1,y2=hits[key]
 if q['a']==edited['id']:q['y1'],q['y2']=y1,y2
 else:q['y1'],q['y2']=y2,y1
print('exact XY updated route crossing verification:',len(hits),'joins; no new intersections')
print('max slope',maxslope)
json.dump(g,open(sys.argv[2],"w"),separators=(',',':'))
